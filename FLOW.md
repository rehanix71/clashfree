# How ClashFree works

The website is only static files. There is no server code. Everything a student chooses stays in the student's own browser.

## Main flow

```mermaid
flowchart TD
  A[Student opens the page] --> B{Is an own file stored<br>in this browser?}
  B -- Yes --> C[Use the own file]
  B -- No --> F[Use the default timetable:<br>the invented Demo University]
  C --> G[Take the choices of this timetable.<br>On the first visit: 5 example courses]
  F --> G
  G --> H[Change old choices to the new form]
  H --> I{Is a chosen course gone?}
  I -- Yes --> J[Take it out and tell its name]
  I -- No --> K[Show the planner]
  J --> K
  K --> L[Choose courses]
  L --> M{Is the course in<br>two or more semesters?}
  M -- Yes --> N[Ask for a semester, or Either one]
  M -- No --> O[Add the course]
  N --> O
  O --> P[Auto plans]
  O --> Q[Build myself]
  P --> R[Save the timetable]
  Q --> R
```

The default timetable is part of the website (`src/data/demo.js`), so nothing has to load. It has the label "Demo data" and the button "Download demo PDF". If it has a new version since the last visit, the page says so, and what changed.

## The parts of the page

| Width | Menu and courses | Classes of a time in "Build myself" |
|---|---|---|
| 1280 px or more | Navy sidebar at the left | Beside the week |
| 1000 to 1279 px | Navy sidebar at the left | In a window |
| 761 to 999 px | Navy area at the top | In a window |
| 760 px or less | Menu at the bottom: Plans, Courses, Build, Saved | In a panel from the bottom |

- The sidebar has the menu, the chosen courses, "Add course", "Use my own file" and the version. On a phone all of this except the menu is under "Courses".
- Each chosen course shows its section in the plan on the page, or in "Build myself".
- Filters and the plan number stay when the student opens another part. Another timetable starts without filters.

## Auto plans

```mermaid
flowchart TD
  A[Chosen courses and filters] --> B[For each course, find the sections<br>of the chosen semester]
  B --> C[Leave out sections that break a filter,<br>use a chosen free day,<br>or clash with themselves]
  C --> D{Does every course<br>have a section?}
  D -- No --> E[Say which course does not fit,<br>and which free days were chosen]
  E --> R[Clear free days, change a filter<br>or remove a course]
  R --> A
  D -- Yes --> F[Start with the course that<br>has the fewest sections]
  F --> G[Add one section of the next course]
  G --> H{Does it clash?}
  H -- Yes --> I[Try the next section]
  I --> G
  H -- No --> J{Is every course placed?}
  J -- No --> G
  J -- Yes --> K[Keep this plan]
  K --> L{All tried, or 20,000 plans?}
  L -- No --> I
  L -- Yes --> M[Sort: fewer gaps, more free days<br>or finish early]
  M --> N[Show the first plan, with its number]
  N --> O[Previous or Next shows another plan]
```

- **Free days:** the student can choose any number of days. Every plan has all of them free. None chosen means any day.
- Only the first plan is called "Your best plan". Below the timetable are its days on campus, free slots and times.

If no plan is found, the page says that the courses always clash. A section always includes its lab.

## Swap a section, or mark it as full

```mermaid
flowchart TD
  A[Click a class in a plan] --> B[Show the other sections of the<br>course, in the chosen semester]
  B --> C{What about this section?}
  C -- Fits --> D[Swap]
  C -- Clashes with another course --> E[Clash, with the reason]
  C -- Marked as full --> F[Undo]
  D --> G{Is the new plan in the list?}
  G -- Yes --> H[Show that plan and its number]
  G -- No, a filter leaves it out --> I[Show it as Your change to plan N]
  I -- Previous --> J[Back to plan N]
  B --> K[This section is full, find another]
  K --> L[Store the mark in this browser]
  L --> M{Does another section fit with<br>all other sections unchanged?}
  M -- Yes --> P[Show the best one<br>by Best first]
  M -- No --> Q{Is there any plan<br>without the section?}
  Q -- Yes --> R[Show the plan that changes the fewest<br>other sections, and say which ones]
  Q -- No --> T[Say that no plan is left,<br>with Undo]
  P --> N[List the mark below the plan with Undo]
  R --> N
  F --> O[Take the mark away and bring back<br>the exact plan from before]
  N -- Undo --> O
  T -- Undo --> O
```

