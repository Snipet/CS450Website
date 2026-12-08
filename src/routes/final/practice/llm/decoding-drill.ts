/**
 * Decoding practice (Large Language Models slides 33–35, 65): a next-token
 * distribution over 4–6 tokens with probabilities in hundredths (as on slide
 * 33), the token greedy decoding picks, the tokens top-k and top-p keep with
 * their renormalized probabilities, and a second set of scores whose
 * probabilities at a temperature T are asked for (as on slides 34 and 65).
 *
 * Everything is computed with the decoding engine ($lib/theory/llm: `decide`,
 * `softmaxDetail`) under its defaults, which the drill states on the page:
 * - tokens are ranked by probability (the drill never has equal ones);
 * - top-p keeps the smallest set, likeliest first, whose probabilities add up
 *   to at least p (the slides say "the smallest set adding to p");
 * - the kept probabilities are divided by their sum (renormalized; the
 *   slides do not say this);
 * - temperature divides the scores by T before the softmax (slide 34).
 * Answers within PROB_TOLERANCE of the exact value count as right, so
 * values rounded to 2 or 3 decimals are accepted.
 */
import {
	decide,
	formatDistribution,
	seededRandom,
	softmax,
	softmaxDetail,
	type Decision,
	type SoftmaxDetail
} from '$lib/theory/llm';
import {
	fieldsText,
	gradeChoice,
	gradeFields,
	gradeSelection,
	verdict,
	type FeedbackLine,
	type FieldsGrade,
	type PartStatus,
	type SelectionGrade
} from './answers';

export interface DrillContext {
	/** The text before the blank. */
	text: string;
	/** Plausible next tokens, likeliest first. */
	tokens: readonly string[];
}

/** Prompts and next tokens the problems are made from (the first is slide 4's). */
export const CONTEXTS: readonly DrillContext[] = [
	{ text: 'The cat sat on the', tokens: ['mat', 'floor', 'sofa', 'roof', 'bed', 'rug'] },
	{ text: 'I drank a cup of', tokens: ['tea', 'coffee', 'water', 'milk', 'cocoa', 'soup'] },
	{ text: 'She opened the', tokens: ['door', 'window', 'box', 'letter', 'book', 'gate'] },
	{ text: 'The weather today is', tokens: ['sunny', 'cold', 'warm', 'rainy', 'nice', 'cloudy'] },
	{ text: 'He played the', tokens: ['piano', 'guitar', 'game', 'drums', 'violin', 'role'] },
	{ text: 'We walked to the', tokens: ['park', 'store', 'beach', 'station', 'river', 'school'] },
	{ text: 'The dog chased the', tokens: ['ball', 'cat', 'car', 'stick', 'bird', 'squirrel'] },
	{ text: 'My favorite color is', tokens: ['blue', 'red', 'green', 'black', 'purple', 'yellow'] }
];

/** Values of p the drill asks about (slide 33's notes use 0.9). */
export const P_VALUES: readonly number[] = [0.5, 0.6, 0.7, 0.75, 0.8, 0.85, 0.9, 0.95];
/** Temperatures asked about (slides 34 and 65 use 0.5, 1 and 2). */
export const TEMPERATURES: readonly number[] = [0.5, 2];
/** Typed probabilities within this of the exact value count as right. */
export const PROB_TOLERANCE = 0.005;

export interface TemperatureProblem {
	context: string;
	tokens: string[];
	/** The scores z_i (integers, highest first). */
	scores: number[];
	T: number;
	/** Softmax of the scores at T: z/T, e^(z/T), the total and the probabilities. */
	detail: SoftmaxDetail;
	/** The probabilities at T = 1, for comparison. */
	plain: number[];
	/** T < 1 makes the distribution sharper, T > 1 flatter. */
	shape: Shape;
}

export type Shape = 'sharper' | 'flatter';

export interface DecodingDrill {
	seed: number;
	context: string;
	/** Tokens in the order listed. */
	tokens: string[];
	/** Their probabilities (hundredths, adding up to 1). */
	probs: number[];
	k: number;
	p: number;
	/** Index of the token greedy decoding picks. */
	greedy: number;
	topK: Decision;
	topP: Decision;
	temperature: TemperatureProblem;
}

type Random = () => number;
const between = (rand: Random, lo: number, hi: number) => lo + Math.floor(rand() * (hi - lo + 1));

function shuffled<T>(rand: Random, list: readonly T[]): T[] {
	const out = [...list];
	for (let i = out.length - 1; i > 0; i--) {
		const j = Math.floor(rand() * (i + 1));
		[out[i], out[j]] = [out[j], out[i]];
	}
	return out;
}

