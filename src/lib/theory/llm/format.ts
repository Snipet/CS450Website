/**
 * Number formatting for the LLM tools, as the Large Language Models slides
 * print numbers: a Unicode minus (−0.40), probabilities and attention weights
 * to three decimals (0.665), vectors in brackets ([0.91, 0.33]).
 */

const MINUS = '−';

/** Replaces a leading hyphen-minus with the Unicode minus sign. */
const withMinus = (s: string): string => (s.startsWith('-') ? MINUS + s.slice(1) : s);

/**
 * `x` with exactly `dp` decimals and a Unicode minus; ∞ and −∞ for the
 * infinities. A value that rounds to zero is written without a sign.
 */
export function fixed(x: number, dp: number): string {
	if (x === Infinity) return '∞';
	if (x === -Infinity) return `${MINUS}∞`;
	if (Number.isNaN(x)) return '—';
	const s = x.toFixed(dp);
	return /^-0(\.0*)?$/.test(s) ? s.slice(1) : withMinus(s);
}

/**
 * `x` with at most `maxDp` decimals and no trailing zeros ("2", "0.5",
 * "−1.25"); ∞ and −∞ for the infinities.
 */
export function trim(x: number, maxDp = 3): string {
	if (!Number.isFinite(x)) return fixed(x, 0);
	const s = fixed(x, maxDp);
	return s.includes('.') ? s.replace(/\.?0+$/, '') : s;
}

/** A vector as the slides write it: "[2, 1]", "[0.91, 0.33]" (`dp` fixed decimals, or trimmed). */
export function vector(v: readonly number[], dp?: number): string {
	return `[${v.map((x) => (dp === undefined ? trim(x) : fixed(x, dp))).join(', ')}]`;
}

const SUPERSCRIPT: Record<string, string> = {
	'0': '⁰',
	'1': '¹',
	'2': '²',
	'3': '³',
	'4': '⁴',
	'5': '⁵',
	'6': '⁶',
	'7': '⁷',
	'8': '⁸',
	'9': '⁹',
	'-': '⁻'
};

/**
 * A positive number for display: fixed decimals below 10,000, otherwise
 * "1.4 × 10⁶⁵" (two significant digits). Used for e^score values.
 */
export function large(x: number, dp = 2): string {
	if (!Number.isFinite(x)) return fixed(x, dp);
	if (Math.abs(x) < 10_000) return fixed(x, dp);
	const [mantissa, exponent] = x.toExponential(1).split('e');
	const exp = String(Number(exponent))
		.split('')
		.map((c) => SUPERSCRIPT[c] ?? c)
		.join('');
	return `${withMinus(mantissa)} × 10${exp}`;
}

/** A whole number with thousands separators: "50,257". */
export function count(n: number): string {
	return Math.round(n).toLocaleString('en-US');
}

/** "38.6 million", "1.5 billion", "124.3 million": one decimal. */
export function millions(n: number): string {
	if (Math.abs(n) >= 1e9) return `${(n / 1e9).toFixed(1)} billion`;
	return `${(n / 1e6).toFixed(1)} million`;
}
