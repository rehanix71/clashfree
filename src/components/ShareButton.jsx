import { useState } from 'react'
import { Share2 } from 'lucide-react'

// On a phone it is only the icon, beside "Save".
export default function ShareButton({ phone, disabled, onShare }) {
  const [busy, setBusy] = useState(false)
  const press = async () => {
    if (busy) return
    setBusy(true)
    try { await onShare() } finally { setBusy(false) }
  }
  return (
    <button type="button" className={phone ? 'icon-btn' : 'btn'} aria-label={phone ? 'Share image' : undefined} aria-busy={busy} disabled={disabled} onClick={press}>
      <Share2 size={phone ? 20 : 17} aria-hidden="true" />{!phone && 'Share image'}
    </button>
  )
}
