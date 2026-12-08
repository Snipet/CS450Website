/**
 * The records text format for a confusion matrix: one test record per line,
 * `actual predicted` (the record's true class, then the class the model
 * predicted), with an optional name before a colon:
 *
 * ```
 * classes: Yes, No        # optional: the class order; the first is Class = 1
 * Human: Yes No
 * Pigeon: No No
 * ```
 *
 * Names run up to the first colon and may contain spaces; classes are words or
 * "quoted strings". Without a `classes:` line, classes are ordered by first
 * appearance. Limits: MAX_RECORDS records, MAX_RECORD_CLASSES classes.
 */
import type { HighlightToken } from '$lib/components/ui/types';
import type { Diagnostic } from '../diagnostics';
import { isName, tokenize, writeName, type Token } from './tokens';

export const MAX_RECORDS = 500;
export const MAX_RECORD_CLASSES = 6;

export interface TestRecord {
	name?: string;
	actual: string;
	predicted: string;
}

export interface RecordSet {
	classes: string[];
	records: TestRecord[];
}

export interface ParsedRecords {
	data: RecordSet | null;
	diagnostics: Diagnostic[];
}

interface LineParts {
	/** The `classes:` directive's tokens after the colon, or null. */
	classList: Token[] | null;
	name: { text: string; start: number; end: number } | null;
	colon: Token | null;
	fields: Token[];
	comment: Token | null;
	all: Token[];
}

function splitLine(line: string, offset: number): LineParts {
	const all = tokenize(line, offset);
	const comment = all.find((t) => t.kind === 'comment') ?? null;
	const tokens = all.filter((t) => t.kind !== 'comment');
	if (
		tokens[0]?.kind === 'word' &&
		tokens[0].text.toLowerCase() === 'classes' &&
		tokens[1]?.kind === 'colon'
	)
		return { classList: tokens.slice(2), name: null, colon: tokens[1], fields: [], comment, all };
	const colonAt = tokens.findIndex((t) => t.kind === 'colon');
	if (colonAt > 0) {
		const before = tokens.slice(0, colonAt);
		const quoted = before.length === 1 && before[0].kind === 'string';
		const start = before[0].start;
		const end = before[before.length - 1].end;
		const text = quoted ? before[0].text : line.slice(start - offset, end - offset).trim();
		return {
			classList: null,
			name: { text, start, end },
			colon: tokens[colonAt],
			fields: tokens.slice(colonAt + 1).filter((t) => t.kind !== 'comma'),
			comment,
			all
		};
	}
	return {
		classList: null,
		name: null,
		colon: colonAt === 0 ? tokens[0] : null,
		fields: tokens.slice(colonAt === 0 ? 1 : 0).filter((t) => t.kind !== 'comma'),
		comment,
		all
	};
}

