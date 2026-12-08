/**
 * The tree text format: a tree written as an indented outline.
 *
 * ```
 * # Decision Tree Model #1 (Decision Trees, slide 5)
 * Home Owner?
 *   Yes: NO
 *   No: Marital Status?
 *     Married: NO
 *     Single, Divorced: Annual Income?
 *       < 80K: NO
 *       > 80K: YES
 * ```
 *
 * - The first line is the root: an attribute followed by `?` (an internal
 *   node), or a class (a tree that is a single leaf).
 * - Every other line is a branch, indented deeper than its node:
 *   `condition: attribute?` or `condition: class`.
 * - A condition is a value (`Sunny`), several values separated by commas
 *   (`Single, Divorced`), or, for a numeric attribute, a comparison with a
 *   number and the attribute's unit (`< 80K`, `<= 97.5`, `> 80K`, `>= 80K`).
 *   With a data set, the attribute's kind decides; without one, text that
 *   reads as a comparison is one.
 * - Branches are tried in order and the first that matches is taken.
 *   `#` starts a comment. At most MAX_TREE_LINES nodes, MAX_TREE_DEPTH levels.
 */
import type { HighlightToken } from '$lib/components/ui/types';
import type { Diagnostic, Span } from '../diagnostics';
import { classTone } from './dataset';
import { type TreeSpec, buildTree, conditionText, sameValue } from './tree';
import type { Attribute, ComparisonOp, Condition, DecisionTree } from './types';

export const MAX_TREE_LINES = 400;
export const MAX_TREE_DEPTH = 16;

const COMPARISON =
	/^(<=|>=|≤|≥|<|>)\s*([+\-−]?(?:\d+(?:\.\d*)?|\.\d+)(?:[eE][+-]?\d+)?)\s*([A-Za-z%]{0,3})$/;

interface TreeLine {
	number: number;
	start: number;
	end: number;
	indent: number;
	/** Body without comment, trimmed: [from, to). */
	from: number;
	to: number;
	commentAt: number;
	/** Branch lines: the condition and target parts. */
	colon: number;
}

function lexTree(text: string): TreeLine[] {
	const out: TreeLine[] = [];
	let offset = 0;
	text.split('\n').forEach((full, i) => {
		const line = full.endsWith('\r') ? full.slice(0, -1) : full;
		const hash = line.indexOf('#');
		const body = hash < 0 ? line : line.slice(0, hash);
		const trimmedStart = body.length - body.trimStart().length;
		const content = body.trim();
		let indent = 0;
		for (let k = 0; k < trimmedStart; k++) indent += body[k] === '\t' ? 2 : 1;
		if (content || hash >= 0) {
			const from = offset + trimmedStart;
			const colon = content ? body.indexOf(':', trimmedStart) : -1;
			out.push({
				number: i + 1,
				start: offset,
				end: offset + line.length,
				indent,
				from,
				to: from + content.length,
				commentAt: hash < 0 ? -1 : offset + hash,
				colon: colon < 0 ? -1 : offset + colon
			});
		}
		offset += full.length + 1;
	});
	return out;
}

const spanOf = (start: number, end: number): Span => ({ start, end, source: null });

export interface ParsedTree {
	tree: DecisionTree | null;
	diagnostics: Diagnostic[];
}

interface Draft {
	spec: TreeSpec;
	attribute: string | null;
	indent: number;
	depth: number;
	line: TreeLine;
	/** Span of the attribute or class text. */
	at: Span;
	/** Branch lines written below it. */
	branchLines: number;
}

/** Reads a comparison such as "<= 97.5K"; null when the text is not one. */
export function parseComparison(
	text: string
): { op: ComparisonOp; value: number; unit: string } | null {
	const m = COMPARISON.exec(text.trim());
	if (!m) return null;
	const op = m[1] === '≤' ? '<=' : m[1] === '≥' ? '>=' : (m[1] as ComparisonOp);
	return { op, value: Number(m[2].replace('−', '-')), unit: m[3] };
}

/**
 * Parses tree text. With `attributes` (a data set's), attribute names,
 * conditions and values are checked against them, and classes against
 * `classes`. `tree` is null when there are errors.
 */
