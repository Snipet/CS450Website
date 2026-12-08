/**
 * One sentence (or two) per step, in the slides' words: building the tree
 * (ID3, slide 44; Hunt's algorithm, slides 16 and 19), applying it to a
 * record (slides 8–13), and reduced-error pruning (slide 85).
 */
import {
	type Dataset,
	type DecisionTree,
	type ImpurityMeasure,
	type LearnResult,
	type PruneResult,
	conditionText,
	countsText,
	errorRate,
	formatMeasure,
	isLeaf,
	majorityTied,
	numberText,
	treeFacts
} from '$lib/theory/trees';
import { nodeName } from './build';
import type { WalkStep } from './classify';
import type { PruneViewStep } from './prune-view';

const MEASURE_WORD: Record<ImpurityMeasure, string> = {
	entropy: 'entropy',
	gini: 'Gini',
	misclassification: 'misclassification error'
};

/** "Hungry, Price and Type". */
export function listText(items: readonly string[]): string {
	if (items.length <= 1) return items.join('');
	return `${items.slice(0, -1).join(', ')} and ${items[items.length - 1]}`;
}

function where(tree: DecisionTree, id: number, data: Dataset): string {
	const name = nodeName(tree, id, data.attributes);
	return id === 0 ? 'At the root' : `At ${name}`;
}

function examplesText(n: number, counts: readonly number[], data: Dataset): string {
	const pure = counts.filter((c) => c > 0).length === 1;
	if (n === 0) return 'no examples';
	if (pure) {
		const k = counts.findIndex((c) => c > 0);
		return n === 1 ? `1 example, ${data.classes[k]}` : `${n} examples, all ${data.classes[k]}`;
	}
	return `${n} ${n === 1 ? 'example' : 'examples'}: ${countsText(data.classes, counts)}`;
}

/** The sentence for build step `index`. */
export function describeBuildStep(
	result: LearnResult,
	index: number,
	data: Dataset,
	decimals = 3
): string {
	const step = result.steps[index];
	if (!step) return '';
	const s = result.settings;
	const tree = result.tree;
	const node = tree.nodes[step.node];
	const f = (x: number) => formatMeasure(x, decimals);
	const head = `${where(tree, step.node, data)} (${examplesText(step.rows.length, step.counts, data)}${
		step.rows.length && step.counts.filter((c) => c > 0).length > 1
			? `; ${MEASURE_WORD[s.measure]} ${f(step.impurity)}`
			: ''
	})`;
	const label = node.label ?? '?';
	const tieNote = majorityTied(step.counts) ? ` (a tie; ${label} is listed first)` : '';
	if (step.kind === 'leaf') {
		const majority = `a leaf with the majority class, ${label}${tieNote}.`;
		switch (step.reason) {
			case 'pure':
				return `${head}: all examples in one class, so this is a leaf with class ${label}.`;
			case 'empty':
				return `${head}: this is a leaf with the majority class of its parent’s records, ${label}.`;
			case 'no-attributes':
				return `${head}: no attributes left, so ${majority}`;
			case 'identical':
				return `${head}: no attribute separates the examples (identical attribute values, different classes), so ${majority}`;
			case 'zero-gain':
				return `${head}: even the best gain is 0, so ${majority}`;
			case 'max-depth':
				return `${head}: the depth limit (${s.maxDepth}) is reached, so ${majority}`;
			case 'min-split':
				return `${head}: fewer than ${s.minSplit} examples, too few to split, so ${majority}`;
			case 'min-gain': {
				const best = step.best !== null ? step.candidates[step.best].best : null;
				return `${head}: the best gain (${best ? f(best.gain) : '0'}) is below the minimum ${numberText(s.minGain)}, so ${majority}`;
			}
			case 'min-leaf':
				return `${head}: every split leaves a branch with fewer than ${s.minLeaf} examples, so ${majority}`;
			case 'max-nodes':
				return `${head}: the node limit is reached, so ${majority}`;
			case 'chosen':
				return `${head}: made a leaf by hand: ${majority}`;
			default:
				return `${head}: ${majority}`;
		}
	}
	const split = step.split!;
	const attr = data.attributes[split.attribute];
	// Groups of values in braces, so "{Single, Divorced} and {Married}" reads as two branches.
	const braces = split.parts.some((p) => p.condition.op === 'in' && p.condition.values.length > 1);
	const branches = listText(
		split.parts.map((p) =>
			braces ? `{${conditionText(p.condition, attr)}}` : conditionText(p.condition, attr)
		)
	);
	const what =
		s.criterion === 'gain-ratio'
			? 'gain ratio'
			: s.measure === 'entropy'
				? 'information gain'
				: 'gain';
	const value = (x: { gain: number; gainRatio: number }) =>
		f(s.criterion === 'gain-ratio' ? x.gainRatio : x.gain);
	const into =
		split.kind === 'threshold'
			? `at ${numberText(split.threshold!)}${attr.unit} into ${branches}`
			: `into ${branches}`;
	if (step.manual) {
		const best = step.best !== null ? step.candidates[step.best] : null;
		const bestText =
			best?.best && best.attribute !== split.attribute
				? `; the highest ${what} is ${data.attributes[best.attribute].name}’s, ${value(best.best)}`
				: '';
		return `${head}: split on ${attr.name} ${into} (chosen by hand${bestText}).`;
	}
	const ties = step.ties.map((i) => data.attributes[step.candidates[i].attribute].name);
	const tieText =
		ties.length > 1
			? ` ${listText(ties)} tie at ${value(split)}; ${attr.name} is listed first.`
			: '';
	return `${head}: ${attr.name} has the highest ${what} (${value(split)}).${tieText} Split on ${attr.name} ${into}.`;
}

