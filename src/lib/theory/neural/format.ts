/**
 * Numbers as the Neural Networks slides print them: a true minus sign
 * (−1.5), weights and inputs with at least one decimal (1.0×3.7 + 0.0×3.7 +
 * 1×(−1.5), slide 9), sigmoid outputs with two decimals (0.90), and
 * negative factors in parentheses inside a product.
 */

const MINUS = '−';

/** Fixes −0 and tiny rounding noise. */
function clean(v: number, decimals: number): number {
	const r = Number(v.toFixed(decimals));
	return Object.is(r, -0) ? 0 : r;
}

/** Up to `maxDecimals` decimals, trailing zeros dropped: 2.2, 1.166, 4, −0.884. ∞ for infinities. */
export function formatNumber(v: number, maxDecimals = 3): string {
	if (Number.isNaN(v)) return '–';
	if (!Number.isFinite(v)) return v > 0 ? '∞' : `${MINUS}∞`;
	const r = clean(v, maxDecimals);
	const text = String(Math.abs(r) >= 1e21 ? r.toExponential(2) : r);
	return text.replace('-', MINUS);
}

/** Exactly `decimals` decimals: 0.90, 0.17, −2.00. */
export function formatFixed(v: number, decimals = 2): string {
	if (!Number.isFinite(v)) return formatNumber(v);
	return clean(v, decimals).toFixed(decimals).replace('-', MINUS);
}

/** At least one and at most `maxDecimals` decimals, as slide 9 prints weights and sums: 1.0, 3.7, −1.5, 1.17. */
export function formatSlide(v: number, maxDecimals = 3): string {
	if (!Number.isFinite(v)) return formatNumber(v);
	const r = clean(v, maxDecimals);
	const text = Number.isInteger(r) ? r.toFixed(1) : String(r);
	return text.replace('-', MINUS);
}

/** A factor in a product: negative values in parentheses, 0.17×(−5.2). */
export function factor(text: string): string {
	return text.startsWith(MINUS) ? `(${text})` : text;
}

/** +1 or −1. */
export function formatSign(v: number): string {
	return v > 0 ? '+1' : `${MINUS}1`;
}

/**
 * A number for a table cell that may be tiny or huge: fixed decimals in the
 * usual range, otherwise scientific notation with a superscript exponent
 * (9.54 × 10⁻⁷).
 */
export function formatScientific(v: number, digits = 3): string {
	if (!Number.isFinite(v)) return formatNumber(v);
	if (v === 0) return '0';
	const a = Math.abs(v);
	if (a >= 1e-3 && a < 1e6) return formatNumber(v, digits);
	const [mant, exp] = v.toExponential(digits - 1).split('e');
	return `${mant.replace('-', MINUS)} × 10${superscript(Number(exp))}`;
}

const SUP: Record<string, string> = {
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

/** 10 → ¹⁰, −7 → ⁻⁷. */
export function superscript(n: number): string {
	return String(Math.trunc(n))
		.split('')
		.map((c) => SUP[c] ?? c)
		.join('');
}

/** A vector or point: (1, 0), (0.5, −1). */
export function formatVector(v: readonly number[], maxDecimals = 3): string {
	return `(${v.map((x) => formatNumber(x, maxDecimals)).join(', ')})`;
}
