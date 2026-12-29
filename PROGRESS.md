# Progress

Last updated: 2026-12-29

## Done

- **ClashFree:** started on 22 December 2026 as a planner for my own university. This is the public hackathon version: new name, only invented data, and its own stored choices (`clashfree:`).
- **Default timetable:** "Demo University", version 1.0: 12 invented courses, 11 sections, 110 classes and 22 labs. 5 courses are already chosen. They have 138 plans without a clash. The page always has the label "Demo data" and the button "Download demo PDF".
- **Courses:** one row for each course, with search by short or full name. A course in two semesters asks which semester's sections to use.
- **Auto plans** and **Build myself:** clashes are blocked, and labs stay with their section. Filters: no first class, and any number of free days.
- **Swap** a section, or mark it as **full**. Undo brings back the exact plan from before.
- **Saved timetables** and **Compare:** removed sections, clashes and moved classes are marked.
- **Share image:** a PNG of the plan with the site address. It never has teacher names.
- **Own file:** a PDF or JSON file, read in the browser. Its courses, "Build myself" choices, full marks and saved timetables are separate from those of the demo. The first own file starts with the chosen demo courses that it has.
- **Phone:** one day at a time, or the full week in one grid, with a menu at the bottom. Light and dark mode.
- **README:** six new screenshots in `docs/images/`.
- **Online:** https://clashfree-7zu.pages.dev, on Cloudflare Pages. Static files only. Node 22 is set in `.node-version` and `package.json`.
- **Last check (2026-12-29):** `npm test` 136 of 136 passed, and `npm run build` passed. Checked in Chrome at 1366 and 390 px: no sideways scroll, no errors and no requests to other sites. Also checked there: the demo PDF as an own file, and back to the demo without a change to the demo choices. The address `clashfree-7zu.pages.dev` fits in the share image.

## Left

- "Build myself" on a phone: the Week view and its panel do not show the room of a class. Only the Day view does.
- Not made yet, so there is no button for it: add to calendar.
- Try "Share image" on a real phone.

## Limits

- The PDF reader supports one timetable layout. Another layout may not work.
- Courses of an own file that are not in `src/data/courses.json` are grey and have no full name.
- Rehan tested the site on a real phone. The other checks used only Chrome on a computer, with phone screen sizes.
- The app cannot see free seats and does not enrol students.
- The semester comes from the section name (DU-3A = 3).
- Auto plans stops after 20,000 plans and asks for filters.
- Choices stay in one browser. They do not move to another phone or laptop.
- The part that reads PDFs is large (about 3 MB before compression). It loads only when a student chooses a PDF.
