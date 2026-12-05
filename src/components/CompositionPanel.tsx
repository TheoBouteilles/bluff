import { Px } from './Px'
import { DEFAULT_SETTINGS } from '../data/settings'
import { SOLO_ROLES } from '../data/roles'

type Props = {
  settings: Record<string, number>
  players: number
  editable: boolean
  onChange: (key: string, value: number) => void
}

// Icône de chaque rôle neutre dans les tuiles
const SOLO_ICON: Record<string, string> = { capitaliste: 'coin', opportuniste: 'role_opportuniste', fou: 'role_fou' }
const SOLO_SHORT: Record<string, { name: string; goal: string }> = {
  capitaliste: { name: 'Capitaliste', goal: 'Amasser des jetons' },
  opportuniste: { name: 'Opportuniste', goal: 'Parier sur le bon camp' },
  fou: { name: 'Fou', goal: 'Se faire éliminer au vote' },
}

// Même calcul que start_game (migration 0026) : nombre de Saboteurs, de Solitaires et de Villageois
export function composition(s: (k: string) => number, n: number) {
  const sab = s('saboteurs_count') > 0 ? Math.min(s('saboteurs_count'), Math.max(1, n - 1)) : n <= 5 ? 1 : 2
  const pool = SOLO_ROLES.filter((r) => s(`solo_${r.id}_on`) === 1).length
  let sol = 0
  if (s('solitaires_on') === 1) {
    sol = n >= s('solitaire2_min_players') ? 2 : n >= s('solitaire1_min_players') ? 1 : 0
    sol = Math.max(0, Math.min(sol, n - sab - 1, pool))
  }
  return { sab, sol, vil: Math.max(0, n - sab - sol) }
}

const seg = (active: boolean) =>
  `min-w-11 border-2 px-2 py-1.5 font-pixel text-[12px] uppercase tracking-wide transition disabled:cursor-not-allowed ${
    active ? 'border-ink bg-paper text-ink' : 'border-night-3 bg-night text-paper enabled:hover:border-gold'
  }`

// Les réglages les plus changés avant une partie, mis en avant au-dessus des réglages avancés
export default function CompositionPanel({ settings, players, editable, onChange }: Props) {
  const s = (k: string) => settings[k] ?? DEFAULT_SETTINGS[k] ?? 0
  const n = Math.max(players, 4)
  const { sab, sol, vil } = composition(s, n)
  const autoSab = composition((k) => (k === 'saboteurs_count' ? 0 : s(k)), n).sab
  const solOn = s('solitaires_on') === 1
  const min1 = s('solitaire1_min_players')
  const plural = (k: number, w: string) => `${k} ${w}${k > 1 ? 's' : ''}`

  return (
    <section className="px-frame flex flex-col gap-4 p-4">
      <div>
        <h2 className="font-display text-xl font-bold uppercase tracking-wider text-paper">Composition de la partie</h2>
        <p className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-1 font-sans text-sm text-mist">
          <span>{players < 4 ? 'À 4 joueurs :' : `${players} joueurs :`}</span>
          <span className="inline-flex items-center gap-1"><Px name="team_saboteurs_s" scale={1} />{plural(sab, 'Saboteur')}</span>
          {sol > 0 && <span className="inline-flex items-center gap-1"><Px name="team_solitaires_s" scale={1} />{plural(sol, 'Solitaire')}</span>}
          <span className="inline-flex items-center gap-1"><Px name="team_villageois_s" scale={1} />{plural(vil, 'Villageois').replace('Villageoiss', 'Villageois')}</span>
        </p>
      </div>

      {/* Saboteurs */}
      <div className="flex items-center gap-3 border-t-2 border-dashed border-night-3 pt-3">
        <Px name="team_saboteurs" scale={1} />
        <div className="min-w-0 flex-1">
          <p className="font-sans text-sm font-semibold text-[#e8847c]">Saboteurs</p>
          <p className="font-sans text-xs text-mist-d">Auto = {autoSab} à {n} joueurs</p>
        </div>
        <div className="flex shrink-0 gap-1" role="group" aria-label="Nombre de Saboteurs">
          {[0, 1, 2, 3].map((v) => (
            <button key={v} type="button" disabled={!editable} aria-pressed={s('saboteurs_count') === v}
              onClick={() => onChange('saboteurs_count', v)} className={seg(s('saboteurs_count') === v)}>
              {v === 0 ? 'Auto' : v}
            </button>
          ))}
        </div>
      </div>

      {/* Solitaires */}
      <div className="flex flex-col gap-3 border-t-2 border-dashed border-night-3 pt-3">
        <div className="flex items-center gap-3">
          <Px name="team_solitaires" scale={1} />
          <div className="min-w-0 flex-1">
            <p className="font-sans text-sm font-semibold text-[#8fd6c2]">Solitaires</p>
            <p className="font-sans text-xs text-mist-d">
              {solOn ? `1 dès ${min1} joueurs, 2 dès ${s('solitaire2_min_players')}, à la place de Villageois` : 'Désactivés'}
            </p>
          </div>
          <div className="flex shrink-0 gap-1" role="group" aria-label="Solitaires">
            {[1, 0].map((v) => (
              <button key={v} type="button" disabled={!editable} aria-pressed={s('solitaires_on') === v}
                onClick={() => onChange('solitaires_on', v)} className={seg(s('solitaires_on') === v)}>
                {v ? 'Oui' : 'Non'}
              </button>
            ))}
          </div>
        </div>

        {solOn && (
          <>
            <div className={`grid grid-cols-3 gap-2 ${players < min1 ? 'opacity-60' : ''}`}>
              {SOLO_ROLES.map((r) => {
                const on = s(`solo_${r.id}_on`) === 1
                return (
                  <button key={r.id} type="button" disabled={!editable} aria-pressed={on}
                    onClick={() => onChange(`solo_${r.id}_on`, on ? 0 : 1)}
                    className={`relative flex flex-col items-center gap-1 border-2 px-1 py-2 text-center transition disabled:cursor-not-allowed ${
                      on ? 'border-moss bg-[#1d3a33] text-paper' : 'border-night-3 bg-night text-mist-d enabled:hover:border-gold'
                    }`}>
                    <span className={`absolute right-1 top-1 font-pixel text-[11px] ${on ? 'text-gold' : 'text-mist-d'}`}>{on ? '✓' : '○'}</span>
                    <Px name={SOLO_ICON[r.id]} scale={3} className={on ? '' : 'grayscale opacity-60'} />
                    <span className="font-sans text-xs font-semibold">{SOLO_SHORT[r.id].name}</span>
                    <span className="font-sans text-[11px] leading-tight text-mist-d">{SOLO_SHORT[r.id].goal}</span>
                  </button>
                )
              })}
            </div>
            {SOLO_ROLES.every((r) => s(`solo_${r.id}_on`) !== 1) && (
              <p className="font-sans text-xs text-[#e8847c]">Aucun rôle coché : il n’y aura pas de Solitaire.</p>
            )}
            {players < min1 && (
              <p className="font-sans text-xs text-mist-d">Pas de Solitaire en dessous de {min1} joueurs : ils entreront en jeu dès qu’il y aura assez de monde.</p>
            )}
          </>
        )}
      </div>
    </section>
  )
}
