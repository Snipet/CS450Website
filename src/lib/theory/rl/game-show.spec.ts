import { describe, expect, it } from 'vitest';
import { MAX_QUESTIONS, SLIDE_GAME_SHOW, solveGameShow } from './game-show';

describe('game show (slides 15–16)', () => {
	it('works backward: quit at Q4, go on at Q3, Q2, Q1', () => {
		const s = solveGameShow(SLIDE_GAME_SHOW);
		expect(s.total).toBe(61100);
		expect(s.rows.map((r) => [r.index + 1, r.quit, r.goOn, r.value, r.decision])).toEqual([
			[4, 11100, 6110, 11100, 'quit'],
			[3, 1100, 5550, 5550, 'go'],
			[2, 100, 4162.5, 4162.5, 'go'],
			[1, 0, 3746.25, 3746.25, 'go']
		]);
		expect(s.rows[0].next).toBe(61100);
		expect(s.value).toBe(3746.25);
		expect(s.diagnostics).toEqual([]);
	});

	it('quits on a tie and reports bad numbers', () => {
		expect(solveGameShow([{ prize: 100, p: 0 }]).rows[0].decision).toBe('quit');
		const bad = solveGameShow([{ prize: -5, p: 2 }]);
		expect(bad.diagnostics.map((d) => d.severity)).toEqual(['error', 'error']);
		expect(bad.rows[0].p).toBe(1);
		expect(solveGameShow([]).value).toBe(0);
		const many = solveGameShow(Array.from({ length: MAX_QUESTIONS + 2 }, () => SLIDE_GAME_SHOW[0]));
		expect(many.rows.length).toBe(MAX_QUESTIONS);
		expect(many.diagnostics[0].severity).toBe('warning');
	});
});
