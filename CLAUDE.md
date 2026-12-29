# ClashFree

A static website (React and Vite) that makes class timetables with no clashes. A public hackathon project with demo data only.

Read `FLOW.md` for how the code works and `PROGRESS.md` for what is done and left.

## Commands (Node 22)

```bash
npm install
npm run dev
npm test
npm run build
npm run make-demo
npm run parse -- "path/to/file.pdf"
```

## Do not touch

- `src/lib/parseTimetable.js`. Put corrections in `src/lib/courseRules.js` instead.
- `public/demo-timetable.pdf` by hand. Only `npm run make-demo` makes it, from `src/data/demo.js`.
- `dist/` by hand. Only `npm run build` makes it.
- The design, unless asked.

## Rules

- Work only inside this folder. Do not run git unless asked.
- Never add data of a real university: no names, courses, sections, rooms, teachers or PDFs. Also not in tests, comments and documents. Everything is invented.
- The page must always say that the default timetable is demo data.
- The author's name is only "Rehan". Do not put private details in the project.
- Course names and fields are only in `src/data/courses.json`, A to Z, one course on each line. They are the courses of `src/data/demo.js`.
- The same short name is one course, even in two semesters. A plan has it only once.
- A lab stays with the class of its own section.
- The default timetable and an own file have separate choices and saved timetables. One must never change the other.
- Stored choices from older versions, or damaged ones, must not break the page.
- Static files only: no server code, and no requests to other sites.
- Write text for students in simple English.
- After a change: run `npm test` and `npm run build`, check in Chrome at 390 px and 1366 px, and update `PROGRESS.md` (and `FLOW.md` if the flow changed).
