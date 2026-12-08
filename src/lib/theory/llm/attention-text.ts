/**
 * The attention input text: a query and, per word, its key and value vectors
 * (Large Language Models slide 18).
 *
 * ```
 * # Slide 18: the query for "it"
 * q = [1, 1]
 * animal: key [2, 1], value [1, 0]
 * street: key [0, 1], value [0, 1]
 * tired: key [1, 1], value [1, 1], masked     ← blocked by the causal mask
 * ```
 *
 * - The query line: `q` or `query`, then `=` or `:` (optional), then a vector.
 * - A word line: the word (letters, digits, _ ' -, or "quoted"), an optional
 *   colon, then `key` (or `k`) and `value` (or `v`), each followed by an
 *   optional `=` or `:` and a vector, in either order; `masked` marks a word
 *   the causal mask blocks. Commas between the parts are optional.
 * - Vectors are numbers in brackets, separated by commas or spaces.
 * - `#` starts a comment.
 *
 * Limits: MAX_ATTENTION_WORDS words, vectors of 1 to MAX_DIMENSION numbers,
 * each between −MAX_COMPONENT and MAX_COMPONENT. Errors: a missing or second
 * query, a word without a key or value, a key whose length differs from the
 * query's, values of different lengths, a word listed twice, every word
 * masked, bad numbers and unexpected text.
 */
import type { HighlightToken } from '$lib/components/ui/types';
import type { Diagnostic } from '../diagnostics';
import type { AttentionInput, AttentionWord } from './attention';
import { trim } from './format';

export const MAX_ATTENTION_WORDS = 8;
export const MAX_DIMENSION = 4;
export const MAX_COMPONENT = 10;
export const MAX_ATTENTION_CHARS = 2000;

type Kind = 'name' | 'string' | 'number' | 'punct' | 'comment' | 'bad' | 'unclosed';
interface Tok {
	kind: Kind;
	text: string;
	start: number;
	end: number;
	/** Set by the reader: how to color the token. */
	role?: 'keyword' | 'name' | 'number' | 'punct' | 'comment' | 'string';
}