/** The closing summary of a build. */
export function describeBuildResult(result: LearnResult, data: Dataset): string {
	const facts = treeFacts(result.tree);
	const errors = errorRate(result.tree, data.attributes, data.training);
	const correct = errors.total - errors.wrong.length;
	return `The tree has ${facts.nodes} ${facts.nodes === 1 ? 'node' : 'nodes'} (${facts.internal} internal, ${facts.leaves} ${facts.leaves === 1 ? 'leaf' : 'leaves'}) and depth ${facts.depth}. It classifies ${correct} of ${errors.total} training examples correctly.`;
}

/** The sentence for a step of applying the tree to the record. */
export function describeWalkStep(
	tree: DecisionTree,
	data: Dataset,
	steps: readonly WalkStep[],
	index: number
): string {
	const s = steps[index];
	if (!s) return '';
	const node = tree.nodes[s.node];
	const target = (id: number) => {
		const n = tree.nodes[id];
		return isLeaf(n) ? 'a leaf' : `${n.attribute}?`;
	};
	switch (s.kind) {
		case 'start':
			return isLeaf(node)
				? `The tree is a single leaf: predict ${data.className} = ${node.label ?? '?'}.`
				: `Start from the root of the tree: ${node.attribute}?`;
		case 'read':
			return `The record’s ${s.attribute} is ${s.value}.`;
		case 'follow': {
			const parentAttr = data.attributes.find((a) => a.name === s.attribute);
			const to = target(s.node);
			return `Follow the ${conditionText(node.condition!, parentAttr)} branch to ${to}${to.endsWith('?') ? '' : '.'}`;
		}
		case 'leaf':
			return `The leaf is ${node.label ?? '?'}: predict ${data.className} = ${node.label ?? '?'}.`;
		case 'no-branch': {
			const attr = data.attributes.find((a) => a.name === s.attribute);
			const options = node.children
				.map((c) => conditionText(tree.nodes[c].condition!, attr))
				.join('; ');
			return node.label !== null
				? `No branch of ${s.attribute}? (${options}) matches ${s.value}: return the majority class at this node, ${node.label}.`
				: `No branch of ${s.attribute}? (${options}) matches ${s.value}, and no training example reaches this node: no prediction.`;
		}
		case 'unknown-attribute':
			return `The data has no attribute “${s.attribute}”: no prediction.`;
	}
}

/** The sentence for a pruning step. */
export function describePruneStep(
	result: PruneResult,
	steps: readonly PruneViewStep[],
	index: number,
	data: Dataset
): string {
	const v = steps[index];
	if (!v) return '';
	const t = result.total;
	const internal = treeFacts(result.original).internal;
	if (v.kind === 'start') {
		if (!t)
			return 'There are no validation examples with a class, so nothing can be measured and nothing is pruned.';
		return `The grown tree has ${internal} internal ${internal === 1 ? 'node' : 'nodes'} and classifies ${v.correct} of ${t} validation examples correctly. Starting at the leaves, each node is replaced with its most popular class.`;
	}
	if (v.kind === 'end') {
		const pruned = v.pruned.length;
		const nodes = result.tree.nodes.length;
		return `Done: ${pruned} ${pruned === 1 ? 'subtree' : 'subtrees'} replaced by ${pruned === 1 ? 'a leaf' : 'leaves'}. The tree has ${nodes} ${nodes === 1 ? 'node' : 'nodes'} and classifies ${v.correct} of ${t} validation examples correctly.`;
	}
	const s = v.step!;
	const node = result.original.nodes[s.node];
	const at = s.node === 0 ? 'the root' : nodeName(result.original, s.node, data.attributes);
	const counts = node.counts
		? ` (training examples: ${countsText(data.classes, node.counts)})`
		: '';
	const verdict = s.kept
		? s.after > s.before
			? 'The accuracy goes up: keep the change.'
			: 'The accuracy is not affected: keep the change.'
		: 'The accuracy goes down: undo the change.';
	const where = s.node === 0 ? 'at the root' : `at ${at}`;
	return `Replace ${node.attribute}? ${where}${counts} with its most popular class, ${s.label ?? '?'}: ${s.after} of ${t} validation examples correct (was ${s.before}). ${verdict}`;
}
