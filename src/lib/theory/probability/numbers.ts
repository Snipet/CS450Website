/**
 * Probabilities as the user types them and as the tools print them.
 *
 * Typed probabilities are decimals (`0.8`, `.001` as on the Bayesian Networks
 * CPTs), fractions (`5/365`, `35/36`) or percentages (`9.6%`). Each parses to
 * a number and, because every such text is a rational number, to an exact
 * fraction (used to find a population with whole natural-frequency counts).
 *
 * Printing follows the decks: the Probability Review deck rounds computed
 * values to three decimals with trailing zeros dropped (0.059, 0.667, 0.5);
 * the Bayesian Inference deck prints three significant digits (0.0776,
 * 0.0126, 0.111). Values below 10⁻⁴ are written as `6.64 × 10⁻⁵`.
 */
import type { Diagnostic, Span } from '../diagnostics';

/** Relative tolerance for comparing computed probabilities (floating-point noise). */
export const TOLERANCE = 1e-9;

/** Whether two computed numbers are equal up to floating-point noise. */
export function approxEqual(a: number, b: number, tolerance = TOLERANCE): boolean {
	if (a === b) return true;
	if (!Number.isFinite(a) || !Number.isFinite(b)) return false;
	return Math.abs(a - b) <= tolerance * Math.max(1, Math.abs(a), Math.abs(b));
}

// ---------------------------------------------------------------------------
// Exact fractions
// ---------------------------------------------------------------------------

/** A non-negative rational number in lowest terms. */
export interface Fraction {
	num: bigint;
	den: bigint;
}

export function gcd(a: bigint, b: bigint): bigint {
	let x = a < 0n ? -a : a;
	let y = b < 0n ? -b : b;
	while (y !== 0n) [x, y] = [y, x % y];
	return x;
}

export function lcm(a: bigint, b: bigint): bigint {
	if (a === 0n || b === 0n) return 0n;
	return (a / gcd(a, b)) * b;
}

export function fraction(num: bigint, den: bigint): Fraction {
	if (den === 0n) throw new RangeError('zero denominator');
	const sign = den < 0n ? -1n : 1n;
	const g = gcd(num, den) || 1n;
	return { num: (sign * num) / g, den: (sign * den) / g };
}

export const fractionTimes = (a: Fraction, b: Fraction): Fraction =>
	fraction(a.num * b.num, a.den * b.den);

export const oneMinus = (a: Fraction): Fraction => fraction(a.den - a.num, a.den);

export const fractionValue = (f: Fraction): number => Number(f.num) / Number(f.den);

/** "1/9", or "3" for a whole number. */
export const formatFraction = (f: Fraction): string =>
	f.den === 1n ? String(f.num) : `${f.num}/${f.den}`;

// ---------------------------------------------------------------------------
// Parsing
// ---------------------------------------------------------------------------

export interface ParsedProbability {
	value: number | null;
	/** The exact value, when the text parsed. */
	exact: Fraction | null;
	diagnostics: Diagnostic[];
}

const DECIMAL = /^(\d+(?:\.\d*)?|\.\d+)$/;

/** A decimal string as an exact fraction ("0.096" → 12/125). */
function decimalFraction(text: string): Fraction {
	const [whole, frac = ''] = text.split('.');
	const den = 10n ** BigInt(frac.length);
	return fraction(BigInt(whole || '0') * den + BigInt(frac || '0'), den);
}

/** Longest digit strings accepted (keeps the exact fractions small). */
export const MAX_DIGITS = 12;

/**
 * Parses a number written as a decimal, a fraction `a/b` or a percentage
 * `p%` (no sign, no exponent). Spans in diagnostics index into `text`
 * shifted by `offset`, in the input named `source`.
 */
export function parseNumber(
	text: string,
	options: { offset?: number; source?: string | null; what?: string } = {}
): ParsedProbability {
	const { offset = 0, source = null, what = 'a number' } = options;
	const trimmed = text.trim();
	const lead = text.length - text.trimStart().length;
	const span: Span = {
		start: offset + lead,
		end: offset + lead + Math.max(1, trimmed.length),
		source
	};
	const fail = (message: string): ParsedProbability => ({
		value: null,
		exact: null,
		diagnostics: [{ severity: 'error', message, span }]
	});
	if (!trimmed) return fail(`Expected ${what}.`);
	if (trimmed.replace(/[^\d]/g, '').length > MAX_DIGITS)
		return fail(`Too many digits (at most ${MAX_DIGITS}).`);
	let exact: Fraction;
	const pct = trimmed.endsWith('%');
	const body = pct ? trimmed.slice(0, -1).trim() : trimmed;
	const slash = body.indexOf('/');
	if (slash >= 0) {
		const a = body.slice(0, slash).trim();
		const b = body.slice(slash + 1).trim();
		if (!DECIMAL.test(a) || !DECIMAL.test(b))
			return fail(
				`“${trimmed}” is not ${what}: write a decimal (0.25), a fraction (5/365) or a percentage (90%).`
			);
		const den = decimalFraction(b);
		if (den.num === 0n) return fail('Division by zero.');
		const num = decimalFraction(a);
		exact = fraction(num.num * den.den, num.den * den.num);
	} else {
		if (!DECIMAL.test(body))
			return fail(
				`“${trimmed}” is not ${what}: write a decimal (0.25), a fraction (5/365) or a percentage (90%).`
			);
		exact = decimalFraction(body);
	}
	if (pct) exact = fraction(exact.num, exact.den * 100n);
	return { value: fractionValue(exact), exact, diagnostics: [] };
}

