/**
 * The data table text format: parse, format, and highlight.
 *
 * ```
 * # Play Tennis (Decision Trees, slide 46)
 * classes: Yes, No                  # class order (ties go to the first)
 * Outlook, Temperature, Humidity, Wind, Play?
 * Sunny, Hot, High, Weak, No
 * Overcast, Hot, High, Weak, Yes
 * test:
 * Sunny, Cool, High, Strong, ?
 * ```
 *
 * - The first line that is not a comment or a setting is the header: the
 *   column names. Cells are separated by commas, or by tabs or `|` when the
 *   header has them (Markdown table rows and `| --- |` lines work too).
 * - Each later line is an example, one cell per column. The class is the last
 *   column unless `class:` names another; `id:` names a column of row names
 *   (Tid, Name); without one, rows are numbered.
 * - `training:`, `validation:` and `test:` on a line of their own start a
 *   section (training first by default). `?` as the class of a validation or
 *   test record means unknown (a record to classify).
 * - A column whose cells are all numbers, with one optional unit (`125K`), is
 *   numeric (split at thresholds); `categorical: A, B` treats such columns as
 *   categorical. Other columns are categorical, their values in the order
 *   they first appear.
 * - Settings before the header: `class:`, `classes:` (class order), `id:`,
 *   `order:` (attribute order for gain tables and ties; the rest follow in
 *   column order), `categorical:`. `#` starts a comment.
 * - Limits: MAX_ROWS examples, MAX_ATTRIBUTES attributes, MAX_VALUES values
 *   per attribute, MAX_CLASSES classes, MAX_TEXT characters.
 */
import type { HighlightToken } from '$lib/components/ui/types';
import type { Diagnostic, Span } from '../diagnostics';
import { classTone, numberText } from './dataset';
import type { Attribute, Dataset, Example, Value } from './types';

export const MAX_ROWS = 500;
export const MAX_ATTRIBUTES = 16;
export const MAX_VALUES = 30;
export const MAX_CLASSES = 10;
export const MAX_TEXT = 60_000;
export const MAX_CELL = 40;

const SETTINGS = ['class', 'classes', 'id', 'order', 'categorical'] as const;
type Setting = (typeof SETTINGS)[number];
const SECTIONS = ['training', 'validation', 'test'] as const;
type Section = (typeof SECTIONS)[number];

const NUMBER = /^([+\-−]?(?:\d+(?:\.\d*)?|\.\d+)(?:[eE][+-]?\d+)?)([A-Za-z%]{0,3})$/;

interface Cell {
	text: string;
	start: number;
	end: number;
}

interface Line {
	kind: 'blank' | 'comment' | 'setting' | 'header' | 'separator' | 'section' | 'row';
	/** Offsets of the line start and end (before the line break). */
	start: number;
	end: number;
	/** Text without the comment. */
	body: string;
	number: number;
	commentAt: number;
	setting?: { key: Setting; keyEnd: number; value: Cell };
	section?: Section;
	cells?: Cell[];
}

function stripComment(text: string): { body: string; at: number } {
	const at = text.indexOf('#');
	return at < 0 ? { body: text, at: -1 } : { body: text.slice(0, at), at };
}

function splitCells(body: string, start: number, delimiter: string): Cell[] {
	let text = body;
	let offset = 0;
	if (delimiter === '|') {
		const lead = /^\s*\|/.exec(text);
		if (lead) {
			offset = lead[0].length;
			text = text.slice(offset);
		}
		const trail = /\|\s*$/.exec(text);
		if (trail) text = text.slice(0, trail.index);
	}
	const cells: Cell[] = [];
	let pos = 0;
	for (const raw of text.split(delimiter)) {
		const lead = raw.length - raw.trimStart().length;
		const trimmed = raw.trim();
		const s = start + offset + pos + lead;
		cells.push({ text: trimmed, start: s, end: s + trimmed.length });
		pos += raw.length + delimiter.length;
	}
	return cells;
}

