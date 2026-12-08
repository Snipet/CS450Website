import { describe, expect, it } from 'vitest';
import {
	M1,
	M2,
	MAMMAL_COLUMNS,
	MAMMAL_TEST,
	MAMMAL_TRAINING,
	classifyMammal,
	edgeFor,
	evaluateMammals,
	mammalTreeSize
} from './mammals';

const wrong = (tree: typeof M1, records: typeof MAMMAL_TEST) =>
	evaluateMammals(tree, records)
		.predictions.filter((p) => !p.correct)
		.map((p) => p.record.name);

describe('the mammal data', () => {
	it('has ten training and ten test records with Bat and Whale mislabeled', () => {
		expect(MAMMAL_TRAINING).toHaveLength(10);
		expect(MAMMAL_TEST).toHaveLength(10);
		expect(MAMMAL_TRAINING.filter((r) => r.mislabeled).map((r) => r.name)).toEqual([
			'Bat',
			'Whale'
		]);
		expect(MAMMAL_COLUMNS[5]).toBe('Class (Mammal?)');
	});
});

describe('slide 78: M1 overfits', () => {
	it('has training error 0% and test error 30% (Human, Dolphin, Spiny Anteater)', () => {
		expect(evaluateMammals(M1, MAMMAL_TRAINING).errorRate).toBe(0);
		const test = evaluateMammals(M1, MAMMAL_TEST);
		expect(test.errorRate).toBeCloseTo(0.3, 12);
		expect(wrong(M1, MAMMAL_TEST)).toEqual(['Human', 'Dolphin', 'Spiny Anteater']);
	});
});

describe('slide 78: M2', () => {
	it('has training error 20% (Bat, Whale) and test error 10% (Spiny Anteater)', () => {
		expect(evaluateMammals(M2, MAMMAL_TRAINING).errorRate).toBeCloseTo(0.2, 12);
		expect(wrong(M2, MAMMAL_TRAINING)).toEqual(['Bat', 'Whale']);
		expect(evaluateMammals(M2, MAMMAL_TEST).errorRate).toBeCloseTo(0.1, 12);
		expect(wrong(M2, MAMMAL_TEST)).toEqual(['Spiny Anteater']);
	});
});

describe('classifyMammal', () => {
	it('follows the path from the root', () => {
		const human = MAMMAL_TEST[0];
		const p = classifyMammal(M1, human);
		expect(p.path).toEqual([
			{ test: 'Body Temperature', edge: 'Warm-blooded' },
			{ test: 'Gives Birth', edge: 'Yes' },
			{ test: 'Four-legged', edge: 'No' }
		]);
		expect(p.leaf).toBe('Non-mammals');
		expect(p.predicted).toBe('No');
		expect(p.correct).toBe(false);
		expect(classifyMammal(M2, human).leaf).toBe('Mammals');
	});
	it('maps records to edges', () => {
		const shark = MAMMAL_TEST[3];
		expect(edgeFor('Body Temperature', shark)).toBe('Cold-blooded');
		expect(edgeFor('Gives Birth', shark)).toBe('Yes');
		expect(edgeFor('Four-legged', shark)).toBe('No');
	});
});

describe('mammalTreeSize', () => {
	it('counts tests, leaves, and depth', () => {
		expect(mammalTreeSize(M1)).toEqual({ tests: 3, leaves: 4, depth: 3 });
		expect(mammalTreeSize(M2)).toEqual({ tests: 2, leaves: 3, depth: 2 });
	});
});
