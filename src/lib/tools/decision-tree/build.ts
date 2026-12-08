/**
 * The Build view: learning a tree from the tool's settings and hand-picked
 * splits, naming nodes, and the rows of the gain table at a node.
 *
 * Hand-picked splits are stored by node path and split:
 * - node path key: the conditions from the root, "Outlook=Sunny / Humidity=High"
 *   ('' for the root);
 * - split key: the attribute name ("Outlook"), a threshold ("Annual Income <= 77.5"),
 *   a group ("Marital Status in Single, Divorced"), or "leaf".
 * A key that no longer matches a candidate (the data changed) is ignored.
 */
import {
	type Attribute,
	type BuildStep,
	type Candidate,
	type Condition,
	type Criterion,
	type Dataset,
	type DecisionTree,
	type ImpurityMeasure,
	type LearnOptions,
	type LearnResult,
	type NominalSplit,
	type Split,
	type ThresholdMode,
	type TreeAlgorithm,
	classChange,
	conditionText,
	learnTree,
	numberText,
	score
} from '$lib/theory/trees';

export interface BuildSettings {
	algorithm: TreeAlgorithm;
	measure: ImpurityMeasure;
	criterion: Criterion;
	nominal: NominalSplit;
	thresholds: ThresholdMode;
	maxDepth: number | null;
	minSplit: number;
	minLeaf: number;
	minGain: number;
}

/** The learner's options for the settings (without hand-picked splits). */
export function learnOptions(s: BuildSettings): LearnOptions {
	return {
		algorithm: s.algorithm,
		measure: s.measure,
		criterion: s.criterion,
		nominal: s.nominal,
		thresholds: s.thresholds,
		maxDepth: s.maxDepth ?? Infinity,
		minSplit: s.minSplit,
		minLeaf: s.minLeaf,
		minGain: s.minGain
	};
}

type PathStep = { attribute: string; condition: Condition };

/** "Outlook=Sunny / Humidity=High"; '' for the root. */
export function pathKey(path: readonly PathStep[], attributes: readonly Attribute[]): string {
	return path
		.map((p) => {
			const a = attributes.find((x) => x.name === p.attribute);
			return `${p.attribute}=${conditionText(p.condition, a)}`;
		})
		.join(' / ');
}

/** The conditions from the root to a node. */
export function nodePath(tree: DecisionTree, id: number): PathStep[] {
	const path: PathStep[] = [];
	let n = tree.nodes[id];
	while (n.parent !== null) {
		const parent = tree.nodes[n.parent];
		path.unshift({ attribute: parent.attribute ?? '?', condition: n.condition! });
		n = parent;
	}
	return path;
}

/** "Outlook = Sunny, Humidity = High", "Annual Income <= 97.5K"; "the root" for the root. */
export function nodeName(tree: DecisionTree, id: number, attributes: readonly Attribute[]): string {
	const path = nodePath(tree, id);
	if (!path.length) return 'the root';
	return path
		.map((p) => {
			const a = attributes.find((x) => x.name === p.attribute);
			const c = p.condition;
			if (c.op !== 'in') return `${p.attribute} ${conditionText(c, a)}`;
			return c.values.length === 1
				? `${p.attribute} = ${c.values[0]}`
				: `${p.attribute} in {${c.values.join(', ')}}`;
		})
		.join(', ');
}

/** The key of a split, for storing a hand-picked choice. */
export function splitKey(split: Split, attributes: readonly Attribute[]): string {
	const name = attributes[split.attribute].name;
	if (split.kind === 'threshold') return `${name} <= ${numberText(split.threshold!, 6)}`;
	if (split.kind === 'group') return `${name} in ${split.left!.join(', ')}`;
	return name;
}

/** The candidate split a key names, 'leaf', or null when it names none. */
export function resolveSplit(
	key: string,
	candidates: readonly Candidate[],
	attributes: readonly Attribute[]
): Split | 'leaf' | null {
	if (key === 'leaf') return 'leaf';
	for (const c of candidates) {
		const all = [c.best, c.rejected, ...(c.positions ?? []), ...(c.groupings ?? [])].filter(
			(s): s is Split => !!s
		);
		const hit = all.find((s) => splitKey(s, attributes) === key);
		if (hit) return hit;
	}
	return null;
}

/** Learns the tree with the settings and the hand-picked splits. */
export function runBuild(
	data: Dataset,
	settings: BuildSettings,
	choices: Readonly<Record<string, string>> = {}
): LearnResult {
	const options = learnOptions(settings);
	const keys = Object.keys(choices);
	if (keys.length) {
		options.choose = (ctx) => {
			const key = choices[pathKey(ctx.path, data.attributes)];
			return key === undefined ? null : resolveSplit(key, ctx.candidates, data.attributes);
		};
	}
	return learnTree(data, options);
}

