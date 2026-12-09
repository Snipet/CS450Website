/**
 * The inline markup of the site's prose (review facts, answers, glossary
 * entries, table cells, notes in the tools): a few marks, so text stays plain
 * strings. `RichText.svelte` renders it.
 *
 *   **lead**     bold, for the term a key point is about
 *   `code`       monospace: identifiers and formulas
 *   X_{ij}       subscript
 *   e^{z}        superscript
 *
 * Marks nest only inward: bold may hold code, code may hold sub- and
 * superscripts, and those may hold each other. A bare `_` or `^` is literal
 * (`max_depth`, a blank `____`), and so is a mark that is never closed.
 */

export type RichNode =
	| { kind: 'text'; text: string }
	| { kind: 'strong' | 'code' | 'sub' | 'sup'; children: RichNode[] };

interface Allowed {
	strong: boolean;
	code: boolean;
}

/** Index of the `}` that closes the `{` at `open`, or -1. Inner braces must pair up. */
function closingBrace(text: string, open: number): number {
	let depth = 0;
	for (let i = open; i < text.length; i++) {
		if (text[i] === '{') depth++;
		else if (text[i] === '}' && --depth === 0) return i;
	}
	return -1;
}

function parseSpan(text: string, allowed: Allowed): RichNode[] {
	const nodes: RichNode[] = [];
	let plain = '';
	const push = (node: RichNode) => {
		if (plain) nodes.push({ kind: 'text', text: plain });
		plain = '';
		nodes.push(node);
	};
	let i = 0;
	while (i < text.length) {
		const ch = text[i];
		if (allowed.strong && ch === '*' && text[i + 1] === '*') {
			const end = text.indexOf('**', i + 2);
			if (end > i + 2) {
				const inner = text.slice(i + 2, end);
				push({ kind: 'strong', children: parseSpan(inner, { strong: false, code: allowed.code }) });
				i = end + 2;
				continue;
			}
		}
		if (allowed.code && ch === '`') {
			const end = text.indexOf('`', i + 1);
			if (end > i + 1) {
				const inner = text.slice(i + 1, end);
				push({ kind: 'code', children: parseSpan(inner, { strong: false, code: false }) });
				i = end + 1;
				continue;
			}
		}
		if ((ch === '_' || ch === '^') && text[i + 1] === '{') {
			const end = closingBrace(text, i + 1);
			if (end > i + 2) {
				const inner = text.slice(i + 2, end);
				push({
					kind: ch === '_' ? 'sub' : 'sup',
					children: parseSpan(inner, { strong: false, code: false })
				});
				i = end + 1;
				continue;
			}
		}
		plain += ch;
		i++;
	}
	if (plain) nodes.push({ kind: 'text', text: plain });
	return nodes;
}

/** Parses marked-up text into nodes. Text without marks is one text node. */
export function parseRich(text: string): RichNode[] {
	return parseSpan(text, { strong: true, code: true });
}

/** Parses only sub- and superscripts: for preformatted text, where `*` and backticks are literal. */
export function parseScripts(text: string): RichNode[] {
	return parseSpan(text, { strong: false, code: false });
}

function textOf(nodes: readonly RichNode[]): string {
	return nodes.map((n) => (n.kind === 'text' ? n.text : textOf(n.children))).join('');
}

/** The text without its marks ("X_{ij}" reads "Xij"): for lengths, labels, and search. */
export function plainText(text: string): string {
	return textOf(parseRich(text));
}

/** The bold lead a text opens with ("**Arc consistent**: …" gives "Arc consistent"), or null. */
export function leadOf(text: string): string | null {
	const first = parseRich(text)[0];
	return first?.kind === 'strong' ? textOf(first.children) : null;
}

function walk(nodes: readonly RichNode[], visit: (text: string, inCode: boolean) => void): void {
	const go = (list: readonly RichNode[], inCode: boolean) => {
		for (const n of list) {
			if (n.kind === 'text') visit(n.text, inCode);
			else go(n.children, inCode || n.kind === 'code');
		}
	};
	go(nodes, false);
}

// A caret is always notation. An underscore between letters or digits is a
// subscript or an identifier; a run of underscores (a blank to fill in) is neither.
const RAW_CARET = /\^/;
const RAW_UNDERSCORE = /[\p{L}\p{N})\]]_[\p{L}\p{N}(]/u;

/**
 * What is wrong with a text's markup, one message each; empty when it is fine:
 * marks left open, and notation typed raw (`D_B`, `e^z`, `max_depth` outside
 * code) where the page would show the `_` or `^`. With `code`, the whole text
 * is a code block, where identifiers keep their underscores and only sub- and
 * superscripts are marks.
 */
export function richProblems(text: string, options: { code?: boolean } = {}): string[] {
	const problems: string[] = [];
	const block = options.code === true;
	walk(block ? parseScripts(text) : parseRich(text), (plain, marked) => {
		const inCode = marked || block;
		if (!block && plain.includes('**')) problems.push('“**” is not closed');
		if (!block && plain.includes('`')) problems.push('“`” is not closed');
		if (/[_^]\{/.test(plain)) problems.push('a “_{” or “^{” is not closed');
		else if (RAW_CARET.test(plain)) problems.push('“^” without braces: write e^{z}');
		if (!inCode && RAW_UNDERSCORE.test(plain))
			problems.push('“_” between letters: write X_{i}, or put an identifier in `code`');
	});
	return [...new Set(problems)];
}
