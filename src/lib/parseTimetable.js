// Reads an aSc Timetables "Summary timetable of classes" PDF.
// Works in Node and in the browser: it uses no Node-only modules.
//
// How it works: the table borders are drawn as lines, so the grid is built
// from those lines, and each piece of text goes into the cell that holds its
// centre. A missing border between two slots means a merged cell.
import * as pdfjs from 'pdfjs-dist/legacy/build/pdf.mjs';
// Loading the worker here lets pdf.js run without a separate worker file,
// so the browser build needs no extra setup.
import 'pdfjs-dist/legacy/build/pdf.worker.mjs';

const { OPS, Util } = pdfjs;

// Path codes used inside pdf.js "constructPath" data (not exported by pdf.js),
// with the number of coordinates that follow each one.
const MOVE = 0;
const LINE = 1;
const PATH_ARGS = [2, 2, 6, 4, 0];

const STROKE_OPS = new Set([
  OPS.stroke, OPS.closeStroke, OPS.fillStroke,
  OPS.eoFillStroke, OPS.closeFillStroke, OPS.closeEOFillStroke,
]);

const TOLERANCE = 1; // points
const OVERFLOW = 2; // how far text may pass its cell border, in points

const TIME = /^\d{1,2}:\d{2}$/;
const ROOM = /^[A-Z][A-Z0-9]*(?:-[A-Z0-9&()]+)+$/;
const LAB_MARK = /\(\s*lab\s*\)/i;
const LAB_ROOM = /(^|-)LAB(-|$)/;

// How full a line must be (0 to 1) to say the next letters did not fit.
const FULL_LINE = 0.87;
const LOOSE_LINE = 0.8;

/**
 * @param {ArrayBuffer | Uint8Array} bytes
 * @returns {Promise<{version: string|null, entries: object[], warnings: object[]}>}
 */
export async function parseTimetable(bytes) {
  // pdf.js may take over the buffer, so give it a copy.
  const data = new Uint8Array(bytes).slice();
  const task = pdfjs.getDocument({ data });
  const entries = [];
  const warnings = [];
  let version = null;

  try {
    const pdf = await task.promise;
    for (let number = 1; number <= pdf.numPages; number++) {
      const page = await pdf.getPage(number);
      const result = parsePage(await readPage(page), number);
      entries.push(...result.entries);
      warnings.push(...result.warnings);
      version ??= result.version;
    }
  } finally {
    await task.destroy();
  }

  if (!version) warnings.push(warning(null, null, 'Version not found in the page heading'));
  checkSpacing(entries, warnings);
  return { version, entries, warnings };
}

function warning(page, section, message, extra = {}) {
  return { page, section, message, ...extra };
}

// ---------- Reading the page ----------

/** Returns text and border lines in points, with y going down the page. */
async function readPage(page) {
  const view = page.getViewport({ scale: 1 }).transform;
  const [content, operators] = await Promise.all([page.getTextContent(), page.getOperatorList()]);

  const texts = [];
  for (const item of content.items) {
    if (!item.str?.trim()) continue;
    const m = Util.transform(view, item.transform);
    const size = Math.hypot(m[2], m[3]);
    texts.push({ text: item.str.trim(), x1: m[4], x2: m[4] + item.width, y: m[5] - size * 0.35, size });
  }
  return { texts, ...readLines(operators, view) };
}

function readLines({ fnArray, argsArray }, view) {
  const vertical = [];
  const horizontal = [];
  const stack = [];
  let matrix = view;

  const addLine = (from, to) => {
    const [ax, ay] = apply(matrix, from);
    const [bx, by] = apply(matrix, to);
    if (Math.abs(ax - bx) < 0.1) {
      vertical.push({ at: ax, from: Math.min(ay, by), to: Math.max(ay, by) });
    } else if (Math.abs(ay - by) < 0.1) {
      horizontal.push({ at: ay, from: Math.min(ax, bx), to: Math.max(ax, bx) });
    }
  };

  fnArray.forEach((fn, i) => {
    const args = argsArray[i];
    if (fn === OPS.save) stack.push(matrix);
    else if (fn === OPS.restore) matrix = stack.pop() ?? view;
    else if (fn === OPS.transform) matrix = Util.transform(matrix, args);
    else if (fn === OPS.constructPath && STROKE_OPS.has(args[0])) {
      for (const path of args[1]) {
        if (path) walkPath(path, addLine);
      }
    }
  });
  return { vertical, horizontal };
}

function walkPath(path, addLine) {
  let point = null;
  let start = null;
  for (let i = 0; i < path.length;) {
    const code = path[i++];
    const count = PATH_ARGS[code];
    if (count === undefined) return;
    if (count === 0) {
      if (point && start) addLine(point, start);
      point = start;
      continue;
    }
    const next = [path[i + count - 2], path[i + count - 1]];
    if (code === MOVE) start = next;
    else if (code === LINE && point) addLine(point, next);
    point = next;
    i += count;
  }
}

function apply(m, [x, y]) {
  return [m[0] * x + m[2] * y + m[4], m[1] * x + m[3] * y + m[5]];
}

