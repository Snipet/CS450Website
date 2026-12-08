/**
 * Bayesian networks over Boolean variables (Bayesian Networks deck): a
 * directed acyclic graph whose nodes carry conditional probability tables
 * P(X | Parents(X)) (slides 3, 18–19), and the network text format.
 *
 * A CPT lists P(X = true | parent values) for each row of parent values, in
 * the slide 19 order: the first parent varies slowest and true comes before
 * false (B E = T T, T F, F T, F F). A node with k parents has 2ᵏ rows.
 */
import type { HighlightToken } from '$lib/components/ui/types';
import type { Diagnostic } from '../diagnostics';
import { parseProbability } from './numbers';

export interface NetNode {
	/** The variable's name, as drawn ("Burglary", "battery age"). */
	name: string;
	/** Short name used in formulas ("B": P(B), b, ¬b), or null. */
	short: string | null;
	/** Parents in the order their CPT columns are listed. */
	parents: string[];
	/** P(X = true | parent row), 2ᵏ numbers; null for a structure-only node. */
	cpt: number[] | null;
	/** Each CPT entry as typed (".90" as on slide 19), when the node was parsed from text. */
	cptText?: string[] | null;
	/** Drawing position (any units), or null. */
	at: { x: number; y: number } | null;
}

export interface BayesNet {
	/** Nodes in order of first appearance in the text. */
	nodes: NetNode[];
}

/** A value for some of the network's variables. */
export type NetAssignment = Readonly<Record<string, boolean>>;

export const MAX_NET_NODES = 20;
export const MAX_PARENTS = 6;
export const MAX_SHORT = 8;
export const MAX_NODE_NAME = 32;
export const MAX_NETWORK_TEXT = 8_000;

// ---------------------------------------------------------------------------
// Structure
// ---------------------------------------------------------------------------

export function nodeOf(net: BayesNet, name: string): NetNode | undefined {
	return net.nodes.find((n) => n.name === name);
}

export const nodeNames = (net: BayesNet): string[] => net.nodes.map((n) => n.name);

/** Children of `name`, in node order. */
export function childrenOf(net: BayesNet, name: string): string[] {
	return net.nodes.filter((n) => n.parents.includes(name)).map((n) => n.name);
}

function closure(start: string, next: (name: string) => readonly string[]): Set<string> {
	const out = new Set<string>();
	const stack = [...next(start)];
	while (stack.length) {
		const n = stack.pop()!;
		if (out.has(n)) continue;
		out.add(n);
		stack.push(...next(n));
	}
	return out;
}

/** Every node reachable from `name` along arcs (children, their children, …). */
export const descendantsOf = (net: BayesNet, name: string): Set<string> =>
	closure(name, (n) => childrenOf(net, n));

/** Every node with a directed path to `name`. */
export const ancestorsOf = (net: BayesNet, name: string): Set<string> =>
	closure(name, (n) => nodeOf(net, n)?.parents ?? []);

/** Nodes other than `name` and its descendants (its parents included), in node order. */
export function nonDescendantsOf(net: BayesNet, name: string): string[] {
	const d = descendantsOf(net, name);
	return net.nodes.map((n) => n.name).filter((n) => n !== name && !d.has(n));
}

/**
 * A topological order (parents before children, slide 17); among the nodes
 * ready at a time, the one listed first comes first.
 */
export function topologicalOrder(net: BayesNet): string[] {
	const placed = new Set<string>();
	const out: string[] = [];
	while (out.length < net.nodes.length) {
		const next = net.nodes.find(
			(n) => !placed.has(n.name) && n.parents.every((p) => placed.has(p))
		);
		if (!next) break; // a cycle: parseNetwork never returns one
		placed.add(next.name);
		out.push(next.name);
	}
	return out;
}

/** Whether every node has a CPT. */
export const isQuantified = (net: BayesNet): boolean => net.nodes.every((n) => n.cpt !== null);

/** The CPT row of the parent values (first parent slowest, true before false). */
export function cptRow(parentValues: readonly boolean[]): number {
	let r = 0;
	for (const v of parentValues) r = r * 2 + (v ? 0 : 1);
	return r;
}

/** The parent values of CPT row `row` for k parents. */
export function rowParentValues(row: number, k: number): boolean[] {
	const out: boolean[] = [];
	for (let i = k - 1; i >= 0; i--) out.push(((row >> i) & 1) === 0);
	return out;
}

/** P(X = value | parent values) from the node's CPT (NaN without one). */
export function nodeProbability(
	node: NetNode,
	value: boolean,
	parentValues: readonly boolean[]
): number {
	if (!node.cpt) return NaN;
	const p = node.cpt[cptRow(parentValues)];
	return value ? p : 1 - p;
}

