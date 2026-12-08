import { describe, expect, it } from 'vitest';
import {
	ADABOOST_SLIDE_ALPHAS,
	binomial,
	classifierImportance,
	ensembleError,
	stumpPredict,
	type Label
} from '$lib/theory/trees';
import {
	ERROR_TOLERANCE,
	FALLBACK,
	SUM_MARGIN,
	SUM_TOLERANCE,
	blankVoteAnswer,
	ensembleVoteDrill,
	fixed,
	givenAlpha,
	gradeChoices,
	gradeVotes,
	prob,
	sup,
	termWork,
	voteFeedback,
	weightedWork,
	type VoteAnswer,
	type VoteDrill
} from './ensemble-vote-drill';

const SEEDS = Array.from({ length: 300 }, (_, i) => i + 1);
const XS = [0.1, 0.2, 0.3, 0.4, 0.5, 0.6, 0.7, 0.8, 0.9, 1];
const ALPHAS = new Set([0.03, 0.05, 0.1, 0.15, 0.2, 0.25, 0.3, 0.35, 0.4].map(givenAlpha));

function rightAnswer(d: VoteDrill): VoteAnswer {
	return {
		majority: d.majority.signs,
		sums: d.weighted.sums.map((s) => s.toFixed(3)),
		weighted: d.weighted.signs,
		needed: String(d.needed),
		error: d.error.toFixed(4),
		identical: String(d.eps),
		comparison: d.comparison
	};
}

describe('the votes of the slides', () => {
	it('writes slide 37’s weighted sum and its α from ε₁ = 0.03 (slides 29, 34)', () => {
		expect(givenAlpha(0.03)).toBe(1.738);
		expect(ADABOOST_SLIDE_ALPHAS[0]).toBe(1.738);
		const stumps = [
			{ threshold: 0.75, left: -1, right: 1, constant: false },
			{ threshold: 0.05, left: 1, right: 1, constant: true },
			{ threshold: 0.3, left: 1, right: -1, constant: false }
		] as const;
		const points = [0.1, 0.4, 0.8];
		const predictions = stumps.map((s) => points.map((x) => stumpPredict(s, x)));
		const alphas = [1.738, 2.778, 4.12];
		const sums = points.map((_, j) => alphas.reduce((s, a, i) => s + a * predictions[i][j], 0));
		const drill = { alphas, predictions, weighted: { sums } } as unknown as VoteDrill;
		expect(weightedWork(drill, 0)).toBe('−1 × 1.738 + 1 × 2.778 + 1 × 4.120 = 5.160');
		expect(weightedWork(drill, 1)).toBe('−1 × 1.738 + 1 × 2.778 − 1 × 4.120 = −3.080');
		expect(weightedWork(drill, 2)).toBe('1 × 1.738 + 1 × 2.778 − 1 × 4.120 = 0.396');
	});

	it('writes the slide 5 sum term by term', () => {
		expect(ensembleError(25, 0.35)).toBeCloseTo(0.0604449, 6);
		const d = { n: 5, eps: 0.3 } as VoteDrill;
		const terms = [3, 4, 5].map((i) => ({
			wrong: i,
			ways: binomial(5, i),
			each: 0.3 ** i * 0.7 ** (5 - i),
			term: binomial(5, i) * 0.3 ** i * 0.7 ** (5 - i)
		}));
		expect(terms.map((t) => termWork(d, t))).toEqual([
			'10 × 0.3³ × 0.7² = 0.1323',
			'5 × 0.3⁴ × 0.7¹ = 0.02835',
			'1 × 0.3⁵ × 0.7⁰ = 0.00243'
		]);
		expect(prob(ensembleError(5, 0.3))).toBe('0.1631');
	});

	it('formats numbers with a real minus sign', () => {
		expect(fixed(-3.0791)).toBe('−3.079');
		expect(fixed(-0.0001)).toBe('0.000');
		expect(fixed(0.397)).toBe('0.397');
		expect(sup(12)).toBe('¹²');
		expect(prob(0)).toBe('0');
		expect(prob(0.0000001234)).toBe('0.0000001234');
	});
});

