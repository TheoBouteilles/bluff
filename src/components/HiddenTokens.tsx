import { useEffect, useState } from 'react'
import type { PointerEvent } from 'react'
import { Px } from './Px'

// Jetons masqués : on maintient la pastille pour voir son nombre, à l'abri des coups d'œil.
// `open` : affichage direct (vue debug d'un bot).
export default function HiddenTokens({ count, open = false }: { count: number; open?: boolean }) {
  const [holding, setHolding] = useState(false)

  useEffect(() => {
    const hide = () => setHolding(false)
    const onVisibility = () => { if (document.visibilityState !== 'visible') hide() }
    document.addEventListener('visibilitychange', onVisibility)
    window.addEventListener('blur', hide)
    window.addEventListener('pointerup', hide)
    window.addEventListener('pointercancel', hide)
    return () => {
      document.removeEventListener('visibilitychange', onVisibility)
      window.removeEventListener('blur', hide)
      window.removeEventListener('pointerup', hide)
      window.removeEventListener('pointercancel', hide)
    }
  }, [])

  function start(e: PointerEvent<HTMLButtonElement>) {
    if (e.button !== 0) return
    e.preventDefault()
    try { e.currentTarget.setPointerCapture(e.pointerId) } catch { /* navigateur ancien */ }
    setHolding(true)
  }

  const shown = open || holding
  return (
    <button
      type="button"
      onPointerDown={open ? undefined : start}
      onLostPointerCapture={() => setHolding(false)}
      onContextMenu={(e) => e.preventDefault()}
      onKeyDown={(e) => { if (e.key === ' ' || e.key === 'Enter') { e.preventDefault(); setHolding(true) } }}
      onKeyUp={() => setHolding(false)}
      aria-label={shown ? `${count} jeton${count > 1 ? 's' : ''}` : 'Maintenir pour voir mes jetons'}
      title="Maintiens pour voir tes jetons"
      style={{ WebkitTouchCallout: 'none' }}
      className={`flex min-w-[5.5rem] select-none touch-none items-center justify-center gap-1.5 border-2 px-2 py-1 outline-none focus-visible:[outline:3px_solid_var(--color-gold)] ${
        shown ? 'border-gold bg-night text-gold' : 'border-night-3 bg-night text-mist-d'
      }`}
    >
      <Px name="coin" scale={2} />
      {shown
        ? <span className="font-display text-xl font-bold tabular-nums leading-none">{count}</span>
        : <span className="font-pixel text-[11px] uppercase leading-tight tracking-wide">Maintenir</span>}
    </button>
  )
}
