/**
 * How the ensemble tools write numbers: up to 4 decimals with trailing zeros
 * removed (1.738, 2.7784, 0.03, as slides 34–37 print them); values below
 * 0.01 with 3 significant digits (0.00385, 0.000264; 1.23e−7 below 10⁻⁶) so
 * they do not round to 0; ∞ for an infinite α; a true minus sign.
 */
export function num(x: number, decimals = 4): string {
	if (Number.isNaN(x)) return '–';
	if (!Number.isFinite(x)) return x > 0 ? '∞' : '−∞';
	const a = Math.abs(x);
	let s: string;
	if (a > 0 && a < 0.01) s = Number(x.toPrecision(3)).toString();
	else s = Number(x.toFixed(decimals)).toString();
	if (s.includes('e')) s = x.toExponential(2).replace('e-', 'e−').replace('e+', 'e');
	return s.startsWith('-') ? `−${s.slice(1)}` : s;
}

/** A fraction as a percentage with up to 1 decimal: 0.7 → "70%", 0.0604 → "6%" (decimals 0) or "6.04%". */
export function pct(x: number, decimals = 1): string {
	if (!Number.isFinite(x)) return '–';
	return `${Number((x * 100).toFixed(decimals))}%`;
}

/** A label 1 or -1 as the slides write it ("-1" with a hyphen in tables). */
export const labelText = (y: number): string => (y < 0 ? '-1' : '1');

const SUB = '₀₁₂₃₄₅₆₇₈₉';
/** Subscript digits: 12 → "₁₂". */
export const sub = (n: number): string =>
	String(n)
		.split('')
		.map((c) => SUB[Number(c)] ?? c)
		.join('');

/** A list of values joined with commas, the last with "and". */
export function listText(items: readonly string[]): string {
	if (items.length <= 1) return items.join('');
	if (items.length === 2) return `${items[0]} and ${items[1]}`;
	return `${items.slice(0, -1).join(', ')}, and ${items[items.length - 1]}`;
}
