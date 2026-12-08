/**
 * Number formats of the MDP tool, as the slides print them: values to three decimals with
 * a real minus sign (−0.040), probabilities and rewards without trailing zeros (0.8,
 * −0.04), exits as +1 and −1, money as $4,162.50.
 */

const MINUS = '−';

/** Values to `digits` decimals with a minus sign; ±∞ as "−∞" / "+∞". */
export function formatValue(v: number, digits = 3): string {
	if (v === Infinity) return '+∞';
	if (v === -Infinity) return `${MINUS}∞`;
	if (Number.isNaN(v)) return '—';
	const text = v.toFixed(digits);
	// "-0.000" reads as 0.
	if (Number(text) === 0) return (0).toFixed(digits);
	return text.startsWith('-') ? MINUS + text.slice(1) : text;
}

/** A number without trailing zeros, at most `digits` decimals: 0.8, −0.04, 10, 0.333. */
export function formatNumber(v: number, digits = 4): string {
	if (v === Infinity) return '∞';
	if (v === -Infinity) return `${MINUS}∞`;
	const text = String(Number(v.toFixed(digits)));
	return text.startsWith('-') ? MINUS + text.slice(1) : text;
}

/** A signed number for rewards and exits: +1, −1, −0.04, 0. */
export function formatSigned(v: number, digits = 4): string {
	const text = formatNumber(v, digits);
	return v > 0 ? `+${text}` : text;
}

/** Dollars with thousands separators; cents only when needed: $61,100, $4,162.50. */
export function formatMoney(v: number): string {
	const cents = Math.round(v * 100) % 100 !== 0;
	const text = Math.abs(v).toLocaleString('en-US', {
		minimumFractionDigits: cents ? 2 : 0,
		maximumFractionDigits: 2
	});
	return `${v < 0 ? MINUS : ''}$${text}`;
}

/** A chance as a fraction when it is a simple one (9/10, 3/4, 1/2), else a decimal. */
export function formatChance(p: number): string {
	for (let d = 2; d <= 12; d++) {
		const n = Math.round(p * d);
		if (n > 0 && n < d && Math.abs(n / d - p) < 1e-9) {
			// Lowest terms.
			let a = n;
			let b = d;
			while (b) [a, b] = [b, a % b];
			return `${n / a}/${d / a}`;
		}
	}
	return formatNumber(p);
}

/** A tolerance such as 1e-9 in prose: "10⁻⁹"; other numbers as decimals. */
export function formatTolerance(t: number): string {
	const exp = Math.log10(t);
	if (Number.isInteger(exp) && exp < -2) {
		const sup: Record<string, string> = {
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
		return `10${String(exp)
			.split('')
			.map((c) => sup[c])
			.join('')}`;
	}
	return formatNumber(t, 6);
}
