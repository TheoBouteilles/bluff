import { useState } from 'react'
import { Avatar } from './Px'
import { LOCATIONS } from '../data/locations'
import type { GhostReport } from '../lib/api'
import type { Player } from '../types'
import { panelClass } from './ui'
import VillageMap from './VillageMap'

type Props = {
  mode: 'night' | 'info'
  round: number
  self?: Player
  report: GhostReport | null
  players: Player[] // tous les joueurs
  onWatch: (targetId: string) => void
  onHint: (suspectId: string | null) => void
  tombCount: number
  onTomb: (tomb: number) => void
  namedCemetery: boolean
  isSaboteur: boolean
  hauntPct: number | null // bonus par fantôme ; null = option désactivée
  onHaunt: (location: string | null) => void // lieu hanté cette nuit (null = aucun)
}

const chip = (active: boolean) =>
  `flex items-center gap-2 border-2 px-3 py-2 text-left text-sm transition ${
    active
      ? 'border-ink bg-paper text-ink'
      : 'border-night-3 bg-night-2 hover:border-gold'
  }`

export default function GhostPanel({ mode, round, self, report, players, onWatch, onHint, tombCount, onTomb, namedCemetery, isSaboteur, hauntPct, onHaunt }: Props) {
  const find = (id: string) => players.find((p) => p.id === id)
  const label = (id: string) => {
    const p = find(id)
    return p ? <><Avatar index={p.avatar} look={p.look} scale={1} className="mr-1 inline align-middle" />{p.nickname}</> : 'Quelqu’un'
  }
  const locName = (id: string | null) => LOCATIONS.find((l) => l.id === id)?.name ?? 'nulle part'
  const alive = players.filter((p) => p.is_alive)
  const current = report?.watches.find((w) => w.round === round)?.target_id
  const past = (report?.watches ?? []).filter((w) => w.location !== null || w.round < round)
  const suspectOptions = players.filter((p) => p.id !== self?.id)

  const haunter = isSaboteur && hauntPct !== null // fantôme Saboteur : il aide ses alliés au lieu d'espionner
  const choosing = mode === 'night' && haunter // la carte sert à choisir le lieu hanté
  const [mapHint, setMapHint] = useState<string | null>(null)
  const pickHaunt = (loc: string) => {
    if (loc === 'maison') {
      setMapHint('Personne ne meurt chez soi : impossible d’y hanter.')
      return
    }
    setMapHint(null)
    onHaunt(report?.haunt === loc ? null : loc)
  }

  // Missions du fantôme, regroupées au-dessus de la carte : observer (nuit), désigner un suspect, choisir sa tombe
  const canWatch = mode === 'night' && !haunter
  const canHint = !(namedCemetery && isSaboteur)
  const needTomb = !namedCemetery && !report?.tomb
  const todo = [choosing, canWatch, canHint, needTomb].filter(Boolean).length
  const done = [choosing && !!report?.haunt, canWatch && !!current, canHint && !!report?.suspect, false].filter(Boolean).length

  return (
    <div className="flex flex-col gap-3">
      <section className={`${panelClass} p-4`}>
        <div className="flex items-baseline justify-between gap-3">
          <h2 className="text-lg font-bold text-paper">👻 Tu es un fantôme</h2>
          {todo > 0 && (
            <span className={`shrink-0 font-pixel text-[12px] uppercase tracking-wide ${done === todo ? 'text-gold' : 'text-mist-d'}`}>
              {done}/{todo} fait{done > 1 ? 's' : ''}
            </span>
          )}
        </div>
        <p className="mt-1 text-sm text-mist-d">
          {haunter
            ? 'Tu ne votes plus et tu ne parles plus à la table. Mais tu restes un Saboteur : chaque nuit, hante un lieu pour aider tes alliés.'
            : 'Tu ne votes plus et tu ne parles plus à la table. Mais tu peux encore aider (ou tromper) les vivants.'}
        </p>

        {canWatch && (
          <PickRow
            icon="👁"
            title="Cette nuit, j’observe"
            hint="À l’aube, tu sauras où il est allé. Gratuit."
            options={alive}
            selected={current ?? null}
            onPick={(id) => onWatch(id)}
            emptyText="Sans choix, tu n’observes personne."
          />
        )}

        {canHint && (
          <PickRow
            icon="🎯"
            title="Mon suspect"
            hint={`${namedCemetery ? 'Un vivant qui t’interroge au Cimetière' : 'Un vivant qui trouve ta tombe'} recevra ce nom. Tu peux mentir.`}
            options={suspectOptions}
            selected={report?.suspect ?? null}
            onPick={(id) => onHint(report?.suspect === id ? null : id)}
            emptyText="Aucun suspect désigné."
          />
        )}

        {!namedCemetery && (
          <div className="mt-4 border-t-2 border-dashed border-night-3 pt-3">
            <p className="font-pixel text-[12px] uppercase tracking-wide text-sand">🪦 Ma tombe</p>
            {report?.tomb ? (
              <p className="mt-1 text-sm font-semibold text-gold">Tombe n°{report.tomb} (définitive)</p>
            ) : (
              <>
                <p className="mt-1 text-xs text-mist-d">Choix définitif ; sans choix avant la prochaine nuit, elle est tirée au hasard.</p>
                <div className="mt-2 flex flex-wrap gap-2">
                  {Array.from({ length: tombCount }, (_, i) => i + 1).map((n) => (
                    <button key={n} type="button" onClick={() => onTomb(n)} className={chip(false)}>
                      Tombe {n}
                    </button>
                  ))}
                </div>
              </>
            )}
          </div>
        )}
      </section>

      {/* Les morts gardent la carte du village sous les yeux (sans information) ; le fantôme Saboteur y choisit son lieu */}
      <section className="flex flex-col gap-2">
        {choosing && (
          <div className={`${panelClass} p-4`}>
            <h2 className="text-lg font-bold text-[#f0b4ae]">💀 Hanter un lieu</h2>
            <p className="mt-1 text-sm text-mist-d">
              Devine où ira un Saboteur vivant cette nuit : si l’un d’eux y passe, sa chance de meurtre gagne {hauntPct} points
              (cumulable entre fantômes). Tu ne vois plus où vont tes alliés.
            </p>
          </div>
        )}
        <VillageMap
          mode={mode === 'night' ? 'night' : 'day'}
          readonly={!choosing}
          selected={choosing ? report?.haunt ?? undefined : undefined}
          onSelect={choosing ? pickHaunt : undefined}
          badges={choosing && report?.haunt ? { [report.haunt]: `+${hauntPct} %` } : undefined}
          label="Carte du village : choisis le lieu à hanter"
        />
        {choosing && (
          <p className="text-center text-sm text-mist-d">
            {mapHint ?? (report?.haunt ? <>Tu hantes : <strong className="text-gold">{locName(report.haunt)}</strong> (touche-le pour annuler).</> : 'Touche un lieu pour le hanter. Sans choix, tu ne hantes rien.')}
          </p>
        )}
      </section>

      {past.length > 0 && (
        <section className={`${panelClass} p-4`}>
          <h2 className="text-lg font-bold text-paper">Tes observations</h2>
          <ul className="mt-2 flex flex-col gap-1">
            {past.map((w) => (
              <li key={w.round}>
                Nuit {w.round} : <strong>{label(w.target_id)}</strong> était{' '}
                <strong className="text-gold">{w.location === null ? 'introuvable' : locName(w.location)}</strong>.
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  )
}

// Une mission du fantôme : bandeau d'avatars défilant ; une fois le choix fait, il se résume à l'avatar choisi + « Changer »
function PickRow({ icon, title, hint, options, selected, onPick, emptyText }: {
  icon: string
  title: string
  hint: string
  options: Player[]
  selected: string | null
  onPick: (id: string) => void
  emptyText: string
}) {
  const [editing, setEditing] = useState(false)
  const chosen = options.find((p) => p.id === selected)
  const open = editing || !chosen
  return (
    <div className="mt-4 border-t-2 border-dashed border-night-3 pt-3">
      <div className="flex items-center justify-between gap-2">
        <p className="font-pixel text-[12px] uppercase tracking-wide text-sand">{icon} {title}</p>
        {chosen && !open && (
          <button type="button" onClick={() => setEditing(true)} className="font-pixel text-[12px] uppercase text-mist underline decoration-dotted hover:text-paper">
            Changer
          </button>
        )}
      </div>
      {open ? (
        <>
          <p className="mt-1 text-xs text-mist-d">{hint}</p>
          <div className="-mx-1 mt-2 flex gap-2 overflow-x-auto px-1 pb-1" role="group" aria-label={title}>
            {options.map((p) => (
              <button
                key={p.id}
                type="button"
                aria-pressed={p.id === selected}
                onClick={() => { onPick(p.id); setEditing(false) }}
                className={`flex w-16 shrink-0 flex-col items-center gap-1 border-2 px-1 py-2 ${
                  p.id === selected ? 'border-ink bg-paper text-ink' : 'border-night-3 bg-night-2 text-paper hover:border-gold'
                }`}
              >
                <Avatar index={p.avatar} look={p.look} scale={2} />
                <span className={`w-full truncate text-center text-[11px] font-semibold ${p.is_alive ? '' : 'line-through opacity-60'}`}>{p.nickname}</span>
              </button>
            ))}
          </div>
          {!chosen && <p className="mt-1 text-xs text-mist-d">{emptyText}</p>}
        </>
      ) : (
        <div className="mt-2 flex items-center gap-3">
          <Avatar index={chosen.avatar} look={chosen.look} scale={2} />
          <span className="font-semibold text-paper">{chosen.nickname}</span>
          <span className="ml-auto font-pixel text-[12px] uppercase text-gold">✓ Choisi</span>
        </div>
      )}
    </div>
  )
}
