import { useEffect, useState } from 'react'
import { Px } from './Px'
import RulesPanel from './RulesPanel'

// Bouton « livre » de l'en-tête de partie : ouvre les règles du salon en feuille plein écran,
// sans quitter la partie (les transitions et la synchronisation continuent derrière).
export default function RulesButton({ settings }: { settings: Record<string, number> }) {
  const [open, setOpen] = useState(false)

  useEffect(() => {
    if (!open) return
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') setOpen(false) }
    document.addEventListener('keydown', onKey)
    document.body.style.overflow = 'hidden'
    return () => {
      document.removeEventListener('keydown', onKey)
      document.body.style.overflow = ''
    }
  }, [open])

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        aria-label="Règles du jeu"
        title="Règles"
        className="flex items-center gap-2 border-2 border-night-3 bg-night px-2 py-1.5 font-pixel text-[12px] uppercase tracking-wide text-sand hover:border-gold hover:text-paper"
      >
        <Px name="book" scale={2} /> Règles
      </button>

      {open && (
        <div className="fixed inset-0 z-50 flex justify-center bg-ink/80" onClick={() => setOpen(false)}>
          <div
            role="dialog"
            aria-label="Règles du jeu"
            onClick={(e) => e.stopPropagation()}
            className="flex h-full w-full max-w-md flex-col bg-night pt-[max(1rem,env(safe-area-inset-top))]"
          >
            <div className="flex items-center justify-between gap-3 border-b-2 border-night-3 px-4 pb-3">
              <h2 className="flex items-center gap-2 font-display text-2xl font-bold uppercase tracking-wider text-paper">
                <Px name="book" scale={2} /> Règles
              </h2>
              <button type="button" onClick={() => setOpen(false)} className="border-2 border-night-3 px-3 py-1.5 font-pixel text-[12px] uppercase text-mist hover:border-gold hover:text-paper">
                Fermer ✕
              </button>
            </div>
            <div className="flex-1 overflow-y-auto px-4 pb-[max(1.5rem,env(safe-area-inset-bottom))] pt-4">
              <RulesPanel settings={settings} />
            </div>
          </div>
        </div>
      )}
    </>
  )
}
