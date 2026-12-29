import { Upload } from 'lucide-react'

// Below the courses: the version of the timetable, "Use my own file" and the links to the text parts.
export default function Source({ version, own, busy, onFile }) {
  return (
    <div className="source">
      <button type="button" className="btn small" disabled={busy} onClick={onFile}><Upload size={16} aria-hidden="true" />{busy ? 'Please wait' : own ? 'Use another file' : 'Use my own file'}</button>
      <p>{version && <>{version}<br /></>}Not an official university website</p>
      <nav aria-label="About this site"><a href="#how">How it works</a><a href="#questions">Questions</a><a href="#about">About</a></nav>
    </div>
  )
}
