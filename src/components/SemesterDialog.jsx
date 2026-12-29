import { choiceFor, fullName } from '../lib/courseInfo.js'
import Dialog from './Dialog.jsx'

// Only for a course with sections in two or more semesters.
export default function SemesterDialog({ course, semesters, current, onChoose, onClose }) {
  const options = [...semesters.map((s) => [s, `Semester ${s}`]), ...(semesters.length > 1 ? [[null, 'Either one']] : [])]
  return (
    <Dialog title={fullName(course) ? `${course}, ${fullName(course)}` : course} onClose={onClose}>
      <p>Which semester's sections do you want?</p>
      <div className="semester-options">
        {options.map(([semester, text]) => (
          <button type="button" key={text} className={current === choiceFor(course, semester) ? 'btn primary' : 'btn'} aria-pressed={current === choiceFor(course, semester)} onClick={() => onChoose(semester)}>{text}</button>
        ))}
      </div>
    </Dialog>
  )
}
