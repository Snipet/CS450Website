import { describe, expect, it } from 'vitest';
import {
	FOUR_BY_THREE,
	FOUR_BY_THREE_SETTINGS,
	SLIDE_CORRIDOR,
	backup,
	formatGridWorld,
	gridMdp,
	isExit,
	parseGridWorld,
	seededRandom,
	valueIteration
} from '$lib/theory/rl';
import { isSavedMdpState } from '$lib/tools/mdp/state';
import {
	CORRIDOR_TOLERANCE,
	GRID_TOLERANCE,
	MARGIN,
	actionWork,
	bestAction,
	blankViAnswer,
	formatGridValue,
	formatShort,
	gradeVi,
	gridLabel,
	makeCorridorDrill,
	makeGridDrill,
	outcomesText,
	randomWorld,
	slipText,
	vName,
	valueIterationDrill,
	viFeedback,
	type ViAnswer,
	type ViDrill
} from './value-iteration-drill';

const SEEDS = Array.from({ length: 200 }, (_, i) => i + 1);
const KINDS = ['grid', 'corridor'] as const;
const grid = gridMdp(FOUR_BY_THREE, FOUR_BY_THREE_SETTINGS);
const at = (name: string) => grid.states.indexOf(name);

/** The right answer, rounded to three decimals as a student would write it. */
function rightAnswer(d: ViDrill): ViAnswer {
	return {
		actions: d.backup.actions.map((a) => a.value.toFixed(3)),
		value: d.backup.value.toFixed(3),
		action: bestAction(d),
		row: d.kind === 'corridor' ? d.next.map((b) => b.value.toFixed(3)) : []
	};
}

