import { useLayoutEffect, useRef } from 'react'
import { X } from 'lucide-react'

// The browser's own <dialog> handles Escape and keeps the keyboard focus inside.
export default function Dialog({ title, onClose, className = '', headRef, children }) {
  const ref = useRef(null)
  // Closed before it leaves the page, so the keyboard focus goes back.
  useLayoutEffect(() => {
    const el = ref.current
    if (!el.open) el.showModal()
    return () => el.close()
  }, [])
  return (
    <dialog ref={ref} className={`dialog ${className}`} aria-label={title} onCancel={onClose} onClick={(e) => { if (e.target === ref.current) onClose() }}>
      <div className="dialog-box">
        <div className="dialog-head">
          <h2 ref={headRef} tabIndex={-1}>{title}</h2>
          <button type="button" className="icon-btn plain" onClick={onClose} aria-label="Close"><X size={20} aria-hidden="true" /></button>
        </div>
        {children}
      </div>
    </dialog>
  )
}