export interface ParameterCount {
	name: string;
	parents: string[];
	/** 2ᵏ: one number P(X = true | parent values) per row. */
	numbers: number;
}

/**
 * Numbers the network needs (slide 23): 2ᵏ per node with k parents, against
 * 2ⁿ − 1 for the full joint distribution of n Boolean variables.
 */
export function parameterCounts(net: BayesNet): {
	nodes: ParameterCount[];
	total: number;
	fullJoint: number;
} {
	const nodes = net.nodes.map((n) => ({
		name: n.name,
		parents: [...n.parents],
		numbers: 2 ** n.parents.length
	}));
	return {
		nodes,
		total: nodes.reduce((s, n) => s + n.numbers, 0),
		fullJoint: 2 ** net.nodes.length - 1
	};
}

// ---------------------------------------------------------------------------
// Notation
// ---------------------------------------------------------------------------

/** "B" for Burglary (short name), else the name. */
export const variableText = (node: NetNode): string => node.short ?? node.name;

/** A value in the slides' notation: b for Burglary = true, ¬b for false (slide 20). */
export function valueText(node: NetNode, value: boolean): string {
	const v = (node.short ?? node.name).toLowerCase();
	return value ? v : `¬${v}`;
}

/** "P(A | B, E)": a CPT's heading. */
export function cptHeading(net: BayesNet, node: NetNode): string {
	const parents = node.parents.map((p) => variableText(nodeOf(net, p)!));
	return parents.length
		? `P(${variableText(node)} | ${parents.join(', ')})`
		: `P(${variableText(node)})`;
}

// ---------------------------------------------------------------------------
// Text format
// ---------------------------------------------------------------------------

/*
 * One node per line (# starts a comment):
 *
 *   Burglary (B): .001                         a root node, short name B, P(B = true)
 *   Alarm (A) | Burglary, Earthquake: .95 .94 .29 .001
 *   JohnCalls (J) | Alarm: .90 .05
 *   "battery flat" | "battery dead", "no charging"   structure only (no numbers)
 *   at: Burglary 0 0                           a drawing position (optional)
 *
 * A name mentioned only as a parent is a node without parents or CPT.
 */

type TokKind = 'word' | 'string' | 'punct';
interface Tok {
	kind: TokKind;
	text: string;
	start: number;
	end: number;
}

