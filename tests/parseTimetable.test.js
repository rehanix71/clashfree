import { readFileSync } from 'node:fs';
import { beforeAll, describe, expect, it } from 'vitest';
import { makeDemoPdf } from '../scripts/makeDemoPdf.mjs';
import { DEMO_ENTRIES } from '../src/data/demo.js';
import { checkEntries } from '../src/lib/checkEntries.js';
import { settleLabs } from '../src/lib/courseInfo.js';
import { loadFile } from '../src/lib/loadFile.js';
import { joinLines, parseTimetable } from '../src/lib/parseTimetable.js';
import { findTerm } from '../src/lib/term.js';

const id = (x) => [x.page, x.section, x.day, x.startSlot].join('|');

describe('joinLines', () => {
  const line = (text, width) => ({ text, x1: 0, x2: width });

  it('joins a word that was cut at the end of a full line', () => {
    expect(joinLines([line('Net Bas', 16), line('ics', 5)], 19)).toBe('Net Basics');
  });
  it('keeps a space when the line had room left', () => {
    expect(joinLines([line('Data', 10), line('Stores', 8)], 19)).toBe('Data Stores');
    expect(joinLines([line('Short', 10), line('word', 8)], 19)).toBe('Short word');
  });
  it('returns null when the break is not clear', () => {
    expect(joinLines([line('Abcdef', 14), line('gh', 4)], 19)).toBeNull();
    expect(joinLines([line('ABCDEF', 17), line('GH', 4)], 19)).toBeNull();
  });
});

describe('the demo PDF', () => {
  let result;
  beforeAll(async () => {
    result = await parseTimetable(readFileSync(new URL('../public/demo-timetable.pdf', import.meta.url)));
  });

  it('has 88 single and 22 merged entries', () => {
    const slots = result.entries.map((e) => e.endSlot - e.startSlot + 1);
    expect(slots.filter((n) => n === 1)).toHaveLength(88);
    expect(slots.filter((n) => n === 2)).toHaveLength(22);
  });

  it.each([
    ['DU-1A', 'Monday', 1, 1, '8:30', '9:45', 'Net Basics', 'DH-101', false],
    ['DU-1A', 'Saturday', 4, 5, '13:30', '16:15', 'Coding 1 (Lab)', 'DH-LAB-1', true],
    ['DU-3A', 'Friday', 1, 1, '8:30', '9:45', 'UX', 'DH-102', false],
    ['DU-3D', 'Monday', 1, 2, '8:30', '11:15', 'Coding 2 (Lab)', 'DH-LAB-2', true],
    ['DU-5C', 'Thursday', 1, 1, '8:30', '9:45', 'Vision', 'DH-104', false],
  ])('%s %s slot %i', (section, day, startSlot, endSlot, start, end, course, room, isLab) => {
    const found = result.entries.filter((e) => e.section === section && e.day === day && e.startSlot === startSlot);
    expect(found).toHaveLength(1);
    expect(found[0]).toMatchObject({ page: 1, endSlot, start, end, course, room, isLab, teacher: 'Staff', rawLines: [room, course, 'Staff'] });
  });
});

describe('a PDF with something unclear', () => {
  it('gives a warning for a class in a lab room without a lab mark, except for a course in NOT_LABS', async () => {
    const inLab = (e) => ['Tech Talk', 'UX'].includes(e.course);
    const result = await parseTimetable(makeDemoPdf(DEMO_ENTRIES.map((e) => (inLab(e) ? { ...e, room: 'DH-LAB-9' } : e)), '2.1'));
    expect(result.version).toBe('2.1');
    const unclear = result.entries.filter((e) => Object.values(e).includes(null));
    expect(unclear).toHaveLength(DEMO_ENTRIES.filter(inLab).length);
    const warned = new Set(result.warnings.map(id));
    expect(unclear.filter((e) => !warned.has(id(e)))).toEqual([]);

    const settled = settleLabs(result);
    expect([...new Set(settled.entries.filter((e) => e.isLab === null).map((e) => e.course))]).toEqual(['UX']);
    expect(settled.entries.filter((e) => e.course === 'Tech Talk').every((e) => e.isLab === false)).toBe(true);
    expect(settled.warnings).toHaveLength(DEMO_ENTRIES.filter((e) => e.course === 'UX').length);
  });
});

describe('a file that is not a timetable', () => {
  it('is refused when it is damaged', async () => {
    await expect(parseTimetable(new TextEncoder().encode('not a pdf'))).rejects.toThrow();
    await expect(loadFile(new File(['{'], 'a.json'))).rejects.toThrow('This JSON file is damaged.');
    await expect(loadFile(new File(['x'], 'a.txt'))).rejects.toThrow('Please choose the timetable PDF.');
  });
  it('is refused when it has no classes, or another layout', async () => {
    const empty = '%PDF-1.4\n1 0 obj<</Type/Catalog/Pages 2 0 R>>endobj\n2 0 obj<</Type/Pages/Kids[3 0 R]/Count 1>>endobj\n3 0 obj<</Type/Page/Parent 2 0 R/MediaBox[0 0 99 99]>>endobj\ntrailer<</Root 1 0 R>>';
    const result = await parseTimetable(new TextEncoder().encode(empty));
    expect(() => checkEntries(result)).toThrow('No classes were found');
    await expect(loadFile(new File(['{"entries":[{"section":"DU-3A"}]}'], 'a.json'))).rejects.toThrow('does not have the timetable layout');
  });
});

describe('the semester in the heading', () => {
  it('is read only when it is clear', () => {
    expect(findTerm('Department - FALL 2026 V 1.6')).toBe('Fall 2026');
    expect(findTerm('Department V 1.6')).toBeNull();
    expect(findTerm('Fall 2026 and Spring 2027')).toBeNull();
  });
});