/** Parses records text; `data` is null when there is an error. */
export function parseRecords(text: string): ParsedRecords {
	const diagnostics: Diagnostic[] = [];
	const span = (t: { start: number; end: number }) => ({
		start: t.start,
		end: t.end,
		source: null
	});
	const error = (message: string, t: { start: number; end: number }) =>
		diagnostics.push({ severity: 'error', message, span: span(t) });
	const warn = (message: string, t: { start: number; end: number }) =>
		diagnostics.push({ severity: 'warning', message, span: span(t) });

	let declared: string[] | null = null;
	const seen: string[] = [];
	const records: TestRecord[] = [];
	let tooMany = false;
	let offset = 0;
	for (const line of text.split('\n')) {
		const parts = splitLine(line, offset);
		offset += line.length + 1;
		const tokens = parts.all.filter((t) => t.kind !== 'comment');
		if (!tokens.length) continue;
		const bad = tokens.find((t) => t.kind === 'bad-string');
		if (bad) {
			error('This quote is not closed.', bad);
			continue;
		}
		const lineSpan = { start: tokens[0].start, end: tokens[tokens.length - 1].end };
		if (parts.classList) {
			if (declared) {
				error('The classes are already listed on an earlier line.', lineSpan);
				continue;
			}
			if (records.length) {
				error('Put the “classes:” line before the records.', lineSpan);
				continue;
			}
			const list: string[] = [];
			let ok = true;
			for (const t of parts.classList) {
				if (t.kind === 'comma') continue;
				if (!isName(t) || !t.text) {
					error(`Unexpected “${t.text}” in the class list.`, t);
					ok = false;
					break;
				}
				if (list.includes(t.text)) warn(`Class “${t.text}” is listed twice.`, t);
				else list.push(t.text);
			}
			if (!ok) continue;
			if (list.length < 2) {
				error('List at least two classes after “classes:”.', lineSpan);
				continue;
			}
			if (list.length > MAX_RECORD_CLASSES) {
				error(`At most ${MAX_RECORD_CLASSES} classes.`, lineSpan);
				continue;
			}
			declared = list;
			continue;
		}
		if (parts.colon && !parts.name) {
			error('Write a name before the colon, or leave the colon out.', parts.colon);
			continue;
		}
		const stray = parts.fields.find((t) => t.kind === 'colon');
		if (stray) {
			error('Only one colon per line: after the record’s name.', stray);
			continue;
		}
		if (parts.fields.length < 2) {
			error('Expected the actual class, then the predicted class, e.g. “Yes No”.', lineSpan);
			continue;
		}
		if (parts.fields.length > 2) {
			error(`Unexpected “${parts.fields[2].text}” after the predicted class.`, parts.fields[2]);
			continue;
		}
		const [ta, tp] = parts.fields;
		if (!ta.text || !tp.text) {
			error('Empty class name.', !ta.text ? ta : tp);
			continue;
		}
		let ok = true;
		for (const t of [ta, tp]) {
			if (declared && !declared.includes(t.text)) {
				error(`“${t.text}” is not one of the listed classes (${declared.join(', ')}).`, t);
				ok = false;
				break;
			}
			if (!declared && !seen.includes(t.text)) {
				if (seen.length >= MAX_RECORD_CLASSES) {
					error(`At most ${MAX_RECORD_CLASSES} classes.`, t);
					ok = false;
					break;
				}
				seen.push(t.text);
			}
		}
		if (!ok) continue;
		if (records.length >= MAX_RECORDS) {
			if (!tooMany) error(`At most ${MAX_RECORDS} records.`, lineSpan);
			tooMany = true;
			continue;
		}
		const rec: TestRecord = { actual: ta.text, predicted: tp.text };
		if (parts.name) rec.name = parts.name.text;
		records.push(rec);
	}
	const classes = declared ?? seen;
	if (!records.length && !diagnostics.some((d) => d.severity === 'error'))
		diagnostics.push({
			severity: 'error',
			message: 'No records yet: write one per line as actual class, then predicted class.'
		});
	else if (classes.length === 1 && !diagnostics.some((d) => d.severity === 'error'))
		diagnostics.push({
			severity: 'info',
			message: `Only one class (${classes[0]}) appears; add a “classes:” line to name the other.`
		});
	const failed = diagnostics.some((d) => d.severity === 'error');
	return { data: failed ? null : { classes: [...classes], records }, diagnostics };
}

/** The canonical text: a `classes:` line, then one record per line. */
export function formatRecords(set: RecordSet): string {
	const lines = [`classes: ${set.classes.map(writeName).join(', ')}`];
	for (const r of set.records) {
		const name =
			r.name !== undefined ? `${/[:#"]/.test(r.name) ? writeName(r.name) : r.name}: ` : '';
		lines.push(`${name}${writeName(r.actual)} ${writeName(r.predicted)}`);
	}
	return lines.join('\n');
}

/** Token colors: the directive, names, classes in a color per class, comments. */
export function highlightRecords(text: string): HighlightToken[] {
	const out: HighlightToken[] = [];
	const classes: string[] = [];
	const tone = (name: string) => {
		let i = classes.indexOf(name);
		if (i < 0) {
			classes.push(name);
			i = classes.length - 1;
		}
		return `hl-tok-${i % 6}`;
	};
	let offset = 0;
	for (const line of text.split('\n')) {
		const parts = splitLine(line, offset);
		offset += line.length + 1;
		if (parts.classList) {
			const kw = parts.all[0];
			out.push({ from: kw.start, to: kw.end, className: 'hl-keyword' });
		}
		if (parts.name) out.push({ from: parts.name.start, to: parts.name.end, className: 'hl-name' });
		for (const t of parts.all) {
			if (t.kind === 'comment') out.push({ from: t.start, to: t.end, className: 'hl-comment' });
			else if (t.kind === 'colon' || t.kind === 'comma')
				out.push({ from: t.start, to: t.end, className: 'hl-punct' });
		}
		const named = parts.classList ?? parts.fields;
		for (const t of named)
			if ((t.kind === 'word' || t.kind === 'string') && t.text)
				out.push({ from: t.start, to: t.end, className: tone(t.text) });
	}
	return out.sort((a, b) => a.from - b.from);
}
