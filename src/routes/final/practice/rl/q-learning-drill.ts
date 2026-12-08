/**
 * Q-learning practice (Reinforcement Learning slides 30–32): a Q table learned so far, three
 * experiences (s, a, r, s′) in order, and the update of slide 31 after each,
 *
 *   Q(s,a) ← Q(s,a) + α [ r + γ maxₐ′ Q(s′,a′) − Q(s,a) ],
 *
 * each reading the table as the earlier experiences left it (slide 32 works the corridor
 * this way). Then, in one state the experiences updated: the greedy action, and the
 * probabilities ε-greedy gives the greedy action and each other action (slide 30).
 *
 * Worlds (the Q-learning tool's):
 * - **Corridor** (slides 20, 32): A, B, C (and D), then a Goal; moves are certain, r = 0 on
 *   every move, Left from A stays put. Q values are written with one decimal.
 * - **Grid world**: the 4×3 world (slide 7), r = −0.04 on every move, 0.8 as intended and
 *   0.1 each side; an experience may be a slip. Q values are written with two decimals and
 *   the table shows the squares the experiences visit.
 *
 * Conventions (stated on the page): an exit enters the target with its value, r + γ · 10
 * or r + γ · (+1), and ends the episode; the next experience then starts a new episode at
 * the start square. ε-greedy takes a random action (each of the n actions, the greedy one
 * included) with probability ε, so the greedy action gets 1 − ε + ε/n and each other action
 * ε/n. The tables are made from Q* (value iteration on the same MDP) scaled down at random,
 * so they look partly learned. At least two entries are updated, every update changes its
 * entry, at least one experience reads a value an earlier one wrote, and the asked state
 * has one clear greedy action.
 * Everything is computed with the engine's `replayExperiences` and
 * `epsilonGreedyActionProbabilities`.
 */
import {
	FOUR_BY_THREE,
	actionValues,
	corridorMdp,
	epsilonGreedyActionProbabilities,
	finalPolicy,
	finalValues,
	gridMdp,
	isExit,
	ordinaryStates,
	pick as pickIndex,
	qUpdate,
	replayExperiences,
	seededRandom,
	stateValue,
	valueIteration,
	type CorridorSpec,
	type GivenExperience,
	type GridMdp,
	type Mdp,
	type QStep
} from '$lib/theory/rl';
import { formatNumber } from '$lib/tools/q-learning/format';
import { placeLabel, qName } from '$lib/tools/q-learning/view';
import {
	fieldsLine,
	gradeChoice,
	gradeFields,
	gradeNumber,
	line,
	numberLine,
	type FeedbackLine,
	type FieldsGrade,
	type NumberGrade,
	type PartStatus
} from './answers';

export type QKind = 'corridor' | 'grid';

/** Corridor Q values have one decimal; answers within this count. */
export const CORRIDOR_Q_TOLERANCE = 0.01;
/** Grid Q values have two decimals; answers within this count. */
export const GRID_Q_TOLERANCE = 0.002;
/** ε-greedy probabilities (0.925, 0.025) within this count. */
export const PROBABILITY_TOLERANCE = 0.001;
/** Experiences per problem. */
export const EXPERIENCES = 3;

/** α (slide 32: 0.5) and ε (slide 30 notes: 0.1) a problem draws from. */
const ALPHAS = [0.5, 0.5, 0.1, 0.2];
const EPSILONS = [0.1, 0.1, 0.2];
/** Corridor goal values and γ (slide 32: 10 and 0.9). */
const CORRIDOR_NUMBERS: readonly [number, number][] = [
	[10, 0.9],
	[10, 0.9],
	[10, 0.9],
	[20, 0.9],
	[10, 0.8],
	[10, 0.5]
];
const GRID_GAMMAS = [1, 1, 0.9];
/** The grid world's numbers (slide 7): step reward −0.04, 0.8 as intended. */
export const GRID_STEP_REWARD = -0.04;
export const GRID_FORWARD = 0.8;