function settingOf(body: string, start: number): Line['setting'] | null {
	const m = /^(\s*)([A-Za-z]+)\s*:(.*)$/.exec(body);
	if (!m) return null;
	const key = m[2].toLowerCase();
	if (!(SETTINGS as readonly string[]).includes(key)) return null;
	const raw = m[3];
	const lead = raw.length - raw.trimStart().length;
	const value = raw.trim();
	const vs = start + body.length - raw.length + lead;
	return {
		key: key as Setting,
		keyEnd: start + m[1].length + m[2].length,
		value: { text: value, start: vs, end: vs + value.length }
	};
}

function sectionOf(body: string): Section | null {
	const m = /^\s*([A-Za-z]+)\s*:\s*$/.exec(body);
	if (!m) return null;
	const key = m[1].toLowerCase();
	return (SECTIONS as readonly string[]).includes(key) ? (key as Section) : null;
}

function detectDelimiter(header: string): string {
	if (header.includes('\t')) return '\t';
	if (header.includes('|')) return '|';
	return ',';
}

function lexLines(text: string): { lines: Line[]; delimiter: string } {
	const lines: Line[] = [];
	let offset = 0;
	let delimiter = ',';
	let headerSeen = false;
	const raw = text.split('\n');
	raw.forEach((full, index) => {
		const lineText = full.endsWith('\r') ? full.slice(0, -1) : full;
		const { body, at } = stripComment(lineText);
		const line: Line = {
			kind: 'blank',
			start: offset,
			end: offset + lineText.length,
			body,
			number: index + 1,
			commentAt: at
		};
		if (body.trim() === '') line.kind = at >= 0 ? 'comment' : 'blank';
		else if (!headerSeen) {
			const setting = settingOf(body, offset);
			if (setting) {
				line.kind = 'setting';
				line.setting = setting;
			} else {
				line.kind = 'header';
				headerSeen = true;
				delimiter = detectDelimiter(body);
				line.cells = splitCells(body, offset, delimiter);
			}
		} else if (/^[\s|:+-]+$/.test(body) && body.includes('-')) line.kind = 'separator';
		else {
			const section = sectionOf(body);
			if (section) {
				line.kind = 'section';
				line.section = section;
			} else {
				line.kind = 'row';
				line.cells = splitCells(body, offset, delimiter);
			}
		}
		lines.push(line);
		offset += full.length + 1;
	});
	return { lines, delimiter };
}

const span = (start: number, end: number): Span => ({ start, end, source: null });

function listOf(cell: Cell): Cell[] {
	return splitCells(cell.text, cell.start, ',').filter((c) => c.text !== '');
}

export interface ParsedDataset {
	data: Dataset | null;
	diagnostics: Diagnostic[];
}

