// Shows what the PDF reader finds in a timetable PDF, to check a new file.
// Usage: npm run parse [-- path/to/file.pdf [path/to/result.json]]
// Without a path it reads the demo PDF. The result is saved only when a second path is given.
// It can have teacher names, so do not put it in the project.
import { readFile, writeFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { parseTimetable } from '../src/lib/parseTimetable.js';

const input = process.argv[2] ?? fileURLToPath(new URL('../public/demo-timetable.pdf', import.meta.url));
const output = process.argv[3];

const result = await parseTimetable(await readFile(input));

const { version, entries, warnings } = result;
const count = (test) => entries.filter(test).length;
console.log(`Version:   ${version}`);
console.log(`Sections:  ${new Set(entries.map((e) => e.section)).size}`);
console.log(`Entries:   ${entries.length}`);
console.log(`  single:  ${count((e) => e.startSlot === e.endSlot)}`);
console.log(`  merged:  ${count((e) => e.startSlot !== e.endSlot)}`);
console.log(`  labs:    ${count((e) => e.isLab === true)}`);
console.log(`  unclear: ${count((e) => e.isLab === null)} (isLab not known)`);
console.log(`Warnings:  ${warnings.length}`);
const kinds = Map.groupBy(warnings, (w) => w.message);
for (const [message, list] of kinds) console.log(`  ${list.length} x ${message}`);
if (output) {
  await writeFile(output, `${JSON.stringify(result, null, 2)}\n`);
  console.log(`Saved to ${output}`);
}
