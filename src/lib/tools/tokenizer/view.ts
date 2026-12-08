/**
 * What the tokenizer tool shows at a merge step: the symbols of each word
 * (with the token just made marked), the pair-count table that chose the
 * merge, the slide 10 table (Step | Merge | Text), and the vocabulary so far.
 */
import { pairLabel, wordsAfter, type BpeResult, type PairCount } from '$lib/theory/llm';
import { traceText } from './describe';

export interface Tile {
	id: number;
	name: string;
	/** The text it stands for. */
	text: string;
	/** Made by the merge of this step. */
	isNew: boolean;
	/** Made by an earlier merge. */
	merged: boolean;
}

/** Steps 0…merges: clamps an index into the trace. */
export const clampStep = (result: BpeResult, index: number) =>
	Math.max(0, Math.min(Math.trunc(index) || 0, result.steps.length));

/** The words as tiles after `index` merges. */
export function tilesAt(result: BpeResult, index: number): Tile[][] {
	const at = clampStep(result, index);
	const newId = at > 0 ? result.steps[at - 1].token.id : -1;
	return wordsAfter(result, at).map((w) =>
		w.map((id) => {
			const v = result.vocabulary[id];
			return { id, name: v.name, text: v.text, isNew: id === newId, merged: v.parts !== null };
		})
	);
}

export interface CountRow {
	label: string;
	count: number;
	/** The pair merged at this step. */
	chosen: boolean;
	/** Ties with the most frequent count. */
	tied: boolean;
	pair: PairCount;
}

/**
 * The pair counts shown at a step: at merge i the counts that chose it (the
 * chosen pair first); at step 0 the counts of the single characters.
 */
export function countRows(result: BpeResult, index: number): CountRow[] {
	const at = clampStep(result, index);
	const counts =
		at > 0 ? result.steps[at - 1].counts : (result.steps[0]?.counts ?? result.finalCounts);
	const max = counts[0]?.count ?? 0;
	return counts.map((c, i) => ({
		label: pairLabel(result, c),
		count: c.count,
		chosen: at > 0 && i === 0,
		tied: max >= 2 && c.count === max,
		pair: c
	}));
}

/** The slide 10 table up to step `index`: Step | Merge | Text. */
export function mergeRows(result: BpeResult, index: number) {
	const at = clampStep(result, index);
	return [
		{ step: 0, merge: '(start)', text: traceText(result, result.initial) },
		...result.steps.slice(0, at).map((s) => ({
			step: s.step,
			merge: `${pairLabel(result, s.best)} → ${s.token.name}`,
			text: traceText(result, s.after)
		}))
	];
}

/** The vocabulary after `index` merges: single characters, then merged tokens. */
export function vocabularyAt(result: BpeResult, index: number) {
	const at = clampStep(result, index);
	return result.vocabulary.filter((v) => v.step === null || v.step <= at);
}

/** Counts for the three ways of splitting a text into pieces (slide 9). */
export function pieceCounts(text: string) {
	const letters = [...text].length;
	const words = text.split(/\s+/).filter(Boolean).length;
	return { letters, words };
}
