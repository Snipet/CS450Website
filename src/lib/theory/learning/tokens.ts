/**
 * The tokenizer shared by the points and records text formats: words,
 * "quoted strings" (with \" and \\ escapes), colons, commas, and `#`
 * comments, with string offsets for diagnostics and highlighting.
 */

export type TokenKind = 'word' | 'string' | 'colon' | 'comma' | 'comment' | 'bad-string';

export interface Token {
	kind: TokenKind;
	/** The text; for strings, without quotes and escapes resolved. */
	text: string;
	start: number;
	end: number;
}

/** Tokens of one line; `offset` is the line's start in the whole text. */
export function tokenize(line: string, offset: number): Token[] {
	const tokens: Token[] = [];
	let i = 0;
	while (i < line.length) {
		const c = line[i];
		if (c === ' ' || c === '\t' || c === '\r') {
			i++;
		} else if (c === '#') {
			tokens.push({
				kind: 'comment',
				text: line.slice(i),
				start: offset + i,
				end: offset + line.length
			});
			break;
		} else if (c === ':' || c === ',') {
			tokens.push({
				kind: c === ':' ? 'colon' : 'comma',
				text: c,
				start: offset + i,
				end: offset + i + 1
			});
			i++;
		} else if (c === '"') {
			let j = i + 1;
			let text = '';
			let closed = false;
			while (j < line.length) {
				if (line[j] === '\\' && j + 1 < line.length) {
					text += line[j + 1];
					j += 2;
				} else if (line[j] === '"') {
					closed = true;
					j++;
					break;
				} else {
					text += line[j++];
				}
			}
			tokens.push({
				kind: closed ? 'string' : 'bad-string',
				text,
				start: offset + i,
				end: offset + j
			});
			i = j;
		} else {
			let j = i;
			while (j < line.length && !' \t\r#:,"'.includes(line[j])) j++;
			tokens.push({ kind: 'word', text: line.slice(i, j), start: offset + i, end: offset + j });
			i = j;
		}
	}
	return tokens;
}

const NUMBER = /^[+\-−]?(\d+(\.\d*)?|\.\d+)$/;

/** A decimal number as typed (`5`, `-2.5`, `.5`, `−3`), or null. */
export function parseNumber(text: string): number | null {
	if (!NUMBER.test(text)) return null;
	const v = Number(text.replace('−', '-'));
	return Number.isFinite(v) ? v : null;
}

export const isName = (t: Token | undefined) =>
	t !== undefined && (t.kind === 'word' || t.kind === 'string');

const PLAIN = /^[^\s#:,"]+$/;

/** A name or class as written in the text: bare when possible, else quoted. */
export function writeName(s: string): string {
	if (PLAIN.test(s) && parseNumber(s) === null) return s;
	return `"${s.replace(/\\/g, '\\\\').replace(/"/g, '\\"')}"`;
}