/** The node path key of a node of a learned tree. */
export function choicePath(
	result: LearnResult,
	id: number,
	attributes: readonly Attribute[]
): string {
	return pathKey(nodePath(result.tree, id), attributes);
}

/** Choices with the one at `path` set (or removed when `key` is null), dropping choices below it. */
export function withChoice(
	choices: Readonly<Record<string, string>>,
	path: string,
	key: string | null
): Record<string, string> {
	const next: Record<string, string> = {};
	for (const [k, v] of Object.entries(choices)) {
		const below = path === '' ? k !== '' : k.startsWith(`${path} / `);
		if (k !== path && !below) next[k] = v;
	}
	if (key !== null) next[path] = key;
	return next;
}

export interface GainPart {
	label: string;
	counts: number[];
	size: number;
	impurity: number;
}

export interface GainRow {
	attribute: number;
	name: string;
	kind: 'categorical' | 'numeric';
	/** The split shown: the attribute's best (or, when none is allowed, the best rejected). */
	split: Split | null;
	/** Why the attribute cannot split here, in words. */
	note: string | null;
	parts: GainPart[];
	score: number | null;
	/** The best candidate, tied with it, or the split made at the node. */
	best: boolean;
	tie: boolean;
	chosen: boolean;
	/** Key for choosing this split by hand (null when it cannot split). */
	key: string | null;
}

/** The gain table of a step, one row per attribute evaluated, in tie order. */
export function gainRows(step: BuildStep, data: Dataset, criterion: Criterion): GainRow[] {
	return step.candidates.map((c, i) => {
		const attr = data.attributes[c.attribute];
		const split = c.best ?? c.rejected ?? null;
		const note =
			c.reason === 'one-value'
				? attr.kind === 'numeric'
					? 'one value only: no split position'
					: 'one value only: no split'
				: c.reason === 'min-leaf'
					? 'every split leaves a branch below the minimum'
					: null;
		return {
			attribute: c.attribute,
			name: attr.name,
			kind: attr.kind,
			split,
			note,
			parts: (split?.parts ?? []).map((p) => ({
				label: conditionText(p.condition, attr),
				counts: p.counts,
				size: p.size,
				impurity: p.impurity
			})),
			score: c.best ? score(c.best, criterion) : null,
			best: step.best === i,
			tie: step.ties.includes(i) && step.ties.length > 1,
			chosen: step.kind === 'split' && step.split?.attribute === c.attribute,
			key: c.best ? splitKeyOf(c.best, data) : null
		};
	});
}

const splitKeyOf = (s: Split, data: Dataset) => splitKey(s, data.attributes);

export interface ThresholdColumn {
	/** The split position, or null for the outer columns (below all, above all). */
	position: number | null;
	/** Class counts at or below, and above, the position. */
	below: number[];
	above: number[];
	weighted: number;
	gain: number;
	/** A class changes between the neighbouring values (slide 41). */
	change: boolean;
	best: boolean;
	split: Split | null;
}

export interface ThresholdTable {
	values: { value: number; counts: number[] }[];
	columns: ThresholdColumn[];
}

/**
 * The sorted-values table of a numeric attribute at a node (slide 41): the
 * sorted values with their classes, then every split position with the
 * class counts on each side and the weighted impurity, plus the two outer
 * positions below and above every value (the parent's impurity).
 */
export function thresholdTable(c: Candidate, parentImpurity: number): ThresholdTable | null {
	if (!c.sorted || !c.positions) return null;
	const total = c.sorted.reduce(
		(acc, s) => acc.map((x, k) => x + s.counts[k]),
		c.sorted[0]?.counts.map(() => 0) ?? []
	);
	const zero = total.map(() => 0);
	const outer = (below: boolean): ThresholdColumn => ({
		position: null,
		below: below ? zero : total,
		above: below ? total : zero,
		weighted: parentImpurity,
		gain: 0,
		change: false,
		best: false,
		split: null
	});
	const columns = c.positions.map((p, i) => ({
		position: p.threshold!,
		below: p.parts[0].counts,
		above: p.parts[1].counts,
		weighted: p.weighted,
		gain: p.gain,
		change: classChange(c.sorted![i], c.sorted![i + 1]),
		best: p === c.best,
		split: p
	}));
	return {
		values: c.sorted.map((s) => ({ value: s.value, counts: s.counts })),
		columns: [outer(true), ...columns, outer(false)]
	};
}

/** The examples (training rows) at a step, in row order, with how often each appears. */
export function rowsAt(step: BuildStep): { row: number; times: number }[] {
	const times = new Map<number, number>();
	for (const r of step.rows) times.set(r, (times.get(r) ?? 0) + 1);
	return [...times.entries()].sort((a, b) => a[0] - b[0]).map(([row, n]) => ({ row, times: n }));
}
