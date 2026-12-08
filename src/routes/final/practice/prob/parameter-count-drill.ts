/**
 * Parameter-count practice (Bayesian Networks, slides 18–19, 23 and 33;
 * Probability Review, slides 15 and 29): the independent numbers each node's
 * CPT needs, the network's total, and the independent entries of the full
 * joint table, for Boolean variables or for variables with given numbers of
 * values.
 *
 * Problems: with Boolean variables the burglar alarm network (slide 23: 10
 * vs. 31) comes first, then the network of the ordering M, J, A, B, E (slide
 * 33: 13), then random networks of 4–7 nodes. With domain sizes, slide 3's
 * network with Weather's four values (Probability Review slide 10) comes
 * first, then random networks of 4–5 nodes with 2–4 values per variable.
 * The counts come from the engine's `domainParameterCounts`: a node with d
 * values and parents of sizes d₁, …, dₖ needs (d − 1) × d₁ × … × dₖ numbers
 * (2ᵏ for Boolean variables, slide 23); the full joint table has
 * ∏ d − 1 independent entries (2ⁿ − 1).
 */
import { seededRandom } from '$lib/theory/games';
import type { Citation } from '$lib/lectures';
import {
	BURGLARY_NET,
	DENTIST_NET,
	MJABE_NET,
	domainParameterCounts,
	formatNetwork,
	parseNetwork,
	type BayesNet,
	type DomainCounts,
	type DomainParameterCount
} from '$lib/theory/probability';
import { superscript } from '$lib/theory/search';
import {
	countText,
	gradeCount,
	verdict,
	type FeedbackLine,
	type NumberGrade,
	type PartStatus
} from './answers';
import { pick, randomNetwork, shuffled, type Random } from './random-network';

export type CountMode = 'boolean' | 'sizes';
export const COUNT_MODES: readonly CountMode[] = ['boolean', 'sizes'];

export type CountSource = 'burglary' | 'mjabe' | 'dentist' | 'generated';

export interface CountDrill {
	seed: number;
	mode: CountMode;
	source: CountSource;
	net: BayesNet;
	/** The network as text (formatNetwork), for the Bayesian networks tool. */
	text: string;
	/** Number of values per variable (every variable is listed). */
	sizes: Record<string, number>;
	/** Named values where the slides give them (Weather), else none. */
	values: Record<string, readonly string[]>;
	counts: DomainCounts;
	/** Where a slide network comes from, or null for a random one. */
	origin: { text: string; cite: Citation } | null;
}

/** Weather's domain on Probability Review slide 10. */
export const WEATHER_VALUES = ['Sunny', 'Cloudy', 'Rainy', 'Snow'] as const;

const parse = (text: string): BayesNet => parseNetwork(text).net!;

/** The network's structure only (the counts need no CPT numbers). */
const structure = (net: BayesNet): BayesNet => ({
	nodes: net.nodes.map((n) => ({ ...n, cpt: null, cptText: null }))
});

function make(
	seed: number,
	mode: CountMode,
	source: CountSource,
	net: BayesNet,
	sizes: Record<string, number>,
	origin: CountDrill['origin'],
	values: Record<string, readonly string[]> = {}
): CountDrill {
	const all = Object.fromEntries(net.nodes.map((n) => [n.name, sizes[n.name] ?? 2]));
	return {
		seed,
		mode,
		source,
		net,
		text: formatNetwork(net),
		sizes: all,
		values,
		counts: domainParameterCounts(net, all),
		origin
	};
}

/** Random sizes 2–4 with at least one variable that is not Boolean. */
function randomSizes(rand: Random, net: BayesNet): Record<string, number> {
	const names = net.nodes.map((n) => n.name);
	const sizes: Record<string, number> = {};
	for (const n of names) sizes[n] = pick(rand, [2, 2, 3, 3, 4]);
	if (names.every((n) => sizes[n] === 2)) sizes[pick(rand, names)] = pick(rand, [3, 4]);
	if (names.every((n) => sizes[n] !== 2)) sizes[shuffled(rand, names)[0]] = 2;
	return sizes;
}

/** A drill for the seed and mode: the same seed and mode always give the same problem. */
export function countDrill(seed: number, mode: CountMode): CountDrill {
	if (mode === 'boolean') {
		if (seed === 1)
			return make(
				seed,
				mode,
				'burglary',
				structure(parse(BURGLARY_NET)),
				{},
				{
					text: 'The burglar alarm network',
					cite: { deck: 'bayes-nets', slide: 23 }
				}
			);
		if (seed === 2)
			return make(
				seed,
				mode,
				'mjabe',
				parse(MJABE_NET),
				{},
				{
					text: 'The network built with the ordering M, J, A, B, E',
					cite: { deck: 'bayes-nets', slide: 33 }
				}
			);
		const rand = seededRandom(seed * 6151 + 3);
		const net = randomNetwork(rand, {
			minNodes: 4,
			maxNodes: 7,
			minExtra: 1,
			maxExtra: 3,
			maxParents: 3
		});
		return make(seed, mode, 'generated', net, {}, null);
	}
	if (seed === 1)
		return make(
			seed,
			mode,
			'dentist',
			parse(DENTIST_NET),
			{ Weather: WEATHER_VALUES.length },
			{
				text: 'The network of slide 3, with Weather’s four values',
				cite: { deck: 'bayes-nets', slide: 3 }
			},
			{ Weather: WEATHER_VALUES }
		);
	const rand = seededRandom(seed * 7193 + 5);
	const net = randomNetwork(rand, {
		minNodes: 4,
		maxNodes: 5,
		minExtra: 0,
		maxExtra: 2,
		maxParents: 2
	});
	return make(seed, mode, 'generated', net, randomSizes(rand, net), null);
}

