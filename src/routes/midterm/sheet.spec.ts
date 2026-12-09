import { describe, expect, it } from 'vitest';
import { plainText, richProblems } from '$lib/components/ui/rich-text';
import { decks, type Citation } from '$lib/lectures';
import { parseGraphText } from '$lib/theory/graphs';
import { decodeGrid } from '$lib/theory/grid';
import { parseGameTree } from '$lib/theory/games';
import { evaluate } from '$lib/theory/lisp';
import { EXERCISES } from '$lib/tools/lisp/exercises';
import {
	ALGORITHMS,
	ENVIRONMENT_TYPES,
	GLOSSARY,
	ITEM_ORDER,
	LISP_FORMS,
	LISP_PATTERNS,
	LISP_TRACE,
	POINT_GROUPS,
	PROS_CONS,
	SHEET,
	itemById,
	sectionOf
} from './sheet';

const allItems = SHEET.flatMap((s) => s.items);

function citations(): Citation[] {
	return [
		...allItems.flatMap((i) => [
			...i.facts.flatMap((f) => (f.cite ? [f.cite] : [])),
			...(i.questions ?? []).map((q) => q.cite)
		]),
		...ENVIRONMENT_TYPES.flatMap((t) => (t.cite ? [t.cite] : [])),
		...GLOSSARY.flatMap((g) => g.terms.flatMap((t) => (t.cite ? [t.cite] : []))),
		...ALGORITHMS.map((a) => a.cite)
	];
}

/** Every text the page renders with the inline markup, with where it is. */
function richTexts(): [where: string, text: string][] {
	const out: [string, string][] = [];
	for (const i of allItems) {
		if (i.note) out.push([`${i.id} note`, i.note]);
		for (const f of [...i.facts, ...(i.details ?? [])]) out.push([`${i.id} fact`, f.text]);
		for (const ex of i.examples) {
			out.push([`${i.id} link`, ex.label]);
			if (ex.note) out.push([`${i.id} link note`, ex.note]);
		}
		for (const q of i.questions ?? [])
			out.push([`${i.id} question`, q.question], [`${i.id} answer`, q.answer]);
	}
	for (const t of [...ENVIRONMENT_TYPES, ...GLOSSARY.flatMap((g) => g.terms)])
		out.push([`term ${t.term}`, t.term], [`term ${t.term}`, t.meaning]);
	for (const a of ALGORITHMS)
		for (const cell of [a.name, a.frontier, a.next]) out.push([`algorithm ${a.name}`, cell]);
	for (const p of PROS_CONS)
		for (const cell of [p.name, p.pros, p.cons]) out.push([`pros and cons ${p.name}`, cell]);
	return out;
}