/** Parses a probability: a number (see `parseNumber`) from 0 to 1. */
export function parseProbability(
	text: string,
	options: { offset?: number; source?: string | null } = {}
): ParsedProbability {
	const r = parseNumber(text, { ...options, what: 'a probability' });
	if (r.exact && r.exact.num > r.exact.den) {
		const d = r.diagnostics;
		const trimmed = text.trim();
		const lead = text.length - text.trimStart().length;
		const start = (options.offset ?? 0) + lead;
		d.push({
			severity: 'error',
			message: `A probability is at most 1 (“${trimmed}” is ${formatSignificant(r.value!, 4)}).`,
			span: { start, end: start + trimmed.length, source: options.source ?? null }
		});
		return { value: null, exact: null, diagnostics: d };
	}
	return r;
}

// ---------------------------------------------------------------------------
// Printing
// ---------------------------------------------------------------------------

const SUPERSCRIPT: Record<string, string> = {
	'-': '⁻',
	'0': '⁰',
	'1': '¹',
	'2': '²',
	'3': '³',
	'4': '⁴',
	'5': '⁵',
	'6': '⁶',
	'7': '⁷',
	'8': '⁸',
	'9': '⁹'
};

const superscript = (n: number): string =>
	String(n)
		.split('')
		.map((c) => SUPERSCRIPT[c] ?? c)
		.join('');

/** Drops trailing zeros after the decimal point ("0.500" → "0.5", "2.0" → "2"). */
const trimZeros = (s: string): string => (s.includes('.') ? s.replace(/\.?0+$/, '') : s);

/** Numbers below this (and above 0) are written in scientific notation. */
export const SCIENTIFIC_BELOW = 1e-4;

/**
 * `digits` significant digits, trailing zeros dropped: 0.0776, 0.111, 0.008.
 * Tiny values in scientific notation ("6.64 × 10⁻⁵"); ∞ and NaN as "∞", "—".
 */
export function formatSignificant(x: number, digits = 3): string {
	if (Number.isNaN(x)) return '—';
	if (!Number.isFinite(x)) return x > 0 ? '∞' : '−∞';
	if (x === 0) return '0';
	const neg = x < 0;
	const a = Math.abs(x);
	let out: string;
	if (a < SCIENTIFIC_BELOW) {
		const [m, e] = a.toExponential(digits - 1).split('e');
		out = `${trimZeros(m)} × 10${superscript(Number(e))}`;
	} else if (a >= 1e15) {
		out = a.toExponential(digits - 1);
	} else {
		out = trimZeros(a.toPrecision(digits));
		if (out.includes('e')) out = trimZeros(Number(out).toString());
	}
	return neg ? `−${out}` : out;
}

/**
 * Rounded to `decimals` places, trailing zeros dropped: 0.059, 0.667, 0.5
 * (the Probability Review deck's style). Values below 10^(1 − decimals)
 * (0.01 for three decimals) are printed with three significant digits
 * instead, so 0.0085 and 0.000628 keep their digits.
 */
export function formatDecimals(x: number, decimals = 3): string {
	if (!Number.isFinite(x)) return formatSignificant(x);
	if (Math.abs(x) < 1e-12) return '0';
	if (Math.abs(x) < 10 ** (1 - decimals)) return formatSignificant(x, 3);
	const s = trimZeros(Math.abs(x).toFixed(decimals));
	return x < 0 && s !== '0' ? `−${s}` : s;
}

/** A count: whole numbers with thousands separators, others to one decimal ("950.4"). */
export function formatCount(x: number): string {
	if (!Number.isFinite(x)) return formatSignificant(x);
	const r = Math.round(x);
	if (approxEqual(x, r, 1e-9)) return r.toLocaleString('en-US');
	return x.toLocaleString('en-US', { maximumFractionDigits: 1, minimumFractionDigits: 1 });
}

/** A log value to `digits` decimals ("−13.915"); −∞ for log 0. */
export function formatLog(x: number, decimals = 3): string {
	if (!Number.isFinite(x)) return formatSignificant(x);
	const s = Math.abs(x).toFixed(decimals);
	return x < 0 && Number(s) !== 0 ? `−${s}` : s;
}
