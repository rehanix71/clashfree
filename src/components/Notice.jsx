import { Info } from 'lucide-react'

export default function Notice({ phone, onClose }) {
  return (
    <section className="top-notice" aria-label="Notice">
      <div className="wrap top-notice-row">
        {!phone && <Info className="top-notice-icon" size={20} aria-hidden="true" />}
        <p>{phone ? 'Demo data, not real classes. Not an official university website.' : <>This is a student's own project, not an official university website. The timetable here is invented. If you use your own file, always check your final timetable with your department.</>}</p>
        <button type="button" className="btn primary small" onClick={onClose}>{phone ? 'OK' : 'OK, got it'}</button>
      </div>
    </section>
  )
}