The new plan always keeps to the filters. The plan from before is stored with the mark, so Undo also works after a refresh. If that plan no longer fits, because the courses changed or another of its sections is marked as full, the plan on the page stays.

The marks stay for a new version of the same semester, such as Fall 2026. When the semester changes, they are cleared and the page says so. The semester of an own file comes from the heading of its PDF. If it is not clear there, the marks stay.

The mark is only the student's own note. It is not live seat data. "Build myself" and "Saved" show the mark too, but do not block the section.

## Compare and share image

- **Compare** shows two saved timetables: days on campus, free slots, and the start and end of each day. One with a clash or a removed section cannot be compared. On a phone it opens from "Saved".
- **Share image** draws the plan on a canvas in the browser, always in light colours, with the site address and the version. On a phone or tablet it opens the share menu. If there is none, the PNG is downloaded.

## Build myself

```mermaid
flowchart TD
  A[Click a time in the week] --> B[List the sections at that time]
  B --> C{What can be done?}
  C -- Already added --> D[Remove]
  C -- Same course, other section --> E[Switch]
  C -- Clashes with another course --> F[Blocked, with the reason]
  C -- Free --> G[Add]
  D --> H[Store the sections and<br>their day, time and room]
  E --> H
  G --> H
  H --> I[The timetable changes later]
  I --> J{Did a class move?}
  J -- Yes --> K[Mark it: Moved, New room or New class]
  K --> L[Accept changes stores the new places]
  J -- No --> M[No mark]
```

Below 1280 px the sections open in a window, and on a phone in a panel from the bottom of the screen. It closes with the X, Escape, a tap outside, or after Add. The page stays at the same place, because a lab is as high as the two times it uses.

For a chosen course, only sections of the chosen semester are listed.

## The week on a phone (760 px or less)

```mermaid
flowchart TD
  A[Week gets the classes] --> B{760 px or less?}
  B -- No --> C[Show the grid]
  B -- Yes --> V{Day or Week?}
  V -- Day, the default --> D[Show one day: the first with a class]
  V -- Week --> W[Show Monday to Saturday<br>in one small grid]
  W --> X[Tap a class or an empty time:<br>the same panel as in Day]
  D --> E{Auto plans or<br>Build myself?}
  E -- Auto plans --> F[Classes with start and end,<br>and one line for each gap]
  E -- Build myself --> G[One row for each time.<br>A lab is one high row]
  F --> H[Tap a day button:<br>that day is shown]
  G --> H
```

The switch "Day | Week" is above the day buttons, in "Plans" and in "Build myself". Both use the same choice, and it is stored in the browser.

**Week** fits the width of the screen. Each class has its short name and section, without the room. Long names go to a new line. A free day is shaded and says "Free". In "Build myself" the free days are marked after the first class is added.

**Day:** the day buttons stay at the top of the screen. Each has the number of classes, or "Free". The chosen day stays when the plan changes. Printing shows every day.

## Own file

```mermaid
flowchart TD
  A[Use my own file] --> B{PDF or JSON?}
  B -- PDF --> C[Read the PDF inside the browser]
  B -- JSON --> D[Read the JSON]
  C --> E{Does it have the<br>expected layout?}
  D --> E
  E -- No --> F[Show an error. Nothing changes]
  E -- Yes --> G[Store the file in this browser]
  G --> H{Are there choices<br>for an own file?}
  H -- Yes --> I[Use them]
  H -- No --> J[Start with a copy of the default choices,<br>without courses that the file does not have]
  I --> K[Show the own file]
  J --> K
  K --> L[Back to the demo timetable]
  L --> M[Forget the file, bring back<br>the default choices]
```

