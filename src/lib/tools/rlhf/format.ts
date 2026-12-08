/**
 * Number formats of the RLHF tool: no trailing zeros and a real minus sign (−0.625, 0.731).
 * (The other RL tools have the same helpers; tools do not import each other's folders.)
 */

const MINUS = '−';

export function formatNumber(v: number, digits = 4): string {
	if (v === Infinity) return '∞';
	if (v === -Infinity) return `${MINUS}∞`;
	const text = String(Number(v.toFixed(digits)));
	if (text === '-0') return '0';
	return text.startsWith('-') ? MINUS + text.slice(1) : text;
}

/** A signed number: +0.375, −0.625, 0. */
export function formatSigned(v: number, digits = 4): string {
	const text = formatNumber(v, digits);
	return v > 0 && text !== '0' ? `+${text}` : text;
}

/** In parentheses when negative, for use inside a formula: (−3). */
export function inFormula(v: number, digits = 4): string {
	return v < 0 ? `(${formatNumber(v, digits)})` : formatNumber(v, digits);
}
