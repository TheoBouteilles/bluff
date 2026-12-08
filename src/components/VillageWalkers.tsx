import { createContext, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import { AVATARS, ACCESSORIES, TUNICS } from '../data/avatars'
import { VILLAGE_NAV } from '../data/villageNav'
import { VILLAGE_LIFE } from '../data/villageLife'
import type { LifeItem } from '../data/villageLife'
import { Strip } from './VillageLife'

/*
 * Habitants de la carte : les joueurs du salon se promènent, avec leur personnage, leur tenue et leur accessoire.
 * Décor uniquement : les trajets sont tirés au hasard sur chaque appareil et ne disent RIEN des choix de nuit.
 * Ils ne marchent que sur le réseau de passages (place + chemins, tools/px/village_nav.py) : jamais sur un bâtiment.
 * Profondeur : habitants, feuillages et sapins sont triés par la hauteur du pied (un habitant derrière un arbre est caché).
 * Les morts flottent en petits fantômes autour du Cimetière. prefers-reduced-motion : tout le monde reste sur la place.
 */

export type Villager = { id: string; avatar: number; look?: { t?: number; a?: number }; alive: boolean }

const VillagersContext = createContext<Villager[]>([])
export const VillagersProvider = ({ villagers, children }: { villagers: Villager[]; children: ReactNode }) => (
  <VillagersContext.Provider value={villagers}>{children}</VillagersContext.Provider>
)
export const useVillagers = () => useContext(VillagersContext)

const S = 4 // repère de la carte : image 216 x 306 agrandie x4
const { nodes: NODES, edges: EDGES, doors: DOORS, plaza: PLAZA, pines: PINES } = VILLAGE_NAV
const ADJ: number[][] = NODES.map(() => [])
for (const [a, b] of EDGES) { ADJ[a].push(b); ADJ[b].push(a) }
const DOOR_LIST = Object.entries(DOORS)
const LINGER = new Set(['cimetiere']) // on s'y arrête devant les tombes au lieu d'entrer
const SPEED = 11 // pixels (image x1) par seconde
const BUBBLES = { day: ['…', '!', '?', '♥', '♪', '☺'], night: ['zZ', '…', '?', '!'] }
// Fantômes : ils flottent entre les tombes
const GRAVES: [number, number][] = [[28, 246], [46, 236], [62, 246], [80, 240], [36, 262], [56, 266], [74, 262], [48, 280]]

type Sim = {
  id: string
  x: number; y: number
  route: number[] // prochains points à atteindre
  at: number // dernier point atteint
  state: 'walk' | 'idle' | 'inside' | 'chat'
  until: number // fin de l'état en cours (ms)
  flip: boolean
  bubble: string | null
  chatWith: string | null
  lastChat: number
}

function bfs(from: number, to: number): number[] {
  if (from === to) return []
  const prev = new Map<number, number>([[from, -1]])
  const q = [from]
  while (q.length) {
    const u = q.shift()!
    if (u === to) break
    for (const v of ADJ[u]) if (!prev.has(v)) { prev.set(v, u); q.push(v) }
  }
  const path: number[] = []
  for (let v = to; v !== from && v !== undefined && v !== -1; v = prev.get(v)!) path.unshift(v)
  return path
}

const rnd = (a: number, b: number) => a + Math.random() * (b - a)
const pick = <T,>(arr: readonly T[]) => arr[Math.floor(Math.random() * arr.length)]
const reducedMotion = () => typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches

function spawn(id: string, i: number, now: number): Sim {
  const at = PLAZA[(i * 5) % PLAZA.length]
  const [x, y] = NODES[at]
  return { id, x, y, route: [], at, state: 'idle', until: now + rnd(300, 2500), flip: Math.random() < 0.5, bubble: null, chatWith: null, lastChat: 0 }
}

// Prochaine envie : faire le tour de la place, aller à un lieu (y entrer un moment), ou rester là
function nextGoal(s: Sim, sims: Sim[], now: number) {
  const r = Math.random()
  if (r < 0.35 && PLAZA.includes(s.at)) { s.state = 'idle'; s.until = now + rnd(1500, 4000); return }
  let goal: number
  if (r < 0.75 || !PLAZA.includes(s.at)) {
    const taken = new Set(sims.filter((o) => o !== s).map((o) => o.route.at(-1) ?? o.at))
    const free = PLAZA.filter((n) => n !== s.at && !taken.has(n))
    goal = pick(free.length ? free : PLAZA)
  } else {
    goal = pick(DOOR_LIST)[1]
  }
  s.route = bfs(s.at, goal)
  s.state = s.route.length ? 'walk' : 'idle'
  s.until = now + rnd(800, 2000)
}

function step(sims: Sim[], dt: number, now: number, mode: 'day' | 'night') {
  for (const s of sims) {
    if (s.state === 'walk') {
      const [tx, ty] = NODES[s.route[0]]
      const dx = tx - s.x, dy = ty - s.y
      const d = Math.hypot(dx, dy)
      const move = SPEED * (mode === 'night' ? 0.8 : 1) * dt
      if (Math.abs(dx) > 0.3) s.flip = dx < 0
      if (d <= move) {
        s.x = tx; s.y = ty; s.at = s.route.shift()!
        if (!s.route.length) {
          const door = DOOR_LIST.find(([, n]) => n === s.at)
          if (door && !LINGER.has(door[0])) { s.state = 'inside'; s.until = now + rnd(2500, 6000) }
          else { s.state = 'idle'; s.until = now + rnd(1500, door ? 5000 : 3500) }
        }
      } else {
        s.x += (dx / d) * move; s.y += (dy / d) * move
      }
    } else if (now >= s.until) {
      if (s.state === 'inside') {
        // ressort et rentre vers la place
        s.state = 'walk'; s.route = bfs(s.at, pick(PLAZA))
        if (!s.route.length) s.state = 'idle'
      } else if (s.state === 'chat') {
        s.state = 'idle'; s.bubble = null; s.chatWith = null; s.until = now + rnd(800, 2000); s.lastChat = now
      } else {
        nextGoal(s, sims, now)
      }
    }
  }
  // Petites rencontres : deux habitants à l'arrêt, proches l'un de l'autre, se tournent l'un vers l'autre et bavardent
  for (const a of sims) {
    if (a.state !== 'idle' || now - a.lastChat < 9000) continue
    const b = sims.find((o) => o !== a && o.state === 'idle' && now - o.lastChat > 9000 && Math.hypot(o.x - a.x, o.y - a.y) < 26)
    if (!b) continue
    const until = now + rnd(3200, 4800)
    for (const [p, q] of [[a, b], [b, a]] as const) {
      p.state = 'chat'; p.until = until; p.chatWith = q.id; p.flip = q.x < p.x
    }
    a.bubble = pick(BUBBLES[mode])
  }
  // Dans une conversation, la bulle passe de l'un à l'autre
  for (const a of sims) {
    if (a.state !== 'chat' || !a.bubble) continue
    const b = sims.find((o) => o.id === a.chatWith)
    if (b && Math.random() < 0.012) { b.bubble = pick(BUBBLES[mode]); a.bubble = null }
  }
}

type Occluder = { key: string; base: number; node: ReactNode }

export default function VillageWalkers({ mode }: { mode: 'day' | 'night' }) {
  const villagers = useVillagers()
  const alive = useMemo(() => villagers.filter((v) => v.alive), [villagers])
  const dead = useMemo(() => villagers.filter((v) => !v.alive), [villagers])
  const sims = useRef<Sim[]>([])
  const [, setTick] = useState(0)
  const reduced = useMemo(reducedMotion, [])

  // Synchronise la liste des promeneurs avec les joueurs vivants (arrivée, mort, résurrection)
  const now0 = performance.now()
  const ids = alive.map((v) => v.id)
  if (ids.join() !== sims.current.map((s) => s.id).join()) {
    const old = new Map(sims.current.map((s) => [s.id, s]))
    sims.current = ids.map((id, i) => old.get(id) ?? spawn(id, i, now0))
  }

  useEffect(() => {
    if (reduced) return
    let raf = 0, last = performance.now(), lastRender = 0
    const loop = (t: number) => {
      const dt = Math.min(0.1, (t - last) / 1000)
      last = t
      step(sims.current, dt, t, mode)
      if (t - lastRender > 80) { lastRender = t; setTick((n) => n + 1) } // ~12 images/s : assez pour du pixel art
      raf = requestAnimationFrame(loop)
    }
    raf = requestAnimationFrame(loop)
    return () => cancelAnimationFrame(raf)
  }, [mode, reduced])

  // Décor qui peut cacher un habitant : feuillages (animés) et sapins, triés par le pied du tronc
  const occluders = useMemo<Occluder[]>(() => {
    const list: Occluder[] = VILLAGE_LIFE.filter((it) => it.sprite === 'canopy').map((it: LifeItem, i) => ({
      key: `canopy-${i}`, base: it.y / S + 21, node: <Strip it={it} mode={mode} />,
    }))
    PINES.forEach(([x, y], i) => list.push({
      key: `pine-${i}`, base: y + 1,
      node: <image href={`/px/village2/sprites/pine_${mode}.png`} x={(x - 12) * S} y={(y - 21) * S} width={24 * S} height={24 * S} />,
    }))
    return list.sort((a, b) => a.base - b.base)
  }, [mode])

  const t = performance.now()
  const byId = new Map(villagers.map((v) => [v.id, v]))
  const visible = sims.current.filter((s) => s.state !== 'inside').sort((a, b) => a.y - b.y)
  const walker = (s: Sim) => {
    const v = byId.get(s.id)
    if (!v) return null
    const a = AVATARS[v.avatar] ?? AVATARS[0]
    const tu = v.look?.t && TUNICS[v.look.t]?.color ? v.look.t : 0
    const acc = v.look?.a && v.look.a > 0 && v.look.a < ACCESSORIES.length ? v.look.a : 0
    const frame = Math.floor(t / (s.state === 'walk' ? 220 : 650)) % 2
    const x = Math.round(s.x), y = Math.round(s.y)
    const layers = [`/px/avatars/${a.id}_body.png`, tu ? `/px/looks/tunic_${tu}_body.png` : null, acc ? `/px/looks/acc_${acc}_body.png` : null]
    return (
      <g key={`w-${s.id}`}>
        <ellipse cx={x * S} cy={y * S} rx={22} ry={7} fill="rgba(10,14,8,0.28)" />
        <g transform={s.flip ? `translate(${(x + 8) * S} ${(y - 23) * S}) scale(-1 1)` : `translate(${(x - 8) * S} ${(y - 23) * S})`}>
          <svg width={16 * S} height={24 * S} viewBox={`${frame * 16} 0 16 24`}>
            {layers.map((src) => src && <image key={src} href={src} width={32} height={24} />)}
          </svg>
        </g>
        {s.bubble && (
          <g transform={`translate(${x * S} ${(y - 30) * S})`} className="animate-pop">
            <rect x={-30} y={-34} width={60} height={40} fill="#f1e6cc" stroke="#1b1410" strokeWidth={4} />
            <rect x={-6} y={4} width={12} height={8} fill="#f1e6cc" />
            <text y={-4} textAnchor="middle" fontSize={28} fill="#1b1410" fontFamily="'Bluff Pixel', monospace">{s.bubble}</text>
          </g>
        )}
      </g>
    )
  }

  // Tri par profondeur : avant chaque élément de décor, les habitants dont le pied est plus haut que lui
  const out: ReactNode[] = []
  let k = 0
  for (const o of occluders) {
    while (k < visible.length && visible[k].y < o.base) out.push(walker(visible[k++]))
    out.push(<g key={o.key}>{o.node}</g>)
  }
  while (k < visible.length) out.push(walker(visible[k++]))

  return (
    <g pointerEvents="none" aria-hidden="true">
      {out}
      {dead.map((v, i) => {
        const a = AVATARS[v.avatar] ?? AVATARS[0]
        const acc = v.look?.a && v.look.a > 0 && v.look.a < ACCESSORIES.length ? v.look.a : 0
        // Flotte lentement d'une tombe à l'autre
        const cycle = 9000 + i * 1300
        const g0 = GRAVES[i % GRAVES.length], g1 = GRAVES[(i * 3 + 2) % GRAVES.length]
        const p = reduced ? 0 : (Math.sin((t / cycle) * Math.PI * 2 + i) + 1) / 2
        const x = Math.round(g0[0] + (g1[0] - g0[0]) * p)
        const y = Math.round(g0[1] + (g1[1] - g0[1]) * p - 8 + (reduced ? 0 : Math.sin(t / 600 + i) * 2))
        return (
          <g key={v.id} opacity={0.62} transform={`translate(${(x - 8) * S} ${(y - 16) * S})`}>
            <image href={`/px/avatars/${a.id}_face.png`} width={16 * S} height={16 * S} />
            {acc > 0 && <image href={`/px/looks/acc_${acc}_face.png`} width={16 * S} height={16 * S} />}
          </g>
        )
      })}
    </g>
  )
}