/** Parses the data table text. `data` is null when there are errors. */
export function parseDataset(text: string): ParsedDataset {
	const diagnostics: Diagnostic[] = [];
	const error = (message: string, at?: Span) =>
		diagnostics.push({ severity: 'error', message, ...(at ? { span: at } : {}) });
	const warn = (message: string, at?: Span) =>
		diagnostics.push({ severity: 'warning', message, ...(at ? { span: at } : {}) });
	if (text.length > MAX_TEXT) {
		error(`The data text is too long (more than ${MAX_TEXT.toLocaleString('en-US')} characters).`);
		return { data: null, diagnostics };
	}
	const { lines } = lexLines(text);
	const settings = new Map<Setting, Cell>();
	for (const line of lines) {
		if (line.kind !== 'setting') continue;
		const s = line.setting!;
		if (settings.has(s.key)) error(`“${s.key}:” is given twice.`, span(line.start, s.keyEnd));
		settings.set(s.key, s.value);
	}
	const headerLine = lines.find((l) => l.kind === 'header');
	if (!headerLine) {
		error('No header line: the first line gives the column names, e.g. “Outlook, Wind, Play?”.');
		return { data: null, diagnostics };
	}
	const header = headerLine.cells!;
	const names = header.map((c) => c.text);
	header.forEach((c, j) => {
		if (!c.text) error(`Column ${j + 1} has no name.`, span(c.start, c.end + 1));
		else if (names.indexOf(c.text) !== j)
			error(`Two columns are named “${c.text}”.`, span(c.start, c.end));
	});
	if (header.length < 2)
		error(
			'The header needs at least two columns: an attribute and the class.',
			span(header[0].start, header[0].end)
		);

	const column = (key: Setting): number => {
		const cell = settings.get(key);
		if (!cell) return -1;
		const j = names.indexOf(cell.text);
		if (j < 0) error(`“${key}:” names no column: “${cell.text}”.`, span(cell.start, cell.end));
		return j;
	};
	let classCol = column('class');
	if (classCol < 0) classCol = header.length - 1;
	const idCol = column('id');
	if (idCol >= 0 && idCol === classCol) {
		const cell = settings.get('id')!;
		error('The id column cannot be the class column.', span(cell.start, cell.end));
	}
	const attrCols = header.map((_, j) => j).filter((j) => j !== classCol && j !== idCol);
	if (attrCols.length === 0 && header.length >= 2)
		error(
			'There are no attribute columns.',
			span(headerLine.start, headerLine.start + headerLine.body.length)
		);
	if (attrCols.length > MAX_ATTRIBUTES)
		error(
			`At most ${MAX_ATTRIBUTES} attributes (this table has ${attrCols.length}).`,
			span(headerLine.start, headerLine.start + headerLine.body.length)
		);

	const categoricalNames = new Set<string>();
	const catCell = settings.get('categorical');
	if (catCell)
		for (const c of listOf(catCell)) {
			if (!names.includes(c.text))
				error(`“categorical:” names no column: “${c.text}”.`, span(c.start, c.end));
			categoricalNames.add(c.text);
		}

	// Rows by section.
	interface RawRow {
		cells: Cell[];
		section: Section;
		line: Line;
	}
	const rows: RawRow[] = [];
	let section: Section = 'training';
	for (const line of lines) {
		if (line.kind === 'section') section = line.section!;
		else if (line.kind === 'row') {
			const cells = line.cells!;
			if (cells.length !== header.length) {
				error(
					`Line ${line.number} has ${cells.length} ${cells.length === 1 ? 'cell' : 'cells'}; the header has ${header.length}.`,
					span(line.start, line.start + line.body.trimEnd().length)
				);
				continue;
			}
			rows.push({ cells, section, line });
		}
	}
	if (rows.length > MAX_ROWS) {
		error(`At most ${MAX_ROWS} examples (this table has ${rows.length}).`);
		return { data: null, diagnostics };
	}

	// Cells: empty, too long, unknown values.
	for (const r of rows) {
		r.cells.forEach((c, j) => {
			if (!c.text)
				error(
					`Line ${r.line.number}: the ${names[j] || `column ${j + 1}`} cell is empty.`,
					span(c.start, c.start + 1)
				);
			else if (c.text.length > MAX_CELL)
				error(`Cells are at most ${MAX_CELL} characters.`, span(c.start, c.end));
			else if (c.text === '?' && j !== classCol)
				error(
					`Unknown values (?) are only allowed for the class of validation and test records.`,
					span(c.start, c.end)
				);
			else if (c.text === '?' && r.section === 'training')
				error('A training example needs a class.', span(c.start, c.end));
		});
	}

	// Attribute kinds and values.
	const attributes: Attribute[] = attrCols.map((j) => {
		const cells = rows.map((r) => r.cells[j]).filter((c) => c.text && c.text !== '?');
		const parsed = cells.map((c) => NUMBER.exec(c.text));
		const units = new Set(parsed.map((m) => (m ? m[2] : null)));
		const numeric =
			!categoricalNames.has(names[j]) &&
			cells.length > 0 &&
			parsed.every((m) => m !== null) &&
			units.size === 1;
		const values: string[] = [];
		if (!numeric) for (const c of cells) if (!values.includes(c.text)) values.push(c.text);
		return {
			name: names[j],
			kind: numeric ? 'numeric' : 'categorical',
			values,
			unit: numeric ? (parsed[0]![2] ?? '') : ''
		};
	});
	attributes.forEach((a, k) => {
		if (a.values.length > MAX_VALUES) {
			const c = header[attrCols[k]];
			error(
				`“${a.name}” has ${a.values.length} values; at most ${MAX_VALUES}.`,
				span(c.start, c.end)
			);
		}
	});

	// Classes.
	const classes: string[] = [];
	const classesCell = settings.get('classes');
	if (classesCell)
		for (const c of listOf(classesCell)) {
			if (classes.includes(c.text))
				error(`Class “${c.text}” is listed twice.`, span(c.start, c.end));
			else classes.push(c.text);
		}
	const declared = classes.length;
	for (const r of rows) {
		const c = r.cells[classCol];
		if (!c.text || c.text === '?' || classes.includes(c.text)) continue;
		if (declared)
			warn(`Class “${c.text}” is not in “classes:”; it is added at the end.`, span(c.start, c.end));
		classes.push(c.text);
	}
	if (classes.length > MAX_CLASSES)
		error(`At most ${MAX_CLASSES} classes (this table has ${classes.length}).`);

	// Attribute order.
	const order: number[] = [];
	const orderCell = settings.get('order');
	if (orderCell)
		for (const c of listOf(orderCell)) {
			const k = attributes.findIndex((a) => a.name === c.text);
			if (k < 0) error(`“order:” names no attribute: “${c.text}”.`, span(c.start, c.end));
			else if (order.includes(k))
				error(`“${c.text}” is listed twice in “order:”.`, span(c.start, c.end));
			else order.push(k);
		}
	attributes.forEach((_, k) => {
		if (!order.includes(k)) order.push(k);
	});

	// Examples.
	const sets: Record<Section, Example[]> = { training: [], validation: [], test: [] };
	const seen = new Map<string, Cell>();
	let number = 0;
	for (const r of rows) {
		number++;
		const values: Value[] = attrCols.map((j, k) => {
			const t = r.cells[j].text;
			if (t === '?' || !t) return null;
			if (attributes[k].kind === 'numeric') {
				const m = NUMBER.exec(t)!;
				return Number(m[1].replace('−', '-'));
			}
			return t;
		});
		const idText = idCol >= 0 ? r.cells[idCol].text : String(number);
		if (idCol >= 0 && idText) {
			const prev = seen.get(idText);
			if (prev)
				warn(`Row name “${idText}” is used twice.`, span(r.cells[idCol].start, r.cells[idCol].end));
			else seen.set(idText, r.cells[idCol]);
		}
		const label = r.cells[classCol].text;
		sets[r.section].push({
			id: idText,
			values,
			label: label === '?' || !label ? null : label,
			line: r.line.number
		});
	}
	if (sets.training.length === 0) error('There are no training examples.');

	if (diagnostics.some((d) => d.severity === 'error')) return { data: null, diagnostics };
	return {
		data: {
			attributes,
			className: names[classCol],
			classes,
			idName: idCol >= 0 ? names[idCol] : null,
			order,
			training: sets.training,
			validation: sets.validation,
			test: sets.test
		},
		diagnostics
	};
}