const WORD_CHAR = /[\p{L}\p{N}_'’.\-+/%]/u;

function lexNetLine(
	text: string,
	start: number,
	end: number
): { toks: Tok[]; comment: Tok | null; error: Tok | null } {
	const toks: Tok[] = [];
	let i = start;
	while (i < end) {
		const c = text[i];
		if (c === '#')
			return {
				toks,
				comment: { kind: 'punct', text: text.slice(i, end), start: i, end },
				error: null
			};
		if (/\s/.test(c)) {
			i++;
			continue;
		}
		if ('()|:,'.includes(c)) {
			toks.push({ kind: 'punct', text: c, start: i, end: i + 1 });
			i++;
			continue;
		}
		if (c === '"') {
			let j = i + 1;
			while (j < end && text[j] !== '"') j++;
			if (j >= end)
				return {
					toks,
					comment: null,
					error: { kind: 'string', text: text.slice(i, end), start: i, end }
				};
			toks.push({ kind: 'string', text: text.slice(i + 1, j), start: i, end: j + 1 });
			i = j + 1;
			continue;
		}
		if (WORD_CHAR.test(c)) {
			let j = i;
			while (j < end && WORD_CHAR.test(text[j])) j++;
			toks.push({ kind: 'word', text: text.slice(i, j), start: i, end: j });
			i = j;
			continue;
		}
		return { toks, comment: null, error: { kind: 'punct', text: c, start: i, end: i + 1 } };
	}
	return { toks, comment: null, error: null };
}

function eachLine(text: string, fn: (start: number, end: number) => void) {
	let start = 0;
	while (start <= text.length) {
		let end = text.indexOf('\n', start);
		if (end < 0) end = text.length;
		fn(start, end > start && text[end - 1] === '\r' ? end - 1 : end);
		start = end + 1;
	}
}

const NAME_RE = /^[\p{L}\p{N}_'’-]+$/u;
const isNameTok = (t: Tok | undefined) =>
	!!t &&
	((t.kind === 'word' && NAME_RE.test(t.text)) || (t.kind === 'string' && t.text.trim() !== ''));

interface Decl {
	name: string;
	nameTok: Tok;
	short: string | null;
	parents: Tok[];
	cpt: number[] | null;
	cptText: string[] | null;
}

export interface ParsedNetwork {
	net: BayesNet | null;
	diagnostics: Diagnostic[];
}

/** Parses network text. `net` is null when there is an error. */
export function parseNetwork(text: string): ParsedNetwork {
	const diagnostics: Diagnostic[] = [];
	const err = (message: string, t?: { start: number; end: number }) =>
		diagnostics.push({
			severity: 'error',
			message,
			span: t ? { start: t.start, end: t.end, source: null } : undefined
		});
	const warn = (
		message: string,
		t?: { start: number; end: number },
		severity: 'warning' | 'info' = 'warning'
	) =>
		diagnostics.push({
			severity,
			message,
			span: t ? { start: t.start, end: t.end, source: null } : undefined
		});
	if (text.length > MAX_NETWORK_TEXT) {
		err(
			`The network text is too long (at most ${MAX_NETWORK_TEXT.toLocaleString('en-US')} characters).`
		);
		return { net: null, diagnostics };
	}
	const decls: Decl[] = [];
	const order: string[] = [];
	const firstMention = new Map<string, Tok>();
	const positions = new Map<string, { x: number; y: number; tok: Tok }>();
	const mention = (name: string, t: Tok) => {
		if (!firstMention.has(name)) {
			firstMention.set(name, t);
			order.push(name);
		}
	};
	eachLine(text, (start, end) => {
		const { toks, error } = lexNetLine(text, start, end);
		if (error) {
			err(
				error.kind === 'string' ? 'Unclosed quote.' : `Unexpected character “${error.text}”.`,
				error
			);
			return;
		}
		if (!toks.length) return;
		const lineSpan = { start: toks[0].start, end: toks[toks.length - 1].end };
		// at: Name x y
		if (
			toks[0].kind === 'word' &&
			toks[0].text.toLowerCase() === 'at' &&
			toks[1]?.text === ':' &&
			toks[1].kind === 'punct'
		) {
			const nameTok = toks[2];
			if (!isNameTok(nameTok)) {
				err('Write “at: Name x y”.', lineSpan);
				return;
			}
			const nums = toks.slice(3).filter((t) => !(t.kind === 'punct' && t.text === ','));
			const xy = nums.map((t) =>
				t.kind === 'word' && /^-?(\d+(\.\d*)?|\.\d+)$/.test(t.text) ? Number(t.text) : NaN
			);
			if (nums.length !== 2 || xy.some((v) => !Number.isFinite(v) || Math.abs(v) > 1e4)) {
				err('Write “at: Name x y” with two numbers.', lineSpan);
				return;
			}
			if (positions.has(nameTok!.text))
				warn(
					`A later position for ${nameTok!.text} replaces this one.`,
					positions.get(nameTok!.text)!.tok
				);
			positions.set(nameTok!.text, { x: xy[0], y: xy[1], tok: nameTok! });
			return;
		}
		let i = 0;
		const nameTok = toks[i++];
		if (!isNameTok(nameTok)) {
			err('A line starts with a node name (quote names with spaces: "battery age").', nameTok);
			return;
		}
		if (nameTok.text.length > MAX_NODE_NAME) {
			err(`Node names have at most ${MAX_NODE_NAME} characters.`, nameTok);
			return;
		}
		let short: string | null = null;
		if (toks[i]?.text === '(' && toks[i].kind === 'punct') {
			const s = toks[i + 1];
			const close = toks[i + 2];
			if (!s || s.kind !== 'word' || !NAME_RE.test(s.text) || close?.text !== ')') {
				err('Write the short name in parentheses after the node name: Burglary (B).', toks[i]);
				return;
			}
			if (s.text.length > MAX_SHORT) {
				err(`Short names have at most ${MAX_SHORT} characters.`, s);
				return;
			}
			short = s.text;
			i += 3;
		}
		const parents: Tok[] = [];
		if (toks[i]?.text === '|' && toks[i].kind === 'punct') {
			const bar = toks[i++];
			while (i < toks.length && !(toks[i].kind === 'punct' && toks[i].text === ':')) {
				const t = toks[i++];
				if (t.kind === 'punct' && t.text === ',') continue;
				if (!isNameTok(t)) {
					err(`“${t.text}” is not a node name.`, t);
					return;
				}
				parents.push(t);
			}
			if (!parents.length) {
				err('List the parents after “|”.', bar);
				return;
			}
		}
		let cpt: number[] | null = null;
		let cptText: string[] | null = null;
		if (toks[i]?.text === ':' && toks[i].kind === 'punct') {
			const colon = toks[i++];
			const nums = toks.slice(i).filter((t) => !(t.kind === 'punct' && t.text === ','));
			i = toks.length;
			const values: number[] = [];
			let bad = false;
			for (const t of nums) {
				if (t.kind !== 'word') {
					err(`“${t.text}” is not a probability.`, t);
					bad = true;
					continue;
				}
				const r = parseProbability(t.text, { offset: t.start });
				if (r.value === null) {
					diagnostics.push(...r.diagnostics);
					bad = true;
				} else values.push(r.value);
			}
			if (bad) return;
			const need = 2 ** parents.length;
			if (values.length !== need) {
				const span = nums.length ? { start: nums[0].start, end: nums[nums.length - 1].end } : colon;
				err(
					parents.length
						? `${nameTok.text} has ${parents.length} parent${parents.length === 1 ? '' : 's'}, so its CPT has 2${parents.length === 1 ? '' : sup(parents.length)} = ${need} rows: give ${need} numbers P(${nameTok.text} = true | …), found ${values.length}.`
						: `${nameTok.text} has no parents: give one number, P(${nameTok.text} = true); found ${values.length}.`,
					span
				);
				return;
			}
			cpt = values;
			cptText = nums.map((t) => t.text);
		}
		if (i < toks.length) {
			err(
				`Unexpected “${toks[i].text}”. A node line is: Name (S) | Parent, Parent: numbers.`,
				toks[i]
			);
			return;
		}
		if (parents.length > MAX_PARENTS) {
			err(`At most ${MAX_PARENTS} parents per node.`, parents[MAX_PARENTS]);
			return;
		}
		const seen = new Set<string>();
		for (const p of parents) {
			if (p.text === nameTok.text) {
				err(`${nameTok.text} cannot be its own parent.`, p);
				return;
			}
			if (seen.has(p.text)) {
				err(`${p.text} is listed twice as a parent.`, p);
				return;
			}
			seen.add(p.text);
		}
		const dup = decls.find((d) => d.name === nameTok.text);
		if (dup) {
			err(`${nameTok.text} is declared twice.`, nameTok);
			return;
		}
		mention(nameTok.text, nameTok);
		for (const p of parents) mention(p.text, p);
		decls.push({ name: nameTok.text, nameTok, short, parents, cpt, cptText });
	});
	if (diagnostics.some((d) => d.severity === 'error')) return { net: null, diagnostics };
	if (!order.length) {
		err('Write one node per line: Name (S) | Parent, Parent: numbers.');
		return { net: null, diagnostics };
	}
	if (order.length > MAX_NET_NODES) {
		err(
			`At most ${MAX_NET_NODES} nodes (found ${order.length}).`,
			firstMention.get(order[MAX_NET_NODES])
		);
		return { net: null, diagnostics };
	}
	for (const name of order) {
		if (name.length > MAX_NODE_NAME)
			err(`Node names have at most ${MAX_NODE_NAME} characters.`, firstMention.get(name));
		if (!decls.some((d) => d.name === name))
			warn(
				`${name} has no line of its own: it is a node without parents and without a CPT.`,
				firstMention.get(name),
				'info'
			);
	}
	const nodes: NetNode[] = order.map((name) => {
		const d = decls.find((x) => x.name === name);
		const pos = positions.get(name);
		return {
			name,
			short: d?.short ?? null,
			parents: d ? d.parents.map((p) => p.text) : [],
			cpt: d?.cpt ?? null,
			cptText: d?.cptText ?? null,
			at: pos ? { x: pos.x, y: pos.y } : null
		};
	});
	for (const [name, pos] of positions)
		if (!order.includes(name)) warn(`${name} is not a node; its position is ignored.`, pos.tok);
	// Short names must not collide.
	const shorts = new Map<string, string>();
	for (const n of nodes) {
		if (!n.short) continue;
		const other = shorts.get(n.short);
		if (other) {
			const d = decls.find((x) => x.name === n.name)!;
			err(`${other} and ${n.name} have the same short name ${n.short}.`, d.nameTok);
		}
		shorts.set(n.short, n.name);
	}
	// Cycles (the graph must be acyclic, slide 3).
	const cycle = findCycle(nodes);
	if (cycle) {
		const d = decls.find((x) => x.name === cycle[0]);
		err(
			`The arcs form a cycle: ${cycle.join(' → ')}. A Bayesian network must be acyclic.`,
			d?.nameTok
		);
	}
	if (diagnostics.some((d) => d.severity === 'error')) return { net: null, diagnostics };
	const partial = nodes.some((n) => n.at) && nodes.some((n) => !n.at);
	if (partial)
		warn(
			'Positions are used only when every node has one; the network is laid out automatically.',
			undefined,
			'info'
		);
	const withCpt = nodes.filter((n) => n.cpt).length;
	if (withCpt > 0 && withCpt < nodes.length)
		warn(
			`${nodes.length - withCpt} of ${nodes.length} nodes have no CPT: the joint probability and inference need a CPT for every node.`
		);
	return { net: { nodes: partial ? nodes.map((n) => ({ ...n, at: null })) : nodes }, diagnostics };
}

function sup(n: number): string {
	return String(n)
		.split('')
		.map((c) => '⁰¹²³⁴⁵⁶⁷⁸⁹'[Number(c)])
		.join('');
}

/** A cycle as node names (first repeated at the end), or null. */
function findCycle(nodes: readonly NetNode[]): string[] | null {
	const state = new Map<string, 0 | 1 | 2>();
	const stack: string[] = [];
	const byName = new Map(nodes.map((n) => [n.name, n]));
	const visit = (name: string): string[] | null => {
		state.set(name, 1);
		stack.push(name);
		for (const p of byName.get(name)?.parents ?? []) {
			const s = state.get(p) ?? 0;
			if (s === 1) {
				const cyc = stack.slice(stack.indexOf(p));
				// Arcs go from parent to child: reverse the parent chain.
				return [...cyc, p].reverse();
			}
			if (s === 0) {
				const found = visit(p);
				if (found) return found;
			}
		}
		stack.pop();
		state.set(name, 2);
		return null;
	};
	for (const n of nodes)
		if ((state.get(n.name) ?? 0) === 0) {
			const c = visit(n.name);
			if (c) return c;
		}
	return null;
}

const quoteName = (name: string) => (NAME_RE.test(name) ? name : `"${name}"`);

/** ".95" style (the slide 19 CPTs), "1" and "0" as they are. */
export function cptNumber(x: number): string {
	const s = String(Number(x.toPrecision(12)));
	return s.startsWith('0.') ? s.slice(1) : s;
}

/**
 * CPT entry `row` of a node as the slides print it: as typed when the node
 * came from text (".90" stays ".90"), else in the ".95" style.
 */
export function cptEntryText(node: NetNode, row: number): string {
	const typed = node.cptText?.[row];
	if (typed !== undefined && node.cpt && node.cptText!.length === node.cpt.length) return typed;
	return node.cpt ? cptNumber(node.cpt[row]) : '';
}

/** The network as text (parses back to the same network). */
export function formatNetwork(net: BayesNet): string {
	const lines = net.nodes.map((n) => {
		let s = quoteName(n.name);
		if (n.short) s += ` (${n.short})`;
		if (n.parents.length) s += ` | ${n.parents.map(quoteName).join(', ')}`;
		if (n.cpt) s += `: ${n.cpt.map((_, r) => cptEntryText(n, r)).join(' ')}`;
		return s;
	});
	if (net.nodes.length && net.nodes.every((n) => n.at))
		for (const n of net.nodes) lines.push(`at: ${quoteName(n.name)} ${n.at!.x} ${n.at!.y}`);
	return lines.join('\n') + '\n';
}

/** Token colors for the CodeEditor. */
export function highlightNetwork(text: string): HighlightToken[] {
	const out: HighlightToken[] = [];
	eachLine(text, (start, end) => {
		const { toks, comment } = lexNetLine(text, start, end);
		const isAt =
			toks[0]?.kind === 'word' && toks[0].text.toLowerCase() === 'at' && toks[1]?.text === ':';
		let afterColon = false;
		let inParens = false;
		toks.forEach((t, i) => {
			let cls: string;
			if (t.kind === 'punct') {
				if (t.text === ':') afterColon = true;
				if (t.text === '(') inParens = true;
				if (t.text === ')') inParens = false;
				cls = t.text === '|' || t.text === ':' ? 'hl-operator' : 'hl-punct';
			} else if (isAt && i === 0) cls = 'hl-keyword';
			else if (isAt && i > 2) cls = 'hl-number';
			else if (afterColon && !isAt) cls = 'hl-number';
			else if (inParens) cls = 'hl-special';
			else cls = t.kind === 'string' ? 'hl-string' : 'hl-name';
			out.push({ from: t.start, to: t.end, className: cls });
		});
		if (comment) out.push({ from: comment.start, to: comment.end, className: 'hl-comment' });
	});
	return out;
}