The own file has its own courses, "Build myself" choices, sections marked as full and saved timetables. They never change those of the default timetable.

## The demo PDF

`npm run make-demo` makes `public/demo-timetable.pdf` from `src/data/demo.js`, in the layout that the PDF reader knows. The reader needs a third line in each class, so the PDF has the word "Staff" there. It has no names. A test fails if the PDF is older than `src/data/demo.js`.

The 12 invented courses are also in `src/data/courses.json`, because all names and fields are there.

## Saved timetables

```mermaid
flowchart TD
  A[Save this plan, or Save timetable] --> B{Same sections<br>already saved?}
  B -- Yes --> C[Say so]
  B -- No --> D[Store the sections and<br>their day, time and room]
  D --> E[Open Saved]
  E --> F[Compare with the timetable on the page]
  E --> L[With two or more:<br>Compare two timetables]
  F --> G{Problem?}
  G -- Section gone, clash, or<br>same course twice --> H[Say why. Open is blocked]
  G -- Class moved --> I[Show old and new place]
  I --> J[Accept changes]
  G -- None --> K[Open in Build myself]
  I --> K
  J --> K
```

When a timetable is opened, its courses that are not in "Your courses" are added. If it uses another semester than the one chosen, the choice changes to match it.

## Colours

- All page colours are variables at the top of `src/styles.css`, for light and dark mode. The class `navy` is for navy areas with white text.
- Each field has three light shades, the same in both modes. In a plan, the first course of a field gets the base shade, the second the stronger one and the third a pale one with a border. The fourth to sixth get the same shades with a grey edge.

## Files

