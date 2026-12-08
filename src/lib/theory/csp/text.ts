/**
 * The CSP text format: variables with their domains, then constraints, one
 * per line (or several joined by `∧`, `&` or `;`). `#` starts a comment.
 *
 * ```
 * A, B, C, D, E in {1, 2, 3, 4}     # variables and their domain (also: A B C in 1..4, ∈)
 * WA, NT, SA in {red, green, blue}  # values are whole numbers or words
 * B != 3                            # a unary constraint
 * A != B                            # binary: =  != (≠, <>)  <  <= (≤)  >  >= (≥)
 * (C < D) ∧ (A = D)                 # several on a line, as written on the slides
 * O + O = R + 10 * X1               # arithmetic: + − * on numbers, |…| absolute value
 * alldiff(T, W, O, F, U, R)         # every pair different (also Alldiff)
 * queens(Q1, Q2, Q3, Q4)            # non-threatening(Qi, Qj) for every pair: the queen in row i is in column Qi
 * (WA, NT) in {(red, green), (red, blue), (green, red)}   # allowed combinations
 * 1A[3] = 2D[1]                     # letters of word values (1-based); len(1A) = 3
 * ```
 *
 * - Names are words of letters, digits, `_` and `'`; a word of digits only is
 *   a number. A name in a constraint is a variable if it is declared, else a
 *   value of some domain (`WA != red`).
 * - Variable order is the order of declaration; a variable declared again
 *   takes the later domain (warning). Constraint order is the order written;
 *   `queens(…)` adds its pairs in the order (1, 2), (1, 3), …, (2, 3), ….
 * - `<`, `≤`, `>`, `≥` and arithmetic need variables whose values are all
 *   numbers; `X[k]` and `len(X)` need word values.
 * - Limits: `MAX_VARIABLES`, `MAX_DOMAIN_SIZE`, `MAX_CONSTRAINTS`,
 *   `MAX_TEXT_LENGTH`. Problems are diagnostics with spans; `csp` is null when
 *   there is an error.
 */
import type { HighlightToken } from '$lib/components/ui/types';
import type { Diagnostic, Span } from '../diagnostics';
import type { Constraint, Csp, CspVariable, Value } from './types';

export const MAX_VARIABLES = 100;
export const MAX_DOMAIN_SIZE = 60;
export const MAX_CONSTRAINTS = 1000;
export const MAX_TEXT_LENGTH = 20_000;

// ---------------------------------------------------------------------------
// Lexer
// ---------------------------------------------------------------------------

type TokKind =
	| 'name'
	| 'number'
	| 'rel'
	| 'op'
	| 'lparen'
	| 'rparen'
	| 'lbrace'
	| 'rbrace'
	| 'lbracket'
	| 'rbracket'
	| 'comma'
	| 'bar'
	| 'range'
	| 'and'
	| 'in'
	| 'comment'
	| 'bad';

type Role = 'keyword' | 'variable' | 'value' | 'number' | 'operator' | 'punct' | 'comment';

interface Tok {
	kind: TokKind;
	start: number;
	end: number;
	text: string;
	role?: Role;
}

