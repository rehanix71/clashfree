import { ChevronDown } from 'lucide-react'

const STEPS = [
  ['Choose your courses', 'Pick the courses you want this semester. Each one can come from a different section. If a course is in two semesters, you choose which semester\'s sections you want.'],
  ['Compare or build', 'Look through the plans that fit, or place each class yourself. Click a class in a plan to swap its section. Clashes are blocked.'],
  ['Save and come back', 'Save the timetables you like. When the timetable changes, the app checks them again.'],
]
const QUESTIONS = [
  ['Is this a real timetable?', 'No. Demo University and all its courses, sections and rooms are invented, so you can try everything here. This is a student project, not an official university website.'],
  ['Does it enrol me in the courses?', 'No. It only helps you plan. You still enrol in the normal way.'],
  ['Do I have to upload the timetable?', 'No. The demo timetable is already here, with five courses chosen. Its version is below your courses.'],
  ['When should I use my own file?', 'When you want to plan your own classes. Press "Use my own file" and choose the PDF. It must have the same layout as the demo PDF, which you can download at the top of the page. It is read inside your own browser and is not sent anywhere. It does not update by itself, so choose the new file when there is one. Press "Back to the demo timetable" when you no longer need it. Your courses, "Build myself" choices and saved timetables are kept separately for each. Always check your final timetable with your department before you enrol.'],
  ['Where are my courses and saved timetables?', 'They stay in this browser, so they will not appear on another phone or laptop.'],
  ['What if a section is already full?', 'The app cannot see seats. When you find out that a section is full, click its class in a plan and press "This section is full, find another". This is your own note in this browser, and you can undo it. It also helps to save two or three timetables before enrolment.'],
  ['What happens when a new version comes?', 'For the demo, you get it the next time you open or refresh this page. For your own file, press "Use another file" and choose the new PDF. Your courses stay. The app checks your saved timetables and "Build myself" again and tells you if a section was removed, a class moved or there is a new clash.'],
]

export default function Info() {
  return (
    <>
      <section id="how" className="wrap block-section">
        <h2 className="rise">How it works</h2>
        <ol className="steps">{STEPS.map(([title, text], i) => <li key={title} className="rise"><h3>{i + 1}. {title}</h3><p>{text}</p></li>)}</ol>
      </section>
      <section id="questions" className="wrap block-section questions">
        <h2 className="rise">Questions</h2>
        <div className="rise">
          {QUESTIONS.map(([q, a]) => <details key={q} name="questions"><summary>{q}<ChevronDown size={20} aria-hidden="true" /></summary><p>{a}</p></details>)}
        </div>
      </section>
      <section id="about" className="about">
        <div className="wrap about-row">
          <div className="rise about-text">
            <h2>Why I made this</h2>
            <p>Every semester our timetable comes as a PDF, and it keeps changing. We fix clashes by hand, and by the time we finish, the good sections are full.</p>
            <p>I am Rehan, a final-year Computer Science student. I built this so you can sort your timetable before the seats are gone.</p>
          </div>
          <div className="rise about-links">
            <h3>Find me</h3>
            <a href="https://github.com/rehanix71"><span>GitHub</span><b>github.com/rehanix71</b></a>
            <a href="mailto:rehanix.builds@gmail.com"><span>Email</span><b>rehanix.builds@gmail.com</b></a>
          </div>
        </div>
      </section>
      <footer className="navy footer">
        <div className="wrap footer-row">
          <div><b>ClashFree</b><p>Class timetables with no clashes.</p></div>
          <nav aria-label="Footer"><b>Pages</b><a href="#planner">Planner</a><a href="#how">How it works</a><a href="#questions">Questions</a></nav>
          <nav aria-label="Contact"><b>Contact</b><a href="#about">About me</a><a href="https://github.com/rehanix71">GitHub</a><a href="mailto:rehanix.builds@gmail.com">Report a problem</a></nav>
        </div>
        <p className="wrap small footer-note">Made by Rehan, a student. Demo data only. Not an official university website.</p>
      </footer>
    </>
  )
}
