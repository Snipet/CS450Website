import { describe, expect, it } from 'vitest';
import { SLIDE_CORRIDOR, corridorMdp, valueIteration } from '$lib/theory/rl';
import { corridorLines } from './corridor-view';

describe('corridor sentences (slide 20)', () => {
	it('write each sweep’s backups as the slide does', () => {
		const m = corridorMdp(SLIDE_CORRIDOR);
		expect(corridorLines(m, valueIteration(m))).toEqual([
			'Sweep 1: V(C) = 0 + 0.9 × 10 = 9.',
			'Sweep 2: V(B) = 0 + 0.9 × 9 = 8.1.',
			'Sweep 3: V(A) = 0 + 0.9 × 8.1 = 7.29.',
			'Sweep 4: no value changes, so stop (done).'
		]);
	});

	it('list at most three squares per sweep', () => {
		const m = corridorMdp({ ...SLIDE_CORRIDOR, squares: 5, stepReward: -1 });
		const lines = corridorLines(m, valueIteration(m));
		expect(lines[0]).toBe(
			'Sweep 1: V(E) = −1 + 0.9 × 10 = 8; V(D) = −1 + 0.9 × 0 = −1; V(C) = −1 + 0.9 × 0 = −1; 2 more.'
		);
	});
});
