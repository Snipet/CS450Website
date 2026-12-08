import { describe, expect, it } from 'vitest';
import {
	CORRIDOR_ACTIONS,
	MAX_CORRIDOR,
	SLIDE_CORRIDOR,
	corridorMdp,
	corridorNames
} from './corridor';

describe('corridor (slides 20, 32)', () => {
	it('has A, B, C and a Goal worth 10', () => {
		const m = corridorMdp(SLIDE_CORRIDOR);
		expect(m.states).toEqual(['A', 'B', 'C', 'Goal']);
		expect(m.actions).toEqual(CORRIDOR_ACTIONS);
		expect(m.exits).toEqual([null, null, null, 10]);
		expect(m.outcomes[2][1]).toEqual([{ to: 3, probability: 1, move: 'Right', stay: false }]);
		expect(m.outcomes[0][0]).toEqual([{ to: 0, probability: 1, move: 'Left', stay: true }]);
		expect(m.outcomes[3]).toEqual([]);
	});

	it('clamps the number of squares', () => {
		expect(corridorNames(2)).toEqual(['A', 'B', 'Goal']);
		expect(corridorMdp({ ...SLIDE_CORRIDOR, squares: 40 }).states.length).toBe(MAX_CORRIDOR + 1);
	});
});