export interface QDrill {
	seed: number;
	kind: QKind;
	mdp: Mdp;
	/** The grid MDP (grid world), or null (corridor). */
	grid: GridMdp | null;
	/** The corridor's numbers (corridor), or null. */
	corridor: CorridorSpec | null;
	alpha: number;
	epsilon: number;
	/** Q before the experiences ([state][action]; exits have empty rows). */
	initial: number[][];
	/** States whose rows the table shows, in state order. */
	rows: number[];
	experiences: GivenExperience[];
	/** The updates, in order (the engine's replay). */
	steps: QStep[];
	/** Q after the last experience. */
	final: number[][];
	/** The state asked about after the updates. */
	ask: number;
	/** Its greedy action after the updates. */
	greedy: number;
	/** Its ε-greedy probabilities after the updates, per action. */
	probabilities: number[];
	/** A non-greedy action of `ask` (its probability is ε/n, like every other one). */
	other: number;
	tolerance: number;
}

type Random = () => number;
const pick = <T>(rand: Random, list: readonly T[]): T => list[Math.floor(rand() * list.length)];
const round = (v: number, digits: number) => Number(v.toFixed(digits));

/** The best action of a row when it beats every other one by at least `margin`, else null. */
export function clearGreedy(row: readonly number[], margin: number): number | null {
	let best = 0;
	for (let a = 1; a < row.length; a++) if (row[a] > row[best]) best = a;
	return row.every((v, a) => a === best || row[best] - v >= margin) ? best : null;
}

/** Q* scaled by a random factor per entry (some entries still 0), rounded to `digits`. */
function partlyLearned(mdp: Mdp, rand: Random, digits: number): number[][] {
	const star = actionValues(mdp, finalValues(valueIteration(mdp)));
	return star.map((row) =>
		row.map((q) => (rand() < 0.12 ? 0 : round(q * (0.25 + 0.75 * rand()), digits)))
	);
}

/** Experiences along one walk: mostly the optimal action, sometimes a random one; outcomes sampled. */
function walk(mdp: Mdp, rand: Random, count: number): GivenExperience[] {
	const optimal = finalPolicy(valueIteration(mdp));
	const out: GivenExperience[] = [];
	let s = pick(rand, ordinaryStates(mdp));
	for (let i = 0; i < count; i++) {
		const a = rand() < 0.6 ? optimal[s]! : Math.floor(rand() * mdp.actions.length);
		const outcomes = mdp.outcomes[s][a];
		const o =
			outcomes[
				pickIndex(
					outcomes.map((x) => x.probability),
					rand()
				)
			];
		out.push({ state: s, action: a, next: o.to, move: o.move });
		s = isExit(mdp, o.to) ? mdp.start : o.to;
	}
	return out;
}

interface Built {
	kind: QKind;
	mdp: Mdp;
	grid: GridMdp | null;
	corridor: CorridorSpec | null;
	alpha: number;
	epsilon: number;
	initial: number[][];
	experiences: GivenExperience[];
}

