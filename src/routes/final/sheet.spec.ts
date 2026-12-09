import { describe, expect, it } from 'vitest';
import { decks, type Citation } from '$lib/lectures';
import { toolLink } from '$lib/tools/links';
import { DRILL_IDS } from './practice';
import { ITEM_ORDER, POINT_GROUPS, QUESTION_TYPES, SHEET } from './sheet';

const allItems = SHEET.flatMap((s) => s.items);

function citations(): Citation[] {
	return allItems.flatMap((i) => [
		...[...i.facts, ...(i.details ?? [])].flatMap((f) => (f.cite ? [f.cite] : [])),
		...(i.questions ?? []).map((q) => q.cite),
		...(i.terms ?? []).flatMap((t) => (t.cite ? [t.cite] : [])),
		...(i.table?.rows ?? []).flatMap((r) => (r.cite ? [r.cite] : []))
	]);
}

describe('SHEET', () => {
	it('follows the final review sheet: eight sections with items lettered in order', () => {
		expect(SHEET.map((s) => [s.number, s.id, s.items.length])).toEqual([
			[1, 'csp', 5],
			[2, 'bayes', 5],
			[3, 'ml', 5],
			[4, 'trees', 5],
			[5, 'ensembles', 4],
			[6, 'neural', 6],
			[7, 'llm', 8],
			[8, 'rl', 9]
		]);
		for (const s of SHEET)
			expect(s.items.map((i) => i.letter).join('')).toBe('abcdefghi'.slice(0, s.items.length));
	});

	it('has unique ids that can serve as element ids, none shared with the midterm page', () => {
		const ids = [...SHEET.map((s) => s.id), ...ITEM_ORDER];
		expect(new Set(ids).size).toBe(ids.length);
		for (const id of ids) expect(id).toMatch(/^[a-z][a-z0-9-]*$/);
		expect(ITEM_ORDER).toEqual(allItems.map((i) => i.id));
	});

	it('cites slides that exist', () => {
		const all = citations();
		expect(all.length).toBeGreaterThan(300);
		for (const c of all) {
			const deck = decks[c.deck];
			expect(deck, JSON.stringify(c)).toBeDefined();
			const [a, b] = typeof c.slide === 'number' ? [c.slide, c.slide] : (c.slide ?? [1, 1]);
			expect(a).toBeGreaterThanOrEqual(1);
			expect(b).toBeGreaterThanOrEqual(a);
			expect(b, JSON.stringify(c)).toBeLessThanOrEqual(deck.slides);
		}
	});

	it('gives every item facts and questions, and tables with full rows', () => {
		for (const item of allItems) {
			expect(item.facts.length, item.id).toBeGreaterThan(0);
			expect(item.questions?.length, item.id).toBeGreaterThan(0);
			if (item.table)
				for (const row of item.table.rows)
					expect(row.cells.length, item.id).toBe(item.table.columns.length);
			expect(item.extra === 'content', item.id).toBe(
				Boolean(item.terms?.length || item.table || item.code)
			);
		}
	});

	it('uses every practice drill exactly once', () => {
		const used = allItems.flatMap((i) => i.practice?.drills ?? []);
		expect([...used].sort()).toEqual([...DRILL_IDS].sort());
	});

	it('links every item into the tools, on presets that exist', () => {
		const presets = import.meta.glob<{ presetById: (id: string) => unknown }>(
			'/src/lib/tools/*/presets.ts',
			{ eager: true }
		);
		for (const item of allItems) {
			expect(item.examples.length, item.id).toBeGreaterThan(0);
			for (const ex of item.examples) {
				const where = `${item.id} → ${ex.slug}`;
				expect(toolLink(ex.slug, ex.state), where).not.toBeNull();
				const preset = (ex.state as { preset?: string }).preset;
				if (preset === undefined) continue;
				const mod = presets[`/src/lib/tools/${ex.slug}/presets.ts`];
				expect(mod?.presetById(preset), `${where} ${preset}`).toBeTruthy();
				expect(mod?.presetById('no-such-preset'), where).toBeFalsy();
			}
		}
	});

	it('puts every section in exactly one point group', () => {
		expect(POINT_GROUPS.flatMap((g) => g.sections).sort()).toEqual(SHEET.map((s) => s.id).sort());
		expect(QUESTION_TYPES.problems).toHaveLength(7);
	});

	it('never names a person behind the course', () => {
		const text = JSON.stringify(SHEET);
		expect(text).not.toMatch(/Schwartz|Burns|Lazebnik|Dr\.|Professor|university/i);
	});
});
