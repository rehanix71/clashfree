# ClashFree

**Live site:** https://clashfree.pages.dev (planned address, it may change)

Choose your courses and see every class timetable with no clashes. A static website, made by Rehan, a student.

Everything on the site is **demo data**. "Demo University" and its courses, sections and rooms are invented, so you can try every feature at once, with no upload. It is not an official university website.

## About this project
- I first built this planner on 22 December 2026. ClashFree is made from that code for a hackathon, so it was not written from zero for the event.
- I also run a separate version for my own university. No data of that university is in this project.

## Screenshots
All screenshots show demo data: the invented timetable of "Demo University".

**Choose your courses**

![The course list of the demo, with the chosen courses ticked. Each course shows its semester, number of sections and field.](docs/images/01-pick-courses.webp)

**Auto plans: every plan here has no clash, with Saturday free**

![The best demo plan with Saturday free: coloured classes in a week, and a sidebar with the five chosen courses.](docs/images/02-clash-free-plans.webp)

**Build myself: a class that clashes is blocked**

![A demo timetable built by hand. Beside the week, a section has a "Clash" button that cannot be pressed, and the text says which class it clashes with.](docs/images/03-build-myself.webp)

**Swap: click a class to see the other sections**

![A demo plan with one class chosen. Beside the week are the other sections of its course, with "Swap" or "Clash" and the reason, and the button "This section is full, find another".](docs/images/05-swap.webp)

**Compare two saved timetables**

![Two saved demo timetables side by side, with days on campus, free slots, and the start and end of each day.](docs/images/06-compare.webp)

**On a phone**

<img src="docs/images/04-phone.webp" width="300" alt="The phone view of a demo plan: one day at a time, with a button for each day and a menu at the bottom.">

## Features
- Auto plans: finds the timetables with no clash and sorts them (fewer gaps, more free days, finish early). You can choose one or more days that must be free
- Build myself: click a time and add any course from any section; clashes are blocked
- Swap: click a class in a plan to see its other sections. Those that clash say why
- Mark a section as full, and the plans leave it out. This is your own note, not live seat data, and you can undo it
- Compare two saved timetables side by side
- Share a plan as an image, or download it as a PNG
- Save timetables. After a new version, removed sections, new clashes and moved classes (old and new place) are marked
- "Build myself" also marks moved classes after a new version. Sections that were removed or now clash are taken out, and a message names them
- Starts with an invented timetable and 5 courses already chosen
- Use your own PDF with "Use my own file", and go back at any time. Its choices and saved timetables are separate from those of the demo
- Download the demo timetable as a PDF, and open it with "Use my own file" to try the PDF reader
- Each subject field has its own light colour, the same in light and dark mode
- Light and dark mode, phone and laptop. On a phone you see one day at a time, with a button for each day

## How it works
- `src/lib/timetable.js`: clash check and backtracking search
- `src/components/Week.jsx`: the week as a grid; `PhoneWeek.jsx` and `src/lib/week.js`: the week on a phone
- `src/lib/shareImage.js`: draws a plan as a PNG in the browser
- `src/data/courses.json`: full name and field (colour) of each course, one line per course
- `src/lib/courseInfo.js`: reads that list; `src/lib/courseRules.js`: rules for course names
- `src/lib/parseTimetable.js`: reads the timetable PDF
- `src/lib/source.js`: gives the demo timetable or the student's own file, and finds what changed
- `src/lib/loadFile.js`: reads a student's own file in the browser
- `src/data/demo.js`: the invented classes; `scripts/makeDemoPdf.mjs` makes `public/demo-timetable.pdf` from them
- There is no server code. A student's own file, courses and saved timetables stay in the browser.

## Run
Use Node 22 (see `.node-version`).
```bash
npm install
npm run dev
npm test
npm run build
```

`npm run parse -- "path/to/file.pdf"` prints what the PDF reader finds in a file.

## How to change the demo timetable
1. Change the classes in `src/data/demo.js`, and give it a new `DEMO_VERSION`.
2. Put the name and field of a new course in `src/data/courses.json`. The fields are `programming`, `systems` (systems and networks), `software` (software and web), `ai`, `databases`, `maths`, `english`, `business`, `social` and `other`.
3. Run `npm run make-demo`, `npm test` and `npm run build`.

## Limits
- **The PDF reader supports one timetable layout:** the "Summary timetable of classes" from aSc Timetables, with the days and times at the top and one row for each section. The demo PDF has this layout. Other PDFs will probably not work, and then the page shows an error.
- Courses of an own file that are not in `src/data/courses.json` still work, but they are grey and show only their short name.
- The semester comes from the section name (DU-3A = 3). The same short name in two semesters is one course, and the student chooses the semester.
- The app cannot see free seats and does not enrol students.
- A lab is always kept with the theory class of the same section.
- With many courses it stops after 20,000 plans and asks for filters.

## How AI was used
I built this project with help from two AI tools by Anthropic, Claude and Claude Code. They helped with the first version. Claude Code also did most of the work of turning it into ClashFree: it took out the data of my university, rewrote the tests and these documents, and took the screenshots.

The site itself uses no AI. Plans are found by normal code (a backtracking search) in your browser.

## Credits
React, Vite, Lucide icons (ISC), Plus Jakarta Sans and Inter fonts (SIL OFL). Licence: MIT, Rehan.

Contact: rehanix.builds@gmail.com