/** The rest of a drill from its problem, or null when it does not meet the conditions above. */
export function completeQDrill(seed: number, b: Built, rand: Random = () => 0): QDrill | null {
	const tolerance = b.kind === 'grid' ? GRID_Q_TOLERANCE : CORRIDOR_Q_TOLERANCE;
	const { mdp, initial, experiences, alpha } = b;
	// At least two different entries are updated.
	if (new Set(experiences.map((x) => `${x.state} ${x.action}`)).size < 2) return null;
	const { steps, final } = replayExperiences(mdp, experiences, { alpha, initial });
	// Every update changes its entry visibly.
	if (steps.some((st) => Math.abs(st.value - st.old) < 2 * tolerance)) return null;
	// At least one experience reads a value an earlier one wrote.
	const alone = experiences.map((x) =>
		qUpdate(
			initial[x.state][x.action],
			x.reward ?? mdp.stepReward,
			stateValue(mdp, initial, x.next),
			alpha,
			mdp.gamma
		)
	);
	if (!steps.some((st, i) => Math.abs(st.value - alone[i].value) >= 2 * tolerance)) return null;
	// The asked state: one the experiences updated, with a clear greedy action afterwards;
	// preferably one whose greedy action the updates changed.
	const updated = [...new Set(experiences.map((x) => x.state))];
	const clear = updated.filter((s) => clearGreedy(final[s], 2 * tolerance) !== null);
	if (!clear.length) return null;
	const changed = clear.filter((s) => clearGreedy(initial[s], 0) !== clearGreedy(final[s], 0));
	const ask = pick(rand, changed.length ? changed : clear);
	const greedy = clearGreedy(final[ask], 2 * tolerance)!;
	const others = mdp.actions.map((_, a) => a).filter((a) => a !== greedy);
	const rows =
		b.kind === 'corridor'
			? ordinaryStates(mdp)
			: [
					...new Set(
						experiences.flatMap((x) => (isExit(mdp, x.next) ? [x.state] : [x.state, x.next]))
					)
				].sort((x, y) => x - y);
	return {
		seed,
		...b,
		rows,
		steps,
		final,
		ask,
		greedy,
		probabilities: epsilonGreedyActionProbabilities(final[ask], b.epsilon),
		other: pick(rand, others),
		tolerance
	};
}

function attempt(seed: number, kind: QKind, rand: Random): QDrill | null {
	const alpha = pick(rand, ALPHAS);
	const epsilon = pick(rand, EPSILONS);
	let built: Built;
	if (kind === 'corridor') {
		const [goal, gamma] = pick(rand, CORRIDOR_NUMBERS);
		const corridor: CorridorSpec = {
			squares: rand() < 0.75 ? 3 : 4,
			goal,
			gamma,
			stepReward: 0
		};
		const mdp = corridorMdp(corridor);
		built = {
			kind,
			mdp,
			grid: null,
			corridor,
			alpha,
			epsilon,
			initial: partlyLearned(mdp, rand, 1),
			experiences: walk(mdp, rand, EXPERIENCES)
		};
	} else {
		const grid = gridMdp(FOUR_BY_THREE, {
			stepReward: GRID_STEP_REWARD,
			gamma: pick(rand, GRID_GAMMAS),
			forward: GRID_FORWARD
		});
		built = {
			kind,
			mdp: grid,
			grid,
			corridor: null,
			alpha,
			epsilon,
			initial: partlyLearned(grid, rand, 2),
			experiences: walk(grid, rand, EXPERIENCES)
		};
	}
	return completeQDrill(seed, built, rand);
}

/**
 * A hand-made corridor problem for the rare seed where no random one passes: Q(B, Right)
 * learns from C, which the experience before updated.
 */
function fallback(seed: number): QDrill {
	const corridor: CorridorSpec = { squares: 3, goal: 10, gamma: 0.9, stepReward: 0 };
	const mdp = corridorMdp(corridor);
	const [A, B, C, GOAL] = [0, 1, 2, 3];
	const [LEFT, RIGHT] = [0, 1];
	return completeQDrill(seed, {
		kind: 'corridor',
		mdp,
		grid: null,
		corridor,
		alpha: 0.5,
		epsilon: 0.1,
		initial: [[1.2, 2.5], [3.1, 2.8], [2.0, 6.4], []],
		experiences: [
			{ state: C, action: RIGHT, next: GOAL },
			{ state: B, action: RIGHT, next: C },
			{ state: A, action: LEFT, next: A }
		]
	})!;
}

/** A drill for a seed and world: the same seed and world give the same problem. */
export function qLearningDrill(seed: number, kind: QKind = 'corridor'): QDrill {
	const rand = seededRandom(seed * 6271 + (kind === 'grid' ? 5 : 3));
	for (let i = 0; i < 300; i++) {
		const d = attempt(seed, kind, rand);
		if (d) return d;
	}
	return fallback(seed);
}

// ---------------------------------------------------------------------------
// The worked answer
// ---------------------------------------------------------------------------

const f = (v: number) => formatNumber(v, 5);
/** A number in a sum: negatives in parentheses, "(−0.04)". */
const term = (v: number) => (v < 0 ? `(${f(v)})` : f(v));