describe('slide examples worked with the drill', () => {
	it('slide 22: Bellman holds at (3,3) on the values after 20 sweeps', () => {
		const d = makeGridDrill(1, FOUR_BY_THREE, FOUR_BY_THREE_SETTINGS, 20, at('(3,3)'));
		expect(d.slideSweep).toBe(true);
		const byName = Object.fromEntries(
			d.backup.actions.map((a) => [d.mdp.actions[a.action], actionWork(d, a)])
		);
		expect(byName.Right.formula).toBe('0.8(−0.04 + 1) + 0.1(−0.04 + 0.918) + 0.1(−0.04 + 0.660)');
		// Slide 22 notes: 0.768 + 0.0878 + 0.062 = 0.918.
		expect(byName.Right.terms).toBe('0.768 + 0.0878 + 0.062');
		expect(byName.Right.total).toBe('0.9178');
		expect(outcomesText(d, d.backup.actions[3])).toBe(
			'0.8 → +1, 0.1 → stay (0.918), 0.1 → (3,2) (0.660)'
		);
		// The Up row of the notes' activity (0.881), Left 0.812, Down 0.675.
		expect(Number(byName.Up.value.toFixed(3))).toBe(0.881);
		expect(Number(byName.Left.value.toFixed(3))).toBe(0.812);
		expect(Number(byName.Down.value.toFixed(3))).toBe(0.675);
		expect(d.mdp.actions[bestAction(d)]).toBe('Right');
	});

	it('slide 18 notes: sweep 1 at (3,3) is 0.76; sweep 2 at (2,3) is 0.56 and at (3,2) 0.464', () => {
		const first = makeGridDrill(1, FOUR_BY_THREE, FOUR_BY_THREE_SETTINGS, 0, at('(3,3)'));
		const right = actionWork(first, first.backup.actions[3]);
		expect(right.formula).toBe('0.8(−0.04 + 1) + 0.1(−0.04 + 0) + 0.1(−0.04 + 0)');
		expect(right.total).toBe('0.76');
		const second = makeGridDrill(1, FOUR_BY_THREE, FOUR_BY_THREE_SETTINGS, 1, at('(2,3)'));
		expect(actionWork(second, second.backup.actions[3]).formula).toBe(
			'0.8(−0.04 + 0.760) + 0.1(−0.04 − 0.040) + 0.1(−0.04 − 0.040)'
		);
		expect(second.backup.value).toBeCloseTo(0.56, 12);
		const up = makeGridDrill(1, FOUR_BY_THREE, FOUR_BY_THREE_SETTINGS, 1, at('(3,2)'));
		expect(actionWork(up, up.backup.actions[0]).formula).toBe(
			'0.8(−0.04 + 0.760) + 0.1(−0.04 − 0.040) + 0.1(−0.04 − 1)'
		);
		expect(up.backup.value).toBeCloseTo(0.464, 12);
	});

	it('slide 13 notes: at (3,1) Up loses to Left although (3,2) looks better', () => {
		const d = makeGridDrill(1, FOUR_BY_THREE, FOUR_BY_THREE_SETTINGS, 20, at('(3,1)'));
		// From the three-decimal values; the notes print 0.592, 0.554, 0.611 and 0.398 (the
		// unrounded values give 0.5925 and 0.5535 for Up and Down).
		const [up, down, left, right] = d.backup.actions.map((a) => Number(a.value.toFixed(4)));
		expect([up, down, left, right]).toEqual([0.5923, 0.5531, 0.6111, 0.3975]);
		// V after 21 sweeps from the unrounded values (V* is 0.611416).
		expect(d.exact).toBeCloseTo(0.6114, 3);
		expect(d.mdp.actions[bestAction(d)]).toBe('Left');
	});

	it('slide 20: the corridor sweeps 9, 8.1, 7.29, and V(A) = 1.25 with γ = 0.5', () => {
		const c = makeCorridorDrill(1, SLIDE_CORRIDOR, 0, 2);
		expect(c.rows).toEqual([[0, 0, 0]]);
		expect(c.next.map((b) => b.value)).toEqual([0, 0, 9]);
		expect(actionWork(c, c.backup.actions[1])).toMatchObject({
			formula: '0 + 0.9 × 10',
			terms: '',
			total: '9'
		});
		const late = makeCorridorDrill(1, SLIDE_CORRIDOR, 2, 0);
		expect(late.rows.map((r) => r.map((v) => Number(v.toFixed(6))))).toEqual([
			[0, 0, 0],
			[0, 0, 9],
			[0, 8.1, 9]
		]);
		expect(late.next.map((b) => Number(b.value.toFixed(6)))).toEqual([7.29, 8.1, 9]);
		expect(outcomesText(late, late.backup.actions[0])).toBe('1 → stay (0)');
		expect(outcomesText(late, late.backup.actions[1])).toBe('1 → B (8.1)');
		const half = makeCorridorDrill(1, { ...SLIDE_CORRIDOR, gamma: 0.5 }, 2, 0);
		expect(half.next.map((b) => b.value)).toEqual([1.25, 2.5, 5]);
	});

	it('describes the grid and the slip model in words', () => {
		const d = makeGridDrill(1, FOUR_BY_THREE, FOUR_BY_THREE_SETTINGS, 1, at('(2,3)'));
		expect(gridLabel(d)).toBe(
			'4×3 grid world, values after 1 sweep: (1,3) −0.040, (2,3) −0.040, (3,3) 0.760, (4,3) exit +1, (1,2) −0.040, (3,2) −0.040, (4,2) exit −1, (1,1) −0.040, (2,1) −0.040, (3,1) −0.040, (4,1) −0.040; wall (2,2). (2,3) is outlined.'
		);
		expect(slipText(FOUR_BY_THREE_SETTINGS)).toBe(
			'0.8 as intended and 0.1 to each side (at right angles)'
		);
		expect(slipText({ ...FOUR_BY_THREE_SETTINGS, forward: 0.7 })).toBe(
			'0.7 as intended and 0.15 to each side (at right angles)'
		);
	});

	it('writes values as the slides do', () => {
		expect(formatGridValue(0.66)).toBe('0.660');
		expect(formatGridValue(-0.04)).toBe('−0.040');
		expect(formatGridValue(0)).toBe('0');
		expect(formatShort(-0.0400001)).toBe('−0.04');
		expect(formatShort(-0.000001)).toBe('0');
		expect(vName(4, '(3,2)')).toBe('V₄(3,2)');
		expect(vName(21, 'B')).toBe('V₂₁(B)');
	});
});

