/**
 * Independence practice in a Bayesian network (Bayesian Networks, slides
 * 9–16 and 21–22): is X conditionally independent of Y given the observed
 * set Z? For every path between X and Y the answer names the pattern at each
 * inner node (causal chain, common cause, common effect) and whether that
 * triple blocks the path; X and Y are independent given Z when every path is
 * blocked.
 *
 * Networks: the burglar alarm network of slides 8 and 19, or a random
 * connected network of 4–6 nodes. Questions never ask about two nodes joined
 * by an arc (no triple to name) and stay exam-sized: at most three paths and
 * four triples in all. About half the questions have the answer Yes.
 * Everything is decided by the engine: `networkPaths` (each triple's pattern
 * and status), `isIndependent` and `nonDescendantRule`.
 */
import { seededRandom } from '$lib/theory/games';
import {
	BURGLARY_NET,
	formatNetwork,
	isIndependent,
	networkPaths,
	nonDescendantRule,
	parseNetwork,
	type BayesNet,
	type NetworkPath,
	type NonDescendantRule,
	type TriplePattern
} from '$lib/theory/probability';
import { equationText, listText, tripleText } from '$lib/tools/bayes-net/view';
import { gradeChoice, verdict, type FeedbackLine, type PartStatus } from './answers';
import { adjacent, pick, randomNetwork, shuffled, type Random } from './random-network';

export type IndependenceSource = 'burglary' | 'generated';
export const INDEPENDENCE_SOURCES: readonly IndependenceSource[] = ['burglary', 'generated'];

export interface IndependenceQuestion {
	x: string;
	y: string;
	/** The observed set Z, in node order. */
	given: string[];
}

export interface AskedTriple {
	/** Index of the path in `paths`. */
	path: number;
	/** The triple's middle node. */
	node: string;
	pattern: TriplePattern;
	blocked: boolean;
}

export interface IndependenceDrill {
	seed: number;
	source: IndependenceSource;
	net: BayesNet;
	/** The network as text, for the Bayesian networks tool. */
	text: string;
	question: IndependenceQuestion;
	independent: boolean;
	/** Every path between X and Y (shortest first), each triple with its status. */
	paths: NetworkPath[];
	/** The triples asked about, path by path. */
	triples: AskedTriple[];
	/** The general rule of slide 16, when it settles the question directly. */
	rule: NonDescendantRule | null;
}

/** The pattern names as the slides write them (slides 21–22). */
export const PATTERN_NAMES: Record<TriplePattern, string> = {
	chain: 'causal chain',
	'common-cause': 'common cause',
	'common-effect': 'common effect'
};
export const PATTERNS: readonly TriplePattern[] = ['chain', 'common-cause', 'common-effect'];

/** Limits that keep a question exam-sized. */
export const MAX_PATHS = 3;
export const MAX_TRIPLES = 4;
/** Most observed nodes in a question (the slides' questions observe one or two). */
const MAX_GIVEN = 2;
/** Networks tried per seed before the last one is kept. */
const ATTEMPTS = 60;

const burglary = (): BayesNet => parseNetwork(BURGLARY_NET).net!;

function subsets<T>(items: readonly T[], max: number): T[][] {
	const out: T[][] = [[]];
	for (const item of items) for (const s of [...out]) if (s.length < max) out.push([...s, item]);
	return out;
}

/** Every exam-sized question on the network: non-adjacent X, Y and an observed set Z. */
export function candidateQuestions(net: BayesNet, maxGiven: number): IndependenceQuestion[] {
	const names = net.nodes.map((n) => n.name);
	const out: IndependenceQuestion[] = [];
	for (let i = 0; i < names.length; i++)
		for (let j = i + 1; j < names.length; j++) {
			const [x, y] = [names[i], names[j]];
			if (adjacent(net, x, y)) continue;
			const others = names.filter((n) => n !== x && n !== y);
			for (const given of subsets(others, maxGiven)) {
				const found = networkPaths(net, [x], [y], given, MAX_PATHS + 1);
				const triples = found.paths.reduce((s, p) => s + p.triples.length, 0);
				if (found.truncated || !found.paths.length || found.paths.length > MAX_PATHS) continue;
				if (triples > MAX_TRIPLES) continue;
				out.push({ x, y, given: names.filter((n) => given.includes(n)) });
			}
		}
	return out;
}

/** Picks a question: Yes or No with equal chance, then one of that kind; X and Y in random order. */
function choose(
	net: BayesNet,
	pool: readonly IndependenceQuestion[],
	rand: Random
): IndependenceQuestion | null {
	const wantYes = rand() < 0.5;
	const kind = pool.filter((q) => isIndependent(net, [q.x], [q.y], q.given) === wantYes);
	if (!kind.length) return null;
	return orient(pick(rand, kind), rand);
}

