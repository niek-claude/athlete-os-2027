import { useEffect, useId, useRef, type ReactNode } from 'react'
import { Icon } from './Icon'
import { t } from '../lib/taal'

/** Paneel van onderen. Zonder onClose moet je een keuze maken om verder te gaan. */
export function Sheet({ title, onClose, children }: { title: string; onClose?: () => void; children: ReactNode }) {
  const ref = useRef<HTMLDialogElement>(null)
  const id = useId()
  useEffect(() => {
    const dialog = ref.current!
    if (!dialog.open) dialog.showModal()
    document.documentElement.classList.add('locked')
    return () => {
      document.documentElement.classList.remove('locked')
      dialog.close()
    }
  }, [])
  return (
    <dialog
      ref={ref}
      className="sheet"
      aria-labelledby={id}
      onCancel={(e) => {
        if (e.target !== e.currentTarget) return
        e.preventDefault()
        onClose?.()
      }}
      onClick={(e) => e.target === e.currentTarget && onClose?.()}
    >
      <div className="sheet-body">
        <div className="sheet-head">
          <h2 id={id} tabIndex={-1} autoFocus>{title}</h2>
          {onClose && <button type="button" className="icon-button" aria-label={t('Sluiten', 'Close')} onClick={onClose}><Icon name="close" /></button>}
        </div>
        {children}
      </div>
    </dialog>
  )
}
