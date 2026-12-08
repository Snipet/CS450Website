/**
 * Sentences of the gradient-descent tool: one per step of
 * w ← w − α · gradient on loss = w² (slide 14), the learning rate's effect
 * (slide 14: "too big overshoots, too small crawls"), and the SGD counts of
 * slide 16.
 */
import {
	descentBehavior,
	factor,
	formatNumber,
	formatScientific,
	sgdCounts,
	type DescentBehavior,
	type DescentPoint
} from '$lib/theory/neural';

/** A value of the run: up to six decimals, or 1.72 × 10⁴⁸ once a diverging run gets huge. */
export function valueText(v: number): string {
	return Math.abs(v) >= 1e6 ? formatScientific(v, 3) : formatNumber(v, 6);
}

const num = valueText;

/** The sentence for step `index` of the run (0 = the start). */
export function describeDescentStep(
	points: readonly DescentPoint[],
	alpha: number,
	index: number
): string {
	const p = points[index];
	if (!p) return '';
	if (index === 0)
		return `Start at w = ${num(p.w)}: loss = w² = ${num(p.loss)}, gradient 2w = ${num(p.gradient)}.`;
	const prev = points[index - 1];
	const move = p.w - prev.w;
	return `Step ${index}: the gradient at w = ${num(prev.w)} is 2w = ${num(prev.gradient)}; w ← ${num(prev.w)} − ${num(alpha)}×${factor(num(prev.gradient))} = ${num(p.w)} (moved ${move >= 0 ? '+' : '−'}${num(Math.abs(move))}). Loss = ${num(p.loss)}.`;
}

const TEXT: Record<DescentBehavior, string> = {
	stuck: 'α = 0: the steps have size 0 and w never moves.',
	crawls:
		'Too small, crawls: each step shrinks w only a little, so reaching the bottom takes many steps.',
	converges: 'Each step moves downhill and is smaller than the last as the slope flattens.',
	'one-step': 'α = 0.5 lands exactly on the minimum w = 0 in one step (for loss = w² only).',
	oscillates:
		'Too big, overshoots: each step jumps past the minimum to the other side, but lands closer, so w still converges, zigzagging.',
	bounces: 'α = 1 jumps from w to −w and back forever: the loss never goes down.',
	diverges:
		'Too big: each overshoot lands farther from the minimum than the last, and the loss grows without bound.'
};

/** What the learning rate does on loss = w², with the factor 1 − 2α each step multiplies w by. */
export function behaviorText(alpha: number): {
	kind: DescentBehavior;
	text: string;
	factor: string;
} {
	const kind = descentBehavior(alpha);
	return { kind, text: TEXT[kind], factor: formatNumber(1 - 2 * alpha, 6) };
}

const count = (n: number) => n.toLocaleString('en-US');

/** "1,000 examples in batches of 32: 32 updates per epoch (the last batch has 8); 10 epochs: 320 updates." */
export function sgdText(examples: number, batch: number, epochs: number): string {
	const c = sgdCounts(examples, batch, epochs);
	const b = Math.min(batch, examples);
	const last = c.lastBatch !== b ? ` (the last batch has ${count(c.lastBatch)})` : '';
	return `${count(examples)} examples in batches of ${count(b)}: ${count(c.updatesPerEpoch)} update${c.updatesPerEpoch === 1 ? '' : 's'} per epoch${last}; ${count(epochs)} epoch${epochs === 1 ? '' : 's'}: ${count(c.totalUpdates)} update${c.totalUpdates === 1 ? '' : 's'}, ${count(c.examplesSeen)} examples looked at.`;
}