export function parseTreeText(
	text: string,
	attributes?: readonly Attribute[],
	classes?: readonly string[]
): ParsedTree {
	const diagnostics: Diagnostic[] = [];
	const error = (message: string, at?: Span) =>
		diagnostics.push({ severity: 'error', message, ...(at ? { span: at } : {}) });
	const warn = (message: string, at?: Span) =>
		diagnostics.push({ severity: 'warning', message, ...(at ? { span: at } : {}) });
	const lines = lexTree(text).filter((l) => l.to > l.from);
	if (!lines.length) {
		error('The tree is empty: write the root, e.g. “Outlook?”, then its branches.');
		return { tree: null, diagnostics };
	}
	if (lines.length > MAX_TREE_LINES) {
		error(`At most ${MAX_TREE_LINES} nodes.`);
		return { tree: null, diagnostics };
	}
	const byName = new Map((attributes ?? []).map((a) => [a.name, a]));
	const target = (
		from: number,
		to: number
	): { attribute: string | null; label: string | null; at: Span } => {
		const raw = text.slice(from, to).trim();
		const lead = text.slice(from, to).length - text.slice(from, to).trimStart().length;
		const at = spanOf(from + lead, from + lead + raw.length);
		if (raw.endsWith('?') && raw.length > 1) {
			const name = raw.slice(0, -1).trim();
			if (attributes && !byName.has(name)) error(`No attribute is named “${name}”.`, at);
			return { attribute: name, label: null, at };
		}
		if (!raw) {
			error(
				'A branch needs a class or an attribute followed by ?.',
				spanOf(from, Math.max(to, from + 1))
			);
			return { attribute: null, label: null, at };
		}
		if (classes && !classes.includes(raw))
			warn(`“${raw}” is not a class of the data (${classes.join(', ')}).`, at);
		return { attribute: null, label: raw, at };
	};

	const rootLine = lines[0];
	if (rootLine.colon >= 0 && !text.slice(rootLine.from, rootLine.to).trim().endsWith('?')) {
		error(
			'The first line is the root: an attribute followed by ?, or a class.',
			spanOf(rootLine.from, rootLine.to)
		);
		return { tree: null, diagnostics };
	}
	const root = target(rootLine.from, rootLine.to);
	const rootSpec: TreeSpec = root.attribute
		? { attribute: root.attribute, branches: [] }
		: { label: root.label };
	const stack: Draft[] = [
		{
			spec: rootSpec,
			attribute: root.attribute,
			indent: rootLine.indent,
			depth: 0,
			line: rootLine,
			at: root.at,
			branchLines: 0
		}
	];
	const drafts: Draft[] = [stack[0]];

	for (const line of lines.slice(1)) {
		while (stack.length && stack[stack.length - 1].indent >= line.indent) stack.pop();
		const parent = stack[stack.length - 1];
		const whole = spanOf(line.from, line.to);
		if (!parent) {
			error('Only the root is at the left margin; indent the branches below it.', whole);
			continue;
		}
		if (line.colon < 0) {
			error('A branch is “condition: class” or “condition: attribute?”.', whole);
			continue;
		}
		if (!parent.attribute) {
			error(
				`“${text.slice(parent.at.start, parent.at.end)}” is a leaf; a leaf has no branches.`,
				whole
			);
			continue;
		}
		parent.branchLines++;
		const condRaw = text.slice(line.from, line.colon);
		const condText = condRaw.trim();
		const condAt = spanOf(line.from, line.from + condRaw.trimEnd().length);
		const attr = byName.get(parent.attribute);
		let condition: Condition | null = null;
		const comparison = parseComparison(condText);
		if (!condText)
			error('The condition before the colon is empty.', spanOf(line.from, line.colon + 1));
		else if (attr ? attr.kind === 'numeric' : comparison) {
			if (!comparison)
				error(
					`“${parent.attribute}” is numeric: write a comparison such as “<= 80${attr?.unit ?? ''}”.`,
					condAt
				);
			else {
				if (attr && comparison.unit !== attr.unit)
					warn(
						attr.unit
							? `Values of “${attr.name}” are written with ${attr.unit}.`
							: `Values of “${attr.name}” have no unit.`,
						condAt
					);
				condition = { op: comparison.op, value: comparison.value };
			}
		} else {
			const values = condText.split(',').map((v) => v.trim());
			if (values.some((v) => !v)) error('A value in the list is empty.', condAt);
			else {
				condition = { op: 'in', values };
				if (attr)
					for (const v of values)
						if (!attr.values.some((a) => sameValue(a, v)))
							warn(`“${v}” is not a value of “${attr.name}” in the data.`, condAt);
				const taken = new Set(
					(parent.spec.branches ?? []).flatMap((b) =>
						b.condition.op === 'in' ? b.condition.values : []
					)
				);
				const repeated = values.filter((v) => taken.has(v));
				if (repeated.length) error(`“${repeated[0]}” already has a branch at this node.`, condAt);
			}
		}
		const t = target(line.colon + 1, line.to);
		const depth = parent.depth + 1;
		if (depth > MAX_TREE_DEPTH) {
			error(`At most ${MAX_TREE_DEPTH} levels.`, whole);
			continue;
		}
		const spec: TreeSpec = t.attribute
			? { attribute: t.attribute, branches: [] }
			: { label: t.label };
		if (condition) parent.spec.branches!.push({ condition, node: spec });
		const draft: Draft = {
			spec,
			attribute: t.attribute,
			indent: line.indent,
			depth,
			line,
			at: t.at,
			branchLines: 0
		};
		drafts.push(draft);
		stack.push(draft);
	}
	for (const d of drafts) {
		if (!d.attribute) continue;
		const n = d.branchLines;
		if (n === 0) error(`“${d.attribute}?” has no branches: indent its branches below it.`, d.at);
		else if (n === 1)
			warn(`“${d.attribute}?” has one branch; an internal node has two or more (slide 14).`, d.at);
	}
	if (diagnostics.some((d) => d.severity === 'error')) return { tree: null, diagnostics };
	return { tree: buildTree(rootSpec, classes ?? []), diagnostics };
}

