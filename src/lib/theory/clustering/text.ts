/**
 * The points text format of the clustering tools: parse, format, and
 * highlight.
 *
 * ```
 * # Six points (Clustering, slide 41)
 * x-axis: Age (years)        # axis names for the plot (optional)
 * y-axis: Income ($)
 * centroid: 0.5 1.2          # an initial centroid (k-means, manual initialization)
 * p1: 0.40 0.53              # a named point: name, colon, x and y
 * 0.22, 0.38                 # an unnamed point; commas and (parentheses) are optional
 * matrix:                    # a proximity matrix (hierarchical clustering): one row per point
 * p1: 0.00 0.24 0.22 …       # full rows, or a lower triangle (row i has i values)
 * ```
 *
 * - One point, directive or matrix row per line; `#` starts a comment.
 *   Directive words (`x-axis`, `y-axis`, `centroid`, `matrix`) are
 *   case-insensitive and need their colon.
 * - Names are up to MAX_NAME letters, digits and `_ . ' -`; names must be
 *   unique. Coordinates are decimal numbers (`-1.5`, `.5`, `2e3`; `−` works)
 *   with |value| ≤ MAX_COORD.
 * - `centroid:` lines and the `matrix:` block are only accepted when the tool
 *   asks for them (`options.centroids`, `options.matrix`). Everything after
 *   `matrix:` is matrix rows: optional `name:`, then the distances. The
 *   matrix must be symmetric with non-negative entries; a nonzero diagonal is
 *   a warning (read as 0). With points, it has one row per point in the same
 *   order (row names, when given, must match).
 * - Limits: `maxPoints` points (default MAX_POINTS), `maxCentroids` centroids
 *   (default MAX_CENTROIDS), MAX_TEXT characters.
 */
import type { HighlightToken } from '$lib/components/ui/types';
import type { Diagnostic } from '../diagnostics';
import type { Vector } from './vector';

export const MAX_POINTS = 500;
export const MAX_CENTROIDS = 10;
export const MAX_COORD = 1_000_000;
export const MAX_NAME = 20;
export const MAX_LABEL = 40;
export const MAX_TEXT = 40_000;

export interface PointsText {
	points: Vector[];
	/** Each point's name, or null when the line gave none. */
	names: (string | null)[];
	/** `centroid:` lines in order. */
	centroids: Vector[];
	xLabel: string | null;
	yLabel: string | null;
	/** The proximity matrix (full, symmetric, zero diagonal), or null. */
	matrix: number[][] | null;
}

export interface ParsePointsOptions {
	/** Accept `centroid:` lines. */
	centroids?: boolean;
	/** Accept a `matrix:` block. */
	matrix?: boolean;
	maxPoints?: number;
	maxCentroids?: number;
}

const DIRECTIVES = ['x-axis', 'y-axis', 'centroid', 'matrix'] as const;
type Directive = (typeof DIRECTIVES)[number];