const FALLBACK: Record<number, number[]> = {
	4: [40, 30, 20, 10],
	5: [40, 25, 15, 12, 8],
	6: [35, 25, 15, 12, 8, 5]
};

/**
 * n different whole percentages adding up to 100, largest first: multiples
 * of 5 (often, for n ≤ 5) or of 1, each from 3 to 55.
 */
export function randomPercents(rand: Random, n: number): number[] {
	for (let attempt = 0; attempt < 300; attempt++) {
		const unit = n <= 5 && rand() < 0.6 ? 5 : 1;
		const slots = 100 / unit;
		const cuts = new Set<number>();
		while (cuts.size < n - 1) cuts.add(1 + Math.floor(rand() * (slots - 1)));
		const sorted = [...cuts].sort((a, b) => a - b);
		const parts = [...sorted, slots].map((c, i) => (c - (i ? sorted[i - 1] : 0)) * unit);
		if (new Set(parts).size !== n) continue;
		if (Math.min(...parts) < 3 || Math.max(...parts) > 55) continue;
		return parts.sort((a, b) => b - a);
	}
	return [...FALLBACK[n]];
}

const settings = (method: 'top-k' | 'top-p' | 'greedy', k = 1, p = 1) => ({
	method,
	temperature: 1,
	k,
	p
});

/** The temperature part: 3–4 tokens of another prompt with distinct whole scores from −2 to 3. */
export function temperatureProblem(rand: Random, avoid: number): TemperatureProblem {
	const others = CONTEXTS.map((_, i) => i).filter((i) => i !== avoid);
	const ctx = CONTEXTS[others[Math.floor(rand() * others.length)]];
	const n = between(rand, 3, 4);
	const scores = shuffled(rand, [-2, -1, 0, 1, 2, 3])
		.slice(0, n)
		.sort((a, b) => b - a);
	const T = TEMPERATURES[Math.floor(rand() * TEMPERATURES.length)];
	return {
		context: ctx.text,
		tokens: ctx.tokens.slice(0, n),
		scores,
		T,
		detail: softmaxDetail(scores, T),
		plain: softmax(scores),
		shape: T < 1 ? 'sharper' : 'flatter'
	};
}

/** A drill for `seed`: the same seed always gives the same problem. */
export function decodingDrill(seed: number): DecodingDrill {
	const rand = seededRandom(seed * 7919 + 450);
	const which = Math.floor(rand() * CONTEXTS.length);
	const ctx = CONTEXTS[which];
	let tokens: string[] = [];
	let probs: number[] = [];
	let k = 2;
	let p = 0.8;
	for (let attempt = 0; attempt < 100; attempt++) {
		const n = between(rand, 4, 6);
		const percents = randomPercents(rand, n);
		let pairs = ctx.tokens.slice(0, n).map((token, i) => ({ token, p: percents[i] / 100 }));
		// Listed likeliest first as on slide 33, or in another order.
		if (rand() >= 0.4) pairs = shuffled(rand, pairs);
		tokens = pairs.map((x) => x.token);
		probs = pairs.map((x) => x.p);
		k = rand() < 0.1 ? 1 : between(rand, 2, n - 1);
		const kept = (q: number) => decide(probs, settings('top-p', 1, q)).keptCount;
		const valid = P_VALUES.filter((q) => kept(q) >= 2 && kept(q) <= n - 1);
		const preferred = valid.filter((q) => kept(q) !== k);
		const choices = preferred.length ? preferred : valid;
		if (!choices.length) continue;
		p = choices[Math.floor(rand() * choices.length)];
		break;
	}
	const topK = decide(probs, settings('top-k', k));
	const topP = decide(probs, settings('top-p', 1, p));
	const greedy = decide(probs, settings('greedy')).kept.indexOf(true);
	return {
		seed,
		context: ctx.text,
		tokens,
		probs,
		k,
		p,
		greedy,
		topK,
		topP,
		temperature: temperatureProblem(rand, which)
	};
}

/** The distribution as decoding-tool text ("mat 0.40" lines). */
export function distributionText(drill: Pick<DecodingDrill, 'tokens' | 'probs'>): string {
	return formatDistribution(drill.tokens.map((token, i) => ({ token, value: drill.probs[i] })));
}

/** The temperature part's scores as decoding-tool text ("mat 2" lines). */
export function scoresText(t: Pick<TemperatureProblem, 'tokens' | 'scores'>): string {
	return formatDistribution(
		t.tokens.map((token, i) => ({ token, value: t.scores[i] })),
		0
	);
}

