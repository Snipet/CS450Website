/**
 * The points text format: one training example per line, `x y class`, with
 * an optional name before a colon (`S1: 44 36 "class 1"`). Spaces or commas
 * separate the fields; `#` starts a comment. Class names are words or
 * "quoted strings". An optional `classes:` line fixes the class order (and
 * then every point must use one of those classes); otherwise classes are
 * ordered by first appearance.
 *
 * Limits: MAX_POINTS points, MAX_CLASSES classes, |coordinate| ≤ MAX_COORD.
 */
import type { HighlightToken } from '$lib/components/ui/types';
import type { Diagnostic } from '../diagnostics';
import { formatNumber, makePointSet, type LabeledPoint, type PointSet } from './points';
import { isName, parseNumber, tokenize, writeName } from './tokens';

export const MAX_POINTS = 300;
export const MAX_CLASSES = 6;
export const MAX_COORD = 1_000_000;

export interface ParsedPoints {
	data: PointSet | null;
	diagnostics: Diagnostic[];
}

/** Parses points text. `data` is null when there is an error. */
export function parsePoints(text: string): ParsedPoints {
	const diagnostics: Diagnostic[] = [];
	const at = (t: { start: number; end: number }) => ({ start: t.start, end: t.end, source: null });
	const error = (message: string, t: { start: number; end: number }) =>
		diagnostics.push({ severity: 'error', message, span: at(t) });
	const warn = (message: string, t: { start: number; end: number }) =>
		diagnostics.push({ severity: 'warning', message, span: at(t) });

	const points: LabeledPoint[] = [];
	let declared: string[] | null = null;
	const seenClasses: string[] = [];
	const names = new Map<string, number>();
	let tooMany = false;
	let offset = 0;

	for (const line of text.split('\n')) {
		const lineStart = offset;
		offset += line.length + 1;
		const tokens = tokenize(line, lineStart).filter((t) => t.kind !== 'comment');
		if (!tokens.length) continue;
		const bad = tokens.find((t) => t.kind === 'bad-string');
		if (bad) {
			error('This quote is not closed.', bad);
			continue;
		}
		const lineSpan = { start: tokens[0].start, end: tokens[tokens.length - 1].end };

		// classes: a, b, c
		if (
			tokens[0].kind === 'word' &&
			tokens[0].text.toLowerCase() === 'classes' &&
			tokens[1]?.kind === 'colon'
		) {
			if (declared) {
				error('The classes are already listed on an earlier line.', lineSpan);
				continue;
			}
			const list: string[] = [];
			let ok = true;
			for (const t of tokens.slice(2)) {
				if (t.kind === 'comma') continue;
				if (!isName(t)) {
					error(`Unexpected “${t.text}” in the class list.`, t);
					ok = false;
					break;
				}
				if (list.includes(t.text)) warn(`Class “${t.text}” is listed twice.`, t);
				else list.push(t.text);
			}
			if (!ok) continue;
			if (!list.length) {
				error('List the class names after “classes:”.', lineSpan);
				continue;
			}
			if (list.length > MAX_CLASSES) {
				error(`At most ${MAX_CLASSES} classes.`, lineSpan);
				continue;
			}
			if (points.length) {
				error('Put the “classes:” line before the points.', lineSpan);
				continue;
			}
			declared = list;
			continue;
		}

		// [name:] x y class
		let rest = tokens;
		let name: string | undefined;
		if (isName(rest[0]) && rest[1]?.kind === 'colon') {
			name = rest[0].text;
			if (!name) {
				error('Empty name.', rest[0]);
				continue;
			}
			const earlier = names.get(name);
			if (earlier !== undefined) warn(`Another point is already named “${name}”.`, rest[0]);
			rest = rest.slice(2);
		}
		const fields = rest.filter((t) => t.kind !== 'comma');
		const stray = fields.find((t) => t.kind === 'colon');
		if (stray) {
			error(
				'Unexpected “:”. Write a point as x y class, with an optional name before a colon.',
				stray
			);
			continue;
		}
		if (fields.length < 3) {
			error('Expected x, y and a class, e.g. “2.5 4 red”.', lineSpan);
			continue;
		}
		if (fields.length > 3) {
			error(`Unexpected “${fields[3].text}” after the class.`, fields[3]);
			continue;
		}
		const [tx, ty, tc] = fields;
		const x = tx.kind === 'word' ? parseNumber(tx.text) : null;
		const y = ty.kind === 'word' ? parseNumber(ty.text) : null;
		if (x === null) {
			error(`“${tx.text}” is not a number.`, tx);
			continue;
		}
		if (y === null) {
			error(`“${ty.text}” is not a number.`, ty);
			continue;
		}
		if (Math.abs(x) > MAX_COORD || Math.abs(y) > MAX_COORD) {
			error(
				`Coordinates must be between −${MAX_COORD.toLocaleString('en-US')} and ${MAX_COORD.toLocaleString('en-US')}.`,
				Math.abs(x) > MAX_COORD ? tx : ty
			);
			continue;
		}
		if (!tc.text) {
			error('Empty class name.', tc);
			continue;
		}
		const label = tc.text;
		if (declared && !declared.includes(label)) {
			error(`“${label}” is not one of the listed classes (${declared.join(', ')}).`, tc);
			continue;
		}
		if (!declared && !seenClasses.includes(label)) {
			if (seenClasses.length >= MAX_CLASSES) {
				error(`At most ${MAX_CLASSES} classes.`, tc);
				continue;
			}
			seenClasses.push(label);
		}
		if (points.length >= MAX_POINTS) {
			if (!tooMany) error(`At most ${MAX_POINTS} points.`, lineSpan);
			tooMany = true;
			continue;
		}
		if (name !== undefined && !names.has(name)) names.set(name, points.length);
		points.push(name !== undefined ? { x, y, label, name } : { x, y, label });
	}

	if (!points.length && !diagnostics.some((d) => d.severity === 'error')) {
		diagnostics.push({
			severity: 'error',
			message: 'No points yet: write one point per line as x y class.'
		});
	}
	const failed = diagnostics.some((d) => d.severity === 'error');
	return { data: failed ? null : makePointSet(points, declared ?? []), diagnostics };
}