const NUMBER = /^[+\-−]?(?:\d+(?:\.\d*)?|\.\d+)(?:[eE][+\-−]?\d+)?$/;
const NAME = /^[\p{L}\p{N}_.'’-]+$/u;

interface Token {
	text: string;
	start: number;
	end: number;
}

interface LexedLine {
	start: number;
	/** End of the text before any comment, trailing space removed. */
	end: number;
	commentAt: number;
	lineEnd: number;
}

function lines(text: string): LexedLine[] {
	const out: LexedLine[] = [];
	let start = 0;
	while (start <= text.length) {
		let lineEnd = text.indexOf('\n', start);
		if (lineEnd < 0) lineEnd = text.length;
		const hash = text.indexOf('#', start);
		const commentAt = hash >= 0 && hash < lineEnd ? hash : -1;
		let end = commentAt >= 0 ? commentAt : lineEnd;
		while (end > start && /\s/.test(text[end - 1])) end--;
		let s = start;
		while (s < end && /\s/.test(text[s])) s++;
		out.push({ start: s, end, commentAt, lineEnd });
		start = lineEnd + 1;
	}
	return out;
}

/** Whitespace-, comma- and parenthesis-separated tokens of text[start, end). */
function tokens(text: string, start: number, end: number): Token[] {
	const out: Token[] = [];
	let i = start;
	while (i < end) {
		while (i < end && /[\s,()]/.test(text[i])) i++;
		if (i >= end) break;
		const s = i;
		while (i < end && !/[\s,()]/.test(text[i])) i++;
		out.push({ text: text.slice(s, i), start: s, end: i });
	}
	return out;
}

/** Parses a number token ("−1.5" with a Unicode minus works); null if it is not one. */
export function parseNumber(text: string): number | null {
	if (!NUMBER.test(text)) return null;
	const n = Number(text.replace(/−/g, '-'));
	return Number.isFinite(n) ? n : null;
}

interface Head {
	/** Directive or name before the colon. */
	word: string;
	start: number;
	end: number;
	/** Offset just after the colon. */
	after: number;
}

/** `word:` at the start of a line, if any. */
function head(text: string, line: LexedLine): Head | null {
	const colon = text.indexOf(':', line.start);
	if (colon < 0 || colon >= line.end) return null;
	let end = colon;
	while (end > line.start && /\s/.test(text[end - 1])) end--;
	const word = text.slice(line.start, end);
	if (!word || /[,()]/.test(word)) return null;
	return { word, start: line.start, end, after: colon + 1 };
}

function directiveOf(word: string): Directive | null {
	const w = word.toLowerCase();
	return (DIRECTIVES as readonly string[]).includes(w) ? (w as Directive) : null;
}

/**
 * Parses points text. `data` is null when there is an error; diagnostics
 * carry spans into `text` (source null).
 */
export function parsePointsText(
	text: string,
	options: ParsePointsOptions = {}
): { data: PointsText | null; diagnostics: Diagnostic[] } {
	const diagnostics: Diagnostic[] = [];
	const maxPoints = options.maxPoints ?? MAX_POINTS;
	const maxCentroids = options.maxCentroids ?? MAX_CENTROIDS;
	const err = (message: string, start: number, end: number) =>
		diagnostics.push({ severity: 'error', message, span: { start, end, source: null } });
	const warn = (message: string, start: number, end: number) =>
		diagnostics.push({ severity: 'warning', message, span: { start, end, source: null } });

	if (text.length > MAX_TEXT) {
		diagnostics.push({
			severity: 'error',
			message: `The text is too long (at most ${MAX_TEXT.toLocaleString('en-US')} characters).`
		});
		return { data: null, diagnostics };
	}

	const points: Vector[] = [];
	const names: (string | null)[] = [];
	const nameAt = new Map<string, number>();
	const centroids: Vector[] = [];
	let xLabel: string | null = null;
	let yLabel: string | null = null;
	let matrixLine: LexedLine | null = null;
	const rows: { name: Token | null; values: number[]; line: LexedLine }[] = [];
	let tooMany = false;
	/** After a matrix: line the tool does not accept, the rest is not read. */
	let skipRest = false;

	/** Reads coordinates from [from, line.end); returns null after reporting a problem. */
	const coordinates = (from: number, line: LexedLine, what: string): Vector | null => {
		const toks = tokens(text, from, line.end);
		const bad = toks.find((t) => parseNumber(t.text) === null);
		if (bad) {
			err(`“${bad.text}” is not a number.`, bad.start, bad.end);
			return null;
		}
		if (toks.length !== 2) {
			err(
				toks.length < 2
					? `${what} needs two coordinates: x and y.`
					: `${what} has ${toks.length} numbers; it needs two (x and y).`,
				toks.length ? toks[0].start : line.start,
				toks.length ? toks[toks.length - 1].end : line.end
			);
			return null;
		}
		const v: number[] = [];
		for (const t of toks) {
			const n = parseNumber(t.text)!;
			if (Math.abs(n) > MAX_COORD) {
				err(`Coordinates are limited to ±${MAX_COORD.toLocaleString('en-US')}.`, t.start, t.end);
				return null;
			}
			v.push(n);
		}
		return v;
	};

	for (const line of lines(text)) {
		if (line.end <= line.start) continue;

		if (skipRest) continue;
		if (matrixLine) {
			const h = head(text, line);
			if (h && (h.word.length > MAX_NAME || !NAME.test(h.word))) {
				err(
					h.word.length > MAX_NAME
						? `Names are limited to ${MAX_NAME} characters.`
						: `“${h.word}” is not a name: use letters, digits and _ . ' -.`,
					h.start,
					h.end
				);
				continue;
			}
			const from = h ? h.after : line.start;
			const name = h ? { text: h.word, start: h.start, end: h.end } : null;
			const values: number[] = [];
			let ok = true;
			for (const t of tokens(text, from, line.end)) {
				const n = parseNumber(t.text);
				if (n === null) {
					err(`“${t.text}” is not a number.`, t.start, t.end);
					ok = false;
					break;
				}
				if (n < 0 || n > MAX_COORD) {
					err(
						n < 0
							? 'Distances cannot be negative.'
							: `Distances are limited to ${MAX_COORD.toLocaleString('en-US')}.`,
						t.start,
						t.end
					);
					ok = false;
					break;
				}
				values.push(n);
			}
			if (ok) rows.push({ name, values, line });
			if (rows.length > maxPoints) {
				err(`The matrix has more than ${maxPoints} rows.`, line.start, line.end);
				return { data: null, diagnostics };
			}
			continue;
		}

		const h = head(text, line);
		const directive = h ? directiveOf(h.word) : null;
		if (h && directive) {
			const raw = text.slice(h.after, line.end);
			const rest = raw.trim();
			const restStart = h.after + (raw.length - raw.trimStart().length);
			switch (directive) {
				case 'x-axis':
				case 'y-axis': {
					if (!rest) {
						err(`${directive}: needs an axis name.`, h.start, line.end);
						break;
					}
					if (rest.length > MAX_LABEL) {
						err(`Axis names are limited to ${MAX_LABEL} characters.`, restStart, line.end);
						break;
					}
					if ((directive === 'x-axis' ? xLabel : yLabel) !== null)
						warn(`A second ${directive}: line; this one is used.`, h.start, line.end);
					if (directive === 'x-axis') xLabel = rest;
					else yLabel = rest;
					break;
				}
				case 'centroid': {
					if (!options.centroids) {
						err('This tool does not use centroid: lines.', h.start, h.end);
						break;
					}
					const v = coordinates(h.after, line, 'A centroid');
					if (!v) break;
					if (centroids.length >= maxCentroids) {
						err(`At most ${maxCentroids} centroids.`, line.start, line.end);
						break;
					}
					centroids.push(v);
					break;
				}
				case 'matrix': {
					if (!options.matrix) {
						err('This tool does not use a matrix: block.', h.start, h.end);
						skipRest = true;
						break;
					}
					if (rest) {
						err('Put the matrix rows on the lines after matrix:.', restStart, line.end);
						break;
					}
					matrixLine = line;
					break;
				}
			}
			continue;
		}

		// A point: optional "name:", then x and y.
		let name: string | null = null;
		let from = line.start;
		if (h) {
			if (h.word.length > MAX_NAME) {
				err(`Names are limited to ${MAX_NAME} characters.`, h.start, h.end);
				continue;
			}
			if (!NAME.test(h.word)) {
				err(`“${h.word}” is not a name: use letters, digits and _ . ' -.`, h.start, h.end);
				continue;
			}
			name = h.word;
			from = h.after;
		}
		const v = coordinates(from, line, name ? `Point ${name}` : 'A point');
		if (!v) continue;
		if (name !== null) {
			const seen = nameAt.get(name);
			if (seen !== undefined) {
				err(`The name ${name} is already used (line with point ${seen + 1}).`, h!.start, h!.end);
				continue;
			}
			nameAt.set(name, points.length);
		}
		if (points.length >= maxPoints) {
			if (!tooMany) err(`At most ${maxPoints} points.`, line.start, line.end);
			tooMany = true;
			continue;
		}
		points.push(v);
		names.push(name);
	}

	let matrix: number[][] | null = null;
	if (matrixLine) {
		matrix = readMatrix(rows, points, names, matrixLine, diagnostics);
		if (matrix && points.length === 0) {
			for (const r of rows) names.push(r.name?.text ?? null);
			const seen = new Set<string>();
			rows.forEach((r) => {
				if (!r.name) return;
				if (seen.has(r.name.text))
					err(`The name ${r.name.text} is already used.`, r.name.start, r.name.end);
				seen.add(r.name.text);
			});
		}
	}

	if (points.length === 0 && !matrixLine && !diagnostics.some((d) => d.severity === 'error'))
		diagnostics.push({ severity: 'error', message: 'The text has no points.' });

	if (diagnostics.some((d) => d.severity === 'error')) return { data: null, diagnostics };
	return {
		data: { points, names, centroids, xLabel, yLabel, matrix },
		diagnostics
	};
}

function readMatrix(
	rows: { name: Token | null; values: number[]; line: LexedLine }[],
	points: readonly Vector[],
	names: readonly (string | null)[],
	matrixLine: LexedLine,
	diagnostics: Diagnostic[]
): number[][] | null {
	const err = (message: string, start: number, end: number) =>
		diagnostics.push({ severity: 'error', message, span: { start, end, source: null } });
	const n = rows.length;
	if (n === 0) {
		err('The matrix has no rows.', matrixLine.start, matrixLine.end);
		return null;
	}
	if (points.length > 0 && n !== points.length) {
		err(
			`The matrix has ${n} row${n === 1 ? '' : 's'} but there ${points.length === 1 ? 'is' : 'are'} ${points.length} point${points.length === 1 ? '' : 's'}.`,
			matrixLine.start,
			matrixLine.end
		);
		return null;
	}
	const full = rows.every((r) => r.values.length === n);
	const lower = rows.every((r, i) => r.values.length === i + 1);
	if (!full && !lower) {
		const bad = rows.findIndex((r, i) => r.values.length !== n && r.values.length !== i + 1);
		const r = rows[bad >= 0 ? bad : 0];
		err(
			`Row ${(bad >= 0 ? bad : 0) + 1} has ${r.values.length} value${r.values.length === 1 ? '' : 's'}: give every row ${n} values (a full matrix) or row i its first i values (a lower triangle).`,
			r.line.start,
			r.line.end
		);
		return null;
	}
	if (points.length > 0) {
		for (let i = 0; i < n; i++) {
			const r = rows[i];
			if (r.name && names[i] !== null && r.name.text !== names[i]) {
				err(
					`Row ${i + 1} is named ${r.name.text} but point ${i + 1} is ${names[i]}.`,
					r.name.start,
					r.name.end
				);
				return null;
			}
		}
	}
	const m: number[][] = Array.from({ length: n }, () => new Array<number>(n).fill(0));
	for (let i = 0; i < n; i++) {
		for (let j = 0; j <= i; j++) {
			const v = rows[i].values[j];
			if (i === j) {
				if (v !== 0)
					diagnostics.push({
						severity: 'warning',
						message: `The distance from row ${i + 1} to itself is read as 0.`,
						span: { start: rows[i].line.start, end: rows[i].line.end, source: null }
					});
				continue;
			}
			m[i][j] = v;
			m[j][i] = v;
		}
	}
	if (full) {
		for (let i = 0; i < n; i++)
			for (let j = i + 1; j < n; j++) {
				if (rows[i].values[j] !== rows[j].values[i]) {
					const label = (k: number) => rows[k].name?.text ?? names[k] ?? `row ${k + 1}`;
					err(
						`The matrix must be symmetric: d(${label(i)}, ${label(j)}) = ${rows[i].values[j]} but d(${label(j)}, ${label(i)}) = ${rows[j].values[i]}.`,
						rows[i].line.start,
						rows[i].line.end
					);
					return null;
				}
			}
	}
	return m;
}

/** A coordinate as written in the text: the shortest exact form. */
export function coordText(v: number): string {
	return Object.is(v, -0) ? '0' : String(v);
}

/** Fixed decimals with trailing zeros kept, for matrix columns. */
function cell(v: number, decimals: number): string {
	return v.toFixed(decimals);
}

/**
 * The text for a point set. `decimals` writes coordinates with that many
 * decimals (default: exact). Matrices are written as full rows with
 * `matrixDecimals` (default 2) decimals and the point names.
 */
export function formatPointsText(
	data: {
		points: readonly Vector[];
		names: readonly (string | null)[];
		centroids?: readonly Vector[];
		xLabel?: string | null;
		yLabel?: string | null;
		matrix?: readonly (readonly number[])[] | null;
	},
	options: { decimals?: number; matrixDecimals?: number; comment?: string } = {}
): string {
	const out: string[] = [];
	const num = (v: number) =>
		options.decimals === undefined ? coordText(v) : v.toFixed(options.decimals);
	if (options.comment) for (const l of options.comment.split('\n')) out.push(`# ${l}`);
	if (data.xLabel) out.push(`x-axis: ${data.xLabel}`);
	if (data.yLabel) out.push(`y-axis: ${data.yLabel}`);
	for (const c of data.centroids ?? []) out.push(`centroid: ${num(c[0])} ${num(c[1])}`);
	data.points.forEach((p, i) => {
		const name = data.names[i];
		out.push(`${name ? `${name}: ` : ''}${num(p[0])} ${num(p[1])}`);
	});
	if (data.matrix) {
		const d = options.matrixDecimals ?? 2;
		const labels = data.matrix.map((_, i) => data.names[i] ?? '');
		const width = Math.max(0, ...labels.map((l) => l.length));
		out.push('matrix:');
		data.matrix.forEach((row, i) => {
			const label = labels[i] ? `${labels[i]}:`.padEnd(width + 1) + ' ' : '';
			out.push(label + row.map((v) => cell(v, d)).join(' '));
		});
	}
	return out.join('\n');
}

/**
 * Highlighting for CodeEditor: comments, directive words, names, numbers and
 * punctuation.
 */
export function highlightPointsText(text: string): HighlightToken[] {
	if (text.length > MAX_TEXT) return [];
	const out: HighlightToken[] = [];
	const add = (from: number, to: number, className: string) => {
		if (to > from) out.push({ from, to, className });
	};
	let inMatrix = false;
	for (const line of lines(text)) {
		if (line.end > line.start) {
			const h = head(text, line);
			let from = line.start;
			const directive = h && !inMatrix ? directiveOf(h.word) : null;
			if (h) {
				add(h.start, h.end, directive ? 'hl-keyword' : 'hl-name');
				add(h.after - 1, h.after, 'hl-punct');
				from = h.after;
			}
			if (directive === 'x-axis' || directive === 'y-axis') {
				while (from < line.end && /\s/.test(text[from])) from++;
				add(from, line.end, 'hl-string');
			} else {
				for (let i = from; i < line.end; i++) if (/[,()]/.test(text[i])) add(i, i + 1, 'hl-punct');
				for (const t of tokens(text, from, line.end))
					if (parseNumber(t.text) !== null) add(t.start, t.end, 'hl-number');
			}
			if (directive === 'matrix') inMatrix = true;
		}
		if (line.commentAt >= 0) add(line.commentAt, line.lineEnd, 'hl-comment');
	}
	return out.sort((a, b) => a.from - b.from);
}

/** "L1", or "point 12" (1-based) for an unnamed point. */
export function pointName(names: readonly (string | null)[], i: number): string {
	return names[i] ?? `point ${i + 1}`;
}

/** A short marker for plots: the name, or the 1-based index. */
export function pointTag(names: readonly (string | null)[], i: number): string {
	return names[i] ?? String(i + 1);
}