const orient = (q: IndependenceQuestion, rand: Random): IndependenceQuestion =>
	rand() < 0.5 ? q : { x: q.y, y: q.x, given: q.given };

const seedRandom = (seed: number, source: IndependenceSource) =>
	seededRandom(seed * 4099 + (source === 'burglary' ? 11 : 23));

let burglaryPools: { yes: IndependenceQuestion[]; no: IndependenceQuestion[] } | null = null;

/**
 * The burglar alarm questions in a fixed shuffled order, Yes and No apart.
 * Seed k flips a coin for Yes or No and takes the next question of that
 * kind, so consecutive seeds never repeat a question and every question
 * comes up before any comes back.
 */
function burglaryQuestion(seed: number): IndependenceQuestion {
	if (!burglaryPools) {
		const net = burglary();
		const pool = candidateQuestions(net, MAX_GIVEN);
		const yes = pool.filter((q) => isIndependent(net, [q.x], [q.y], q.given));
		const no = pool.filter((q) => !isIndependent(net, [q.x], [q.y], q.given));
		burglaryPools = { yes: shuffled(seededRandom(101), yes), no: shuffled(seededRandom(202), no) };
	}
	const { yes, no } = burglaryPools;
	const taken = { yes: 0, no: 0 };
	let question: IndependenceQuestion = yes[0];
	for (let k = 1; k <= seed; k++) {
		const rand = seedRandom(k, 'burglary');
		const kind = rand() < 0.5 ? 'yes' : 'no';
		const list = kind === 'yes' ? yes : no;
		if (k === seed) question = orient(list[taken[kind] % list.length], rand);
		taken[kind]++;
	}
	return question;
}

function build(
	seed: number,
	source: IndependenceSource,
	net: BayesNet,
	question: IndependenceQuestion
): IndependenceDrill {
	const { x, y, given } = question;
	const paths = networkPaths(net, [x], [y], given, MAX_PATHS + 1).paths;
	const triples = paths.flatMap((p, i) =>
		p.triples.map((t) => ({ path: i, node: t.node, pattern: t.pattern, blocked: t.blocked }))
	);
	return {
		seed,
		source,
		net,
		text: formatNetwork(net),
		question,
		independent: isIndependent(net, [x], [y], given),
		paths,
		triples,
		rule: nonDescendantRule(net, [x], [y], given)
	};
}

/** A drill for the seed and source: the same seed and source always give the same problem. */
export function independenceDrill(seed: number, source: IndependenceSource): IndependenceDrill {
	if (source === 'burglary') return build(seed, source, burglary(), burglaryQuestion(seed));
	const rand = seedRandom(seed, source);
	let net: BayesNet | null = null;
	let question: IndependenceQuestion | null = null;
	for (let attempt = 0; attempt < ATTEMPTS && !question; attempt++) {
		net = randomNetwork(rand, {
			minNodes: 4,
			maxNodes: 6,
			minExtra: 0,
			maxExtra: 2,
			maxParents: 3
		});
		question = choose(net, candidateQuestions(net, MAX_GIVEN), rand);
	}
	if (!question) {
		// Not reached in practice: fall back to the burglar alarm network.
		return build(seed, 'burglary', burglary(), burglaryQuestion(seed));
	}
	return build(seed, source, net!, question);
}

// ---------------------------------------------------------------------------
// Text
// ---------------------------------------------------------------------------

/** A path with its arcs: "Burglary → Alarm ← Earthquake". */
export function pathText(path: Pick<NetworkPath, 'nodes' | 'forward'>): string {
	let s = path.nodes[0];
	for (let i = 1; i < path.nodes.length; i++)
		s += ` ${path.forward[i - 1] ? '→' : '←'} ${path.nodes[i]}`;
	return s;
}

/**
 * The arcs of all the paths ("Burglary→Alarm"), each marked active when it
 * lies on an active path, else blocked.
 */
export function pathArcs(
	paths: readonly Pick<NetworkPath, 'nodes' | 'forward' | 'active'>[]
): Map<string, 'active' | 'blocked'> {
	const m = new Map<string, 'active' | 'blocked'>();
	for (const p of paths)
		for (let i = 0; i + 1 < p.nodes.length; i++) {
			const [a, b] = p.forward[i] ? [p.nodes[i], p.nodes[i + 1]] : [p.nodes[i + 1], p.nodes[i]];
			const key = `${a}→${b}`;
			if (p.active || !m.has(key)) m.set(key, p.active ? 'active' : 'blocked');
		}
	return m;
}