// ---------- Grid ----------

/** Sorted positions, with near-equal values joined. */
function positions(lines) {
  const result = [];
  for (const at of lines.map((line) => line.at).sort((a, b) => a - b)) {
    if (!result.length || at - result.at(-1) > TOLERANCE) result.push(at);
  }
  return result;
}

const crossing = (lines, at) => lines.filter((line) => line.from < at && line.to > at);
const middle = (item) => (item.x1 + item.x2) / 2;
const inside = (value, low, high) => value >= low && value < high;

/** Turns [a, b, c] into [{low: a, high: b}, {low: b, high: c}]. */
const bands = (edges) => edges.slice(1).map((high, i) => ({ low: edges[i], high }));

/** Reads days, slot numbers and times from the table header. */
function readHeader({ texts, vertical, horizontal }) {
  const rows = bands(positions(horizontal));
  const slotRowIndex = rows.findIndex((row) =>
    texts.filter((t) => TIME.test(t.text) && inside(t.y, row.low, row.high)).length >= 2);
  if (slotRowIndex < 1) return { problem: 'No table header with times found' };

  const slotRow = rows[slotRowIndex];
  const dayRow = rows[slotRowIndex - 1];
  const columnsOf = (row) => bands(positions(crossing(vertical, (row.low + row.high) / 2)))
    .map((column) => ({
      ...column,
      lines: toLines(texts.filter((t) =>
        inside(t.y, row.low, row.high) && inside(middle(t), column.low, column.high))),
    }));

  const days = columnsOf(dayRow).filter((column) => column.lines.length);
  const slots = columnsOf(slotRow).filter((column) => column.lines.length);
  if (!days.length || !slots.length) return { problem: 'Table header has no days or slots' };

  for (const slot of slots) {
    const words = slot.lines.map((line) => line.text);
    const times = words.filter((word) => TIME.test(word));
    const numbers = words.filter((word) => /^\d+$/.test(word));
    const centre = (slot.low + slot.high) / 2;
    const day = days.find((d) => inside(centre, d.low, d.high));
    if (words.length !== 3 || times.length !== 2 || numbers.length !== 1 || !day) {
      return { problem: `Header slot is unclear: "${words.join(' / ')}"` };
    }
    slot.day = day.lines.map((line) => line.text).join(' ');
    slot.number = Number(numbers[0]);
    [slot.start, slot.end] = times;
  }
  return { slots, top: dayRow.low, bodyRows: rows.slice(slotRowIndex + 1) };
}

/** Groups text on the same height into lines, from top to bottom. */
function toLines(texts) {
  const groups = [];
  for (const item of [...texts].sort((a, b) => a.y - b.y)) {
    const group = groups.at(-1);
    if (group && Math.abs(group[0].y - item.y) < TOLERANCE) group.push(item);
    else groups.push([item]);
  }
  return groups.map((group) => {
    group.sort((a, b) => a.x1 - b.x1);
    let text = group[0].text;
    for (let i = 1; i < group.length; i++) {
      const gap = group[i].x1 - group[i - 1].x2;
      text += (gap > group[i].size * 0.15 ? ' ' : '') + group[i].text;
    }
    return {
      text,
      x1: group[0].x1,
      x2: Math.max(...group.map((t) => t.x2)),
      y: group[0].y,
      size: Math.max(...group.map((t) => t.size)),
    };
  });
}

function parsePage(page, number) {
  const entries = [];
  const warnings = [];
  const header = readHeader(page);
  if (header.problem) {
    return { version: null, entries, warnings: [warning(number, null, header.problem)] };
  }

  const { slots, top, bodyRows } = header;
  const heading = toLines(page.texts.filter((t) => t.y < top)).map((line) => line.text).join('\n');
  const version = heading.match(/\bV(?:ersion|er)?\.?\s*(\d+(?:\.\d+)*)\b/i)?.[1] ?? null;

  const left = slots[0].low;
  const right = slots.at(-1).high;

  for (const row of bodyRows) {
    const rowTexts = page.texts.filter((t) => inside(t.y, row.low, row.high));
    const section = toLines(rowTexts.filter((t) => middle(t) < left)).map((l) => l.text).join(' ') || null;
    const warn = (message, extra) => warnings.push(warning(number, section, message, extra));
    if (!section) warn('Row has no section name');

    const borders = crossing(page.vertical, (row.low + row.high) / 2);
    const hasBorder = (x) => borders.some((line) => Math.abs(line.at - x) < TOLERANCE);

    const outside = rowTexts.filter((t) => middle(t) >= right);
    if (outside.length) warn('Text outside the table', { rawLines: outside.map((t) => t.text) });

    for (let first = 0, last; first < slots.length; first = last + 1) {
      last = first;
      while (last + 1 < slots.length && !hasBorder(slots[last].high)) last++;

      const from = slots[first];
      const to = slots[last];
      const lines = toLines(rowTexts.filter((t) => inside(middle(t), from.low, to.high)));
      const rawLines = lines.map((line) => line.text);
      const place = { day: from.day, startSlot: from.number, endSlot: to.number, rawLines };

      if (!lines.length) {
        if (last > first) warn('Merged cell is empty', place);
        continue;
      }
      if (from.day !== to.day) {
        warn(`Cell crosses from ${from.day} to ${to.day}, so no entry was made`, place);
        continue;
      }
      // Check the middle of each slot: borders are drawn slot by slot, so the
      // middle of a merged cell is where two border lines meet.
      const closed = slots.slice(first, last + 1).every((slot) =>
        [row.low, row.high].every((y) => crossing(page.horizontal, (slot.low + slot.high) / 2)
          .some((line) => Math.abs(line.at - y) < TOLERANCE)));
      if (!closed) warn('Cell has no top or bottom border, so it may be merged with another row', place);
      if (lines.some((line) => line.x1 < from.low - OVERFLOW || line.x2 > to.high + OVERFLOW)) {
        warn('Text passes the cell border', place);
      }

      const cell = readCell(lines, to.high - from.low);
      for (const problem of cell.problems) warn(problem, place);
      entries.push({
        section,
        day: from.day,
        startSlot: from.number,
        endSlot: to.number,
        start: from.start,
        end: to.end,
        course: cell.course,
        teacher: cell.teacher,
        room: cell.room,
        isLab: cell.isLab,
        rawLines,
        page: number,
      });
    }
  }
  return { version, entries, warnings };
}