function cellText(a: Attribute, v: Value): string {
	if (v === null) return '?';
	return typeof v === 'number' ? `${numberText(v, 6)}${a.unit}` : v;
}

/**
 * The canonical text of a data set: settings that differ from the defaults,
 * the header, the training rows, then the validation and test sections.
 * `parseDataset(formatDataset(d)).data` equals `d` (up to `line`).
 */
export function formatDataset(data: Dataset): string {
	const out: string[] = [];
	if (data.idName !== null) out.push(`id: ${data.idName}`);
	const appearance: string[] = [];
	for (const e of [...data.training, ...data.validation, ...data.test])
		if (e.label !== null && !appearance.includes(e.label)) appearance.push(e.label);
	if (data.classes.join('\u0000') !== appearance.join('\u0000'))
		out.push(`classes: ${data.classes.join(', ')}`);
	const natural = data.attributes.map((_, k) => k);
	if (data.order.join(',') !== natural.join(','))
		out.push(`order: ${data.order.map((k) => data.attributes[k].name).join(', ')}`);
	const forced = data.attributes.filter(
		(a) => a.kind === 'categorical' && a.values.length > 0 && a.values.every((v) => NUMBER.test(v))
	);
	if (forced.length) out.push(`categorical: ${forced.map((a) => a.name).join(', ')}`);
	const header = [
		...(data.idName !== null ? [data.idName] : []),
		...data.attributes.map((a) => a.name),
		data.className
	];
	out.push(header.join(', '));
	const row = (e: Example) =>
		[
			...(data.idName !== null ? [e.id] : []),
			...data.attributes.map((a, k) => cellText(a, e.values[k])),
			e.label ?? '?'
		].join(', ');
	for (const e of data.training) out.push(row(e));
	if (data.validation.length) {
		out.push('validation:');
		for (const e of data.validation) out.push(row(e));
	}
	if (data.test.length) {
		out.push('test:');
		for (const e of data.test) out.push(row(e));
	}
	return out.join('\n');
}