const NAME = /[\p{L}\p{N}_']+/uy;
const DIGITS = /^\d+$/;

const RELATIONS: [string, Rel][] = [
	['!=', '≠'],
	['<>', '≠'],
	['<=', '≤'],
	['>=', '≥'],
	['==', '='],
	['=<', '≤'],
	['=>', '≥'],
	['≠', '≠'],
	['≤', '≤'],
	['≥', '≥'],
	['=', '='],
	['<', '<'],
	['>', '>']
];

function lexLine(text: string, start: number, end: number): Tok[] {
	const toks: Tok[] = [];
	const push = (kind: TokKind, from: number, to: number) =>
		toks.push({ kind, start: from, end: to, text: text.slice(from, to) });
	let i = start;
	outer: while (i < end) {
		const c = text[i];
		if (/\s/.test(c)) {
			i++;
			continue;
		}
		if (c === '#') {
			push('comment', i, end);
			break;
		}
		NAME.lastIndex = i;
		const m = NAME.exec(text);
		if (m && m.index === i && m[0].length > 0 && i + m[0].length <= end) {
			const word = m[0];
			const kind: TokKind = DIGITS.test(word) ? 'number' : word === 'in' ? 'in' : 'name';
			push(kind, i, i + word.length);
			i += word.length;
			continue;
		}
		for (const [sym] of RELATIONS) {
			if (text.startsWith(sym, i) && i + sym.length <= end) {
				// "=>" and "=<" only as relations; "<>" is "not equal".
				push('rel', i, i + sym.length);
				i += sym.length;
				continue outer;
			}
		}
		if (text.startsWith('..', i)) {
			push('range', i, i + 2);
			i += 2;
			continue;
		}
		if (text.startsWith('&&', i)) {
			push('and', i, i + 2);
			i += 2;
			continue;
		}
		const single: Record<string, TokKind> = {
			'(': 'lparen',
			')': 'rparen',
			'{': 'lbrace',
			'}': 'rbrace',
			'[': 'lbracket',
			']': 'rbracket',
			',': 'comma',
			'|': 'bar',
			'+': 'op',
			'-': 'op',
			'−': 'op',
			'*': 'op',
			'·': 'op',
			'×': 'op',
			';': 'and',
			'∧': 'and',
			'&': 'and',
			'∈': 'in',
			'…': 'range'
		};
		const kind = single[c];
		push(kind ?? 'bad', i, i + 1);
		i++;
	}
	return toks;
}

/** Calls `fn(start, end)` for each line of `text` (without the newline). */
function forEachLine(text: string, fn: (start: number, end: number) => void) {
	let start = 0;
	while (start <= text.length) {
		let end = text.indexOf('\n', start);
		if (end < 0) end = text.length;
		fn(start, end);
		start = end + 1;
	}
}

// ---------------------------------------------------------------------------
// Expressions
// ---------------------------------------------------------------------------

export type Rel = '=' | '≠' | '<' | '≤' | '>' | '≥';

type Ast =
	| { t: 'num'; v: number; span: Span }
	| { t: 'name'; name: string; tok: Tok; span: Span }
	| { t: 'index'; name: string; tok: Tok; k: number; span: Span }
	| { t: 'len'; name: string; tok: Tok; span: Span }
	| { t: 'abs'; e: Ast; span: Span }
	| { t: 'neg'; e: Ast; span: Span }
	| { t: 'bin'; op: '+' | '-' | '*'; a: Ast; b: Ast; span: Span };

const relOf = (tok: Tok): Rel => RELATIONS.find(([s]) => s === tok.text)?.[1] ?? '=';

class ParseError extends Error {
	constructor(
		message: string,
		readonly at: Tok | Span | null
	) {
		super(message);
	}
}

const spanOf = (a: { start: number; end: number }, b?: { start: number; end: number }): Span => ({
	start: a.start,
	end: (b ?? a).end,
	source: null
});

/** Recursive-descent parser over the tokens of one part of a line. */
class ExprParser {
	i = 0;
	constructor(
		readonly toks: Tok[],
		readonly whole: Span
	) {}

	peek(): Tok | undefined {
		return this.toks[this.i];
	}
	next(): Tok {
		const t = this.toks[this.i++];
		if (!t) throw new ParseError('Unexpected end of the constraint', this.endSpan());
		return t;
	}
	endSpan(): Span {
		const last = this.toks[this.toks.length - 1];
		return last ? spanOf({ start: last.end, end: last.end }) : this.whole;
	}
	expect(kind: TokKind, what: string): Tok {
		const t = this.peek();
		if (!t || t.kind !== kind) throw new ParseError(`Expected ${what}`, t ?? this.endSpan());
		this.i++;
		return t;
	}

	/** expr := ['-'] term (('+' | '-') term)* */
	expr(): Ast {
		let first: Ast;
		const t = this.peek();
		if (t && t.kind === 'op' && (t.text === '-' || t.text === '−')) {
			this.i++;
			t.role = 'operator';
			const e = this.term();
			first = { t: 'neg', e, span: spanOf(t, e.span) };
		} else first = this.term();
		let left = first;
		for (;;) {
			const op = this.peek();
			if (!op || op.kind !== 'op' || !['+', '-', '−'].includes(op.text)) break;
			this.i++;
			op.role = 'operator';
			const right = this.term();
			left = {
				t: 'bin',
				op: op.text === '+' ? '+' : '-',
				a: left,
				b: right,
				span: spanOf(left.span, right.span)
			};
		}
		return left;
	}

	/** term := factor (('*' | '·' | '×') factor)* */
	term(): Ast {
		let left = this.factor();
		for (;;) {
			const op = this.peek();
			if (!op || op.kind !== 'op' || !['*', '·', '×'].includes(op.text)) break;
			this.i++;
			op.role = 'operator';
			const right = this.factor();
			left = { t: 'bin', op: '*', a: left, b: right, span: spanOf(left.span, right.span) };
		}
		return left;
	}

	factor(): Ast {
		const t = this.next();
		switch (t.kind) {
			case 'number':
				t.role = 'number';
				return { t: 'num', v: Number(t.text), span: spanOf(t) };
			case 'name': {
				const after = this.peek();
				if (t.text.toLowerCase() === 'len' && after?.kind === 'lparen') {
					t.role = 'keyword';
					after.role = 'punct';
					this.i++;
					const n = this.expect('name', 'a variable name in len(…)');
					const close = this.expect('rparen', '")"');
					close.role = 'punct';
					return { t: 'len', name: n.text, tok: n, span: spanOf(t, close) };
				}
				if (after?.kind === 'lbracket') {
					after.role = 'punct';
					this.i++;
					const k = this.expect('number', 'a letter position such as [1]');
					k.role = 'number';
					const close = this.expect('rbracket', '"]"');
					close.role = 'punct';
					const pos = Number(k.text);
					if (pos < 1) throw new ParseError('Letter positions start at 1', k);
					return { t: 'index', name: t.text, tok: t, k: pos, span: spanOf(t, close) };
				}
				return { t: 'name', name: t.text, tok: t, span: spanOf(t) };
			}
			case 'bar': {
				t.role = 'operator';
				const e = this.expr();
				const close = this.expect('bar', 'a closing "|"');
				close.role = 'operator';
				return { t: 'abs', e, span: spanOf(t, close) };
			}
			case 'lparen': {
				t.role = 'punct';
				const e = this.expr();
				const close = this.expect('rparen', '")"');
				close.role = 'punct';
				return e;
			}
			default:
				throw new ParseError(`Unexpected "${t.text}"`, t);
		}
	}
}

const PRECEDENCE = { '+': 1, '-': 1, '*': 2 } as const;

function printAst(a: Ast, varName: (name: string) => string): string {
	const p = (x: Ast, min: number): string => {
		const s = printAst(x, varName);
		return x.t === 'bin' && PRECEDENCE[x.op] < min ? `(${s})` : s;
	};
	switch (a.t) {
		case 'num':
			return String(a.v);
		case 'name':
			return varName(a.name);
		case 'index':
			return `${varName(a.name)}[${a.k}]`;
		case 'len':
			return `len(${varName(a.name)})`;
		case 'abs':
			return `|${printAst(a.e, varName)}|`;
		case 'neg':
			return `−${p(a.e, 2)}`;
		case 'bin': {
			const sym = a.op === '+' ? '+' : a.op === '-' ? '−' : '*';
			const lp = PRECEDENCE[a.op];
			return `${p(a.a, lp)} ${sym} ${p(a.b, a.op === '-' ? lp + 1 : lp)}`;
		}
	}
}

// ---------------------------------------------------------------------------
// Parser
// ---------------------------------------------------------------------------

export interface CspParse {
	csp: Csp | null;
	diagnostics: Diagnostic[];
}

interface Declared {
	name: string;
	domain: Value[];
	tok: Tok;
}

type ValueType = 'num' | 'word' | 'any';

/** Splits a line's tokens at top-level `∧`, `&`, `&&` and `;`. */
function splitParts(toks: Tok[]): Tok[][] {
	const parts: Tok[][] = [[]];
	let depth = 0;
	for (const t of toks) {
		if (t.kind === 'lparen' || t.kind === 'lbrace' || t.kind === 'lbracket') depth++;
		else if (t.kind === 'rparen' || t.kind === 'rbrace' || t.kind === 'rbracket')
			depth = Math.max(0, depth - 1);
		if (t.kind === 'and' && depth === 0) {
			t.role = 'operator';
			parts.push([]);
		} else parts[parts.length - 1].push(t);
	}
	return parts.filter((p) => p.length > 0);
}

/** Index of the first top-level token of `kind`, or -1. */
function topLevel(toks: Tok[], kind: TokKind): number {
	let depth = 0;
	for (let i = 0; i < toks.length; i++) {
		const t = toks[i];
		if (t.kind === 'lparen' || t.kind === 'lbrace' || t.kind === 'lbracket') depth++;
		else if (t.kind === 'rparen' || t.kind === 'rbrace' || t.kind === 'rbracket') depth--;
		else if (depth === 0 && t.kind === kind) return i;
	}
	return -1;
}

/** Whether toks[0] is "(" and its matching ")" is the last token. */
function wrapped(toks: Tok[]): boolean {
	if (toks.length < 2 || toks[0].kind !== 'lparen' || toks[toks.length - 1].kind !== 'rparen')
		return false;
	let depth = 0;
	for (let i = 0; i < toks.length; i++) {
		const k = toks[i].kind;
		if (k === 'lparen' || k === 'lbrace' || k === 'lbracket') depth++;
		else if (k === 'rparen' || k === 'rbrace' || k === 'rbracket') depth--;
		if (depth === 0 && i < toks.length - 1) return false;
	}
	return true;
}

/** Parses a value list `{a, b, c}` or a range `lo..hi`, starting at toks[0]. */
function parseValues(toks: Tok[], whole: Span): { values: Value[]; dupes: Tok[] } {
	if (!toks.length) throw new ParseError('Expected a domain such as {1, 2, 3} or 1..4', whole);
	if (toks[0].kind === 'lbrace') {
		toks[0].role = 'punct';
		const close = toks[toks.length - 1];
		if (close.kind !== 'rbrace')
			throw new ParseError('Expected "}" at the end of the domain', close);
		close.role = 'punct';
		const inner = toks.slice(1, -1);
		const values: Value[] = [];
		const dupes: Tok[] = [];
		let expectValue = true;
		for (let i = 0; i < inner.length; i++) {
			const t = inner[i];
			if (t.kind === 'comma') {
				t.role = 'punct';
				if (expectValue) throw new ParseError('Expected a value before ","', t);
				expectValue = true;
				continue;
			}
			let v: Value;
			if (
				t.kind === 'op' &&
				(t.text === '-' || t.text === '−') &&
				inner[i + 1]?.kind === 'number'
			) {
				t.role = 'number';
				inner[i + 1].role = 'number';
				v = -Number(inner[i + 1].text);
				i++;
			} else if (t.kind === 'number') {
				t.role = 'number';
				v = Number(t.text);
			} else if (t.kind === 'name') {
				t.role = 'value';
				v = t.text;
			} else throw new ParseError(`Unexpected "${t.text}" in the domain`, t);
			if (values.includes(v)) dupes.push(t);
			else values.push(v);
			expectValue = false;
		}
		return { values, dupes };
	}
	// lo..hi
	const num = (at: number): { v: number; next: number } | null => {
		const t = toks[at];
		if (!t) return null;
		if (t.kind === 'number') {
			t.role = 'number';
			return { v: Number(t.text), next: at + 1 };
		}
		if (t.kind === 'op' && (t.text === '-' || t.text === '−') && toks[at + 1]?.kind === 'number') {
			t.role = 'number';
			toks[at + 1].role = 'number';
			return { v: -Number(toks[at + 1].text), next: at + 2 };
		}
		return null;
	};
	const lo = num(0);
	if (!lo) throw new ParseError('Expected a domain such as {1, 2, 3} or 1..4', toks[0]);
	const dots = toks[lo.next];
	if (!dots || dots.kind !== 'range')
		throw new ParseError('Expected ".." in a range such as 1..4', dots ?? toks[0]);
	dots.role = 'operator';
	const hi = num(lo.next + 1);
	if (!hi) throw new ParseError('Expected the last number of the range', toks[lo.next + 1] ?? dots);
	if (hi.next < toks.length)
		throw new ParseError(`Unexpected "${toks[hi.next].text}"`, toks[hi.next]);
	if (hi.v < lo.v)
		throw new ParseError('The range ends before it starts', spanOf(toks[0], toks[toks.length - 1]));
	if (hi.v - lo.v + 1 > MAX_DOMAIN_SIZE)
		throw new ParseError(
			`A domain has at most ${MAX_DOMAIN_SIZE} values`,
			spanOf(toks[0], toks[toks.length - 1])
		);
	const values: Value[] = [];
	for (let v = lo.v; v <= hi.v; v++) values.push(v);
	return { values, dupes: [] };
}

/** Comma- or space-separated names in `toks` (used for declarations and argument lists). */
function nameList(toks: Tok[], what: string): Tok[] {
	const names: Tok[] = [];
	let expectName = true;
	for (const t of toks) {
		if (t.kind === 'comma') {
			t.role = 'punct';
			if (expectName) throw new ParseError(`Expected ${what} before ","`, t);
			expectName = true;
			continue;
		}
		if (t.kind !== 'name') throw new ParseError(`Expected ${what}, found "${t.text}"`, t);
		names.push(t);
		expectName = false;
	}
	if (!names.length) throw new ParseError(`Expected ${what}`, toks[0] ?? null);
	return names;
}

/** Splits an argument list `( a, b, c )` at toks[start] (an "("), returning the names. */
function argList(toks: Tok[], start: number, what: string): Tok[] {
	const open = toks[start];
	if (!open || open.kind !== 'lparen') throw new ParseError('Expected "("', open ?? null);
	const close = toks[toks.length - 1];
	if (close.kind !== 'rparen') throw new ParseError('Expected ")" at the end', close);
	open.role = 'punct';
	close.role = 'punct';
	return nameList(toks.slice(start + 1, -1), what);
}

const isNum = (v: Value | undefined): v is number => typeof v === 'number';

/** Parses CSP text. See the module comment for the format. */
export function parseCspText(text: string): CspParse {
	const diagnostics: Diagnostic[] = [];
	if (text.length > MAX_TEXT_LENGTH) {
		diagnostics.push({
			severity: 'error',
			message: `The text is too long (at most ${MAX_TEXT_LENGTH.toLocaleString('en-US')} characters).`,
			span: { start: MAX_TEXT_LENGTH, end: text.length, source: null }
		});
		return { csp: null, diagnostics };
	}
	const r = readText(text, diagnostics);
	return r;
}

interface PendingConstraint {
	toks: Tok[];
	span: Span;
}

function readText(text: string, diagnostics: Diagnostic[], tokSink?: Tok[]): CspParse {
	const fail = (e: unknown) => {
		if (e instanceof ParseError) {
			const at = e.at;
			const span: Span | undefined = at ? ('kind' in at ? spanOf(at) : at) : undefined;
			diagnostics.push({ severity: 'error', message: e.message + '.', span });
		} else throw e;
	};

	// Pass 1: lex, split into parts, read domain declarations.
	const declared: Declared[] = [];
	const byName = new Map<string, Declared>();
	const pending: PendingConstraint[] = [];
	let tooManyVars = false;

	forEachLine(text, (start, end) => {
		const toks = lexLine(text, start, end);
		if (tokSink) tokSink.push(...toks);
		const code = toks.filter((t) => {
			if (t.kind === 'comment') {
				t.role = 'comment';
				return false;
			}
			return true;
		});
		for (const bad of code.filter((t) => t.kind === 'bad'))
			diagnostics.push({
				severity: 'error',
				message: `Unexpected character "${bad.text}".`,
				span: spanOf(bad)
			});
		if (code.some((t) => t.kind === 'bad')) return;
		for (const part of splitParts(code)) {
			const span = spanOf(part[0], part[part.length - 1]);
			const inAt = topLevel(part, 'in');
			if (inAt > 0 && part[0].kind !== 'lparen') {
				part[inAt].role = 'keyword';
				try {
					const names = nameList(part.slice(0, inAt), 'a variable name');
					const { values, dupes } = parseValues(part.slice(inAt + 1), span);
					for (const d of dupes)
						diagnostics.push({
							severity: 'warning',
							message: `"${d.text}" is already in this domain; ignored.`,
							span: spanOf(d)
						});
					for (const n of names) {
						n.role = 'variable';
						const prev = byName.get(n.text);
						if (prev) {
							diagnostics.push({
								severity: 'warning',
								message: `${n.text} is declared again; its domain is now ${formatDomain(values)}.`,
								span: spanOf(n)
							});
							prev.domain = values;
						} else {
							if (declared.length >= MAX_VARIABLES) {
								if (!tooManyVars)
									diagnostics.push({
										severity: 'error',
										message: `Too many variables (at most ${MAX_VARIABLES}).`,
										span: spanOf(n)
									});
								tooManyVars = true;
								continue;
							}
							const d: Declared = { name: n.text, domain: values, tok: n };
							declared.push(d);
							byName.set(n.text, d);
						}
					}
				} catch (e) {
					fail(e);
				}
			} else pending.push({ toks: part, span });
		}
	});

	if (!declared.length && !diagnostics.some((d) => d.severity === 'error'))
		diagnostics.push({
			severity: 'error',
			message: 'No variables: declare some with a line such as "A, B, C in {1, 2, 3}".'
		});

	const varIndex = new Map(declared.map((d, i) => [d.name, i]));
	const allValues = new Set<Value>(declared.flatMap((d) => d.domain));
	const typeOf = (i: number): ValueType => {
		const dom = declared[i].domain;
		if (dom.every((v) => typeof v === 'number')) return 'num';
		if (dom.every((v) => typeof v === 'string')) return 'word';
		return 'any';
	};

	// Pass 2: constraints.
	const constraints: Constraint[] = [];
	let tooMany = false;
	const add = (c: Omit<Constraint, 'id'>) => {
		if (constraints.length >= MAX_CONSTRAINTS) {
			if (!tooMany)
				diagnostics.push({
					severity: 'error',
					message: `Too many constraints (at most ${MAX_CONSTRAINTS}).`,
					span: c.span
				});
			tooMany = true;
			return;
		}
		constraints.push({ ...c, id: constraints.length });
	};

	const variableTok = (t: Tok): number => {
		const i = varIndex.get(t.text);
		if (i === undefined) {
			if (allValues.has(t.text) || DIGITS.test(t.text))
				throw new ParseError(`"${t.text}" is a value, not a variable`, t);
			throw new ParseError(
				`${t.text} is not a declared variable (declare it with "${t.text} in {…}")`,
				t
			);
		}
		t.role = 'variable';
		return i;
	};

	for (const p of pending) {
		try {
			readConstraint(p.toks, p.span);
		} catch (e) {
			fail(e);
		}
	}

	function readConstraint(toks0: Tok[], span: Span) {
		let toks = toks0;
		while (wrapped(toks) && topLevel(toks.slice(1, -1), 'rel') >= 0) {
			toks[0].role = 'punct';
			toks[toks.length - 1].role = 'punct';
			toks = toks.slice(1, -1);
		}
		const head = toks[0];
		const lower = head.kind === 'name' ? head.text.toLowerCase() : '';
		// Table constraint: (X, Y) in {(a, b), …}
		const inAt = topLevel(toks, 'in');
		if (head.kind === 'lparen' && inAt > 0) {
			toks[inAt].role = 'keyword';
			const scopeToks = argList(toks.slice(0, inAt), 0, 'a variable name');
			const scope = scopeToks.map(variableTok);
			if (new Set(scope).size !== scope.length)
				throw new ParseError(
					'A variable appears twice in the scope',
					spanOf(toks[0], toks[inAt - 1])
				);
			const tuples = readTuples(toks.slice(inAt + 1), scope.length, span);
			for (const [vals, at] of tuples)
				vals.forEach((v, k) => {
					if (!declared[scope[k]].domain.includes(v))
						diagnostics.push({
							severity: 'warning',
							message: `${formatValue(v)} is not in the domain of ${declared[scope[k]].name}.`,
							span: spanOf(at)
						});
				});
			const allowed = new Set(tuples.map(([vals]) => tupleKey(vals)));
			const names = scope.map((i) => declared[i].name);
			const label = `(${names.join(', ')}) ∈ {${tuples.map(([vals]) => `(${vals.map(formatValue).join(', ')})`).join(', ')}}`;
			add({
				label,
				kind: 'table',
				scope,
				span,
				check: (vals) =>
					vals.some((v) => v === undefined) ? undefined : allowed.has(tupleKey(vals as Value[]))
			});
			return;
		}
		if (
			(lower === 'alldiff' || lower === 'alldifferent' || lower === 'all_different') &&
			toks[1]?.kind === 'lparen'
		) {
			head.role = 'keyword';
			const args = argList(toks, 1, 'a variable name');
			const scope = args.map(variableTok);
			if (new Set(scope).size !== scope.length)
				throw new ParseError('A variable appears twice in Alldiff', span);
			if (scope.length < 2) throw new ParseError('Alldiff needs at least two variables', span);
			add({
				label: `Alldiff(${scope.map((i) => declared[i].name).join(', ')})`,
				kind: 'alldiff',
				scope,
				span,
				check: alldiffCheck
			});
			return;
		}
		if (lower === 'queens' && toks[1]?.kind === 'lparen') {
			head.role = 'keyword';
			const args = argList(toks, 1, 'a variable name');
			const scope = args.map(variableTok);
			if (new Set(scope).size !== scope.length)
				throw new ParseError('A variable appears twice in queens(…)', span);
			if (scope.length < 2) throw new ParseError('queens(…) needs at least two variables', span);
			for (const i of scope)
				if (typeOf(i) !== 'num')
					throw new ParseError(
						`queens(…) needs column numbers: ${declared[i].name} has values that are not numbers`,
						args[scope.indexOf(i)]
					);
			for (let a = 0; a < scope.length; a++)
				for (let b = a + 1; b < scope.length; b++) {
					const rows = b - a;
					add({
						label: `non-threatening(${declared[scope[a]].name}, ${declared[scope[b]].name})`,
						kind: 'queens',
						scope: [scope[a], scope[b]],
						span,
						check: ([x, y]) =>
							x === undefined || y === undefined
								? undefined
								: x !== y && Math.abs((x as number) - (y as number)) !== rows
					});
				}
			return;
		}
		// Comparison
		const relAt = topLevel(toks, 'rel');
		if (relAt < 0) {
			if (inAt === 0) throw new ParseError('Expected variable names before "in"', toks[0]);
			throw new ParseError(
				'Expected a constraint such as "A != B" or a domain such as "A, B in {1, 2}"',
				span
			);
		}
		const relTok = toks[relAt];
		relTok.role = 'operator';
		const rel = relOf(relTok);
		const lhsToks = toks.slice(0, relAt);
		const rhsToks = toks.slice(relAt + 1);
		if (!lhsToks.length)
			throw new ParseError(`Expected an expression before "${relTok.text}"`, relTok);
		if (!rhsToks.length)
			throw new ParseError(`Expected an expression after "${relTok.text}"`, relTok);
		if (topLevel(rhsToks, 'rel') >= 0)
			throw new ParseError(
				'One relation per constraint; join constraints with ∧',
				rhsToks[topLevel(rhsToks, 'rel')]
			);
		const lhs = parseExpr(lhsToks, span);
		const rhs = parseExpr(rhsToks, span);

		// Resolve names and check types.
		const scope: number[] = [];
		const slot = (i: number) => {
			let k = scope.indexOf(i);
			if (k < 0) {
				scope.push(i);
				k = scope.length - 1;
			}
			return k;
		};
		type Eval = (vals: readonly (Value | undefined)[]) => Value | undefined;
		const compile = (a: Ast, numeric: boolean): { f: Eval; type: ValueType } => {
			switch (a.t) {
				case 'num':
					return { f: () => a.v, type: 'num' };
				case 'name': {
					const i = varIndex.get(a.name);
					if (i === undefined) {
						if (!allValues.has(a.name))
							throw new ParseError(
								`${a.name} is not a declared variable (declare it with "${a.name} in {…}") or a value of any domain`,
								a.tok
							);
						a.tok.role = 'value';
						if (numeric)
							throw new ParseError(`Arithmetic and ${rel} need numbers, not "${a.name}"`, a.tok);
						const v = a.name;
						return { f: () => v, type: 'word' };
					}
					a.tok.role = 'variable';
					const type = typeOf(i);
					if (numeric && type !== 'num')
						throw new ParseError(
							`Arithmetic and ${rel} need numbers: ${a.name} has values that are not numbers`,
							a.tok
						);
					const k = slot(i);
					return { f: (vals) => vals[k], type };
				}
				case 'index': {
					const i = varIndex.get(a.name);
					if (i === undefined) throw new ParseError(`${a.name} is not a declared variable`, a.tok);
					a.tok.role = 'variable';
					if (typeOf(i) !== 'word')
						throw new ParseError(
							`${a.name}[${a.k}] needs word values: ${a.name} has numbers`,
							a.tok
						);
					if (numeric) throw new ParseError(`A letter is not a number: ${a.name}[${a.k}]`, a.tok);
					const k = slot(i);
					const pos = a.k - 1;
					return {
						f: (vals) => {
							const v = vals[k];
							return v === undefined ? undefined : (String(v)[pos] ?? '');
						},
						type: 'word'
					};
				}
				case 'len': {
					const i = varIndex.get(a.name);
					if (i === undefined) throw new ParseError(`${a.name} is not a declared variable`, a.tok);
					a.tok.role = 'variable';
					if (typeOf(i) !== 'word')
						throw new ParseError(`len(${a.name}) needs word values: ${a.name} has numbers`, a.tok);
					const k = slot(i);
					return {
						f: (vals) => {
							const v = vals[k];
							return v === undefined ? undefined : String(v).length;
						},
						type: 'num'
					};
				}
				case 'abs': {
					const e = compile(a.e, true).f;
					return {
						f: (vals) => {
							const v = e(vals);
							return v === undefined ? undefined : Math.abs(v as number);
						},
						type: 'num'
					};
				}
				case 'neg': {
					const e = compile(a.e, true).f;
					return {
						f: (vals) => {
							const v = e(vals);
							return v === undefined ? undefined : -(v as number);
						},
						type: 'num'
					};
				}
				case 'bin': {
					const x = compile(a.a, true).f;
					const y = compile(a.b, true).f;
					const op = a.op;
					return {
						f: (vals) => {
							const u = x(vals);
							const w = y(vals);
							if (u === undefined || w === undefined) return undefined;
							const p = u as number;
							const q = w as number;
							return op === '+' ? p + q : op === '-' ? p - q : p * q;
						},
						type: 'num'
					};
				}
			}
		};
		const ordered = rel !== '=' && rel !== '≠';
		const L = compile(lhs, ordered);
		const R = compile(rhs, ordered);
		if (!scope.length) throw new ParseError('This constraint names no variable', span);
		const f = L.f;
		const g = R.f;
		const test = relTest(rel);
		const name = (n: string) => n;
		add({
			label: `${printAst(lhs, name)} ${rel} ${printAst(rhs, name)}`,
			kind: 'compare',
			scope,
			span,
			check: (vals) => {
				const a = f(vals);
				if (a === undefined) return undefined;
				const b = g(vals);
				if (b === undefined) return undefined;
				return test(a, b);
			}
		});
	}

	function parseExpr(toks: Tok[], whole: Span): Ast {
		const p = new ExprParser(toks, whole);
		const e = p.expr();
		const rest = p.peek();
		if (rest) throw new ParseError(`Unexpected "${rest.text}"`, rest);
		return e;
	}

	function readTuples(toks: Tok[], arity: number, whole: Span): [Value[], Tok][] {
		if (!toks.length || toks[0].kind !== 'lbrace')
			throw new ParseError('Expected "{" and the allowed tuples', toks[0] ?? whole);
		const close = toks[toks.length - 1];
		if (close.kind !== 'rbrace') throw new ParseError('Expected "}" at the end', close);
		toks[0].role = 'punct';
		close.role = 'punct';
		const inner = toks.slice(1, -1);
		const out: [Value[], Tok][] = [];
		let i = 0;
		while (i < inner.length) {
			const open = inner[i];
			if (open.kind !== 'lparen')
				throw new ParseError('Expected a tuple such as (red, green)', open);
			open.role = 'punct';
			let j = i + 1;
			while (j < inner.length && inner[j].kind !== 'rparen') j++;
			if (j >= inner.length) throw new ParseError('Expected ")"', open);
			inner[j].role = 'punct';
			const vals: Value[] = [];
			let expectValue = true;
			for (const t of inner.slice(i + 1, j)) {
				if (t.kind === 'comma') {
					t.role = 'punct';
					if (expectValue) throw new ParseError('Expected a value before ","', t);
					expectValue = true;
				} else if (t.kind === 'number') {
					t.role = 'number';
					vals.push(Number(t.text));
					expectValue = false;
				} else if (t.kind === 'name') {
					t.role = 'value';
					vals.push(t.text);
					expectValue = false;
				} else throw new ParseError(`Unexpected "${t.text}" in a tuple`, t);
			}
			if (vals.length !== arity)
				throw new ParseError(
					`This tuple has ${vals.length} values; the scope has ${arity} variables`,
					open
				);
			out.push([vals, open]);
			i = j + 1;
			if (inner[i]?.kind === 'comma') {
				inner[i].role = 'punct';
				i++;
			}
		}
		return out;
	}

	for (const d of declared)
		if (!d.domain.length)
			diagnostics.push({
				severity: 'warning',
				message: `${d.name} has an empty domain: the CSP has no solution.`,
				span: spanOf(d.tok)
			});

	if (diagnostics.some((d) => d.severity === 'error')) return { csp: null, diagnostics };
	const variables: CspVariable[] = declared.map((d) => ({ name: d.name, domain: d.domain }));
	return { csp: { variables, constraints }, diagnostics };
}

function relTest(rel: Rel): (a: Value, b: Value) => boolean {
	switch (rel) {
		case '=':
			return (a, b) => a === b;
		case '≠':
			return (a, b) => a !== b;
		case '<':
			return (a, b) => isNum(a) && isNum(b) && a < b;
		case '≤':
			return (a, b) => isNum(a) && isNum(b) && a <= b;
		case '>':
			return (a, b) => isNum(a) && isNum(b) && a > b;
		case '≥':
			return (a, b) => isNum(a) && isNum(b) && a >= b;
	}
}

/** Alldiff: false as soon as two assigned values are equal; true once all are assigned and distinct. */
export function alldiffCheck(vals: readonly (Value | undefined)[]): boolean | undefined {
	const seen = new Set<Value>();
	let missing = false;
	for (const v of vals) {
		if (v === undefined) {
			missing = true;
			continue;
		}
		if (seen.has(v)) return false;
		seen.add(v);
	}
	return missing ? undefined : true;
}

const tupleKey = (vals: readonly Value[]): string =>
	vals.map((v) => (typeof v === 'number' ? `n${v}` : `s${v}`)).join('\u0000');

// ---------------------------------------------------------------------------
// Assignment lists ("WA = red, Q = green")
// ---------------------------------------------------------------------------

/**
 * Reads a list of assignments such as "WA = red, Q = green" (separated by
 * commas, semicolons or line breaks; `=` or `:`) for `csp`. Unknown
 * variables, values outside the domain and repeated variables are errors;
 * spans point into `text` with `source`.
 */
export function parseAssignments(
	csp: Csp,
	text: string,
	source = 'assignments'
): { assignments: { variable: number; value: Value }[]; diagnostics: Diagnostic[] } {
	const diagnostics: Diagnostic[] = [];
	const assignments: { variable: number; value: Value }[] = [];
	const re = /[^,;\n]+/g;
	let m: RegExpExecArray | null;
	while ((m = re.exec(text))) {
		const raw = m[0];
		if (!raw.trim()) continue;
		const start = m.index + raw.search(/\S/);
		const span = { start, end: m.index + raw.trimEnd().length, source };
		const parts = raw.split(/[=:]/).map((x) => x.trim());
		if (parts.length !== 2 || !parts[0] || !parts[1]) {
			diagnostics.push({
				severity: 'error',
				message: `Write an assignment as "X = value": "${raw.trim()}".`,
				span
			});
			continue;
		}
		const variable = csp.variables.findIndex((v) => v.name === parts[0]);
		if (variable < 0) {
			diagnostics.push({ severity: 'error', message: `${parts[0]} is not a variable.`, span });
			continue;
		}
		const value = csp.variables[variable].domain.find((x) => formatValue(x) === parts[1]);
		if (value === undefined) {
			diagnostics.push({
				severity: 'error',
				message: `${parts[1]} is not in the domain of ${parts[0]}, ${formatDomain(csp.variables[variable].domain)}.`,
				span
			});
			continue;
		}
		if (assignments.some((a) => a.variable === variable)) {
			diagnostics.push({ severity: 'error', message: `${parts[0]} is assigned twice.`, span });
			continue;
		}
		assignments.push({ variable, value });
	}
	return { assignments, diagnostics };
}

// ---------------------------------------------------------------------------
// Formatting and highlighting
// ---------------------------------------------------------------------------

export const formatValue = (v: Value): string => (typeof v === 'number' ? String(v) : v);

/** "{1, 2, 3, 4}", "{red, green, blue}", "{}". */
export function formatDomain(values: readonly Value[]): string {
	return `{${values.map(formatValue).join(', ')}}`;
}

const CLASS: Record<Role, string> = {
	keyword: 'hl-keyword',
	variable: 'hl-name',
	value: 'hl-literal',
	number: 'hl-number',
	operator: 'hl-operator',
	punct: 'hl-punct',
	comment: 'hl-comment'
};

/** Token colors for the CodeEditor: keywords, variables, values, numbers, operators, comments. */
export function highlightCspText(text: string): HighlightToken[] {
	if (text.length > MAX_TEXT_LENGTH) return [];
	const toks: Tok[] = [];
	readText(text, [], toks);
	const out: HighlightToken[] = [];
	for (const t of toks) {
		let role = t.role;
		if (!role) {
			if (t.kind === 'in') role = 'keyword';
			else if (t.kind === 'number') role = 'number';
			else if (t.kind === 'rel' || t.kind === 'op' || t.kind === 'and' || t.kind === 'range')
				role = 'operator';
			else if (t.kind !== 'name' && t.kind !== 'bad') role = 'punct';
		}
		if (role) out.push({ from: t.start, to: t.end, className: CLASS[role] });
	}
	return out;
}