| File | What it does | Main functions |
|---|---|---|
| `index.html` | The page, its title, and the first light or dark colour | - |
| `src/main.jsx` | Starts the app and loads the fonts | - |
| `src/App.jsx` | Holds everything the student chose and connects the parts | `App`, `show`, `start`, `upload`, `backToDefault`, `toggleCourse`, `chooseSemester`, `save`, `openIn`, `markFull`, `undoFull`, `share` |
| `src/components/AutoPlans.jsx` | Filters, Previous and Next, and the plan on the page | `AutoPlans` |
| `src/components/SwapPanel.jsx` | The other sections of a clicked class: Swap, Clash or Undo | `SwapPanel` |
| `src/components/FullList.jsx` | The sections marked as full | `FullList` |
| `src/components/Compare.jsx` | Two saved timetables side by side | `Compare` |
| `src/components/ShareButton.jsx` | The button "Share image" | `ShareButton` |
| `src/components/BuildMyself.jsx` | Sections at a chosen time: add, switch or remove | `BuildMyself` |
| `src/components/Week.jsx` | The week as a grid. On a phone it shows `PhoneWeek` | `Week` |
| `src/components/PhoneWeek.jsx` | The switch "Day \| Week" on a phone, and one day at a time with the day buttons | `PhoneWeek` |
| `src/components/PhoneGrid.jsx` | The whole week on a phone as a small grid | `PhoneGrid` |
| `src/components/CourseDialog.jsx` | Course search and list | `CourseDialog` |
| `src/components/SemesterDialog.jsx` | Asks which semester's sections to use | `SemesterDialog` |
| `src/components/SavedDialog.jsx` | Saved timetables and their problems | `SavedDialog` |
| `src/components/Moved.jsx` | Old and new places of changed classes | `Moved` |
| `src/components/Dialog.jsx` | The window used by all dialogs, and the panel in "Build myself" on a phone | `Dialog` |
| `src/components/Sidebar.jsx` | Name, light or dark button, and the menu | `Sidebar` |
| `src/components/MyCourses.jsx` | The chosen courses with their sections | `MyCourses` |
| `src/components/Source.jsx` | "Use my own file", the version, and links to the text parts | `Source` |
| `src/components/Notice.jsx`, `Info.jsx` | "Not official" notice, and the text parts of the page | `Notice`, `Info` |
| `src/data/courses.json` | Full name and field of each course | - |
| `src/data/demo.js` | The default timetable: the invented classes of Demo University | - |
| `src/lib/courseInfo.js` | Reads `courses.json`; fields, colours, semesters and search | `fullName`, `fieldOf`, `colourOf`, `matchesSearch`, `semesterOf`, `readChoice`, `choiceFor` |
| `src/lib/courseRules.js` | Rules for course names, and for classes in a lab room that are not labs | `baseCourse`, `settleLabs` |
| `src/lib/timetable.js` | Sections, clashes, plans and moved classes | `buildTimetable`, `findPlans`, `planTitle`, `planFacts`, `planWithout`, `planBefore`, `describeDays`, `offerStatus`, `otherSections`, `coursesFor`, `checkSaved`, `movedClasses` |
| `src/lib/week.js` | The rows of one day on a phone: classes, labs, gaps and empty times | `dayRows` |
| `src/lib/usePhone.js` | Tells if the page is 760 px wide or less, or less than 1280 px | `usePhone`, `useNarrow` |
| `src/lib/shareImage.js` | Draws a plan as a PNG, and shares or downloads it | `drawPlan`, `makeImage`, `shareFile` |
| `src/lib/usePlans.js` | The filters, the plans that fit, the plan on the page and a swapped plan | `usePlans` |
| `src/lib/source.js` | Default or own timetable, stored choices, and what changed | `loadFirst`, `loadDefault`, `picksFor`, `upgradeChoices`, `dropRemoved`, `keepFull`, `describeChecks` |
| `src/lib/term.js` | Finds the semester, such as "Fall 2026", in the heading of a PDF | `findTerm`, `readTerm` |
| `src/lib/loadFile.js` | Reads a student's PDF or JSON file | `loadFile` |
| `src/lib/parseTimetable.js` | Reads the timetable PDF | `parseTimetable` |
| `src/lib/checkEntries.js` | Checks that a timetable has the expected layout | `checkEntries` |
| `src/lib/storage.js` | Reads and writes localStorage | `read`, `write`, `remove` |
| `src/styles.css` | All colours and styles | - |
| `scripts/makeDemoPdf.mjs` | Makes `public/demo-timetable.pdf` from `src/data/demo.js` | `makeDemoPdf` |
| `scripts/parse.mjs` | Prints what the reader finds in a PDF, for checking | - |
| `src/lib/sampleData.js` | Made-up classes, only for the tests | - |

## What is stored in localStorage

Every key starts with `clashfree:`.

| Key | What it holds |
|---|---|
| `my-courses` | Courses for the default timetable: `UX (Sem 3)` for one semester, or `UX` when no semester is set |
| `my-build` | Sections in "Build myself" for the default timetable, such as `UX\|DU-3A` |
| `my-build-classes` | Day, time and room of those classes when they were added |
| `my-full` | Sections the student marked as full for the default timetable, such as `UX\|DU-3A` |
| `my-full-before` | For each of these sections, the plan that was on the page before the mark |
| `my-full-term` | The semester of these marks. The demo has none, so it is `null` |
| `own-courses`, `own-build`, `own-build-classes`, `own-full`, `own-full-before`, `own-full-term` | The same six things for the student's own file. Here the semester can be known, such as `Fall 2026` |
| `own-file` | The timetable from the student's own file. It can include teacher names, but it never leaves the browser |
| `my-saved`, `own-saved` | Saved timetables of the default timetable and of the own file: number, sections, and the place of each class |
| `seen` | Version of the last default timetable this browser showed |
| `notice-closed` | Version of the default timetable for which the notice was closed |
| `phone-view` | `day` or `week`: how a phone shows the timetable |
| `theme` | `light` or `dark` |