const NAME = /[\p{L}\p{N}_'’-]/u;
const NUM = /^[+\-−]?(\d+\.?\d*|\.\d+)$/;

function lex(text: string, start: number, end: number): Tok[] {
	const out: Tok[] = [];
	let i = start;
	while (i < end) {
		const c = text[i];
		if (c === ' ' || c === '\t' || c === '\r') {
			i++;
			continue;
		}
		if (c === '#') {
			out.push({ kind: 'comment', text: text.slice(i, end), start: i, end, role: 'comment' });
			break;
		}
		if ('[],:='.includes(c)) {
			out.push({ kind: 'punct', text: c, start: i, end: i + 1 });
			i++;
			continue;
		}
		if (c === '"') {
			let j = i + 1;
			while (j < end && text[j] !== '"') j++;
			const closed = j < end;
			out.push({
				kind: closed ? 'string' : 'unclosed',
				text: text.slice(i + 1, j),
				start: i,
				end: closed ? j + 1 : end
			});
			i = closed ? j + 1 : end;
			continue;
		}
		const after = text[i + 1] ?? '';
		const startsNumber =
			/\d/.test(c) || (c === '.' && /\d/.test(after)) || (/[+\-−]/.test(c) && /[\d.]/.test(after));
		if (startsNumber) {
			let j = i + 1;
			while (j < end && /[\d.]/.test(text[j])) j++;
			if (j < end && /[\p{L}_]/u.test(text[j])) {
				// Letters glued to digits ("2nd"): a name.
				while (j < end && NAME.test(text[j])) j++;
				out.push({ kind: 'name', text: text.slice(i, j), start: i, end: j });
			} else {
				const t = text.slice(i, j);
				out.push({ kind: NUM.test(t) ? 'number' : 'bad', text: t, start: i, end: j });
			}
			i = j;
			continue;
		}
		if (NAME.test(c)) {
			let j = i + 1;
			while (j < end && NAME.test(text[j])) j++;
			const t = text.slice(i, j);
			out.push({ kind: NUM.test(t) ? 'number' : 'name', text: t, start: i, end: j });
			i = j;
			continue;
		}
		out.push({ kind: 'bad', text: c, start: i, end: i + 1 });
		i++;
	}
	return out;
}

function forEachLine(text: string, fn: (start: number, end: number) => void) {
	let start = 0;
	for (let i = 0; i <= text.length; i++) {
		if (i === text.length || text[i] === '\n') {
			fn(start, i);
			start = i + 1;
		}
	}
}

interface ParsedVector {
	values: number[];
	start: number;
	end: number;
}

class LineReader {
	i = 0;
	constructor(
		readonly toks: Tok[],
		readonly diagnostics: Diagnostic[]
	) {}

	peek(): Tok | undefined {
		const t = this.toks[this.i];
		return t && t.kind !== 'comment' ? t : undefined;
	}
	next(): Tok | undefined {
		const t = this.peek();
		if (t) this.i++;
		return t;
	}
	error(message: string, start: number, end: number) {
		this.diagnostics.push({ severity: 'error', message, span: { start, end, source: null } });
	}
	/** Skips an optional `=` or `:`. */
	separator() {
		const t = this.peek();
		if (t && t.kind === 'punct' && (t.text === '=' || t.text === ':')) {
			t.role = 'punct';
			this.i++;
		}
	}
	vector(what: string, after: Tok): ParsedVector | null {
		const open = this.peek();
		if (!open || open.text !== '[') {
			const at = open ?? after;
			this.error(`Write the ${what} as numbers in brackets, e.g. [2, 1].`, at.start, at.end);
			return null;
		}
		open.role = 'punct';
		this.i++;
		const values: number[] = [];
		for (;;) {
			const t = this.peek();
			if (!t) {
				this.error(`The ${what} has no closing bracket.`, open.start, open.end);
				return null;
			}
			this.i++;
			if (t.kind === 'punct' && t.text === ']') {
				t.role = 'punct';
				break;
			}
			if (t.kind === 'punct' && t.text === ',') {
				t.role = 'punct';
				continue;
			}
			if (t.kind === 'number') {
				t.role = 'number';
				const x = Number(t.text.replace('−', '-'));
				if (Math.abs(x) > MAX_COMPONENT) {
					this.error(`Numbers are between −${MAX_COMPONENT} and ${MAX_COMPONENT}.`, t.start, t.end);
					return null;
				}
				values.push(x);
				continue;
			}
			this.error(`“${t.text}” is not a number.`, t.start, t.end);
			return null;
		}
		const close = this.toks[this.i - 1];
		if (values.length === 0) {
			this.error(`The ${what} is empty.`, open.start, close.end);
			return null;
		}
		if (values.length > MAX_DIMENSION) {
			this.error(`Vectors have at most ${MAX_DIMENSION} numbers.`, open.start, close.end);
			return null;
		}
		return { values, start: open.start, end: close.end };
	}
}

interface WordLine {
	word: string;
	start: number;
	end: number;
	key: ParsedVector;
	value: ParsedVector;
	masked: boolean;
}

export interface ParsedAttention {
	input: AttentionInput | null;
	diagnostics: Diagnostic[];
}

const QUERY_WORDS = new Set(['q', 'query']);
const KEY_WORDS = new Set(['key', 'k']);
const VALUE_WORDS = new Set(['value', 'v']);

/** Reads one line into the query or a word (tokens get their highlight roles). */
function readLine(
	toks: Tok[],
	diagnostics: Diagnostic[]
): { query: ParsedVector & { tok: Tok } } | { word: WordLine } | null {
	const r = new LineReader(toks, diagnostics);
	const first = r.next();
	if (!first) return null;
	if (first.kind === 'unclosed') {
		r.error('Unclosed quote.', first.start, first.end);
		return null;
	}
	if (first.kind === 'bad') {
		r.error(`Unexpected “${first.text}”.`, first.start, first.end);
		return null;
	}
	if (first.kind !== 'name' && first.kind !== 'string') {
		r.error('Start a line with q (the query) or a word.', first.start, first.end);
		return null;
	}
	const second = r.peek();
	const third = r.toks[r.i + 1];
	const isQuery =
		first.kind === 'name' &&
		QUERY_WORDS.has(first.text.toLowerCase()) &&
		(second?.text === '[' ||
			((second?.text === '=' || second?.text === ':') && third?.text === '['));
	if (isQuery) {
		first.role = 'keyword';
		r.separator();
		const v = r.vector('query', first);
		if (!v) return null;
		const rest = r.peek();
		if (rest) {
			r.error(`Unexpected “${rest.text}” after the query.`, rest.start, rest.end);
			return null;
		}
		return { query: { ...v, tok: first } };
	}
	first.role = first.kind === 'string' ? 'string' : 'name';
	if (!first.text.trim()) {
		r.error('The word is empty.', first.start, first.end);
		return null;
	}
	const colon = r.peek();
	if (colon?.kind === 'punct' && colon.text === ':') {
		colon.role = 'punct';
		r.i++;
	}
	let key: ParsedVector | null = null;
	let value: ParsedVector | null = null;
	let masked = false;
	for (;;) {
		const t = r.next();
		if (!t) break;
		if (t.kind === 'punct' && t.text === ',') {
			t.role = 'punct';
			continue;
		}
		const lower = t.kind === 'name' ? t.text.toLowerCase() : '';
		if (KEY_WORDS.has(lower) || VALUE_WORDS.has(lower)) {
			t.role = 'keyword';
			const isKey = KEY_WORDS.has(lower);
			if ((isKey && key) || (!isKey && value)) {
				r.error(`A second ${isKey ? 'key' : 'value'} for “${first.text}”.`, t.start, t.end);
				return null;
			}
			r.separator();
			const v = r.vector(isKey ? 'key' : 'value', t);
			if (!v) return null;
			if (isKey) key = v;
			else value = v;
			continue;
		}
		if (lower === 'masked') {
			t.role = 'keyword';
			masked = true;
			continue;
		}
		r.error(
			`Unexpected “${t.text}”: write key [..] and value [..] after the word.`,
			t.start,
			t.end
		);
		return null;
	}
	const lineEnd = toks.filter((t) => t.kind !== 'comment').at(-1)!.end;
	if (!key || !value) {
		r.error(
			`“${first.text}” needs a ${!key && !value ? 'key and a value' : !key ? 'key' : 'value'}, e.g. ${first.text}: key [2, 1], value [1, 0].`,
			first.start,
			lineEnd
		);
		return null;
	}
	return { word: { word: first.text, start: first.start, end: first.end, key, value, masked } };
}

/** Parses attention text. `input` is null when there is an error. */
export function parseAttention(text: string): ParsedAttention {
	const diagnostics: Diagnostic[] = [];
	if (text.length > MAX_ATTENTION_CHARS) {
		diagnostics.push({
			severity: 'error',
			message: `The text is longer than ${MAX_ATTENTION_CHARS.toLocaleString('en-US')} characters.`
		});
		return { input: null, diagnostics };
	}
	let query: (ParsedVector & { tok: Tok }) | null = null;
	const words: WordLine[] = [];
	const err = (message: string, start: number, end: number) =>
		diagnostics.push({ severity: 'error', message, span: { start, end, source: null } });
	forEachLine(text, (start, end) => {
		const line = readLine(lex(text, start, end), diagnostics);
		if (!line) return;
		if ('query' in line) {
			if (query) err('A second query: write q once.', line.query.tok.start, line.query.end);
			else query = line.query;
			return;
		}
		if (words.some((w) => w.word === line.word.word)) {
			err(`“${line.word.word}” is listed twice.`, line.word.start, line.word.end);
			return;
		}
		words.push(line.word);
	});
	const q = query as (ParsedVector & { tok: Tok }) | null;
	if (!q && !diagnostics.length) err('Write the query first, e.g. q = [1, 1].', 0, 0);
	if (words.length === 0 && !diagnostics.length)
		diagnostics.push({
			severity: 'error',
			message:
				'List at least one word with its key and value, e.g. animal: key [2, 1], value [1, 0].'
		});
	if (words.length > MAX_ATTENTION_WORDS)
		err(
			`At most ${MAX_ATTENTION_WORDS} words.`,
			words[MAX_ATTENTION_WORDS].start,
			words[MAX_ATTENTION_WORDS].end
		);
	if (q) {
		for (const w of words)
			if (w.key.values.length !== q.values.length)
				err(
					`The key of “${w.word}” has ${w.key.values.length} number${w.key.values.length === 1 ? '' : 's'}; the query has ${q.values.length}.`,
					w.key.start,
					w.key.end
				);
	}
	const dv = words[0]?.value.values.length;
	for (const w of words.slice(1))
		if (w.value.values.length !== dv)
			err(
				`The value of “${w.word}” has ${w.value.values.length} number${w.value.values.length === 1 ? '' : 's'}; the first value has ${dv}.`,
				w.value.start,
				w.value.end
			);
	if (words.length > 0 && words.every((w) => w.masked))
		diagnostics.push({
			severity: 'error',
			message: 'Every word is masked: at least one word must be visible to the query.'
		});
	if (!q || diagnostics.some((d) => d.severity === 'error')) return { input: null, diagnostics };
	const out: AttentionWord[] = words.map((w) => ({
		word: w.word,
		key: w.key.values,
		value: w.value.values,
		...(w.masked ? { masked: true } : {})
	}));
	return { input: { query: q.values, words: out }, diagnostics };
}

const vec = (v: readonly number[]) => `[${v.map((x) => trim(x, 4).replace('−', '-')).join(', ')}]`;

/** Canonical text for an input (round-trips through parseAttention). */
export function formatAttention(input: AttentionInput): string {
	const name = (w: string) => (/^[\p{L}\p{N}_'’-]+$/u.test(w) && !NUM.test(w) ? w : `"${w}"`);
	return [
		`q = ${vec(input.query)}`,
		...input.words.map(
			(w) =>
				`${name(w.word)}: key ${vec(w.key)}, value ${vec(w.value)}${w.masked ? ', masked' : ''}`
		)
	].join('\n');
}

const CLASS: Record<NonNullable<Tok['role']>, string> = {
	keyword: 'hl-keyword',
	name: 'hl-name',
	number: 'hl-number',
	punct: 'hl-punct',
	comment: 'hl-comment',
	string: 'hl-string'
};

/** Token coloring for the CodeEditor. */
export function highlightAttention(text: string): HighlightToken[] {
	const out: HighlightToken[] = [];
	const sink: Diagnostic[] = [];
	forEachLine(text, (start, end) => {
		const toks = lex(text, start, end);
		readLine(toks, sink);
		for (const t of toks) {
			const role = t.role ?? (t.kind === 'number' ? 'number' : t.kind === 'punct' ? 'punct' : null);
			if (role) out.push({ from: t.start, to: t.end, className: CLASS[role] });
		}
	});
	return out;
}
