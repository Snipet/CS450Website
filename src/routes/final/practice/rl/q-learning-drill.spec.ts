import { describe, expect, it } from 'vitest';
import {
	FOUR_BY_THREE_TEXT,
	SLIDE_CORRIDOR,
	corridorMdp,
	isExit,
	qUpdate,
	stateValue
} from '$lib/theory/rl';
import { isSavedQState } from '$lib/tools/q-learning/state';
import { experienceText, updateText } from '$lib/tools/q-learning/view';
import {
	CORRIDOR_Q_TOLERANCE,
	EXPERIENCES,
	GRID_Q_TOLERANCE,
	blankQAnswer,
	clearGreedy,
	completeQDrill,
	epsilonWork,
	gradeQ,
	qFeedback,
	qLearningDrill,
	tableBefore,
	updateDetails,
	type QAnswer,
	type QDrill
} from './q-learning-drill';

const SEEDS = Array.from({ length: 200 }, (_, i) => i + 1);
const KINDS = ['corridor', 'grid'] as const;

function rightAnswer(d: QDrill): QAnswer {
	return {
		values: d.steps.map((st) => st.value.toFixed(3)),
		greedy: d.greedy,
		pGreedy: d.probabilities[d.greedy].toFixed(3),
		pOther: d.probabilities[d.other].toFixed(3)
	};
}

/** Slide 32's corridor from Q = 0, walking Right twice. */
function slide32(): QDrill | null {
	const mdp = corridorMdp(SLIDE_CORRIDOR);
	const walk = [0, 1, 2].map((s) => ({ state: s, action: 1, next: s + 1 }));
	return completeQDrill(1, {
		kind: 'corridor',
		mdp,
		grid: null,
		corridor: SLIDE_CORRIDOR,
		alpha: 0.5,
		epsilon: 0.1,
		initial: [[0, 0], [0, 0], [0, 0], []],
		experiences: [...walk, ...walk]
	});
}

