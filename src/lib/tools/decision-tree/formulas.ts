/**
 * Impurity and gain calculations written out as the slides write them:
 * - Entropy: −(9/14) log₂(9/14) − (5/14) log₂(5/14) = 0.940 (slides 35, 46)
 * - Gini: 1 − (2/10)² − (8/10)² = 0.32 (slides 35, 49)
 * - Misclassification: 1 − max[1/6, 5/6] = 0.167 (slide 35)
 * - Weighted average: 5/10 × 0.48 + 5/10 × 0 = 0.24 (slide 50)
 * - Gain: 0.32 − 0.24 = 0.08 (slide 50); Split_Info and GainRatio (slide 43)
 * Numbers use formatMeasure (3 decimals unless fewer are exact; or 4).
 */
import {
	type ImpurityMeasure,
	entropy,
	formatMeasure,
	gini,
	misclassification,
	numberText
} from '$lib/theory/trees';

const sum = (xs: readonly number[]) => xs.reduce((s, x) => s + x, 0);

/** "9/14" (counts may be weighted: "2.5/7"). */
export function fraction(count: number, total: number): string {
	return `${numberText(count, 3)}/${numberText(total, 3)}`;
}

/** The impurity of class counts, written out. */
export function impurityFormula(
	measure: ImpurityMeasure,
	counts: readonly number[],
	decimals = 3
): string {
	const n = sum(counts);
	if (n <= 0) return '0 (no records)';
	const f = (c: number) => fraction(c, n);
	switch (measure) {
		case 'entropy':
			return `${counts.map((c, i) => `${i ? ' − ' : '−'}(${f(c)}) log₂(${f(c)})`).join('')} = ${formatMeasure(entropy(counts), decimals)}`;
		case 'gini':
			return `1 ${counts.map((c) => `− (${f(c)})²`).join(' ')} = ${formatMeasure(gini(counts), decimals)}`;
		case 'misclassification':
			return `1 − max[${counts.map(f).join(', ')}] = ${formatMeasure(misclassification(counts), decimals)}`;
	}
}

export interface PartTerm {
	size: number;
	impurity: number;
}

/** Σ (N(v_j)/N) I(v_j): "5/14 × 0.971 + 4/14 × 0 + 5/14 × 0.971 = 0.694". */
export function weightedFormula(
	parts: readonly PartTerm[],
	weighted: number,
	decimals = 3
): string {
	const n = sum(parts.map((p) => p.size));
	const terms = parts.map((p) => `${fraction(p.size, n)} × ${formatMeasure(p.impurity, decimals)}`);
	return `${terms.join(' + ')} = ${formatMeasure(weighted, decimals)}`;
}

/** I(parent) − weighted: "0.940 − 0.694 = 0.247". */
export function gainFormula(parent: number, weighted: number, gain: number, decimals = 3): string {
	return `${formatMeasure(parent, decimals)} − ${formatMeasure(weighted, decimals)} = ${formatMeasure(gain, decimals)}`;
}

/** Split_Info = −Σ P(v_i) log₂ P(v_i) over the non-empty partitions (slide 43). */
export function splitInfoFormula(sizes: readonly number[], info: number, decimals = 3): string {
	const nonEmpty = sizes.filter((s) => s > 0);
	const n = sum(nonEmpty);
	const terms = nonEmpty.map(
		(s, i) => `${i ? ' − ' : '−'}(${fraction(s, n)}) log₂(${fraction(s, n)})`
	);
	return `${terms.join('')} = ${formatMeasure(info, decimals)}`;
}

/** The slides' name of the gain ratio's divisor (slide 43), in the inline markup (rich-text.ts). */
export const SPLIT_INFO = 'Split_{Info}';

/**
 * GainRatio = Δ_info / Split_Info: "0.247 / 1.577 = 0.156". The zero case
 * names Split_Info in the inline markup.
 */
export function gainRatioFormula(gain: number, info: number, ratio: number, decimals = 3): string {
	if (info <= 1e-12)
		return `${formatMeasure(gain, decimals)} / 0: ${SPLIT_INFO} is 0, so the ratio is 0`;
	return `${formatMeasure(gain, decimals)} / ${formatMeasure(info, decimals)} = ${formatMeasure(ratio, decimals)}`;
}

/** The symbol of the measure's gain as the slides name it. */
export function gainName(measure: ImpurityMeasure): string {
	return measure === 'entropy' ? 'Information gain' : 'Gain';
}
