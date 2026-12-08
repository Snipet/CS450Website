/**
 * One sentence per step of the random forest build trace (announced by the
 * step controls), in the slides' words.
 */
import {
	type Dataset,
	type Forest,
	LEAF_REASON_TEXT,
	countsText,
	formatMeasure,
	numberText
} from '$lib/theory/trees';
import { type TraceStep, recordName } from './view';

const list = (items: readonly string[]) =>
	items.length <= 1
		? items.join('')
		: items.length === 2
			? `${items[0]} and ${items[1]}`
			: `${items.slice(0, -1).join(', ')}, and ${items[items.length - 1]}`;

/** The sentence for a build step. */
export function describeForestStep(
	forest: Forest,
	data: Dataset,
	step: TraceStep | undefined
): string {
	if (!step) return 'No trees.';
	const t = forest.trees[step.tree];
	const T = forest.trees.length;
	const n = data.training.length;
	if (step.kind === 'sample') {
		if (!forest.bootstrap)
			return `Tree ${t.index + 1} of ${T}: all ${n} records, without a bootstrap sample.`;
		const distinct = n - t.outOfBag.length;
		const oob = t.outOfBag.length
			? `out of bag: ${list(t.outOfBag.map((i) => recordName(data, i)))}`
			: 'none out of bag';
		return `Tree ${t.index + 1} of ${T}: draw a bootstrap sample of ${n} records with replacement: ${distinct} distinct records; ${oob}.`;
	}
	const s = t.result.steps[step.node];
	const records = s.rows.length === 1 ? '1 record' : `${s.rows.length} records`;
	const where = `Tree ${t.index + 1}, node ${s.node + 1} (${records}: ${countsText(data.classes, s.counts)})`;
	if (s.kind === 'leaf') {
		const label = t.result.tree.nodes[s.node].label ?? '?';
		const why = s.reason ? LEAF_REASON_TEXT[s.reason] : 'a leaf';
		const drawn = s.considered.length
			? `${drawnText(forest, data, s.considered, s.available.length)} `
			: '';
		return `${where}: ${drawn}${why}: a leaf ${label}.`;
	}
	const split = s.split!;
	const name = data.attributes[split.attribute].name;
	const at =
		split.kind === 'threshold'
			? ` at ${numberText(split.threshold!)}${data.attributes[split.attribute].unit}`
			: '';
	const gain = formatMeasure(split.gain);
	const drawn = drawnText(forest, data, s.considered, s.available.length);
	const choice =
		forest.topK && forest.topK > 1
			? `choose one of the top ${forest.topK} splits at random: ${name}${at} (gain ${gain})`
			: `best: ${name}${at} (gain ${gain}); split on it`;
	return `${where}: ${drawn} ${choice}.`;
}

function drawnText(
	forest: Forest,
	data: Dataset,
	considered: readonly number[],
	available: number
): string {
	const names = considered.map((a) => data.attributes[a].name);
	if (forest.m >= forest.d || considered.length >= available)
		return `every feature is considered (${list(names)});`;
	if (considered.length > forest.m)
		return `draw m = ${forest.m} of ${available} features; none of them could split the records, so more were drawn: ${list(names)};`;
	return `draw m = ${forest.m} of ${available} features: ${list(names)};`;
}
