/**
 * The softmax table of slide 12 for any scores and temperature: score z,
 * z / T (when T ≠ 1), e^z, and the softmax column, with the slide's rounding
 * (e^z and the total to two decimals, probabilities to three; the chart to
 * two) and the cross-entropy loss of slide 13.
 */
import {
	crossEntropy,
	formatFixed,
	formatNumber,
	formatScientific,
	formatSlide,
	softmax,
	type SoftmaxResult
} from '$lib/theory/neural';

export interface SoftmaxView {
	result: SoftmaxResult;
	rows: {
		name: string;
		score: string;
		scaled: string;
		exp: string;
		probability: string;
		/** Two decimals, as the slide's chart labels. */
		chart: string;
	}[];
	total: string;
	/** The probabilities rounded to three decimals, added up (0.999 for the slide example). */
	roundedSum: string;
	/** Name of the class with the largest score. */
	winner: string;
}

/** e^z with two decimals, or scientific notation when that would hide it. */
export function expText(v: number): string {
	if (v !== 0 && (Math.abs(v) < 0.005 || Math.abs(v) >= 1e6)) return formatScientific(v, 3);
	return formatFixed(v, 2);
}

export function softmaxView(
	names: readonly string[],
	scores: readonly number[],
	T: number
): SoftmaxView {
	const result = softmax(scores, T);
	const roundedSum = result.rows.reduce((s, r) => s + Number(r.probability.toFixed(3)), 0);
	return {
		result,
		rows: result.rows.map((r, i) => ({
			name: names[i] || `Class ${i + 1}`,
			score: formatSlide(r.score, 2),
			scaled: formatNumber(r.scaled, 3),
			exp: expText(r.exp),
			probability:
				r.probability < 0.0005 && r.probability > 0
					? formatScientific(r.probability, 2)
					: formatFixed(r.probability, 3),
			chart: formatFixed(r.probability, 2)
		})),
		total: expText(result.total),
		roundedSum: formatFixed(roundedSum, 3),
		winner: names[result.argmax] || `Class ${result.argmax + 1}`
	};
}

/** "−ln(0.705) = 0.35" for the probability of the correct class. */
export function lossText(p: number): string {
	const loss = crossEntropy(p);
	const pText = p < 0.0005 && p > 0 ? formatScientific(p, 2) : formatFixed(p, 3);
	return `−ln(${pText}) = ${Number.isFinite(loss) ? formatFixed(loss, 2) : '∞'}`;
}

/** The −ln p curve of slide 13 at p = 0.02, 0.03, …, 1. */
export function lossCurve(): [number, number][] {
	return Array.from({ length: 99 }, (_, i) => {
		const p = Number((0.02 + i * 0.01).toFixed(2));
		return [p, crossEntropy(p)];
	});
}
