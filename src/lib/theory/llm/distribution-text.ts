/**
 * The next-token distribution text: one token and one number per line,
 * probabilities (slides 4, 33) or scores (slides 34, 65).
 *
 * ```
 * # Slide 33
 * mat 0.40
 * floor: 0.25          ← a colon or = may separate the token and the number
 * "a + b" 0.9          ← quotes for a token with spaces (or just: a + b 0.9)
 * ```
 *
 * The number is the last field on the line; everything before it is the
 * token. `#` starts a comment. Probabilities are in [0, 1]; when they do not
 * sum to 1 they are divided by their sum (a warning). Scores are any numbers
 * from −50 to 50. Errors: a line without a number, a bad number, an empty
 * token, a token listed twice, more than MAX_TOKENS tokens, no tokens, and
 * probabilities that are all 0.
 */
import type { HighlightToken } from '$lib/components/ui/types';
import type { Diagnostic } from '../diagnostics';
import { trim } from './format';
import { softmax } from './softmax';

export type DistributionKind = 'probabilities' | 'scores';
export const DISTRIBUTION_KINDS: readonly DistributionKind[] = ['probabilities', 'scores'];

export const MAX_TOKENS = 12;
export const MAX_SCORE = 50;
export const MAX_DISTRIBUTION_CHARS = 2000;
/** Longest token, in characters. */
export const MAX_TOKEN_LENGTH = 24;

export interface DistributionEntry {
	token: string;
	/** The number as written (a probability or a score). */
	value: number;
}

export interface ParsedDistribution {
	entries: DistributionEntry[] | null;
	/** Probabilities (normalized); null when there are errors. */
	probs: number[] | null;
	diagnostics: Diagnostic[];
}

const NUMBER = /^[+\-−]?(\d+\.?\d*|\.\d+)$/;

interface LineParts {
	tokenStart: number;
	tokenEnd: number;
	token: string;
	quoted: boolean;
	numberStart: number;
	numberEnd: number;
	numberText: string;
	commentStart: number;
}

