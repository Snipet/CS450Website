import { describe, expect, it } from 'vitest';
import { seededRandom, softmax } from '$lib/theory/neural';
import {
	CLASS_SETS,
	DRILL_TEMPERATURES,
	acceptedLosses,
	blankSoftmaxAnswer,
	gradeSoftmax,
	randomScores,
	softmaxDrill,
	softmaxFeedback,
	topProbability,
	type SoftmaxAnswer,
	type SoftmaxDrill
} from './softmax-drill';

const SEEDS = Array.from({ length: 300 }, (_, i) => i + 1);

/** The right answers rounded as the slide 12 table rounds them. */
function rightAnswer(d: SoftmaxDrill): SoftmaxAnswer {
	return {
		exps: d.plain.rows.map((r) => r.exp.toFixed(2)),
		total: d.plain.total.toFixed(2),
		probs: d.plain.rows.map((r) => r.probability.toFixed(3)),
		loss: d.loss.toFixed(2),
		tempProbs: d.tempered.rows.map((r) => r.probability.toFixed(3)),
		shape: d.shape
	};
}

describe('softmaxDrill', () => {
	it('reproduces the slide 12 table with the engine', () => {
		const r = softmax([2, 1, -1]);
		expect(r.rows.map((x) => x.exp.toFixed(2))).toEqual(['7.39', '2.72', '0.37']);
		expect(r.total.toFixed(2)).toBe('10.48');
		expect(r.rows.map((x) => x.probability.toFixed(3))).toEqual(['0.705', '0.259', '0.035']);
		// Slide 13 notes: −ln(0.705) = 0.35.
		expect(acceptedLosses(r.rows[0].probability).map((l) => l.toFixed(2))).toEqual([
			'0.35',
			'0.35'
		]);
	});

	it('draws different scores 1.5 to 4 apart', () => {
		const rand = seededRandom(9);
		for (let k = 0; k < 300; k++) {
			const s = randomScores(rand, 3 + (k % 2));
			expect(new Set(s).size).toBe(s.length);
			const spread = Math.max(...s) - Math.min(...s);
			expect(spread).toBeGreaterThanOrEqual(1.5);
			expect(spread).toBeLessThanOrEqual(4);
			for (const z of s) {
				expect(Number.isInteger(z * 2)).toBe(true);
				expect(z).toBeGreaterThanOrEqual(-2);
				expect(z).toBeLessThanOrEqual(3);
			}
		}
	});

	it('makes exam-size problems, the same one for the same seed', () => {
		const sizes = new Set<number>();
		const temps = new Set<number>();
		let correctIsTop = 0;
		for (const seed of SEEDS) {
			const d = softmaxDrill(seed);
			expect(softmaxDrill(seed)).toEqual(d);
			sizes.add(d.scores.length);
			temps.add(d.T);
			expect(d.names).toHaveLength(d.scores.length);
			expect(CLASS_SETS.some((set) => set.slice(0, d.names.length).join() === d.names.join())).toBe(
				true
			);
			expect(d.correct).toBeGreaterThanOrEqual(0);
			expect(d.correct).toBeLessThan(d.scores.length);
			if (d.correct === d.plain.argmax) correctIsTop++;
			for (const r of d.plain.rows) expect(r.probability).toBeGreaterThan(0.006);
			expect(d.loss).toBeCloseTo(-Math.log(d.plain.rows[d.correct].probability), 12);
			expect(d.tempered.temperature).toBe(d.T);
			// Temperature never changes the order (slide 12 notes) …
			expect(d.tempered.argmax).toBe(d.plain.argmax);
			// … T < 1 makes the winner more dominant, T > 1 flattens.
			if (d.shape === 'sharper') {
				expect(d.T).toBeLessThan(1);
				expect(topProbability(d.tempered)).toBeGreaterThan(topProbability(d.plain));
			} else {
				expect(d.T).toBeGreaterThan(1);
				expect(topProbability(d.tempered)).toBeLessThan(topProbability(d.plain));
			}
		}
		expect(sizes).toEqual(new Set([3, 4]));
		expect(temps).toEqual(new Set(DRILL_TEMPERATURES));
		expect(correctIsTop).toBeGreaterThan(SEEDS.length * 0.15);
		expect(correctIsTop).toBeLessThan(SEEDS.length * 0.6);
	});
});

describe('gradeSoftmax', () => {
	it('accepts the values rounded as on the slide', () => {
		for (const seed of SEEDS.slice(0, 100)) {
			const d = softmaxDrill(seed);
			const lines = softmaxFeedback(d, gradeSoftmax(d, rightAnswer(d)));
			expect(lines.every((l) => l.status === 'right')).toBe(true);
		}
	});

	it('accepts a loss worked out from the three-decimal probability', () => {
		const d = softmaxDrill(4);
		const p3 = Number(d.plain.rows[d.correct].probability.toFixed(3));
		const a = { ...blankSoftmaxAnswer(d), loss: (-Math.log(p3)).toFixed(3) };
		expect(gradeSoftmax(d, a).loss.status).toBe('right');
		a.loss = (d.loss + 0.05).toFixed(2);
		expect(gradeSoftmax(d, a).loss.status).toBe('wrong');
		a.loss = String(-Math.log10(d.plain.rows[d.correct].probability));
		expect(gradeSoftmax(d, a).loss.status).toBe('wrong');
	});

	it('marks the wrong fields and leaves blank parts unanswered', () => {
		const d = softmaxDrill(1);
		const a = rightAnswer(d);
		const probs = [...a.probs];
		probs[0] = (Number(probs[0]) + 0.02).toFixed(3);
		const tempProbs = [...a.tempProbs];
		tempProbs[1] = '';
		const g = gradeSoftmax(d, {
			...a,
			probs,
			tempProbs,
			total: '',
			shape: d.shape === 'sharper' ? 'flatter' : 'sharper'
		});
		expect(g.probs).toEqual({ status: 'wrong', wrong: [0], unreadable: [] });
		expect(g.tempProbs.wrong).toEqual([1]);
		const lines = softmaxFeedback(d, g).map((l) => l.text);
		const n = d.scores.length;
		expect(lines).toEqual([
			'e^z: right.',
			'Total: not answered.',
			`Softmax: 1 of ${n} wrong (outlined in red).`,
			'Loss: right.',
			`Probabilities at T = ${d.T}: 1 of ${n} wrong (outlined in red).`,
			'Sharper or flatter: wrong.'
		]);
		const blank = softmaxFeedback(d, gradeSoftmax(d, blankSoftmaxAnswer(d)));
		expect(blank.every((l) => l.status === 'blank')).toBe(true);
	});
});
