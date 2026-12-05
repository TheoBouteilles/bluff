import { useState } from 'react'
import { Px } from './Px'
import { TEAM_STYLE } from '../data/roles'
import type { PlayerSecret } from '../types'
import { Button, Label } from './ui'

type Side = 'villageois' | 'saboteurs'

type Props = {
  secret: PlayerSecret
  alive: boolean
  canAct: boolean // nuit en cours : l'Opportuniste peut parier ou changer de camp
  goal: number // objectif du Capitaliste
  switchCost: number // coût d'un changement de camp
  onSide: (side: Side) => Promise<void> | void
}

// Objectif personnel d'un Solitaire, affiché au-dessus de son action (privé, sur son écran)
export default function SolitairePanel({ secret, alive, canAct, goal, switchCost, onSide }: Props) {
  const [busy, setBusy] = useState(false)
  const [pending, setPending] = useState<Side | null>(null) // changement de camp en attente de validation

  if (secret.role_id === 'capitaliste') {
    const pct = Math.min(100, Math.round((100 * secret.tokens) / Math.max(1, goal)))
    return (
      <section className="px-frame border-l-8 border-moss p-4">
        <Label>Ton objectif de Capitaliste</Label>
        {secret.solo_won ? (
          <p className="mt-2 font-display text-2xl font-bold text-gold">
            <Px name="crown" scale={2} className="mr-2 align-[-2px]" />Objectif atteint, ta victoire est acquise !
          </p>
        ) : (
          <>
            <p className="mt-1 font-sans text-sm text-mist">Détenir {goal} jetons à un moment de la partie.</p>
            <div className="mt-2 flex items-center gap-3">
              <span className="px-inset h-4 flex-1 bg-night">
                <span className="block h-full bg-gold" style={{ width: `${pct}%` }} />
              </span>
              <span className="font-display text-xl font-bold text-paper">{secret.tokens}/{goal}</span>
            </div>
          </>
        )}
      </section>
    )
  }

  if (secret.role_id === 'fou') {
    return (
      <section className="px-frame border-l-8 border-moss p-4">
        <Label>Ton objectif de Fou du village</Label>
        {secret.solo_won ? (
          <p className="mt-2 font-display text-2xl font-bold text-gold">
            <Px name="crown" scale={2} className="mr-2 align-[-2px]" />Le village t’a éliminé, ta victoire est acquise !
          </p>
        ) : alive ? (
          <p className="mt-1 font-sans text-sm text-mist">
            Te faire éliminer au vote par le village. Parais suspect le jour, mais évite les Saboteurs la nuit : tué la nuit, tu perds.
          </p>
        ) : (
          <p className="mt-1 font-sans text-sm text-mist-d">Tué la nuit : ton objectif est manqué.</p>
        )}
      </section>
    )
  }

  if (secret.role_id !== 'opportuniste') return null
  const side = secret.side ?? null
  const cost = side ? switchCost : 0
  const enough = secret.tokens >= cost

  const jetons = (n: number) => `${n} jeton${n > 1 ? 's' : ''}`

  async function commit(s: Side) {
    setBusy(true)
    try { await onSide(s); setPending(null) } finally { setBusy(false) }
  }

  // Premier pari gratuit : direct ; changement payant : à valider
  function pick(s: Side) {
    if (busy) return
    if (s === side) { setPending(null); return }
    if (side) setPending(pending === s ? null : s)
    else commit(s)
  }

  return (
    <section className="px-frame border-l-8 border-moss p-4">
      <Label>Ton pari d’Opportuniste</Label>
      <p className="mt-1 font-sans text-sm text-mist">
        {side
          ? <>Tu paries sur les <strong className={TEAM_STYLE[side].text}>{TEAM_STYLE[side].label}</strong>. Survis et que ce camp gagne !</>
          : 'Choisis le camp qui va gagner (premier choix gratuit). Sans pari à la fin, tu perds.'}
      </p>
      {alive && canAct ? (
        <>
          <div className="mt-3 grid grid-cols-2 gap-2">
            {(['villageois', 'saboteurs'] as const).map((s) => (
              <button
                key={s}
                type="button"
                disabled={busy || (s !== side && !enough)}
                onClick={() => pick(s)}
                aria-pressed={s === side}
                className={`flex items-center justify-center gap-2 border-2 px-3 py-2 font-pixel text-[12px] uppercase tracking-wide disabled:opacity-40 ${
                  s === side ? 'border-ink bg-paper text-ink'
                    : s === pending ? 'border-dashed border-gold bg-night text-paper'
                    : 'border-night-3 bg-night text-paper hover:border-gold'
                }`}
              >
                <Px name={`team_${s}_s`} scale={2} /> {TEAM_STYLE[s].label}
              </button>
            ))}
          </div>
          {side && pending && (
            <div className="mt-3 flex flex-col gap-2 border-2 border-gold/60 bg-night p-3" role="group" aria-label="Confirmer le changement de pari">
              <p className="font-sans text-sm text-paper">
                Parier sur les <strong className={TEAM_STYLE[pending].text}>{TEAM_STYLE[pending].label}</strong> à la place ?
                {' '}Il t’en coûtera <strong className="text-gold">{jetons(switchCost)}</strong> (il t’en restera {secret.tokens - switchCost}).
              </p>
              <div className="grid grid-cols-2 gap-2">
                <Button type="button" variant="secondary" disabled={busy} onClick={() => setPending(null)}>Annuler</Button>
                <Button type="button" disabled={busy || !enough} onClick={() => commit(pending)}>Valider (−{switchCost})</Button>
              </div>
            </div>
          )}
          {side && !pending && (
            <p className="mt-2 font-sans text-xs text-mist-d">
              Changer de camp : {jetons(switchCost)}{!enough && ' (pas assez de jetons)'}.
            </p>
          )}
        </>
      ) : (
        alive && <p className="mt-2 font-sans text-xs text-mist-d">Tu pourras changer de camp pendant la nuit.</p>
      )}
    </section>
  )
}
