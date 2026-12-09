/**
 * The reading budget of the final review sheet, checked one section at a
 * time (`npx vitest run src/routes/final/sections -t "of csp.ts"`): short key
 * points that open with a bold lead, the rest behind "More detail", short
 * answers and glossary entries, and notation in the page's markup.
 */
import { describe, expect, it } from 'vitest';
import { leadOf, plainText, richProblems } from '$lib/components/ui/rich-text';
import type { FinalItem, FinalSection } from '../sheet-types';

const modules = import.meta.glob<{ section: FinalSection }>('./*.ts');
const files = Object.keys(modules)
	.filter((path) => !path.endsWith('.spec.ts'))
	.sort();

export const LIMITS = {
	heading: 34,
	keyPoints: [2, 6],
	details: 8,
	lead: 40,
	keyPoint: 190,
	keyPointMean: 150,
	detail: 230,
	question: 200,
	answer: 280,
	term: 45,
	meaning: 190,
	cell: 150,
	caption: 70,
	codeLabel: 80,
	note: 260
} as const;

const len = (text: string) => plainText(text).length;

/** Every text of an item that the page renders with the markup, with a label for messages. */
function texts(item: FinalItem): [string, string][] {
	return [
		...item.facts.map((f, i): [string, string] => [`facts[${i}]`, f.text]),
		...(item.details ?? []).map((f, i): [string, string] => [`details[${i}]`, f.text]),
		...(item.questions ?? []).flatMap((q, i): [string, string][] => [
			[`questions[${i}].question`, q.question],
			[`questions[${i}].answer`, q.answer]
		]),
		...(item.terms ?? []).flatMap((t, i): [string, string][] => [
			[`terms[${i}].term`, t.term],
			[`terms[${i}].meaning`, t.meaning]
		]),
		...(item.table
			? [
					...item.table.columns.map((c, i): [string, string] => [`table.columns[${i}]`, c]),
					...item.table.rows.flatMap((r, i) =>
						r.cells.map((c, j): [string, string] => [`table.rows[${i}].cells[${j}]`, c])
					),
					...(item.table.note ? [['table.note', item.table.note] as [string, string]] : [])
				]
			: []),
		...(item.code?.note ? [['code.note', item.code.note] as [string, string]] : []),
		...item.examples.flatMap((e, i): [string, string][] => [
			[`examples[${i}].label`, e.label],
			...(e.note ? [[`examples[${i}].note`, e.note] as [string, string]] : [])
		]),
		...(item.note ? [['note', item.note] as [string, string]] : [])
	];
}

describe.each(files)('readability of %s', (file) => {
	const load = async () => (await modules[file]()).section;

	it('names every topic with a short heading, in plain text', async () => {
		const section = await load();
		expect(plainText(section.title), section.id).toBe(section.title);
		for (const item of section.items) {
			const heading = item.short ?? item.title;
			expect(heading.length, `${item.id}: “${heading}”`).toBeLessThanOrEqual(LIMITS.heading);
			for (const name of [item.title, item.short])
				if (name) expect(plainText(name), `${item.id}: “${name}”`).toBe(name);
		}
	});

	it('gives 2–6 key points and at most 8 details, each opening with a bold lead', async () => {
		for (const item of (await load()).items) {
			expect(item.facts.length, item.id).toBeGreaterThanOrEqual(LIMITS.keyPoints[0]);
			expect(item.facts.length, item.id).toBeLessThanOrEqual(LIMITS.keyPoints[1]);
			expect(item.details?.length ?? 0, item.id).toBeLessThanOrEqual(LIMITS.details);
			const leads = [...item.facts, ...(item.details ?? [])].map((f) => leadOf(f.text));
			for (const [i, lead] of leads.entries()) {
				expect(lead, `${item.id} point ${i} has no bold lead`).not.toBeNull();
				expect(lead!.length, `${item.id}: lead “${lead}”`).toBeLessThanOrEqual(LIMITS.lead);
			}
			expect(new Set(leads).size, `${item.id}: a lead is used twice`).toBe(leads.length);
		}
	});

	it('keeps key points and details short', async () => {
		const section = await load();
		const points = section.items.flatMap((i) => i.facts);
		for (const item of section.items) {
			for (const f of item.facts)
				expect(len(f.text), `${item.id}: “${f.text}”`).toBeLessThanOrEqual(LIMITS.keyPoint);
			for (const f of item.details ?? [])
				expect(len(f.text), `${item.id}: “${f.text}”`).toBeLessThanOrEqual(LIMITS.detail);
		}
		const mean = points.reduce((sum, f) => sum + len(f.text), 0) / points.length;
		expect(mean, 'mean key point length').toBeLessThanOrEqual(LIMITS.keyPointMean);
	});

	it('keeps questions, answers and glossary entries short', async () => {
		for (const item of (await load()).items) {
			for (const q of item.questions ?? []) {
				expect(len(q.question), `${item.id}: “${q.question}”`).toBeLessThanOrEqual(LIMITS.question);
				expect(len(q.answer), `${item.id}: “${q.answer}”`).toBeLessThanOrEqual(LIMITS.answer);
			}
			for (const t of item.terms ?? []) {
				expect(len(t.term), `${item.id}: “${t.term}”`).toBeLessThanOrEqual(LIMITS.term);
				expect(len(t.meaning), `${item.id}: “${t.meaning}”`).toBeLessThanOrEqual(LIMITS.meaning);
			}
		}
	});

	it('names tables and worked examples briefly and keeps cells short', async () => {
		for (const item of (await load()).items) {
			if (item.table) {
				expect(item.table.caption, `${item.id}: a table needs a caption`).toBeTruthy();
				expect(len(item.table.caption ?? ''), `${item.id}: caption`).toBeLessThanOrEqual(
					LIMITS.caption
				);
				expect(len(item.table.note ?? ''), `${item.id}: table note`).toBeLessThanOrEqual(
					LIMITS.note
				);
				for (const row of item.table.rows)
					for (const cell of row.cells)
						expect(len(cell), `${item.id}: “${cell}”`).toBeLessThanOrEqual(LIMITS.cell);
			}
			if (item.code) {
				expect(len(item.code.label), `${item.id}: code label`).toBeLessThanOrEqual(
					LIMITS.codeLabel
				);
				expect(len(item.code.note ?? ''), `${item.id}: code note`).toBeLessThanOrEqual(LIMITS.note);
			}
		}
	});

	it('writes notation in the markup, with every mark closed', async () => {
		for (const item of (await load()).items) {
			for (const [where, text] of texts(item))
				expect(richProblems(text), `${item.id} ${where}: “${text}”`).toEqual([]);
			if (item.code)
				expect(richProblems(item.code.text, { code: true }), `${item.id} code.text`).toEqual([]);
			for (const plain of [item.table?.caption, item.code?.label])
				if (plain) expect(plainText(plain), `${item.id}: “${plain}”`).toBe(plain);
		}
	});

	it('uses bold only for leads', async () => {
		for (const item of (await load()).items)
			for (const [where, text] of texts(item)) {
				const bolds = text.split('**').length - 1;
				const isPoint = where.startsWith('facts') || where.startsWith('details');
				expect(bolds, `${item.id} ${where}: “${text}”`).toBe(isPoint ? 2 : 0);
			}
	});
});