/** The question in the slides' words, with its equation (slides 9–12). */
export function questionTexts(q: IndependenceQuestion): { question: string; equation: string } {
	const question = q.given.length
		? `Is ${q.x} conditionally independent of ${q.y} given ${listText(q.given)}?`
		: `Are ${q.x} and ${q.y} independent?`;
	return { question, equation: `Is ${equationText([q.x], [q.y], q.given, true)}?` };
}

export interface IndependenceExplanation {
	/** "Yes: …" or "No: …". */
	verdict: string;
	/** The slides' equation, with = or !=. */
	equation: string;
	paths: { text: string; triples: string[]; active: boolean }[];
	conclusion: string;
	/** The general rule of slide 16, when it applies directly. */
	rule: string | null;
}

export function explain(drill: IndependenceDrill): IndependenceExplanation {
	const { x, y, given } = drill.question;
	const z = listText(given);
	const verdictText = given.length
		? drill.independent
			? `Yes: ${x} is conditionally independent of ${y} given ${z}.`
			: `No: ${x} is not conditionally independent of ${y} given ${z}.`
		: drill.independent
			? `Yes: ${x} and ${y} are independent.`
			: `No: ${x} and ${y} are not independent.`;
	const paths = drill.paths.map((p) => ({
		text: pathText(p),
		triples: p.triples.map(tripleText),
		active: p.active
	}));
	const active = drill.paths.find((p) => p.active);
	const known = given.length ? ` given ${z}` : '';
	const conclusion = active
		? `The path ${pathText(active)} is active, so ${x} and ${y} are dependent${known}.`
		: drill.paths.length === 1
			? `The only path is blocked, so ${x} and ${y} are independent${known}.`
			: `Every path is blocked, so ${x} and ${y} are independent${known}.`;
	let rule: string | null = null;
	if (drill.rule) {
		const r = drill.rule;
		const other = r.node === x ? y : x;
		rule = r.parents.length
			? `The general rule gives it directly: each node is conditionally independent of its non-descendants given its parents. The parents of ${r.node} are ${listText(r.parents)}, and ${other} is a non-descendant of ${r.node}.`
			: `The general rule gives it directly: each node is conditionally independent of its non-descendants given its parents. ${r.node} has no parents, and ${other} is a non-descendant of ${r.node}.`;
	}
	return {
		verdict: verdictText,
		equation: equationText([x], [y], given, drill.independent),
		paths,
		conclusion,
		rule
	};
}

// ---------------------------------------------------------------------------
// Grading
// ---------------------------------------------------------------------------

export interface IndependenceAnswer {
	independent: boolean | null;
	/** Per asked triple: the pattern named, and whether it blocks the path. */
	patterns: readonly (TriplePattern | null)[];
	blocked: readonly (boolean | null)[];
}

export interface ListGrade {
	/** 'blank' when nothing is answered; 'right' when every entry is right. */
	status: PartStatus;
	/** Entries that are wrong or left blank (when some are answered). */
	wrong: number[];
}

function gradeList<T>(given: readonly (T | null)[], expected: readonly T[]): ListGrade {
	if (given.every((g) => g === null) || !expected.length) return { status: 'blank', wrong: [] };
	const wrong = expected.flatMap((want, i) => (given[i] === want ? [] : [i]));
	return { status: wrong.length ? 'wrong' : 'right', wrong };
}

export interface IndependenceGrade {
	independent: PartStatus;
	patterns: ListGrade;
	blocked: ListGrade;
}

export function gradeIndependence(
	drill: IndependenceDrill,
	answer: IndependenceAnswer
): IndependenceGrade {
	return {
		independent: gradeChoice(answer.independent, drill.independent),
		patterns: gradeList(
			answer.patterns,
			drill.triples.map((t) => t.pattern)
		),
		blocked: gradeList(
			answer.blocked,
			drill.triples.map((t) => t.blocked)
		)
	};
}

function listLine(name: string, g: ListGrade, count: number): FeedbackLine {
	if (g.status !== 'wrong') return { status: g.status, text: `${name}: ${verdict(g.status)}` };
	return {
		status: 'wrong',
		text:
			count === 1
				? `${name}: wrong.`
				: `${name}: ${g.wrong.length} of ${count} wrong or not answered (outlined in red).`
	};
}

export function independenceFeedback(
	drill: IndependenceDrill,
	grade: IndependenceGrade
): FeedbackLine[] {
	const n = drill.triples.length;
	const answer = drill.question.given.length ? 'Conditionally independent?' : 'Independent?';
	return [
		listLine(n === 1 ? 'Pattern' : 'Patterns', grade.patterns, n),
		listLine('Blocked or active', grade.blocked, n),
		{ status: grade.independent, text: `${answer} ${verdict(grade.independent)}` }
	];
}