describe('valueIterationDrill', () => {
	it('gives the same problem for the same seed and world', () => {
		for (const kind of KINDS)
			for (const seed of [1, 2, 17, 500]) {
				const a = valueIterationDrill(seed, kind);
				const b = valueIterationDrill(seed, kind);
				expect(b.values).toEqual(a.values);
				expect(b.state).toBe(a.state);
				expect(b.k).toBe(a.k);
				expect(b.mdp.states).toEqual(a.mdp.states);
				expect(b.kind).toBe(kind);
			}
		const states = new Set(SEEDS.map((s) => valueIterationDrill(s, 'grid').state));
		expect(states.size).toBeGreaterThan(5);
	});

	it('starts on the slides’ 4×3 world with the slides’ numbers', () => {
		const d = valueIterationDrill(1, 'grid');
		if (d.kind !== 'grid') throw new Error('kind');
		expect(d.slideWorld).toBe(true);
		expect(d.settings).toEqual(FOUR_BY_THREE_SETTINGS);
	});

	it('makes grid problems of exam size with one clear best action', () => {
		let slideWorlds = 0;
		for (const seed of SEEDS) {
			const d = valueIterationDrill(seed, 'grid');
			if (d.kind !== 'grid') throw new Error('kind');
			if (d.slideWorld) slideWorlds++;
			expect(d.mdp.world.columns * d.mdp.world.rows).toBeLessThanOrEqual(12);
			expect(d.mdp.exits.filter((e) => e !== null).sort()).toEqual([-1, 1]);
			expect(isExit(d.mdp, d.state)).toBe(false);
			expect(d.k).toBeGreaterThanOrEqual(0);
			expect(d.k).toBeLessThanOrEqual(20);
			// Given values have three decimals; the backup is computed from them.
			for (const v of d.values) expect(Number(v.toFixed(3))).toBe(v);
			expect(d.backup).toEqual(backup(d.mdp, d.values, d.state));
			const sorted = d.backup.actions.map((a) => a.value).sort((x, y) => y - x);
			expect(sorted[0] - sorted[1]).toBeGreaterThanOrEqual(MARGIN);
			expect(d.backup.best).toEqual([bestAction(d)]);
			// The tool's unrounded backup is within a rounding step of the drill's.
			expect(Math.abs(d.exact - d.backup.value)).toBeLessThan(0.001);
			expect(d.tolerance).toBe(GRID_TOLERANCE);
			// The grid text parses back to the same world, and the MDP tool accepts the link.
			expect(formatGridWorld(parseGridWorld(d.text).world!)).toBe(d.text);
			expect(
				isSavedMdpState({
					world: d.text,
					...d.settings,
					algorithm: 'vi',
					step: d.k + 1,
					square: d.mdp.states[d.state]
				})
			).toBe(true);
		}
		expect(slideWorlds).toBeGreaterThan(50);
		expect(slideWorlds).toBeLessThan(150);
	});

	it('uses slide 21’s values for the slide world and numbers', () => {
		const d = SEEDS.map((s) => valueIterationDrill(s, 'grid')).find(
			(x) => x.kind === 'grid' && x.slideSweep && x.k === 3
		)!;
		expect(d).toBeDefined();
		const run = valueIteration(grid);
		expect(d.values).toEqual(run.sweeps[3].values.map((v) => Number(v.toFixed(3))));
		expect(d.values[at('(3,1)')]).toBe(0.315);
	});

	it('makes corridor problems like slide 20, values with at most three decimals', () => {
		for (const seed of SEEDS) {
			const d = valueIterationDrill(seed, 'corridor');
			if (d.kind !== 'corridor') throw new Error('kind');
			expect([3, 4]).toContain(d.squares.length);
			expect(d.k).toBeLessThan(d.squares.length);
			expect(d.rows).toHaveLength(d.k + 1);
			expect(d.squares).toContain(d.state);
			const all = [...d.rows.flat(), ...d.next.map((b) => b.value)];
			for (const v of all) expect(Math.abs(Number(v.toFixed(3)) - v)).toBeLessThan(1e-9);
			const sorted = d.backup.actions.map((a) => a.value).sort((x, y) => y - x);
			expect(sorted[0] - sorted[1]).toBeGreaterThanOrEqual(MARGIN);
			expect(d.tolerance).toBe(CORRIDOR_TOLERANCE);
			expect(
				isSavedMdpState({
					corridorSquares: d.spec.squares,
					corridorGoal: d.spec.goal,
					corridorGamma: d.spec.gamma,
					corridorReward: d.spec.stepReward,
					panel: 'corridor'
				})
			).toBe(true);
		}
	});

	it('draws other layouts with one wall and exits +1 and −1', () => {
		const rand = seededRandom(3);
		for (let i = 0; i < 100; i++) {
			const w = randomWorld(rand);
			expect([9, 12]).toContain(w.columns * w.rows);
			expect(w.cells.filter((c) => c.kind === 'wall')).toHaveLength(1);
			expect(w.cells.filter((c) => c.kind === 'exit')).toHaveLength(2);
			expect(w.cells[w.start].kind).toBe('open');
		}
	});
});

