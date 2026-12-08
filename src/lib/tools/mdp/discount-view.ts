/** The discounting panel's return formula (slide 12): "0 + 0.9 × 0 + 0.9² × 10". */
import type { ReturnTerm } from '$lib/theory/rl';
import { formatNumber } from './format';

const DIGITS = '⁰¹²³⁴⁵⁶⁷⁸⁹';

/** A superscript exponent: 12 → "¹²". */
export function superscript(n: number): string {
	return String(n)
		.split('')
		.map((c) => DIGITS[Number(c)])
		.join('');
}

/** G written out term by term (at most `max` terms, then "…"). */
export function returnFormula(terms: readonly ReturnTerm[], gamma: number, max = 12): string {
	const g = formatNumber(gamma, 4);
	const parts = terms.slice(0, max).map((t) => {
		const r = t.reward < 0 ? `(${formatNumber(t.reward)})` : formatNumber(t.reward);
		if (t.k === 0) return r;
		return `${g}${t.k > 1 ? superscript(t.k) : ''} × ${r}`;
	});
	return parts.join(' + ') + (terms.length > max ? ' + …' : '');
}
