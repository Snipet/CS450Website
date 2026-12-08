/**
 * The joint table text format of the probability tool: the slide's table
 * with one column per variable and the probability last.
 *
 * ```
 * # P(Cavity, Toothache)      ← comments start with #
 * Cavity  Toothache  P        ← header: variable names; a last column "P" is optional
 * false   false      0.8      ← one atomic event per line: a value per variable, then P
 * false   true       0.1
 * true    false      .05      ← decimals, fractions (1/36) or percentages (5%)
 * true    true       5%
 * ```
 *
 * Commas may separate columns. Each domain lists its values in order of
 * first appearance. Errors: a malformed or repeated header name, a row with
 * the wrong number of columns, a bad probability, a repeated atomic event,
 * too many variables, values or rows, probabilities that do not sum to 1.
 * A missing atomic event is a warning and counts as 0.
 */
import type { HighlightToken } from '$lib/components/ui/types';
import type { Diagnostic } from '../diagnostics';
import {
	PROBABILITY_TOLERANCE,
	atomicEventText,
	rowIndex,
	tableSize,
	type JointDistribution,
	type RandomVariable
} from './joint';
import { formatDecimals, parseProbability } from './numbers';

export const MAX_VARIABLES = 5;
export const MAX_VALUES = 8;
export const MAX_ROWS = 256;
export const MAX_NAME = 24;
export const MAX_TABLE_TEXT = 12_000;

interface Token {
	text: string;
	start: number;
	end: number;
}

