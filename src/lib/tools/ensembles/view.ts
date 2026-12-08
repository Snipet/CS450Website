/**
 * What the ensemble tool's views compute from its state: the 1-D data, the
 * bagging and AdaBoost runs (with the slides' samples when the data is the
 * slides' data), the steps of each trace, and the rows of the slides' tables.
 */
import {
	type Label,
	ADABOOST_SAMPLES,
	BAGGING_SAMPLES,
	ENSEMBLE_DATA,
	type BaggingResult,
	type BoostResult,
	type Data1D,
	adaBoost,
	bagging,
	numberText,
	parseData1D,
	sampleFromX
} from '$lib/theory/trees';
import { labelText } from './format';
import type { EnsemblesScenario } from './state';

/** The slides' data set (slides 19 and 32). */
export const SLIDE_DATA: Data1D = parseData1D(ENSEMBLE_DATA).data!;

/** Whether the data is the slides' data (so the slides' samples apply). */
export function isSlideData(data: Data1D): boolean {
	return (
		data.x.length === SLIDE_DATA.x.length &&
		data.x.every((x, i) => Math.abs(x - SLIDE_DATA.x[i]) < 1e-9 && data.y[i] === SLIDE_DATA.y[i])
	);
}

/** The data of the state's text; the slides' data when the text has errors. */
export function dataOf(text: string): Data1D {
	return parseData1D(text).data ?? SLIDE_DATA;
}

export interface BaggingRun {
	result: BaggingResult;
	/** Whether the slide's samples were used. */
	slide: boolean;
}

/** Bagging with the slide's samples (slide 22) or seeded random samples. */
export function runBagging(
	data: Data1D,
	s: Pick<EnsemblesScenario, 'bagSource' | 'bagRounds' | 'bagSeed'>
): BaggingRun {
	if (s.bagSource === 'slide' && isSlideData(data)) {
		const samples = BAGGING_SAMPLES.map((xs) => sampleFromX(data, xs)!);
		return { result: bagging(data, { samples }), slide: true };
	}
	return { result: bagging(data, { rounds: s.bagRounds, seed: s.bagSeed }), slide: false };
}

export interface BoostRun {
	result: BoostResult;
	slide: boolean;
}

/** AdaBoost with the slide's samples (slide 33) or samples drawn by weight. */
export function runBoosting(
	data: Data1D,
	s: Pick<EnsemblesScenario, 'boostSource' | 'boostRounds' | 'boostSeed' | 'convention'>
): BoostRun {
	if (s.boostSource === 'slide' && isSlideData(data)) {
		const samples = ADABOOST_SAMPLES.map((xs) => sampleFromX(data, xs)!);
		return { result: adaBoost(data, { samples, convention: s.convention }), slide: true };
	}
	return {
		result: adaBoost(data, {
			rounds: s.boostRounds,
			seed: s.boostSeed,
			convention: s.convention
		}),
		slide: false
	};
}

/** Steps of a trace: one per round, then the vote. */
export const stepCount = (rounds: number): number => rounds + 1;

/** The round shown at a step (null at the final vote step). */
export const roundAt = (rounds: number, step: number): number | null =>
	step < rounds ? step : null;

/** How often each instance is in a sample: counts[j]. */
export function multiplicities(n: number, draws: readonly number[]): number[] {
	const counts = new Array<number>(n).fill(0);
	for (const j of draws) counts[j]++;
	return counts;
}

/** The range the 1-D plots show: the data's x range with a margin. */
export function plotRange(data: Data1D): { from: number; to: number } {
	const lo = Math.min(...data.x);
	const hi = Math.max(...data.x);
	const span = hi - lo || 1;
	return { from: lo - span * 0.08, to: hi + span * 0.08 };
}

/**
 * The vote's prediction along x in words (slide 24: the stumps act like a
 * depth-2 tree): "1 for x ≤ 0.35, -1 for 0.35 < x ≤ 0.75, 1 for x > 0.75".
 */
export function piecesText(pieces: readonly { from: number; to: number; sign: Label }[]): string {
	return pieces
		.map((p, i) => {
			const lo = i === 0 ? null : numberText(p.from);
			const hi = i === pieces.length - 1 ? null : numberText(p.to);
			const where =
				lo === null && hi === null
					? 'every x'
					: lo === null
						? `x ≤ ${hi}`
						: hi === null
							? `x > ${lo}`
							: `${lo} < x ≤ ${hi}`;
			return `${labelText(p.sign)} for ${where}`;
		})
		.join(', ');
}
