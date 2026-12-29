import { Moon, Sun } from 'lucide-react'

// The navy area at the left. On a tablet it is at the top of the page, and on a
// phone its menu is at the bottom of the screen.
export default function Sidebar({ view, onView, savedCount, onSaved, dark, onTheme, phone, children }) {
  const item = (name, text) => <button type="button" aria-current={view === name ? 'page' : undefined} onClick={() => onView(name)}>{text}</button>
  return (
    <div className="navy sidebar">
      <div className="brand-row">
        <a className="brand" href="#top">ClashFree</a>
        <button type="button" className="icon-btn" onClick={onTheme} aria-label={dark ? 'Switch to light mode' : 'Switch to dark mode'}>
          {dark ? <Sun size={20} aria-hidden="true" /> : <Moon size={20} aria-hidden="true" />}
        </button>
      </div>
      <nav className="menu" aria-label="Main">
        {item('auto', 'Plans')}
        {phone && item('courses', 'Courses')}
        {item('build', phone ? 'Build' : 'Build myself')}
        {!phone && item('compare', 'Compare')}
        <button type="button" aria-haspopup="dialog" onClick={onSaved}>Saved <span>{savedCount}</span></button>
      </nav>
      {children}
    </div>
  )
}
