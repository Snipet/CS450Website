/**
 * One sentence per step of a single-query attention computation, in the
 * words of slides 17–18 (score, softmax, mix, output), and a sentence per
 * row of the masked attention matrix (slide 20). Scores print with up to 2
 * decimals, e^score with 2, weights with 3 (as slide 18 does), and the
 * output with 2. The exponents of the exp step are superscript marks of
 * `rich-text.ts` (`e^{3}`): the page renders the step sentences with
 * `RichText` (`scripts`, so nothing else in a word is read as a mark).
 *
 * | Step    | Sentence                                                                    |
 * | ------- | --------------------------------------------------------------------------- |
 * | start   | The query is q = [1, 1]. Compare it with each word's key: animal, street and tired. |
 * | score   | Score for animal: q · key = 1×2 + 1×1 = 3.                                   |
 * | scale   | Divide each score by √dₖ = √2 = 1.41: animal 2.12, street 0.71, tired 1.41.  |
 * | exp     | Softmax, step 1: exponentiate. e^{3} = 20.09, e^{1} = 2.72, e^{2} = 7.39; total 30.19. |
 * | weights | Softmax, step 2: divide by the total. Weights: animal 0.665, …               |
 * | mix     | Mix: 0.665 × [1, 0] = [0.665, 0] for animal; sum so far [0.665, 0].         |
 * | output  | Output: [0.91, 0.33], mostly animal (weight 0.665): its key matched the query best. |
 */
import {
	fixed,
	large,
	trim,
	vector,
	type AttentionInput,
	type AttentionResult,
	type AttentionStep
} from '$lib/theory/llm';
import type { MatrixRun } from './view';

const w3 = (x: number) => fixed(x, 3);
const v3 = (v: readonly number[]) => vector(v, 3).replace(/\.000(?=[,\]])/g, '');

function andList(items: readonly string[]): string {
	if (items.length <= 2) return items.join(' and ');
	return `${items.slice(0, -1).join(', ')} and ${items[items.length - 1]}`;
}

/** "1×2 + 1×1" for q · key. */
export function dotTerms(q: readonly number[], key: readonly number[]): string {
	const factor = (x: number) => (x < 0 ? `(${trim(x)})` : trim(x));
	return q.map((x, i) => `${trim(x)}×${factor(key[i])}`).join(' + ');
}

export function describeAttentionStep(
	input: AttentionInput,
	result: AttentionResult,
	step: AttentionStep
): string {
	const words = input.words;
	switch (step.kind) {
		case 'start':
			return `The query is q = ${vector(input.query)}. Compare it with each word’s key: ${andList(words.map((w) => w.word))}.`;
		case 'score': {
			const w = words[step.word];
			return `Score for ${w.word}: q · key = ${dotTerms(input.query, w.key)} = ${trim(result.dots[step.word], 2)}.`;
		}
		case 'scale':
			return `Divide each score by √dₖ = √${result.dk} = ${fixed(result.divisor, 2)}: ${words
				.map((w, i) => `${w.word} ${fixed(result.dots[i] / result.divisor, 2)}`)
				.join(', ')}.`;
		case 'mask': {
			const names = andList(step.words.map((i) => words[i].word));
			const one = step.words.length === 1;
			return `The causal mask blocks ${names} (${one ? 'it comes' : 'they come'} after the query’s token): ${one ? 'its score becomes' : 'their scores become'} −∞, so ${one ? 'its weight' : 'their weights'} will be 0.`;
		}
		case 'exp': {
			const terms = words.map((w, i) =>
				w.masked ? `e^{−∞} = 0` : `e^{${trim(result.scores[i], 2)}} = ${large(result.exps[i])}`
			);
			return `Softmax, step 1: exponentiate. ${terms.join(', ')}; total ${large(result.total)}.`;
		}
		case 'weights':
			return `Softmax, step 2: divide by the total. Weights: ${words
				.map((w, i) => `${w.word} ${w3(result.weights[i])}`)
				.join(', ')} (they add up to 1).`;
		case 'mix': {
			const w = words[step.word];
			const partial = result.contributions.slice(0, step.word + 1).reduce(
				(acc, c) => acc.map((x, j) => x + c[j]),
				result.output.map(() => 0)
			);
			return `Mix: ${w3(result.weights[step.word])} × ${vector(w.value)} = ${v3(result.contributions[step.word])} for ${w.word}; sum so far ${v3(partial)}.`;
		}
		case 'output': {
			const max = Math.max(...result.weights);
			const top = result.weights
				.map((x, i) => (Math.abs(x - max) < 1e-12 ? i : -1))
				.filter((i) => i >= 0);
			const out = `Output: ${vector(result.output, 2)}`;
			if (top.length === words.length && words.length > 1)
				return `${out}: all weights are equal, so the output is the plain average of the values.`;
			if (top.length > 1)
				return `${out}: ${andList(top.map((i) => words[i].word))} share the largest weight (${w3(max)}).`;
			return `${out}, mostly ${words[top[0]].word} (weight ${w3(max)}): its key matched the query best.`;
		}
	}
}

export function describeStep(
	run: { input: AttentionInput; result: AttentionResult; steps: readonly AttentionStep[] },
	index: number
): string {
	const step = run.steps[Math.max(0, Math.min(index, run.steps.length - 1))];
	return step ? describeAttentionStep(run.input, run.result, step) : '';
}

/** What row `row` of the masked matrix may attend to, and its output. */
export function describeRow(m: MatrixRun, row: number): string {
	const token = m.tokens[row];
	if (token === undefined) return '';
	const allowed = m.tokens.slice(0, row + 1);
	const blocked = m.tokens.slice(row + 1);
	const pos = `${token} (row ${row + 1})`;
	const sees =
		row === 0
			? `${pos} may attend only to itself`
			: `${pos} may attend to ${andList(allowed.map((t, i) => (i === row ? 'itself' : t)))}`;
	const not = blocked.length
		? `; ${andList(blocked)} ${blocked.length === 1 ? 'comes' : 'come'} later, so ${blocked.length === 1 ? 'its score is' : 'their scores are'} −∞ and ${blocked.length === 1 ? 'its weight' : 'their weights'} 0`
		: '';
	const weights = m.result.weights[row]
		.slice(0, row + 1)
		.map((w, i) => `${allowed[i]} ${w3(w)}`)
		.join(', ');
	return `${sees}${not}. Weights: ${weights}; output ${vector(m.result.outputs[row], 2)}.`;
}