/**
 * Highlighting: comments, settings and section lines, the header, numbers,
 * `?`, row names, and each class in its palette color (`hl-tok-k`, class
 * order). Separators are punctuation.
 */
export function highlightDataset(text: string): HighlightToken[] {
	if (text.length > MAX_TEXT) return [];
	const { lines, delimiter } = lexLines(text);
	const tokens: HighlightToken[] = [];
	const add = (from: number, to: number, className: string) => {
		if (to > from) tokens.push({ from, to, className });
	};
	const settings = new Map<string, string>();
	for (const l of lines)
		if (l.kind === 'setting') settings.set(l.setting!.key, l.setting!.value.text);
	const header = lines.find((l) => l.kind === 'header');
	const names = header?.cells?.map((c) => c.text) ?? [];
	const classCol = settings.has('class') ? names.indexOf(settings.get('class')!) : names.length - 1;
	const idCol = settings.has('id') ? names.indexOf(settings.get('id')!) : -1;
	const classes = settings.has('classes')
		? settings
				.get('classes')!
				.split(',')
				.map((s) => s.trim())
				.filter(Boolean)
		: [];
	const separators = (l: Line) => {
		const end = l.start + l.body.length;
		for (let i = l.start; i < end; i++) {
			if (text[i] === delimiter || (delimiter === '|' && text[i] === '|'))
				add(i, i + 1, 'hl-punct');
		}
	};
	for (const l of lines) {
		if (l.commentAt >= 0) add(l.start + l.commentAt, l.end, 'hl-comment');
		switch (l.kind) {
			case 'setting':
				add(
					l.start + (l.body.length - l.body.trimStart().length),
					l.setting!.keyEnd + 1,
					'hl-keyword'
				);
				add(l.setting!.value.start, l.setting!.value.end, 'hl-name');
				break;
			case 'section': {
				const lead = l.body.length - l.body.trimStart().length;
				add(l.start + lead, l.start + l.body.trimEnd().length, 'hl-keyword');
				break;
			}
			case 'header':
				for (const c of l.cells!) add(c.start, c.end, 'hl-name');
				separators(l);
				break;
			case 'separator':
				add(l.start, l.start + l.body.length, 'hl-punct');
				break;
			case 'row':
				l.cells!.forEach((c, j) => {
					if (c.text === '?') add(c.start, c.end, 'hl-special');
					else if (j === classCol) {
						let k = classes.indexOf(c.text);
						if (k < 0) {
							classes.push(c.text);
							k = classes.length - 1;
						}
						add(c.start, c.end, `hl-tok-${classTone(k)}`);
					} else if (j === idCol) add(c.start, c.end, 'hl-special');
					else if (NUMBER.test(c.text)) add(c.start, c.end, 'hl-number');
				});
				separators(l);
				break;
		}
	}
	tokens.sort((a, b) => a.from - b.from);
	return tokens;
}
