/**
 * The probability tree of a Bayes' rule problem, laid out in pixels: the
 * hypothesis splits the cases first (P(h), P(¬h)), then the evidence
 * (P(e | h), …); each leaf holds a joint probability, or a count out of the
 * population. The leaves with the evidence add up to P(e); the one with the
 * hypothesis is the posterior's numerator.
 */
import { formatCount } from '$lib/theory/probability';
import { fmt, type BayesAnalysis } from './view';
import type { TreeView } from './state';

export type TreeNodeId = 'root' | 'h' | 'nh' | 'he' | 'hne' | 'nhe' | 'nhne';

export interface TreeBox {
	id: TreeNodeId;
	/** Left edge, vertical center and width of the box. */
	x: number;
	y: number;
	w: number;
	label: string;
	value: string;
	/** A leaf with the evidence (the leaves with it sum to P(e)). */
	evidence: boolean;
	/** The h ∧ e leaf: the posterior's numerator. */
	numerator: boolean;
}

export interface TreeEdge {
	from: TreeNodeId;
	to: TreeNodeId;
	label: string;
	/** An elbow: right from the parent, along to the child's row, then right into the child. */
	path: string;
	/** The label's center, above the last horizontal run. */
	lx: number;
	ly: number;
}

export interface TreeScene {
	width: number;
	height: number;
	boxes: TreeBox[];
	edges: TreeEdge[];
}

/** Approximate width of a character at the tree's 13 px font. */
export const CHAR = 7.4;
export const BOX_H = 26;
const PAD = 10;
const GAP = 10;
/** Horizontal run before an edge bends. */
const ELBOW = 14;

const boxWidth = (label: string, value: string) =>
	Math.ceil((label.length + (value ? value.length + 2 : 0)) * CHAR + 2 * PAD);

export function treeScene(a: BayesAnalysis, view: TreeView, cases: string): TreeScene | null {
	const r = a.result;
	const f = a.frequencies;
	if (!r || !f) return null;
	const s = a.sym;
	const counts = view === 'counts';
	const c = (x: number) => formatCount(x);
	const box = (
		id: TreeNodeId,
		y: number,
		label: string,
		value: string,
		evidence = false,
		numerator = false
	): TreeBox => ({ id, x: 0, y, w: boxWidth(label, value), label, value, evidence, numerator });
	const root = box('root', 125, counts ? cases : 'all', counts ? c(f.population) : '1');
	const mids = [
		box('h', 62, s.h, counts ? c(f.withH) : fmt(r.prior)),
		box('nh', 188, s.nh, counts ? c(f.withoutH) : fmt(r.notPrior))
	];
	const leaves = [
		box('he', 26, `${s.h}, ${s.e}`, counts ? c(f.hAndE) : fmt(r.joint), true, true),
		box('hne', 96, `${s.h}, ${s.ne}`, counts ? c(f.hAndNotE) : fmt(r.prior - r.joint)),
		box('nhe', 154, `${s.nh}, ${s.e}`, counts ? c(f.notHAndE) : fmt(r.jointNot), true),
		box('nhne', 224, `${s.nh}, ${s.ne}`, counts ? c(f.notHAndNotE) : fmt(r.notPrior - r.jointNot))
	];
	const pr = (label: string, p: number) => (counts ? `× ${fmt(p)}` : `${label} = ${fmt(p)}`);
	const firstLabels = [pr(s.prior, r.prior), pr(s.notPrior, r.notPrior)];
	const secondLabels = [
		pr(s.likelihood, r.likelihood),
		pr(`P(${s.ne} | ${s.h})`, r.miss),
		pr(s.falseAlarm, r.falseAlarm),
		pr(`P(${s.ne} | ${s.nh})`, r.correctRejection)
	];
	const span = (labels: string[]) =>
		ELBOW + Math.max(...labels.map((l) => l.length)) * CHAR * 0.92 + 2 * GAP;
	root.x = 2;
	const midX = root.x + root.w + Math.max(60, span(firstLabels));
	const midW = Math.max(...mids.map((m) => m.w));
	for (const m of mids) {
		m.x = midX;
		m.w = midW;
	}
	const leafX = midX + midW + Math.max(60, span(secondLabels));
	const leafW = Math.max(...leaves.map((l) => l.w));
	for (const l of leaves) {
		l.x = leafX;
		l.w = leafW;
	}
	const all = [root, ...mids, ...leaves];
	const at = (id: TreeNodeId) => all.find((b) => b.id === id)!;
	const edge = (from: TreeNodeId, to: TreeNodeId, label: string): TreeEdge => {
		const a1 = at(from);
		const b1 = at(to);
		const x1 = a1.x + a1.w;
		const bend = x1 + ELBOW;
		return {
			from,
			to,
			label,
			path: `M${x1} ${a1.y}H${bend}V${b1.y}H${b1.x}`,
			lx: (bend + b1.x) / 2,
			ly: b1.y - 6
		};
	};
	const edges = [
		edge('root', 'h', firstLabels[0]),
		edge('root', 'nh', firstLabels[1]),
		edge('h', 'he', secondLabels[0]),
		edge('h', 'hne', secondLabels[1]),
		edge('nh', 'nhe', secondLabels[2]),
		edge('nh', 'nhne', secondLabels[3])
	];
	return { width: Math.ceil(leafX + leafW + 2), height: 250, boxes: all, edges };
}
