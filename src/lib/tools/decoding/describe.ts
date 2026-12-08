/**
 * One sentence per step of a generation run, in the slides' words
 * (predict, pick, append; greedy, sampling, top-k, top-p; divide the scores
 * by T). Model probabilities print with 2 decimals as on slides 4 and 33;
 * computed ones (after temperature, renormalized) with 3.
 *
 * | Step    | Sentence                                                                                     |
 * | ------- | -------------------------------------------------------------------------------------------- |
 * | start   | Start with the prompt “The cat sat”.                                                          |
 * | predict | Pass 1: the model gives a probability for every next token after “The cat sat”: on 0.70, …   |
 * | pick    | Greedy picks the top token: on (0.70).                                                        |
 * | pick    | Top-k with k = 2 keeps on and down, renormalized to 0.778 and 0.222; the draw u = 0.412 picks on. |
 * | append  | Append “on”: “The cat sat on”.                                                                |
 * | stop    | Stop after 3 passes, the limit for this run: one model pass per new token.                    |
 */
import {
	OTHER,
	fixed,
	type Decision,
	type GenerationResult,
	type GenerationStep
} from '$lib/theory/llm';
import { listWords } from './view';

const p2 = (p: number) => fixed(p, 2);
const p3 = (p: number) => fixed(p, 3);

/** A prompt or text in quotes; a text of several lines shows its last line. */
export function quote(text: string): string {
	const lines = text.split('\n');
	return lines.length > 1 ? `“…${lines[lines.length - 1]}”` : `“${text}”`;
}

const passes = (n: number) => `${n} pass${n === 1 ? '' : 'es'}`;

/** The tokens in rank order with their probabilities: "on 0.70, down 0.20". */
function distributionText(
	tokens: readonly string[],
	values: readonly number[],
	d: Decision,
	fmt: (p: number) => string
) {
	return d.order.map((i) => `${tokens[i]} ${fmt(values[i])}`).join(', ');
}

/** The pick sentence for a decision, a draw u and the picked token. */
export function describePick(
	tokens: readonly string[],
	d: Decision,
	u: number,
	picked: number
): string {
	const s = d.settings;
	const token = tokens[picked];
	const prob = s.temperature === 1 ? p2(d.base[picked]) : p3(d.adjusted[picked]);
	const bucket = token === OTHER ? ' “other” stands for every other token of the vocabulary.' : '';
	if (s.method === 'greedy') return `Greedy picks the top token: ${token} (${prob}).${bucket}`;
	const keptIdx = d.order.filter((i) => d.kept[i]);
	if (s.method === 'sampling') {
		let from = 0;
		for (const i of keptIdx) {
			if (i === picked) break;
			from += d.final[i];
		}
		return `Sampling draws u = ${p3(u)}: it falls in [${p3(from)}, ${p3(from + d.final[picked])}), so the pick is ${token} (probability ${prob}).${bucket}`;
	}
	const kept = listWords(keptIdx.map((i) => tokens[i]));
	const renorm = listWords(keptIdx.map((i) => p3(d.final[i])));
	const draw = `the draw u = ${p3(u)} picks ${token}.${bucket}`;
	if (keptIdx.length === 1)
		return `${s.method === 'top-k' ? `Top-k with k = ${d.k}` : `Top-p with p = ${s.p}`} keeps only ${kept}, so ${draw}`;
	if (s.method === 'top-k')
		return `Top-k with k = ${d.k} keeps ${kept}, renormalized to ${renorm}; ${draw}`;
	const mass = keptIdx.reduce((a, i) => a + d.adjusted[i], 0);
	return `Top-p with p = ${s.p} keeps ${kept} (they add to ${p2(mass)}), renormalized to ${renorm}; ${draw}`;
}

export function describeGenerationStep(step: GenerationStep): string {
	switch (step.kind) {
		case 'start':
			return `Start with the prompt ${quote(step.text)}.`;
		case 'predict': {
			const tokens = step.entry.next.map((n) => n.token);
			const d = step.decision;
			const base = `Pass ${step.pass}: the model gives a probability for every next token after ${quote(step.text)}: ${distributionText(tokens, d.base, d, p2)}.`;
			if (d.settings.temperature === 1 || d.settings.method === 'greedy') return base;
			return `${base} Divided by T = ${d.settings.temperature} before the softmax, the scores give ${distributionText(tokens, d.adjusted, d, p3)}.`;
		}
		case 'pick':
			return describePick(
				step.entry.next.map((n) => n.token),
				step.decision,
				step.u,
				step.picked
			);
		case 'append':
			return `Append “${step.entry.next[step.picked].token}”: ${quote(step.text)}.`;
		case 'stop':
			switch (step.reason) {
				case 'limit':
					return `Stop after ${passes(step.passes)}, the limit for this run: one model pass per new token.`;
				case 'end':
					return `The sentence ends with “.”: stop after ${passes(step.passes)}.`;
				case 'other':
					return `The draw picked “other”, the bucket for every other token of the vocabulary; the toy model has no entry after it, so the run stops after ${passes(step.passes)}.`;
				case 'no-entry':
					return step.passes === 0
						? `The toy model has no entry for ${quote(step.text)}.`
						: `The toy model has no entry for ${quote(step.text)}: stop after ${passes(step.passes)}.`;
			}
	}
}

export function describeStep(result: GenerationResult, index: number): string {
	const step = result.steps[Math.max(0, Math.min(index, result.steps.length - 1))];
	return step ? describeGenerationStep(step) : '';
}

/** The closing summary of a run. */
export function describeResult(result: GenerationResult): string {
	const appended = result.tokens.filter((t) => t !== OTHER);
	if (appended.length === 0) return 'No tokens were appended.';
	const joined = appended.reduce(
		(acc, t) => (!acc ? t : /^[.,!?;:]$/.test(t) ? acc + t : `${acc} ${t}`),
		''
	);
	return `Generated “${joined}” in ${passes(result.tokens.length)}: ${quote(result.text)}.`;
}