// ---------------------------------------------------------------------------
// The worked counts
// ---------------------------------------------------------------------------

/** How a node's count is worked out: "2² = 4" or "(3 − 1) × 2 × 4 = 16". */
export function nodeWork(
	drill: Pick<CountDrill, 'mode' | 'sizes'>,
	n: DomainParameterCount
): string {
	const k = n.parents.length;
	if (drill.mode === 'boolean') return k ? `2${superscript(k)} = ${n.numbers}` : '1';
	const rows = n.parents.map((p) => drill.sizes[p]);
	const per = n.size - 1;
	if (!k) return `${n.size} − 1 = ${per}`;
	return `(${n.size} − 1) × ${rows.join(' × ')} = ${n.numbers}`;
}

/** The rows and numbers per row in words: "4 rows, 1 number each". */
export function nodeRows(n: DomainParameterCount): string {
	const per = n.size - 1;
	return `${countText(n.rows)} row${n.rows === 1 ? '' : 's'}, ${per} number${per === 1 ? '' : 's'} each`;
}

/** "1 + 1 + 4 + 2 + 2 = 10" */
export function totalWork(counts: DomainCounts): string {
	return `${counts.nodes.map((n) => n.numbers).join(' + ')} = ${countText(counts.total)}`;
}

/** "2⁵ − 1 = 31", or "4 × 2 × 2 × 2 − 1 = 31" when the sizes differ. */
export function jointWork(drill: Pick<CountDrill, 'sizes' | 'counts' | 'net'>): string {
	const sizes = drill.net.nodes.map((n) => drill.sizes[n.name]);
	const same = sizes.every((d) => d === sizes[0]);
	const product = same ? `${sizes[0]}${superscript(sizes.length)}` : sizes.join(' × ');
	return `${product} − 1 = ${countText(drill.counts.fullJoint)}`;
}

// ---------------------------------------------------------------------------
// Grading
// ---------------------------------------------------------------------------

export interface CountAnswer {
	/** Per node, in the network's node order. */
	nodes: readonly string[];
	total: string;
	joint: string;
}

export interface NodesGrade {
	status: PartStatus;
	/** Nodes whose count is wrong, not a whole number, or blank while others are answered. */
	wrong: number[];
	unreadable: number[];
	/** Wrong counts that equal every entry of the rows (d numbers per row instead of d − 1). */
	allEntries: number[];
}

export interface CountGrade {
	nodes: NodesGrade;
	total: NumberGrade;
	joint: NumberGrade;
}

export function gradeCounts(drill: CountDrill, answer: CountAnswer): CountGrade {
	const grades = drill.counts.nodes.map((n, i) => gradeCount(answer.nodes[i] ?? '', n.numbers));
	const blank = grades.every((g) => g.status === 'blank');
	const wrong = grades.flatMap((g, i) => (g.status === 'right' ? [] : [i]));
	return {
		nodes: {
			status: blank ? 'blank' : wrong.length ? 'wrong' : 'right',
			wrong: blank ? [] : wrong,
			unreadable: grades.flatMap((g, i) => (g.unreadable ? [i] : [])),
			allEntries: grades.flatMap((g, i) => {
				const n = drill.counts.nodes[i];
				return g.status === 'wrong' && g.value === n.size * n.rows ? [i] : [];
			})
		},
		total: gradeCount(answer.total, drill.counts.total),
		joint: gradeCount(answer.joint, drill.counts.fullJoint)
	};
}

const ROW_HINT =
	'A CPT row is a distribution over the node’s values, so its last entry is 1 minus the others.';
const NOT_COUNT = 'not a whole number.';

export function countFeedback(drill: CountDrill, grade: CountGrade): FeedbackLine[] {
	const g = grade.nodes;
	const n = drill.counts.nodes.length;
	let nodesText = `Numbers per node: ${verdict(g.status)}`;
	if (g.status === 'wrong') {
		nodesText = `Numbers per node: ${g.wrong.length} of ${n} wrong or not answered (outlined in red).`;
		if (g.unreadable.length) nodesText += ` Write whole numbers.`;
		else if (g.allEntries.length) nodesText += ` ${ROW_HINT}`;
	}
	const totalText = (() => {
		const t = grade.total;
		if (t.status !== 'wrong') return `Network total: ${verdict(t.status)}`;
		if (t.unreadable) return `Network total: ${NOT_COUNT}`;
		const allEntries = drill.counts.nodes.reduce((s, x) => s + x.size * x.rows, 0);
		return `Network total: wrong.${t.value === allEntries ? ` ${ROW_HINT}` : ''}`;
	})();
	const jointText = (() => {
		const j = grade.joint;
		if (j.status !== 'wrong') return `Full joint distribution: ${verdict(j.status)}`;
		if (j.unreadable) return `Full joint distribution: ${NOT_COUNT}`;
		return `Full joint distribution: wrong.${
			j.value === drill.counts.entries
				? ' That is the number of entries; they sum to 1, so one fewer are independent.'
				: ''
		}`;
	})();
	return [
		{ status: g.status, text: nodesText },
		{ status: grade.total.status, text: totalText },
		{ status: grade.joint.status, text: jointText }
	];
}
