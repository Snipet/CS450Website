/**
 * Number formats of the Q-learning tool, as the slides print them: no trailing zeros (4.5,
 * 2.025, −0.04) and a real minus sign. (The MDP tool has the same helpers; tools do not
 * import each other's folders.)
 */

const MINUS = '−';

/** A number without trailing zeros, at most `digits` decimals: 4.5, 2.025, −0.04. */
export function formatNumber(v: number, digits = 4): string {
	if (v === Infinity) return '∞';
	if (v === -Infinity) return `${MINUS}∞`;
	const text = String(Number(v.toFixed(digits)));
	if (text === '-0') return '0';
	return text.startsWith('-') ? MINUS + text.slice(1) : text;
}

/** A value to `digits` decimals with a minus sign: 0.705, −0.040. */
export function formatFixed(v: number, digits = 2): string {
	const text = v.toFixed(digits);
	if (Number(text) === 0) return (0).toFixed(digits);
	return text.startsWith('-') ? MINUS + text.slice(1) : text;
}

/** A signed number: +1, −1, −0.04. */
export function formatSigned(v: number, digits = 4): string {
	const text = formatNumber(v, digits);
	return v > 0 ? `+${text}` : text;
}

/** A probability as a percentage: 93.3%. */
export function formatPercent(p: number, digits = 1): string {
	return `${formatNumber(p * 100, digits)}%`;
}

/** A number inside a formula: in parentheses when negative, "(−0.004)". */
export function inFormula(v: number, digits = 4): string {
	return v < 0 ? `(${formatNumber(v, digits)})` : formatNumber(v, digits);
}
