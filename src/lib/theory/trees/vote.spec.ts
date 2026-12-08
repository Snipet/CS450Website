import { describe, expect, it } from 'vitest';
import { seededRandom } from './random';
import {
	LEFT_OUT_LIMIT,
	binomial,
	bootstrapLeftOut,
	classLabelVote,
	classifierImportance,
	ensembleCurve,
	ensembleError,
	ensembleTerms,
	randomPartition,
	wrongVotesNeeded
} from './vote';

describe('majority vote of 25 classifiers (Ensemble Methods, slides 4–7)', () => {
	it('binomial coefficients and the votes needed', () => {
		expect(binomial(25, 13)).toBe(5_200_300);
		expect(binomial(25, 25)).toBe(1);
		expect(binomial(5, 6)).toBe(0);
		expect(binomial(4, -1)).toBe(0);
		expect(wrongVotesNeeded(25)).toBe(13);
		expect(wrongVotesNeeded(3)).toBe(2);
	});

	it('25 independent classifiers with ε = 0.35 err 0.06 (slide 5)', () => {
		const terms = ensembleTerms(25, 0.35);
		expect(terms.map((t) => t.wrong)).toEqual(Array.from({ length: 13 }, (_, i) => 13 + i));
		expect(terms[0].ways).toBe(5_200_300);
		expect(terms[0].term).toBeCloseTo(terms[0].ways * 0.35 ** 13 * 0.65 ** 12, 15);
		expect(ensembleError(25, 0.35)).toBeCloseTo(0.0604449, 7);
		expect(ensembleError(25, 0.35).toFixed(2)).toBe('0.06');
	});

	it('the curve of Figure 5.30 (slide 7): a dot every 0.05, crossing the diagonal at 0.5', () => {
		const curve = ensembleCurve(25);
		expect(curve).toHaveLength(21);
		const expected = [
			0, 0, 0, 0.000017, 0.000369, 0.00337, 0.01747, 0.060445, 0.153768, 0.306324, 0.5, 0.693676,
			0.846232, 0.939555, 0.98253, 0.99663, 0.999631, 0.999983, 1, 1, 1
		];
		curve.forEach((p, i) => {
			expect(p.eps).toBeCloseTo(i * 0.05, 12);
			expect(p.identical).toBe(p.eps);
			expect(p.independent).toBeCloseTo(expected[i], 6);
		});
		expect(ensembleError(25, 0.6)).toBeGreaterThan(0.6);
		expect(ensembleError(3, 0.3)).toBeCloseTo(0.216, 12);
	});
});

describe('bootstrap samples (slides 8, 17)', () => {
	it('(1 − 1/n)ⁿ approaches e⁻¹ = 0.368', () => {
		expect(bootstrapLeftOut(10)).toBeCloseTo(0.3487, 4);
		expect(bootstrapLeftOut(100)).toBeCloseTo(0.366, 4);
		expect(bootstrapLeftOut(1000)).toBeCloseTo(0.3677, 4);
		expect(LEFT_OUT_LIMIT).toBeCloseTo(0.367879, 6);
		expect(1 - LEFT_OUT_LIMIT).toBeCloseTo(0.632121, 6);
		expect(bootstrapLeftOut(1)).toBe(0);
		expect(bootstrapLeftOut(0)).toBe(1);
	});
});

describe('importance of a classifier (slides 29–30)', () => {
	it('α = ½ ln((1 − ε)/ε)', () => {
		expect(classifierImportance(0.03)).toBeCloseTo(1.738049, 6);
		expect(2 * classifierImportance(0.01)).toBeCloseTo(4.5951, 4);
		expect(classifierImportance(0.3)).toBeCloseTo(0.4236, 4);
		expect(classifierImportance(0.5)).toBe(0);
		expect(classifierImportance(0.7)).toBeCloseTo(-0.4236, 4);
		expect(classifierImportance(0)).toBe(Infinity);
		expect(classifierImportance(1)).toBe(-Infinity);
	});
});

describe('class-label subsets (slide 14)', () => {
	it('every class in the predicted subset gets a vote; the highest count wins', () => {
		const classes = ['a', 'b', 'c', 'd'];
		const vote = classLabelVote(classes, [
			{ ones: ['c', 'd'], prediction: 1 },
			{ ones: ['b', 'd'], prediction: 1 },
			{ ones: ['b', 'c'], prediction: 0 }
		]);
		expect(vote.votes).toEqual([1, 1, 1, 3]);
		expect(vote.winners).toEqual(['d']);
		expect(classLabelVote(classes, [{ ones: ['a'], prediction: 0 }]).winners).toEqual([
			'b',
			'c',
			'd'
		]);
		expect(classLabelVote(classes, []).winners).toEqual([]);
	});

	it('random partitions are seeded, non-empty, and proper', () => {
		const classes = ['a', 'b', 'c', 'd', 'e'];
		const r1 = seededRandom(4);
		const r2 = seededRandom(4);
		for (let i = 0; i < 20; i++) {
			const ones = randomPartition(classes, r1);
			expect(ones).toEqual(randomPartition(classes, r2));
			expect(ones.length).toBeGreaterThan(0);
			expect(ones.length).toBeLessThan(classes.length);
		}
		expect(randomPartition(['a'], r1)).toEqual([]);
		expect(randomPartition(['a', 'b'], () => 0.9)).toEqual(['b']);
	});
});