const WORD = /^[\p{L}\p{N}_'’.\-+]+$/u;

/** Splits a line into tokens at whitespace and commas; the comment is returned separately. */
function lexLine(
	text: string,
	start: number,
	end: number
): { tokens: Token[]; comment: Token | null; commas: Token[] } {
	const tokens: Token[] = [];
	const commas: Token[] = [];
	let comment: Token | null = null;
	let i = start;
	while (i < end) {
		const c = text[i];
		if (c === '#') {
			comment = { text: text.slice(i, end), start: i, end };
			break;
		}
		if (c === ',') {
			commas.push({ text: ',', start: i, end: i + 1 });
			i++;
			continue;
		}
		if (/\s/.test(c)) {
			i++;
			continue;
		}
		let j = i;
		while (j < end && !/[\s,#]/.test(text[j])) j++;
		tokens.push({ text: text.slice(i, j), start: i, end: j });
		i = j;
	}
	return { tokens, comment, commas };
}

function forEachLine(text: string, fn: (start: number, end: number) => void) {
	let start = 0;
	while (start <= text.length) {
		let end = text.indexOf('\n', start);
		if (end < 0) end = text.length;
		fn(start, end > start && text[end - 1] === '\r' ? end - 1 : end);
		start = end + 1;
	}
}

const isProbabilityHeader = (t: string) => t === 'P' || t === 'p';

export interface ParsedJoint {
	joint: JointDistribution | null;
	diagnostics: Diagnostic[];
	/** Row of each listed atomic event's line, by table row. */
	lines: Map<number, number>;
	/** Each entry's probability as typed ("0.8", ".05", "1/36"; "0" when not listed). */
	texts: string[];
}

/** Parses joint table text (format above). `joint` is null when there is an error. */
export function parseJointText(text: string): ParsedJoint {
	const diagnostics: Diagnostic[] = [];
	const err = (message: string, t?: { start: number; end: number }) =>
		diagnostics.push({
			severity: 'error',
			message,
			span: t ? { start: t.start, end: t.end, source: null } : undefined
		});
	const fail = (): ParsedJoint => ({ joint: null, diagnostics, lines: new Map(), texts: [] });
	if (text.length > MAX_TABLE_TEXT) {
		err(
			`The table text is too long (at most ${MAX_TABLE_TEXT.toLocaleString('en-US')} characters).`
		);
		return fail();
	}
	let names: Token[] | null = null;
	const domains: string[][] = [];
	const rows: { values: Token[]; p: number; line: number; token: Token }[] = [];
	let lineNo = 0;
	let tooManyRows = false;
	forEachLine(text, (start, end) => {
		lineNo++;
		const { tokens } = lexLine(text, start, end);
		if (!tokens.length || tooManyRows) return;
		if (!names) {
			const header = [...tokens];
			if (header.length > 1 && isProbabilityHeader(header[header.length - 1].text)) header.pop();
			names = header;
			const seen = new Set<string>();
			for (const t of header) {
				if (!WORD.test(t.text))
					err(`“${t.text}” is not a variable name (letters, digits, _ or ').`, t);
				else if (t.text.length > MAX_NAME)
					err(`Variable names have at most ${MAX_NAME} characters.`, t);
				else if (isProbabilityHeader(t.text))
					err('“P” is the probability column; it comes last.', t);
				else if (seen.has(t.text)) err(`The variable “${t.text}” is listed twice.`, t);
				seen.add(t.text);
			}
			if (header.length > MAX_VARIABLES)
				err(`At most ${MAX_VARIABLES} variables.`, header[MAX_VARIABLES]);
			for (let i = 0; i < header.length; i++) domains.push([]);
			return;
		}
		const n = names.length;
		if (tokens.length !== n + 1) {
			err(
				`Expected ${n} value${n === 1 ? '' : 's'} (${names.map((t) => t.text).join(', ')}) and a probability; found ${tokens.length} column${tokens.length === 1 ? '' : 's'}.`,
				{ start: tokens[0].start, end: tokens[tokens.length - 1].end }
			);
			return;
		}
		if (rows.length >= MAX_ROWS) {
			err(`At most ${MAX_ROWS} atomic events.`, tokens[0]);
			tooManyRows = true;
			return;
		}
		const values = tokens.slice(0, n);
		let ok = true;
		values.forEach((t, i) => {
			if (!WORD.test(t.text)) {
				err(`“${t.text}” is not a value (letters, digits, _, -, . or ').`, t);
				ok = false;
				return;
			}
			if (t.text.length > MAX_NAME) {
				err(`Values have at most ${MAX_NAME} characters.`, t);
				ok = false;
				return;
			}
			if (!domains[i].includes(t.text)) {
				if (domains[i].length >= MAX_VALUES) {
					err(`At most ${MAX_VALUES} values per variable (${names![i].text}).`, t);
					ok = false;
					return;
				}
				domains[i].push(t.text);
			}
		});
		const pt = tokens[n];
		const parsed = parseProbability(pt.text, { offset: pt.start });
		diagnostics.push(...parsed.diagnostics);
		if (parsed.value === null || !ok) return;
		rows.push({ values, p: parsed.value, line: lineNo, token: pt });
	});
	if (!names) {
		err('Write a header line with the variable names, then one line per atomic event.');
		return fail();
	}
	const header: Token[] = names;
	if (header.length === 0) {
		err('The header needs at least one variable.');
		return fail();
	}
	if (diagnostics.some((d) => d.severity === 'error')) return fail();
	if (rows.length === 0) {
		err('List the atomic events: one line per event with its values and probability.');
		return fail();
	}
	const variables: RandomVariable[] = header.map((t, i) => ({ name: t.text, values: domains[i] }));
	const size = tableSize(variables);
	if (size > MAX_ROWS) {
		err(`The table would have ${size} atomic events (at most ${MAX_ROWS}).`);
		return fail();
	}
	const p = new Array<number>(size).fill(0);
	const listed = new Array<boolean>(size).fill(false);
	const lines = new Map<number, number>();
	const texts = new Array<string>(size).fill('0');
	for (const r of rows) {
		const idx = rowIndex(
			{ variables, p },
			r.values.map((t) => t.text)
		);
		if (listed[idx]) {
			err(`This atomic event is listed twice (${r.values.map((t) => t.text).join(', ')}).`, {
				start: r.values[0].start,
				end: r.token.end
			});
			continue;
		}
		listed[idx] = true;
		p[idx] = r.p;
		texts[idx] = r.token.text;
		lines.set(idx, r.line);
	}
	if (diagnostics.some((d) => d.severity === 'error')) return fail();
	const joint: JointDistribution = { variables, p };
	const missing = listed.flatMap((x, i) => (x ? [] : [i]));
	if (missing.length) {
		const shown = missing.slice(0, 3).map((r) => atomicEventText(joint, r));
		const more = missing.length > 3 ? ` and ${missing.length - 3} more` : '';
		diagnostics.push({
			severity: 'warning',
			message: `Not listed, so taken as 0: ${shown.join('; ')}${more}.`
		});
	}
	const total = p.reduce((s, x) => s + x, 0);
	if (Math.abs(total - 1) > PROBABILITY_TOLERANCE) {
		err(
			`The probabilities sum to ${formatDecimals(total, 6)}. The atomic events are mutually exclusive and exhaustive, so their probabilities must sum to 1.`
		);
		return fail();
	}
	return { joint, diagnostics, lines, texts };
}

/** Shortest decimal for a probability (12 significant digits at most). */
const probText = (x: number) => String(Number(x.toPrecision(12)));

/** The table as text with aligned columns (parses back to the same table). */
export function formatJointText(joint: JointDistribution, comment?: string): string {
	const names = joint.variables.map((v) => v.name);
	const n = joint.p.length;
	const cells: string[][] = [[...names, 'P']];
	for (let r = 0; r < n; r++) {
		const vals: string[] = [];
		let x = r;
		for (let i = joint.variables.length - 1; i >= 0; i--) {
			const d = joint.variables[i].values.length;
			vals[i] = joint.variables[i].values[x % d];
			x = Math.floor(x / d);
		}
		cells.push([...vals, probText(joint.p[r])]);
	}
	const widths = cells[0].map((_, c) => Math.max(...cells.map((row) => row[c].length)));
	const lines = cells.map((row) =>
		row
			.map((cell, c) => (c === row.length - 1 ? cell : cell.padEnd(widths[c] + 2)))
			.join('')
			.trimEnd()
	);
	return (comment ? `# ${comment}\n` : '') + lines.join('\n') + '\n';
}

/** Token colors for the CodeEditor: names, values, probabilities, comments. */
export function highlightJointText(text: string): HighlightToken[] {
	const out: HighlightToken[] = [];
	let header = true;
	forEachLine(text, (start, end) => {
		const { tokens, comment, commas } = lexLine(text, start, end);
		for (const c of commas) out.push({ from: c.start, to: c.end, className: 'hl-punct' });
		if (tokens.length) {
			if (header) {
				tokens.forEach((t, i) => {
					const last = i === tokens.length - 1 && tokens.length > 1 && isProbabilityHeader(t.text);
					out.push({ from: t.start, to: t.end, className: last ? 'hl-keyword' : 'hl-name' });
				});
				header = false;
			} else {
				tokens.forEach((t, i) => {
					const last = i === tokens.length - 1;
					out.push({ from: t.start, to: t.end, className: last ? 'hl-number' : 'hl-literal' });
				});
			}
		}
		if (comment) out.push({ from: comment.start, to: comment.end, className: 'hl-comment' });
	});
	return out.sort((a, b) => a.from - b.from);
}