/**
 * The canonical text of a point set: a `classes:` line when the class order
 * is not the order of first appearance (or a class has no points), then one
 * line per point. Coordinates keep up to four decimals.
 */
export function formatPoints(set: PointSet): string {
	const lines: string[] = [];
	const firstSeen: string[] = [];
	for (const p of set.points) if (!firstSeen.includes(p.label)) firstSeen.push(p.label);
	const sameOrder =
		firstSeen.length === set.classes.length && firstSeen.every((c, i) => c === set.classes[i]);
	if (!sameOrder) lines.push(`classes: ${set.classes.map(writeName).join(', ')}`);
	for (const p of set.points) {
		const coords = `${formatNumber(p.x, 4).replace('−', '-')} ${formatNumber(p.y, 4).replace('−', '-')}`;
		lines.push(
			`${p.name !== undefined ? `${writeName(p.name)}: ` : ''}${coords} ${writeName(p.label)}`
		);
	}
	return lines.join('\n');
}

/** Token colors for the editor: numbers, names, classes in their plot color, comments. */
export function highlightPoints(text: string): HighlightToken[] {
	const out: HighlightToken[] = [];
	const classes: string[] = [];
	const classToken = (name: string) => {
		let i = classes.indexOf(name);
		if (i < 0) {
			classes.push(name);
			i = classes.length - 1;
		}
		return `hl-tok-${i % 6}`;
	};
	let offset = 0;
	for (const line of text.split('\n')) {
		const tokens = tokenize(line, offset);
		offset += line.length + 1;
		const isClassLine =
			tokens[0]?.kind === 'word' &&
			tokens[0].text.toLowerCase() === 'classes' &&
			tokens[1]?.kind === 'colon';
		const named = isName(tokens[0]) && tokens[1]?.kind === 'colon' && !isClassLine;
		let field = 0;
		tokens.forEach((t, i) => {
			let className: string | null = null;
			if (t.kind === 'comment') className = 'hl-comment';
			else if (t.kind === 'colon' || t.kind === 'comma') className = 'hl-punct';
			else if (isClassLine) className = i === 0 ? 'hl-keyword' : classToken(t.text);
			else if (named && i === 0) className = 'hl-name';
			else {
				field++;
				if (field <= 2) className = parseNumber(t.text) !== null ? 'hl-number' : null;
				else if (field === 3) className = classToken(t.text);
			}
			if (className) out.push({ from: t.start, to: t.end, className });
		});
	}
	return out;
}