describe('grading', () => {
	it('accepts the right answers rounded to three decimals', () => {
		for (const kind of KINDS)
			for (const seed of SEEDS.slice(0, 60)) {
				const d = valueIterationDrill(seed, kind);
				const g = gradeVi(d, rightAnswer(d));
				expect(g.actions.status).toBe('right');
				expect(g.action).toBe('right');
				if (kind === 'grid') {
					expect(g.value?.status).toBe('right');
					expect(g.row).toBeNull();
				} else {
					expect(g.value).toBeNull();
					expect(g.row?.status).toBe('right');
				}
				expect(viFeedback(d, g).every((l) => l.status === 'right')).toBe(true);
			}
	});

	it('marks wrong and blank parts without giving the answer', () => {
		const d = makeGridDrill(1, FOUR_BY_THREE, FOUR_BY_THREE_SETTINGS, 20, at('(3,3)'));
		const blank = gradeVi(d, blankViAnswer(d));
		expect(blank.actions.status).toBe('blank');
		expect(blank.value?.status).toBe('blank');
		expect(blank.action).toBe('blank');
		expect(viFeedback(d, blank).map((l) => l.text)).toEqual([
			'Expected values at (3,3): not answered.',
			'V₂₁(3,3): not answered.',
			'Greedy action at (3,3): not answered.'
		]);
		const answer: ViAnswer = {
			// Up, Down, Left, Right; Down forgets the step reward.
			actions: ['0.881', '0.715', '0.812', '0.918'],
			value: '0.9',
			action: 0,
			row: []
		};
		const g = gradeVi(d, answer);
		expect(g.actions).toMatchObject({ status: 'wrong', wrong: [1] });
		expect(g.value?.status).toBe('wrong');
		expect(g.action).toBe('wrong');
		expect(viFeedback(d, g).map((l) => l.text)).toEqual([
			'Expected values at (3,3): 1 of 4 wrong (outlined in red).',
			'V₂₁(3,3): wrong.',
			'Greedy action at (3,3): wrong.'
		]);
		// Within the tolerance; a unicode minus and a fraction are read.
		expect(gradeVi(d, { ...answer, value: '0.9165' }).value?.status).toBe('right');
		expect(gradeVi(d, { ...answer, value: 'abc' }).value).toMatchObject({ unreadable: true });
	});

	it('grades the corridor row field by field', () => {
		const d = makeCorridorDrill(1, SLIDE_CORRIDOR, 2, 0);
		const g = gradeVi(d, {
			actions: ['0', '7.29'],
			value: '',
			action: 1,
			row: ['7.29', '8.1', '−9']
		});
		expect(g.actions.status).toBe('right');
		expect(g.row).toMatchObject({ status: 'wrong', wrong: [2] });
		expect(viFeedback(d, g).map((l) => l.text)).toEqual([
			'Expected values at A: right.',
			'Greedy action at A: right.',
			'Row for sweep 3: 1 of 3 wrong (outlined in red).'
		]);
	});
});
