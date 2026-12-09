/**
 * What the neuron tool draws: the decision line w1·x1 + w2·x2 + b = 0 and
 * the region where the neuron fires, clipped to the plot (x2 across, x1 up,
 * as on slide 5), and the perceptron run at a step.
 */
import type { PerceptronRun, PerceptronStep } from '$lib/theory/neural';

const SUBSCRIPTS = '₀₁₂₃₄₅₆₇₈₉';

/** Subscript digits: 12 → "₁₂". */
export const sub = (n: number): string =>
	[...String(n)].map((d) => SUBSCRIPTS[Number(d)] ?? d).join('');

/** Names of inputs and weights with subscript digits: "x1 and not x2" → "x₁ and not x₂". */
export const subscriptNames = (text: string): string =>
	text.replace(
		/\b([xw])(\d+)\b/g,
		(_, letter: string, digits: string) => letter + sub(Number(digits))
	);

/** A point as (x1, x2). */
export type Pt = [number, number];

/** The plotted square: both inputs from −0.5 to 1.5 around the Boolean points. */
export const PLOT_MIN = -0.5;
export const PLOT_MAX = 1.5;

const BOX: Pt[] = [
	[PLOT_MIN, PLOT_MIN],
	[PLOT_MIN, PLOT_MAX],
	[PLOT_MAX, PLOT_MAX],
	[PLOT_MAX, PLOT_MIN]
];

/**
 * The part of the box where w1·x1 + w2·x2 + b > 0 (the +1 side), as a
 * polygon of (x1, x2) corners: the box clipped by the half-plane
 * (Sutherland–Hodgman). Empty when the neuron fires nowhere in the box.
 */
export function positiveRegion(w1: number, w2: number, b: number): Pt[] {
	const f = (p: Pt) => w1 * p[0] + w2 * p[1] + b;
	const out: Pt[] = [];
	for (let i = 0; i < BOX.length; i++) {
		const p = BOX[i];
		const q = BOX[(i + 1) % BOX.length];
		const fp = f(p);
		const fq = f(q);
		if (fp > 0) out.push(p);
		if (fp > 0 !== fq > 0) {
			const t = fp / (fp - fq);
			out.push([p[0] + t * (q[0] - p[0]), p[1] + t * (q[1] - p[1])]);
		}
	}
	return out;
}

/** The visible piece of the line w1·x1 + w2·x2 + b = 0, or null when it misses the box (or w = 0). */
export function lineSegment(w1: number, w2: number, b: number): [Pt, Pt] | null {
	if (w1 === 0 && w2 === 0) return null;
	const f = (p: Pt) => w1 * p[0] + w2 * p[1] + b;
	const hits: Pt[] = [];
	for (let i = 0; i < BOX.length; i++) {
		const p = BOX[i];
		const q = BOX[(i + 1) % BOX.length];
		const fp = f(p);
		const fq = f(q);
		if (fp === 0) hits.push(p);
		if ((fp < 0 && fq > 0) || (fp > 0 && fq < 0)) {
			const t = fp / (fp - fq);
			hits.push([p[0] + t * (q[0] - p[0]), p[1] + t * (q[1] - p[1])]);
		}
	}
	const unique = hits.filter(
		(h, i) => hits.findIndex((o) => Math.hypot(o[0] - h[0], o[1] - h[1]) < 1e-9) === i
	);
	return unique.length >= 2 ? [unique[0], unique[1]] : null;
}

/** The line as an equation, "x₁ + x₂ − 1.5 = 0", or a note when w = (0, 0). */
export function lineText(w1: number, w2: number, b: number, num: (v: number) => string): string {
	if (w1 === 0 && w2 === 0) return 'no line (w = (0, 0)): the output is the same everywhere';
	const terms: string[] = [];
	const add = (coef: number, name: string) => {
		if (coef === 0) return;
		const mag = Math.abs(coef) === 1 ? name : `${num(Math.abs(coef))}·${name}`;
		terms.push(
			terms.length === 0 ? (coef < 0 ? `−${mag}` : mag) : `${coef < 0 ? '−' : '+'} ${mag}`
		);
	};
	add(w1, 'x₁');
	add(w2, 'x₂');
	if (b !== 0) terms.push(`${b < 0 ? '−' : '+'} ${num(Math.abs(b))}`);
	return `${terms.join(' ')} = 0`;
}

export interface PerceptronView {
	/** The perceptron step shown (null at step 0, the start). */
	current: PerceptronStep | null;
	/** Weights and bias after the step. */
	w: [number, number];
	b: number;
	/** The epoch of the step (0 at the start). */
	epoch: number;
	/** Steps of this epoch up to and including the current one. */
	epochSteps: PerceptronStep[];
	/** Mistakes in each epoch up to this step (the current epoch counted so far). */
	mistakes: { epoch: number; mistakes: number; complete: boolean }[];
	/** Whether this is the last step of the run. */
	last: boolean;
}

/** Number of stepper steps: the start plus one per example visited. */
export function perceptronStepCount(run: PerceptronRun): number {
	return 1 + run.steps.length;
}

/** The run at stepper step `index` (0 = the starting weights). */
export function perceptronView(
	run: PerceptronRun,
	start: { w: [number, number]; b: number },
	index: number
): PerceptronView {
	const i = Math.max(0, Math.min(run.steps.length, Math.floor(index)));
	const current = i === 0 ? null : run.steps[i - 1];
	const epoch = current?.epoch ?? 0;
	const epochSteps = current ? run.steps.filter((s, k) => s.epoch === epoch && k < i) : [];
	const mistakes = run.epochs
		.filter((e) => e.epoch <= epoch)
		.map((e) => ({
			epoch: e.epoch,
			mistakes: e.epoch < epoch ? e.mistakes : epochSteps.filter((s) => s.error !== 0).length,
			complete: e.epoch < epoch || (current !== null && i - 1 === e.last)
		}));
	return {
		current,
		w: current ? [current.wAfter[0], current.wAfter[1]] : start.w,
		b: current ? current.bAfter : start.b,
		epoch,
		epochSteps,
		mistakes,
		last: i === run.steps.length
	};
}