// ---------- One cell ----------

/**
 * The course is in the middle in the largest font. The room and the teacher
 * are above and below it; which is which depends on the text, not the place.
 * Any value that is not clear is null, with a problem message.
 */
function readCell(lines, width) {
  const cell = { course: null, teacher: null, room: null, isLab: null, problems: [] };
  const largest = Math.max(...lines.map((line) => line.size));
  const isCourse = lines.map((line) => largest - line.size < 0.1);
  const first = isCourse.indexOf(true);
  const last = isCourse.lastIndexOf(true);

  if (first < 1 || last === lines.length - 1 || isCourse.slice(first, last + 1).includes(false)) {
    cell.problems.push('Cannot tell course, teacher and room apart');
    return cell;
  }

  const join = (name, part) => {
    const text = joinLines(part, width);
    if (text === null) cell.problems.push(`Line break in the ${name} is unclear`);
    return text;
  };

  cell.course = join('course', lines.slice(first, last + 1));
  const above = lines.slice(0, first);
  const below = lines.slice(last + 1);
  const isRoom = (part) => part.length === 1 && ROOM.test(part[0].text);

  if (isRoom(above) === isRoom(below)) {
    cell.problems.push('Cannot tell teacher and room apart');
  } else {
    const [room, teacher] = isRoom(above) ? [above, below] : [below, above];
    cell.room = room[0].text;
    cell.teacher = join('teacher', teacher);
  }

  if (cell.course !== null && LAB_MARK.test(cell.course)) cell.isLab = true;
  else if (cell.course !== null && cell.room !== null) {
    if (LAB_ROOM.test(cell.room)) {
      cell.problems.push('In a lab room but not marked as a lab, so isLab is unclear');
    } else cell.isLab = false;
  }
  return cell;
}

/**
 * Joins the lines of one value. A long word is cut only when its line is
 * full, so a line with free space was broken at a space.
 * Returns null when it is not clear if there was a space.
 * @param {{text: string, x1: number, x2: number}[]} lines
 * @param {number} width cell width
 */
export function joinLines(lines, width) {
  let result = lines[0].text;
  for (let i = 1; i < lines.length; i++) {
    const before = lines[i - 1];
    const after = lines[i];
    const nextLetter = (after.x2 - after.x1) / after.text.length;
    const fill = (before.x2 - before.x1 + nextLetter) / width;

    let space;
    if (fill <= LOOSE_LINE) space = true;
    else if (/^\p{Ll}/u.test(after.text) && /\p{L}$/u.test(before.text)) {
      space = fill >= FULL_LINE ? false : null;
    } else if (/[\p{Ll}.]$/u.test(before.text) && /^\p{Lu}/u.test(after.text)) space = true;
    else space = null;

    if (space === null) return null;
    result += (space ? ' ' : '') + after.text;
  }
  return result;
}

/** Warns when a value is the same as another one except for its spaces. */
function checkSpacing(entries, warnings) {
  for (const field of ['course', 'teacher']) {
    const forms = new Map();
    for (const entry of entries) {
      if (entry[field] === null) continue;
      const key = entry[field].replace(/\s+/g, '');
      if (!forms.has(key)) forms.set(key, new Set());
      forms.get(key).add(entry[field]);
    }
    for (const entry of entries) {
      if (entry[field] === null || forms.get(entry[field].replace(/\s+/g, '')).size < 2) continue;
      const { page, section, day, startSlot, endSlot, rawLines } = entry;
      warnings.push(warning(page, section, `The ${field} is written with different spaces in other cells`,
        { day, startSlot, endSlot, rawLines }));
    }
  }
}