describe('qLearningDrill', () => {
	it('rejects slide 32’s walk (updates that change nothing), as the drill asks for changes', () => {
		expect(slide32()).toBeNull();
	});

	it('works a hand-made table in order, each update reading the earlier ones', () => {
		const mdp = corridorMdp(SLIDE_CORRIDOR);
		const d = completeQDrill(7, {
			kind: 'corridor',
			mdp,
			grid: null,
			corridor: SLIDE_CORRIDOR,
			alpha: 0.5,
			epsilon: 0.1,
			initial: [[1.2, 2.5], [3.1, 2.8], [2.0, 6.4], []],
			experiences: [
				{ state: 2, action: 1, next: 3 },
				{ state: 1, action: 1, next: 2 },
				{ state: 0, action: 0, next: 0 }
			]
		})!;
		expect(d).not.toBeNull();
		// 6.4 + 0.5 [0 + 0.9 × 10 − 6.4] = 7.7; 2.8 + 0.5 [0.9 × 7.7 − 2.8] = 4.865;
		// 1.2 + 0.5 [0.9 × 2.5 − 1.2] = 1.725.
		expect(d.steps.map((s) => Number(s.value.toFixed(6)))).toEqual([7.7, 4.865, 1.725]);
		expect(updateText(mdp, d.steps[1])).toBe('2.8 + 0.5 [0 + 0.9 × 7.7 − 2.8]');
		expect(experienceText(mdp, d.steps[0])).toBe('C, Right → Goal (10), r = 0');
		expect(experienceText(mdp, d.steps[2])).toBe('A, Left → A, r = 0');
		// B's greedy action flips from Left (3.1) to Right (4.865): it is the one asked.
		expect(d.ask).toBe(1);
		expect(d.greedy).toBe(1);
		expect(d.probabilities.map((p) => Number(p.toFixed(6)))).toEqual([0.05, 0.95]);
		expect(d.other).toBe(0);
		expect(d.rows).toEqual([0, 1, 2]);
		// The worked answer, step by step.
		expect(tableBefore(d, 1)[2]).toEqual([2, 7.7]);
		expect(updateDetails(d)).toEqual([
			{
				max: 's′ = Goal (10) is an exit: its value 10 stands in for the max, and the episode ends',
				target: 'target = 0 + 0.9 × 10 = 9',
				td: 'TD error = 9 − 6.4 = 2.6',
				result: 'Q(C, Right) = 6.4 + 0.5 × 2.6 = 7.7'
			},
			{
				max: 'max Q(C, ·) = max(2, 7.7) = 7.7',
				target: 'target = 0 + 0.9 × 7.7 = 6.93',
				td: 'TD error = 6.93 − 2.8 = 4.13',
				result: 'Q(B, Right) = 2.8 + 0.5 × 4.13 = 4.865'
			},
			{
				max: 'max Q(A, ·) = max(1.2, 2.5) = 2.5',
				target: 'target = 0 + 0.9 × 2.5 = 2.25',
				td: 'TD error = 2.25 − 1.2 = 1.05',
				result: 'Q(A, Left) = 1.2 + 0.5 × 1.05 = 1.725'
			}
		]);
		expect(epsilonWork(d)).toEqual({ greedy: '1 − 0.1 + 0.1/2 = 0.95', other: '0.1/2 = 0.05' });
	});

	it('gives the same problem for the same seed and world', () => {
		for (const kind of KINDS)
			for (const seed of [1, 2, 33, 900]) {
				const a = qLearningDrill(seed, kind);
				const b = qLearningDrill(seed, kind);
				expect(b.initial).toEqual(a.initial);
				expect(b.experiences).toEqual(a.experiences);
				expect(b.ask).toBe(a.ask);
				expect(b.other).toBe(a.other);
				expect(b.kind).toBe(kind);
			}
		const starts = new Set(SEEDS.map((s) => JSON.stringify(qLearningDrill(s, 'corridor').initial)));
		expect(starts.size).toBeGreaterThan(150);
	});

	it('meets every condition the page states, for many seeds', () => {
		for (const kind of KINDS)
			for (const seed of SEEDS) {
				const d = qLearningDrill(seed, kind);
				const tol = kind === 'grid' ? GRID_Q_TOLERANCE : CORRIDOR_Q_TOLERANCE;
				expect(d.tolerance).toBe(tol);
				expect(d.experiences).toHaveLength(EXPERIENCES);
				// Table values have one (corridor) or two (grid) decimals.
				const digits = kind === 'grid' ? 2 : 1;
				for (const row of d.initial) for (const q of row) expect(Number(q.toFixed(digits))).toBe(q);
				// Every experience is an ordinary state's action and lands where the MDP allows.
				for (const x of d.experiences) {
					expect(isExit(d.mdp, x.state)).toBe(false);
					expect(d.mdp.outcomes[x.state][x.action].some((o) => o.to === x.next)).toBe(true);
					expect(d.rows).toContain(x.state);
					if (!isExit(d.mdp, x.next)) expect(d.rows).toContain(x.next);
				}
				// Each update follows slide 31 from the table the earlier ones left.
				const q = d.initial.map((r) => [...r]);
				d.steps.forEach((st, i) => {
					const x = d.experiences[i];
					const u = qUpdate(
						q[x.state][x.action],
						d.mdp.stepReward,
						stateValue(d.mdp, q, x.next),
						d.alpha,
						d.mdp.gamma
					);
					expect(st.value).toBeCloseTo(u.value, 12);
					expect(Math.abs(st.value - st.old)).toBeGreaterThanOrEqual(2 * tol);
					q[x.state][x.action] = u.value;
				});
				expect(q).toEqual(d.final);
				expect(new Set(d.experiences.map((x) => `${x.state} ${x.action}`)).size).toBeGreaterThan(1);
				// The asked state was updated and has one clear greedy action.
				expect(d.experiences.map((x) => x.state)).toContain(d.ask);
				expect(clearGreedy(d.final[d.ask], 2 * tol)).toBe(d.greedy);
				expect(d.other).not.toBe(d.greedy);
				const n = d.mdp.actions.length;
				expect(d.probabilities[d.greedy]).toBeCloseTo(1 - d.epsilon + d.epsilon / n, 12);
				expect(d.probabilities[d.other]).toBeCloseTo(d.epsilon / n, 12);
				// The Q-learning tool accepts a link to the same world and numbers.
				const link =
					kind === 'grid'
						? {
								problem: 'grid',
								world: FOUR_BY_THREE_TEXT,
								stepReward: d.mdp.stepReward,
								gamma: d.mdp.gamma,
								forward: 0.8,
								alpha: d.alpha,
								epsilon: d.epsilon,
								behavior: 'epsilon-greedy'
							}
						: {
								problem: 'corridor',
								corridorSquares: d.corridor!.squares,
								corridorGoal: d.corridor!.goal,
								corridorGamma: d.corridor!.gamma,
								alpha: d.alpha,
								epsilon: d.epsilon,
								behavior: 'epsilon-greedy'
							};
				expect(isSavedQState(link)).toBe(true);
			}
	});

	it('includes slips and exits among the experiences', () => {
		const grids = SEEDS.map((s) => qLearningDrill(s, 'grid'));
		expect(grids.some((d) => d.steps.some((st) => st.move !== d.mdp.actions[st.action]))).toBe(
			true
		);
		expect(grids.some((d) => d.steps.some((st) => st.terminal))).toBe(true);
		const corridors = SEEDS.map((s) => qLearningDrill(s, 'corridor'));
		expect(corridors.some((d) => d.steps.some((st) => st.terminal))).toBe(true);
		expect(corridors.some((d) => d.greedy === 0)).toBe(true);
		expect(grids.filter((d) => d.mdp.gamma === 0.9).length).toBeGreaterThan(20);
	});
});

describe('grading', () => {
	it('accepts the right answers rounded to three decimals', () => {
		for (const kind of KINDS)
			for (const seed of SEEDS.slice(0, 60)) {
				const d = qLearningDrill(seed, kind);
				const g = gradeQ(d, rightAnswer(d));
				expect(qFeedback(d, g).every((l) => l.status === 'right')).toBe(true);
			}
	});

	it('marks wrong and blank parts without giving the answer', () => {
		const d = qLearningDrill(3, 'grid');
		const name = d.mdp.states[d.ask];
		expect(qFeedback(d, gradeQ(d, blankQAnswer(d))).map((l) => l.text)).toEqual([
			'Updated Q values: not answered.',
			`Greedy action in ${name}: not answered.`,
			'P(greedy action): not answered.',
			'P(each other action): not answered.'
		]);
		const right = rightAnswer(d);
		const wrong: QAnswer = {
			values: [right.values[0], String(d.steps[1].old), right.values[2]],
			greedy: d.other,
			pGreedy: String(1 - d.epsilon),
			pOther: `${(d.epsilon / 4) * 100}%`
		};
		const g = gradeQ(d, wrong);
		expect(g.values).toMatchObject({ status: 'wrong', wrong: [1] });
		expect(qFeedback(d, g).map((l) => l.text)).toEqual([
			'Updated Q values: 1 of 3 wrong (outlined in red).',
			`Greedy action in ${name}: wrong.`,
			'P(greedy action): wrong.',
			'P(each other action): right.'
		]);
		expect(gradeQ(d, { ...wrong, pGreedy: 'x' }).pGreedy.unreadable).toBe(true);
	});
});