/** The tree as text, two spaces per level. */
export function formatTreeText(tree: DecisionTree, attributes: readonly Attribute[] = []): string {
	const byName = new Map(attributes.map((a) => [a.name, a]));
	const lines: string[] = [];
	const write = (id: number, prefix: string, indent: number) => {
		const n = tree.nodes[id];
		const body = n.children.length ? `${n.attribute}?` : (n.label ?? '?');
		lines.push(`${'  '.repeat(indent)}${prefix}${body}`);
		const attr = n.attribute ? byName.get(n.attribute) : undefined;
		for (const c of n.children) {
			const cond = tree.nodes[c].condition!;
			write(c, `${conditionText(cond, attr)}: `, indent + 1);
		}
	};
	write(0, '', 0);
	return lines.join('\n');
}

/**
 * Highlighting: attributes (`hl-name`), conditions (values `hl-string`,
 * comparisons `hl-operator` + `hl-number`), classes in their palette color
 * (`hl-tok-k` in `classes` order, else order of appearance), comments. With
 * `attributes`, a branch of a categorical attribute is a value even when it
 * reads as a comparison (">60" of WaitEstimate), as the parser reads it.
 */
export function highlightTreeText(
	text: string,
	classes: readonly string[] = [],
	attributes: readonly Attribute[] = []
): HighlightToken[] {
	const tokens: HighlightToken[] = [];
	const order = [...classes];
	const categorical = new Set(
		attributes.filter((a) => a.kind === 'categorical').map((a) => a.name)
	);
	/** Nodes above the current line: indentation and the attribute tested (null at a leaf). */
	const above: { indent: number; attribute: string | null }[] = [];
	const attributeOf = (from: number, to: number) => {
		const body = text.slice(from, to).trim();
		return body.endsWith('?') ? body.slice(0, -1).trim() : null;
	};
	const add = (from: number, to: number, className: string) => {
		if (to > from) tokens.push({ from, to, className });
	};
	const targetTokens = (from: number, to: number) => {
		const raw = text.slice(from, to);
		const lead = raw.length - raw.trimStart().length;
		const body = raw.trim();
		const s = from + lead;
		if (body.endsWith('?') && body.length > 1) {
			add(s, s + body.length - 1, 'hl-name');
			add(s + body.length - 1, s + body.length, 'hl-punct');
		} else if (body) {
			let k = order.indexOf(body);
			if (k < 0) {
				order.push(body);
				k = order.length - 1;
			}
			add(s, s + body.length, `hl-tok-${classTone(k)}`);
		}
	};
	const lines = lexTree(text);
	let first = true;
	lines.forEach((line) => {
		if (line.to > line.from) {
			while (above.length && above[above.length - 1].indent >= line.indent) above.pop();
			if (first || line.colon < 0) {
				targetTokens(line.from, line.to);
				above.push({ indent: line.indent, attribute: attributeOf(line.from, line.to) });
				first = false;
			} else {
				const parent = above[above.length - 1]?.attribute ?? null;
				const cond = text.slice(line.from, line.colon).trimEnd();
				const m = /^(<=|>=|≤|≥|<|>)(\s*)(.*)$/.exec(cond);
				if (m && parseComparison(cond) && !(parent !== null && categorical.has(parent))) {
					add(line.from, line.from + m[1].length, 'hl-operator');
					add(line.from + m[1].length + m[2].length, line.from + cond.length, 'hl-number');
				} else {
					let pos = line.from;
					for (const part of cond.split(',')) {
						const lead = part.length - part.trimStart().length;
						add(pos + lead, pos + lead + part.trim().length, 'hl-string');
						if (pos + part.length < line.from + cond.length)
							add(pos + part.length, pos + part.length + 1, 'hl-punct');
						pos += part.length + 1;
					}
				}
				add(line.colon, line.colon + 1, 'hl-punct');
				targetTokens(line.colon + 1, line.to);
				above.push({ indent: line.indent, attribute: attributeOf(line.colon + 1, line.to) });
			}
		}
		if (line.commentAt >= 0) add(line.commentAt, line.end, 'hl-comment');
	});
	return tokens;
}
