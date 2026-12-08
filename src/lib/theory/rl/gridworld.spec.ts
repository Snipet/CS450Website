import { describe, expect, it } from 'vitest';
import {
	FOUR_BY_THREE,
	FOUR_BY_THREE_TEXT,
	GRID_ACTIONS,
	MAX_COLUMNS,
	MAX_GRID_TEXT,
	SLIPS,
	cellAt,
	columnOf,
	formatExitValue,
	formatGridWorld,
	gridMdp,
	highlightGridWorld,
	moveFrom,
	parseGridWorld,
	placeName,
	rowOf,
	squareName
} from './gridworld';

describe('the 4×3 world (slide 7)', () => {
	it('names squares (column, row) from the bottom left', () => {
		const w = FOUR_BY_THREE;
		expect([w.columns, w.rows]).toEqual([4, 3]);
		expect(squareName(w, w.start)).toBe('(1,1)');
		expect(squareName(w, cellAt(w, 4, 3))).toBe('(4,3)');
		expect(w.cells[cellAt(w, 4, 3)]).toEqual({ kind: 'exit', value: 1 });
		expect(w.cells[cellAt(w, 4, 2)]).toEqual({ kind: 'exit', value: -1 });
		expect(w.cells[cellAt(w, 2, 2)]).toEqual({ kind: 'wall' });
		expect([columnOf(w, 9), rowOf(w, 9)]).toEqual([2, 1]);
		expect(cellAt(w, 0, 1)).toBe(-1);
		expect(cellAt(w, 1, 4)).toBe(-1);
	});

	it('stays put when bumping a wall or the edge', () => {
		const w = FOUR_BY_THREE;
		const c = cellAt(w, 1, 2);
		expect(moveFrom(w, c, 'Right')).toBe(c);
		expect(moveFrom(w, c, 'Left')).toBe(c);
		expect(moveFrom(w, c, 'Up')).toBe(cellAt(w, 1, 3));
	});

	it('slips at right angles', () => {
		expect(SLIPS.Up).toEqual(['Left', 'Right']);
		expect(SLIPS.Right).toEqual(['Up', 'Down']);
		expect(GRID_ACTIONS).toEqual(['Up', 'Down', 'Left', 'Right']);
	});

	it('builds the MDP with 0.8 / 0.1 / 0.1 outcomes', () => {
		const m = gridMdp(FOUR_BY_THREE, { stepReward: -0.04, gamma: 1, forward: 0.8 });
		const s = m.states.indexOf('(3,2)');
		const up = m.outcomes[s][0];
		expect(up.map((o) => [o.move, o.probability, m.states[o.to], o.stay])).toEqual([
			['Up', 0.8, '(3,3)', false],
			['Left', 0.1, '(3,2)', true],
			['Right', 0.1, '(4,2)', false]
		]);
		expect(m.outcomes[m.states.indexOf('(4,3)')]).toEqual([]);
		expect(m.start).toBe(m.states.indexOf('(1,1)'));
		expect(m.stateOf[cellAt(FOUR_BY_THREE, 2, 2)]).toBeNull();
		expect(m.cellOf[m.start]).toBe(FOUR_BY_THREE.start);
		expect(placeName(m, m.states.indexOf('(4,2)'))).toBe('−1');
		expect(placeName(m, m.states.indexOf('(4,3)'))).toBe('+1');
		expect(placeName(m, s)).toBe('(3,2)');
	});

	it('drops moves with probability 0 (no slipping)', () => {
		const m = gridMdp(FOUR_BY_THREE, { stepReward: -0.04, gamma: 1, forward: 1 });
		expect(m.outcomes[0][3]).toEqual([{ to: 1, probability: 1, move: 'Right', stay: false }]);
	});
});

describe('grid text', () => {
	it('round-trips the 4×3 world', () => {
		expect(formatGridWorld(FOUR_BY_THREE)).toBe(FOUR_BY_THREE_TEXT);
		expect(parseGridWorld(FOUR_BY_THREE_TEXT)).toEqual({ world: FOUR_BY_THREE, diagnostics: [] });
	});

	it('aligns columns and writes exit values', () => {
		const { world } = parseGridWorld('S . 10\n. # −0.5');
		expect(formatGridWorld(world!)).toBe('S . +10\n. # -0.5');
		expect(formatExitValue(0)).toBe('0');
		expect(parseGridWorld(formatGridWorld(world!)).world).toEqual(world);
	});

	it('reports errors with spans', () => {
		const ragged = parseGridWorld('. . +1\n. #');
		expect(ragged.world).toBeNull();
		expect(ragged.diagnostics[0]).toMatchObject({
			severity: 'error',
			message: 'Row 2 from the top has 2 squares; the first row has 3.',
			span: { start: 7, end: 10 }
		});
		const unknown = parseGridWorld('. x +1');
		expect(unknown.diagnostics[0].message).toMatch(/Unknown square “x”/);
		expect(unknown.diagnostics[0].span).toEqual({ start: 2, end: 3, source: null });
		expect(parseGridWorld('S S +1').diagnostics[0].message).toMatch(/second start/);
		expect(parseGridWorld('S 500').diagnostics[0].message).toMatch(/between/);
		expect(parseGridWorld('   \n').diagnostics[0].message).toMatch(/empty/);
		expect(parseGridWorld('# +1').diagnostics[0].message).toMatch(/at least one open/);
		expect(parseGridWorld('. '.repeat(MAX_COLUMNS + 1)).world).toBeNull();
		expect(parseGridWorld('.\n'.repeat(9)).world).toBeNull();
	});

	it('caps the text length', () => {
		const long = `S +1${' '.repeat(MAX_GRID_TEXT)}`;
		const parsed = parseGridWorld(long);
		expect(parsed.world).toBeNull();
		expect(parsed.diagnostics).toEqual([
			{
				severity: 'error',
				message: `The grid text is too long (at most ${MAX_GRID_TEXT} characters).`,
				span: { start: MAX_GRID_TEXT, end: long.length, source: null }
			}
		]);
		expect(highlightGridWorld(long)).toEqual([]);
		expect(parseGridWorld(`S +1${' '.repeat(MAX_GRID_TEXT - 4)}`).world).not.toBeNull();
	});

	it('warns about a missing start or missing exits', () => {
		const noStart = parseGridWorld('. +1\n. .');
		expect(noStart.world?.start).toBe(2);
		expect(noStart.diagnostics[0]).toMatchObject({
			severity: 'warning',
			message: 'No start square (S): episodes start at (1,1).'
		});
		const noExit = parseGridWorld('S .');
		expect(noExit.world).not.toBeNull();
		expect(noExit.diagnostics[0].message).toMatch(/No exits/);
	});

	it('highlights squares', () => {
		expect(highlightGridWorld('S . # +1 -1 x')).toEqual([
			{ from: 0, to: 1, className: 'hl-name' },
			{ from: 2, to: 3, className: 'hl-punct' },
			{ from: 4, to: 5, className: 'hl-keyword' },
			{ from: 6, to: 8, className: 'hl-literal' },
			{ from: 9, to: 11, className: 'hl-escape' }
		]);
	});
});