describe('ensembleVoteDrill', () => {
	const drills = SEEDS.map((s) => ensembleVoteDrill(s));

	it('gives the same problem for the same seed', () => {
		for (const seed of [1, 2, 99]) expect(ensembleVoteDrill(seed)).toEqual(drills[seed - 1]);
		expect(drills[0]).not.toEqual(drills[1]);
	});

	it('makes clear vote problems with the engine’s numbers', () => {
		for (const d of drills) {
			const t = d.alphas.length;
			expect([3, 5, 7]).toContain(t);
			expect([4, 5]).toContain(d.points.length);
			expect(d.points.every((x) => XS.includes(x))).toBe(true);
			expect([...d.points].sort((a, b) => a - b)).toEqual(d.points);
			expect(new Set(d.points).size).toBe(d.points.length);
			for (const a of d.alphas) expect(ALPHAS.has(a)).toBe(true);
			d.stumps.forEach((s, i) =>
				expect(d.predictions[i]).toEqual(d.points.map((x) => stumpPredict(s, x)))
			);
			d.points.forEach((_, j) => {
				const votes = d.predictions.map((p) => p[j]);
				const sum = votes.reduce<number>((s, v) => s + v, 0);
				expect(d.majority.sums[j]).toBe(sum);
				expect(d.majority.signs[j]).toBe(sum > 0 ? 1 : -1);
				const weighted = votes.reduce<number>((s, v, i) => s + v * d.alphas[i], 0);
				expect(d.weighted.sums[j]).toBeCloseTo(weighted, 12);
				expect(Math.abs(weighted)).toBeGreaterThanOrEqual(SUM_MARGIN);
				expect(d.weighted.signs[j]).toBe(weighted > 0 ? 1 : -1);
			});
			expect(d.majority.signs).toContain(1);
			expect(d.majority.signs).toContain(-1);
			expect(d.differ.length).toBeGreaterThan(0);
			for (const j of d.differ) expect(d.majority.signs[j]).not.toBe(d.weighted.signs[j]);
			const total = d.alphas.reduce((s, a) => s + a, 0);
			if (t > 3) for (const a of d.alphas) expect(a).toBeLessThan(total - a);
		}
	});

	it('asks part 3 with numbers that can be worked by hand', () => {
		for (const d of drills) {
			expect([3, 5, 7]).toContain(d.n);
			expect(d.eps).not.toBe(0.5);
			expect(d.needed).toBe((d.n + 1) / 2);
			expect(d.error).toBeCloseTo(ensembleError(d.n, d.eps), 12);
			expect(d.error).toBeGreaterThanOrEqual(0.02);
			expect(d.terms.map((x) => x.wrong)).toEqual(
				Array.from({ length: d.n - d.needed + 1 }, (_, k) => d.needed + k)
			);
			expect(d.terms.reduce((s, x) => s + x.term, 0)).toBeCloseTo(d.error, 12);
			expect(d.comparison).toBe(d.eps < 0.5 ? 'lower' : 'higher');
		}
	});

	it('varies the sizes and both sides of ε = 0.5', () => {
		expect(new Set(drills.map((d) => d.alphas.length))).toEqual(new Set([3, 5, 7]));
		expect(new Set(drills.map((d) => d.points.length))).toEqual(new Set([4, 5]));
		expect(new Set(drills.map((d) => d.n))).toEqual(new Set([3, 5, 7]));
		expect(drills.some((d) => d.eps > 0.5)).toBe(true);
		expect(drills.filter((d) => d.eps < 0.5).length).toBeGreaterThan(200);
	});

	it('has a fallback (slide 37’s stumps plus two) that passes the same checks', () => {
		const predictions = FALLBACK.stumps.map((s) => FALLBACK.points.map((x) => stumpPredict(s, x)));
		const signs = (w: number[]) =>
			FALLBACK.points.map((_, j) =>
				predictions.reduce((s, p, i) => s + w[i] * p[j], 0) > 0 ? 1 : -1
			);
		const majority = signs(FALLBACK.alphas.map(() => 1));
		const weighted = signs(FALLBACK.alphas);
		expect(FALLBACK.alphas.every((a) => ALPHAS.has(a))).toBe(true);
		expect(majority).toEqual([1, -1, -1, 1, 1]);
		expect(weighted).toEqual([1, -1, -1, -1, -1]);
		expect(majority).toContain(1);
		expect(majority).toContain(-1);
		expect(classifierImportance(0.03)).toBeCloseTo(1.738, 3);
	});
});

describe('grading', () => {
	const d = ensembleVoteDrill(5);

	it('accepts the right answers', () => {
		const g = gradeVotes(d, rightAnswer(d));
		expect(voteFeedback(d, g).every((l) => l.status === 'right')).toBe(true);
		const rounded = gradeVotes(d, {
			...rightAnswer(d),
			sums: d.weighted.sums.map((s) => s.toFixed(2)),
			error: String(d.error + ERROR_TOLERANCE * 0.9)
		});
		expect(rounded.sums.status).toBe('right');
		expect(rounded.error.status).toBe('right');
	});

	it('marks wrong points and parts without giving the answer away', () => {
		const flip = (v: Label): Label => (v === 1 ? -1 : 1);
		const a = rightAnswer(d);
		const g = gradeVotes(d, {
			...a,
			majority: a.majority.map((v, j) => (j === 0 && v !== null ? flip(v) : v)),
			sums: a.sums.map((s, j) => (j === 1 ? String(Number(s) + SUM_TOLERANCE * 3) : s)),
			needed: String(d.needed - 1),
			comparison: d.comparison === 'lower' ? 'higher' : 'lower'
		});
		expect(g.majority).toEqual({ status: 'wrong', wrong: [0] });
		expect(g.sums.wrong).toEqual([1]);
		expect(g.weighted.status).toBe('right');
		const lines = voteFeedback(d, g).map((l) => l.text);
		expect(lines[0]).toBe(`Majority vote: 1 of ${d.points.length} points wrong.`);
		expect(lines[1]).toBe(`Weighted sums: 1 of ${d.points.length} wrong (outlined in red).`);
		expect(lines[3]).toBe('Wrong classifiers needed: wrong.');
		expect(lines[6]).toBe('Compared with one classifier: wrong.');
	});

	it('treats a blank answer as not answered, and blanks among answers as wrong', () => {
		const g = gradeVotes(d, blankVoteAnswer(d));
		expect(voteFeedback(d, g).every((l) => l.status === 'blank')).toBe(true);
		expect(gradeChoices([1, null, -1], [1, 1, -1])).toEqual({ status: 'wrong', wrong: [1] });
		expect(gradeChoices([null, null], [1, -1])).toEqual({ status: 'blank', wrong: [] });
	});
});