export interface CutSolution {
	/** Kept tokens in rank order: listed index, token, probability, renormalized probability. */
	kept: { index: number; token: string; p: number; final: number }[];
	/** Sum of the kept probabilities (what each is divided by). */
	mass: number;
	/** Running sums in rank order, up to the last kept token. */
	running: { token: string; sum: number }[];
}

/** The kept set of a decision in rank order, with the numbers of the worked solution. */
export function cutSolution(tokens: readonly string[], d: Decision): CutSolution {
	const order = d.order.filter((i) => d.kept[i]);
	const mass = order.reduce((a, i) => a + d.adjusted[i], 0);
	return {
		kept: order.map((i) => ({ index: i, token: tokens[i], p: d.adjusted[i], final: d.final[i] })),
		mass,
		running: order.map((i, r) => ({ token: tokens[i], sum: d.cumulative[r] }))
	};
}

export interface DecodingAnswer {
	/** Index of the token picked, or null. */
	greedy: number | null;
	topKKept: readonly boolean[];
	topKProbs: readonly string[];
	topPKept: readonly boolean[];
	topPProbs: readonly string[];
	/** Probabilities at T, one per token of the temperature part. */
	tempProbs: readonly string[];
	shape: Shape | null;
}

export interface DecodingGrade {
	greedy: PartStatus;
	topKKept: SelectionGrade;
	topKProbs: FieldsGrade;
	topPKept: SelectionGrade;
	topPProbs: FieldsGrade;
	tempProbs: FieldsGrade;
	shape: PartStatus;
}

/** A blank answer for the drill. */
export function blankDecodingAnswer(drill: DecodingDrill): DecodingAnswer {
	const n = drill.tokens.length;
	return {
		greedy: null,
		topKKept: new Array(n).fill(false),
		topKProbs: new Array(n).fill(''),
		topPKept: new Array(n).fill(false),
		topPProbs: new Array(n).fill(''),
		tempProbs: new Array(drill.temperature.tokens.length).fill(''),
		shape: null
	};
}

/** Renormalized probabilities are graded only where the token is marked kept. */
function cutGrade(d: Decision, kept: readonly boolean[], typed: readonly string[]) {
	return {
		kept: gradeSelection(kept, d.kept),
		probs: gradeFields(
			d.kept.map((_, i) => (kept[i] ? (typed[i] ?? '') : '')),
			d.kept.map((k, i) => (k ? d.final[i] : null)),
			PROB_TOLERANCE
		)
	};
}

/** Grades every part of an answer. */
export function gradeDecoding(drill: DecodingDrill, answer: DecodingAnswer): DecodingGrade {
	const topK = cutGrade(drill.topK, answer.topKKept, answer.topKProbs);
	const topP = cutGrade(drill.topP, answer.topPKept, answer.topPProbs);
	return {
		greedy: gradeChoice(answer.greedy, drill.greedy),
		topKKept: topK.kept,
		topKProbs: topK.probs,
		topPKept: topP.kept,
		topPProbs: topP.probs,
		tempProbs: gradeFields(answer.tempProbs, drill.temperature.detail.probs, PROB_TOLERANCE),
		shape: gradeChoice(answer.shape, drill.temperature.shape)
	};
}

function keptLine(name: string, g: SelectionGrade, hint: string | null): FeedbackLine {
	if (g.status !== 'wrong') return { status: g.status, text: `${name}: ${verdict(g.status)}` };
	return { status: 'wrong', text: `${name}: wrong.${hint ? ` ${hint}` : ''}` };
}

/** One line per part, saying right, wrong or not answered without giving the answer away. */
export function decodingFeedback(drill: DecodingDrill, g: DecodingGrade): FeedbackLine[] {
	const n = drill.tokens.length;
	const T = drill.temperature.T;
	return [
		{ status: g.greedy, text: `Greedy pick: ${verdict(g.greedy)}` },
		keptLine(
			`Top-k (k = ${drill.k}) kept tokens`,
			g.topKKept,
			g.topKKept.marked !== drill.k
				? `Top-k keeps exactly k = ${drill.k} token${drill.k === 1 ? '' : 's'}.`
				: null
		),
		fieldsText(`Top-k renormalized probabilities`, g.topKProbs, n, { sumsToOne: true }),
		keptLine(
			`Top-p (p = ${drill.p}) kept tokens`,
			g.topPKept,
			'Add probabilities in rank order until the sum is at least p.'
		),
		fieldsText(`Top-p renormalized probabilities`, g.topPProbs, n, { sumsToOne: true }),
		fieldsText(`Probabilities at T = ${T}`, g.tempProbs, drill.temperature.tokens.length, {
			sumsToOne: true
		}),
		{ status: g.shape, text: `Sharper or flatter than at T = 1: ${verdict(g.shape)}` }
	];
}