/** The table as experience `i` reads it (before its own update). */
export function tableBefore(d: Pick<QDrill, 'initial' | 'steps'>, i: number): number[][] {
	const q = d.initial.map((r) => [...r]);
	for (const st of d.steps.slice(0, i)) q[st.state][st.action] = st.value;
	return q;
}

export interface UpdateDetail {
	/** "max Q(C, ·) = max(3.1, 5.5) = 5.5", or what an exit contributes. */
	max: string;
	/** "target = 0 + 0.9 × 5.5 = 4.95" */
	target: string;
	/** "TD error = 4.95 − 4.2 = 0.75" */
	td: string;
	/** "Q(B, Right) = 4.2 + 0.5 × 0.75 = 4.575" */
	result: string;
}

/** Each update written out: the max over s′ (from the table so far), target, TD error, new value. */
export function updateDetails(d: QDrill): UpdateDetail[] {
	const { mdp } = d;
	return d.steps.map((st, i) => ({
		max: st.terminal
			? `s′ = ${placeLabel(mdp, st.next)} is an exit: its value ${f(st.nextValue)} stands in for the max, and the episode ends`
			: `max Q(${mdp.states[st.next]}, ·) = max(${tableBefore(d, i)[st.next].map(f).join(', ')}) = ${f(st.nextValue)}`,
		target: `target = ${f(st.reward)} + ${f(mdp.gamma)} × ${term(st.nextValue)} = ${f(st.target)}`,
		td: `TD error = ${f(st.target)} − ${term(st.old)} = ${f(st.tdError)}`,
		result: `${qName(mdp, st.state, st.action)} = ${f(st.old)} + ${f(st.alpha)} × ${term(st.tdError)} = ${f(st.value)}`
	}));
}

/** The ε-greedy arithmetic: "1 − 0.1 + 0.1/2 = 0.95" and "0.1/2 = 0.05". */
export function epsilonWork(d: QDrill): { greedy: string; other: string } {
	const e = f(d.epsilon);
	const n = d.mdp.actions.length;
	return {
		greedy: `1 − ${e} + ${e}/${n} = ${f(d.probabilities[d.greedy])}`,
		other: `${e}/${n} = ${f(d.probabilities[d.other])}`
	};
}

// ---------------------------------------------------------------------------
// Grading
// ---------------------------------------------------------------------------

export interface QAnswer {
	/** Q(s, a) after each experience, in order. */
	values: readonly string[];
	/** The greedy action in the asked state (an action index), or null. */
	greedy: number | null;
	/** P(the greedy action) under ε-greedy. */
	pGreedy: string;
	/** P(each other action) under ε-greedy. */
	pOther: string;
}

export function blankQAnswer(d: Pick<QDrill, 'experiences'>): QAnswer {
	return { values: d.experiences.map(() => ''), greedy: null, pGreedy: '', pOther: '' };
}

export interface QGrade {
	values: FieldsGrade;
	greedy: PartStatus;
	pGreedy: NumberGrade;
	pOther: NumberGrade;
}

export function gradeQ(d: QDrill, answer: QAnswer): QGrade {
	return {
		values: gradeFields(
			answer.values,
			d.steps.map((st) => st.value),
			d.tolerance
		),
		greedy: gradeChoice(answer.greedy, d.greedy),
		pGreedy: gradeNumber(answer.pGreedy, d.probabilities[d.greedy], PROBABILITY_TOLERANCE),
		pOther: gradeNumber(answer.pOther, d.probabilities[d.other], PROBABILITY_TOLERANCE)
	};
}

/** One feedback line per part, without giving the answers away. */
export function qFeedback(d: QDrill, g: QGrade): FeedbackLine[] {
	const name = d.mdp.states[d.ask];
	return [
		fieldsLine('Updated Q values', g.values, d.experiences.length),
		line(`Greedy action in ${name}`, g.greedy),
		numberLine('P(greedy action)', g.pGreedy),
		numberLine('P(each other action)', g.pOther)
	];
}