/** Splits one line (offsets into the full text); null for a blank or comment-only line. */
function splitLine(text: string, start: number, end: number): LineParts | 'no-number' | null {
	let commentStart = end;
	let inQuote = false;
	for (let i = start; i < end; i++) {
		if (text[i] === '"') inQuote = !inQuote;
		if (text[i] === '#' && !inQuote) {
			commentStart = i;
			break;
		}
	}
	let a = start;
	let b = commentStart;
	while (a < b && /\s/.test(text[a])) a++;
	while (b > a && /\s/.test(text[b - 1])) b--;
	if (a === b) return null;
	// The number: the last whitespace-separated field (it may follow a colon or =).
	let n = b;
	while (n > a && !/[\s:=]/.test(text[n - 1])) n--;
	const numberText = text.slice(n, b);
	if (n === a || !/[\d.]/.test(numberText)) return 'no-number';
	let t = n;
	while (t > a && /[\s:=]/.test(text[t - 1])) t--;
	let token = text.slice(a, t);
	let tokenStart = a;
	let tokenEnd = t;
	let quoted = false;
	if (token.length >= 2 && token.startsWith('"') && token.endsWith('"')) {
		token = token.slice(1, -1);
		quoted = true;
		tokenStart = a + 1;
		tokenEnd = t - 1;
	}
	return {
		tokenStart,
		tokenEnd,
		token,
		quoted,
		numberStart: n,
		numberEnd: b,
		numberText,
		commentStart
	};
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

/** Parses distribution text of the given kind. */
export function parseDistribution(text: string, kind: DistributionKind): ParsedDistribution {
	const diagnostics: Diagnostic[] = [];
	const span = (start: number, end: number) => ({ start, end, source: null });
	if (text.length > MAX_DISTRIBUTION_CHARS) {
		return {
			entries: null,
			probs: null,
			diagnostics: [
				{
					severity: 'error',
					message: `The text is longer than ${MAX_DISTRIBUTION_CHARS.toLocaleString('en-US')} characters.`
				}
			]
		};
	}
	const entries: DistributionEntry[] = [];
	const seen = new Map<string, number>();
	forEachLine(text, (start, end) => {
		const parts = splitLine(text, start, end);
		if (parts === null) return;
		if (parts === 'no-number') {
			diagnostics.push({
				severity: 'error',
				message:
					kind === 'scores'
						? 'Write a token and a score, e.g. "mat 2".'
						: 'Write a token and a probability, e.g. "mat 0.40".',
				span: span(start, end)
			});
			return;
		}
		const { token, tokenStart, tokenEnd, numberText, numberStart, numberEnd } = parts;
		if (!NUMBER.test(numberText)) {
			diagnostics.push({
				severity: 'error',
				message: `"${numberText}" is not a number.`,
				span: span(numberStart, numberEnd)
			});
			return;
		}
		const value = Number(numberText.replace('−', '-'));
		if (!token.trim()) {
			diagnostics.push({
				severity: 'error',
				message: 'The token is empty.',
				span: span(start, numberStart)
			});
			return;
		}
		if (token.length > MAX_TOKEN_LENGTH) {
			diagnostics.push({
				severity: 'error',
				message: `Tokens are at most ${MAX_TOKEN_LENGTH} characters.`,
				span: span(tokenStart, tokenEnd)
			});
			return;
		}
		if (kind === 'probabilities' && (value < 0 || value > 1)) {
			diagnostics.push({
				severity: 'error',
				message: 'A probability is between 0 and 1.',
				span: span(numberStart, numberEnd)
			});
			return;
		}
		if (kind === 'scores' && Math.abs(value) > MAX_SCORE) {
			diagnostics.push({
				severity: 'error',
				message: `Scores are between −${MAX_SCORE} and ${MAX_SCORE}.`,
				span: span(numberStart, numberEnd)
			});
			return;
		}
		if (seen.has(token)) {
			diagnostics.push({
				severity: 'error',
				message: `"${token}" is listed twice.`,
				span: span(tokenStart, tokenEnd)
			});
			return;
		}
		seen.set(token, entries.length);
		entries.push({ token, value });
		if (entries.length === MAX_TOKENS + 1) {
			diagnostics.push({
				severity: 'error',
				message: `At most ${MAX_TOKENS} tokens.`,
				span: span(start, end)
			});
		}
	});
	if (entries.length === 0 && !diagnostics.some((d) => d.severity === 'error')) {
		diagnostics.push({
			severity: 'error',
			message: 'List at least one token with its number, e.g. "mat 0.40".'
		});
	}
	if (diagnostics.some((d) => d.severity === 'error'))
		return { entries: null, probs: null, diagnostics };

	let probs: number[];
	if (kind === 'scores') probs = softmax(entries.map((e) => e.value));
	else {
		const sum = entries.reduce((a, e) => a + e.value, 0);
		if (sum === 0) {
			diagnostics.push({ severity: 'error', message: 'The probabilities are all 0.' });
			return { entries: null, probs: null, diagnostics };
		}
		if (Math.abs(sum - 1) > 1e-6) {
			diagnostics.push({
				severity: 'warning',
				message: `The probabilities add up to ${trim(sum, 4)}, not 1; each is divided by ${trim(sum, 4)}.`
			});
		}
		probs = entries.map((e) => e.value / sum);
	}
	return { entries, probs, diagnostics };
}

/**
 * Canonical text: one "token value" line per entry, values with at least
 * `dp` decimals (more when needed, up to 6); quotes around tokens with
 * spaces, `#` or `"`.
 */
export function formatDistribution(entries: readonly DistributionEntry[], dp = 2): string {
	return entries
		.map((e) => {
			const token = /[\s#"=:]/.test(e.token) ? `"${e.token}"` : e.token;
			let value = e.value.toFixed(dp);
			if (Number(value) !== e.value) value = String(Number(e.value.toFixed(6)));
			return `${token} ${value}`;
		})
		.join('\n');
}

/** Token coloring for the CodeEditor: tokens, numbers, separators, comments. */
export function highlightDistribution(text: string): HighlightToken[] {
	const out: HighlightToken[] = [];
	forEachLine(text, (start, end) => {
		const parts = splitLine(text, start, end);
		let commentStart = end;
		if (parts && parts !== 'no-number') {
			commentStart = parts.commentStart;
			if (parts.quoted)
				out.push({ from: parts.tokenStart - 1, to: parts.tokenEnd + 1, className: 'hl-string' });
			else out.push({ from: parts.tokenStart, to: parts.tokenEnd, className: 'hl-name' });
			out.push({ from: parts.numberStart, to: parts.numberEnd, className: 'hl-number' });
		} else {
			for (let i = start; i < end; i++)
				if (text[i] === '#') {
					commentStart = i;
					break;
				}
		}
		if (commentStart < end) out.push({ from: commentStart, to: end, className: 'hl-comment' });
	});
	return out.sort((a, b) => a.from - b.from);
}
