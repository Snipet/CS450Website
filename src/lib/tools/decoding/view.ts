/**
 * What the decoding tool shows: the rows of a decision (rank order, kept
 * set, renormalized probabilities, draw intervals), the method's rule in the
 * slide 33 words, the passes of a run up to a step, and the single
 * distribution's decision.
 */
import {
	OTHER,
	decide,
	draws,
	drawIntervals,
	parseDistribution,
	pick,
	sampleCounts,
	type Decision,
	type DecodingMethod,
	type DecodingSettings,
	type DistributionKind,
	type GenerationResult,
	type ParsedDistribution
} from '$lib/theory/llm';

export interface DecisionRow {
	/** Index in the listed order. */
	index: number;
	token: string;
	/** The model's probability. */
	base: number;
	/** After temperature. */
	adjusted: number;
	rank: number;
	/** Cumulative adjusted probability up to this row (rank order). */
	cumulative: number;
	kept: boolean;
	/** Renormalized over the kept set (0 when dropped). */
	final: number;
	/** Draws u that pick this token, [from, to). */
	interval: { from: number; to: number } | null;
	/** "other": the bucket for every other token. */
	bucket: boolean;
}

/** The rows of a decision in rank order (highest probability first). */
export function decisionRows(tokens: readonly string[], d: Decision): DecisionRow[] {
	const intervals = drawIntervals(d);
	return d.order.map((i, r) => ({
		index: i,
		token: tokens[i],
		base: d.base[i],
		adjusted: d.adjusted[i],
		rank: r,
		cumulative: d.cumulative[r],
		kept: d.kept[i],
		final: d.final[i],
		interval: intervals[i],
		bucket: tokens[i] === OTHER
	}));
}

export const METHOD_NAMES: Record<DecodingMethod, string> = {
	greedy: 'Greedy',
	sampling: 'Sampling',
	'top-k': 'Top-k',
	'top-p': 'Top-p'
};

/** "How it picks" and "Effect", slide 33's table. */
export const METHOD_TABLE: readonly {
	method: DecodingMethod;
	how: string;
	effect: string;
}[] = [
	{ method: 'greedy', how: 'always the top token', effect: 'repeatable, can be dull' },
	{ method: 'sampling', how: 'random draw by probability', effect: 'varied, sometimes odd' },
	{ method: 'top-k', how: 'sample among the k likeliest', effect: 'cuts the long tail' },
	{
		method: 'top-p',
		how: 'sample from the smallest set adding to p',
		effect: 'adapts to confidence'
	}
];

/** The method's rule with its setting: "sample among the k likeliest (k = 2)". */
export function methodRule(s: DecodingSettings): string {
	const how = METHOD_TABLE.find((m) => m.method === s.method)!.how;
	if (s.method === 'top-k') return `${how} (k = ${s.k})`;
	if (s.method === 'top-p') return `${how} (p = ${s.p})`;
	return how;
}

/** "mat, floor and sofa". */
export function listWords(words: readonly string[]): string {
	if (words.length <= 1) return words.join('');
	return `${words.slice(0, -1).join(', ')} and ${words[words.length - 1]}`;
}

/** A completed pass of a run. */
export interface PassRow {
	pass: number;
	context: string;
	token: string;
	/** The model's probability of the picked token. */
	p: number;
	/** Its probability after temperature and the cut (what the draw used). */
	final: number;
	u: number;
	/** Whether the token has been appended by this step. */
	appended: boolean;
}

/** The passes whose token has been picked by step `index`. */
export function passesAt(result: GenerationResult, index: number): PassRow[] {
	const rows: PassRow[] = [];
	for (const s of result.steps.slice(0, Math.max(0, index) + 1)) {
		if (s.kind === 'pick') {
			rows.push({
				pass: s.pass,
				context: s.text,
				token: s.entry.next[s.picked].token,
				p: s.decision.base[s.picked],
				final: s.decision.final[s.picked],
				u: s.u,
				appended: false
			});
		} else if (s.kind === 'append') rows[rows.length - 1].appended = true;
	}
	return rows;
}

export interface DistributionView {
	parsed: ParsedDistribution;
	tokens: string[] | null;
	decision: Decision | null;
	/** The first draw of the seed and the token it picks. */
	u: number;
	picked: number | null;
}

/** The single distribution under the current settings (null decision when the text has errors). */
export function distributionView(
	text: string,
	kind: DistributionKind,
	settings: DecodingSettings,
	seed: number
): DistributionView {
	const parsed = parseDistribution(text, kind);
	const u = draws(seed, 1)[0];
	if (!parsed.probs || !parsed.entries)
		return { parsed, tokens: null, decision: null, u, picked: null };
	const decision = decide(parsed.probs, settings);
	return {
		parsed,
		tokens: parsed.entries.map((e) => e.token),
		decision,
		u,
		picked: pick(decision, u)
	};
}

/** Counts of `n` seeded draws per row, in the rows' order. */
export function countsFor(rows: readonly DecisionRow[], d: Decision, seed: number, n: number) {
	const counts = sampleCounts(d, seed, n);
	return rows.map((r) => counts[r.index]);
}

export interface TextPiece {
	text: string;
	/** prompt; token (appended earlier); new (appended at this step); pending (picked, not yet appended); blank (being predicted). */
	kind: 'prompt' | 'token' | 'new' | 'pending' | 'blank';
}

const spaced = (token: string) => (/^[.,!?;:]$/.test(token) ? token : ` ${token}`);

/** The prompt and the tokens of a run at a step, for display (spaces included in the pieces). */
export function textPieces(result: GenerationResult, index: number): TextPiece[] {
	const at = Math.max(0, Math.min(index, result.steps.length - 1));
	const pieces: TextPiece[] = [{ text: result.prompt, kind: 'prompt' }];
	for (const s of result.steps.slice(0, at + 1)) {
		if (s.kind === 'append') {
			for (const p of pieces) if (p.kind === 'new') p.kind = 'token';
			pieces.push({ text: spaced(s.entry.next[s.picked].token), kind: 'new' });
		}
	}
	const current = result.steps[at];
	if (current.kind !== 'append') for (const p of pieces) if (p.kind === 'new') p.kind = 'token';
	if (current.kind === 'predict') pieces.push({ text: ' ___', kind: 'blank' });
	if (current.kind === 'pick')
		pieces.push({ text: spaced(current.entry.next[current.picked].token), kind: 'pending' });
	return pieces;
}