describe('SHEET', () => {
	it('follows the review sheet: four sections with items lettered in order', () => {
		expect(SHEET.map((s) => [s.number, s.title, s.items.length])).toEqual([
			[1, 'Introductory lectures', 3],
			[2, 'Lisp', 2],
			[3, 'Search', 16],
			[4, 'Readings', 1]
		]);
		for (const s of SHEET)
			expect(s.items.map((i) => i.letter).join('')).toBe(
				'abcdefghijklmnop'.slice(0, s.items.length)
			);
	});

	it('has unique ids that can serve as element ids', () => {
		const ids = [...SHEET.map((s) => s.id), ...ITEM_ORDER];
		expect(new Set(ids).size).toBe(ids.length);
		for (const id of ids) expect(id).toMatch(/^[a-z][a-z-]*$/);
		expect(ITEM_ORDER).toEqual(allItems.map((i) => i.id));
		expect(itemById('search-bfs')?.title).toBe('Breadth-first');
		expect(sectionOf('search-bfs')?.id).toBe('search');
		expect(itemById('nope')).toBeUndefined();
	});

	it('cites slides that exist', () => {
		for (const c of citations()) {
			const deck = decks[c.deck];
			expect(deck).toBeDefined();
			const [a, b] = typeof c.slide === 'number' ? [c.slide, c.slide] : (c.slide ?? [1, 1]);
			expect(a).toBeGreaterThanOrEqual(1);
			expect(b).toBeGreaterThanOrEqual(a);
			expect(b).toBeLessThanOrEqual(deck.slides);
		}
	});

	it('opens the tools on input they accept', () => {
		for (const item of allItems) {
			for (const ex of item.examples) {
				if (ex.slug === 'search' || ex.slug === 'heuristics') {
					const { spec, diagnostics } = parseGraphText(ex.state.graph);
					expect(
						diagnostics.filter((d) => d.severity === 'error'),
						ex.label
					).toEqual([]);
					expect(spec?.graph.nodes.length).toBeGreaterThan(0);
				}
				if (ex.slug === 'minimax') {
					const { tree, diagnostics } = parseGameTree(ex.state.tree);
					expect(tree, ex.label).not.toBeNull();
					expect(diagnostics.filter((d) => d.severity === 'error')).toEqual([]);
				}
				if (ex.slug === 'grid') expect(decodeGrid(ex.state.grid), ex.label).not.toBeNull();
				if (ex.slug === 'eight-puzzle') expect(ex.state.start).toMatch(/^[0-8]{9}$/);
				if (ex.slug === 'lisp' && ex.state.exercise)
					expect(
						EXERCISES.map((e) => e.id),
						ex.label
					).toContain(ex.state.exercise);
			}
		}
	});

	it('puts every section in exactly one point group', () => {
		const grouped = POINT_GROUPS.flatMap((g) => g.sections).sort();
		expect(grouped).toEqual(SHEET.map((s) => s.id).sort());
	});

	it('covers every method in the pros-and-cons and algorithm tables', () => {
		expect(PROS_CONS.map((p) => p.name)).toEqual(ALGORITHMS.map((a) => a.name));
	});

	it('never names a person behind the course', () => {
		const text = JSON.stringify({ SHEET, GLOSSARY, ENVIRONMENT_TYPES, ALGORITHMS, PROS_CONS });
		expect(text).not.toMatch(/Schwartz|Dr\.|Professor|university/i);
	});

	it('writes notation in the inline markup', () => {
		for (const [where, text] of richTexts())
			expect(richProblems(text), `${where}: “${text}”`).toEqual([]);
		expect(itemById('search-ucs')?.facts.at(-1)?.text).toContain('O(b^{C*/ε})');
		expect(ALGORITHMS.find((a) => a.name === 'RBFS')?.next).toContain('`f_limit`');
		// Headings and Lisp code are printed as typed, so they hold no marks and no raw notation.
		const typed = [
			...SHEET.map((s) => s.title),
			...allItems.flatMap((i) => [i.title, i.short ?? '']),
			...GLOSSARY.map((g) => g.group),
			...LISP_FORMS.flatMap((f) => [f.form, f.value])
		];
		for (const text of typed) {
			expect(plainText(text), text).toBe(text);
			expect(richProblems(text), text).toEqual([]);
		}
	});

	it('gives Lisp values the evaluator agrees with', () => {
		for (const f of LISP_FORMS) {
			const run = evaluate(f.form);
			expect(
				run.forms.map((x) => x.printed),
				f.form
			).toEqual([f.value]);
		}
		for (const p of LISP_PATTERNS) {
			const run = evaluate(`${p.code}\n${p.call}`);
			expect(run.forms.at(-1)?.printed, p.title).toBe(p.value);
		}
		const run = evaluate(`${LISP_TRACE.code}\n${LISP_TRACE.call}`);
		expect(run.forms.at(-1)?.printed).toBe(LISP_TRACE.steps.at(-1));
		for (const step of LISP_TRACE.steps.slice(0, -1)) {
			// Each line of the trace is an expression with the same value.
			const again = evaluate(`${LISP_TRACE.code}\n${step}`);
			expect(again.forms.at(-1)?.printed, step).toBe('3');
		}
	});
});
