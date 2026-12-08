import { describe, expect, it } from 'vitest';
import { decks } from '$lib/lectures';
import { eventFacts, parseJointText } from '$lib/theory/probability';
import { PROBABILITY_PRESETS, matchPreset, presetById } from './presets';
import { conditionalView, fmt, normalizeChoices } from './view';

describe('probability presets', () => {
	it('have unique ids, valid citations and tables, and match themselves', () => {
		expect(new Set(PROBABILITY_PRESETS.map((p) => p.id)).size).toBe(PROBABILITY_PRESETS.length);
		for (const p of PROBABILITY_PRESETS) {
			const c = p.cite!;
			const slides = typeof c.slide === 'number' ? [c.slide] : [...(c.slide as [number, number])];
			for (const n of slides) expect(n).toBeLessThanOrEqual(decks[c.deck].slides);
			const joint = parseJointText(p.value.table).joint!;
			expect(joint).not.toBeNull();
			// Presets are already normalized, so the page shows them as stored.
			expect(normalizeChoices(joint, p.value)).toEqual(p.value);
			expect(matchPreset(p.value)?.id).toBe(p.id);
		}
		expect(presetById('nope')).toBeUndefined();
	});

	it('give the slide answers', () => {
		const cond = (id: string) => {
			const v = presetById(id)!.value;
			const j = parseJointText(v.table).joint!;
			return conditionalView(j, v.query, v.evidence).dist.entries.map((e) => fmt(e.value));
		};
		expect(cond('cavity-given-no-toothache')).toEqual(['0.941', '0.059']);
		expect(cond('cavity-given-toothache')).toEqual(['0.667', '0.333']);
		expect(cond('normalization')).toEqual(['0.889', '0.111']);
		const ev = (id: string) => {
			const v = presetById(id)!.value;
			return eventFacts(parseJointText(v.table).joint!, v.a, v.b);
		};
		expect(fmt(ev('axioms').pAorB)).toBe('0.2');
		expect(fmt(ev('dice').pA)).toBe('0.056');
		expect(ev('mutually-exclusive')).toMatchObject({ mutuallyExclusive: true, independent: false });
		expect(ev('weather-event').independent).toBe(true);
	});
});
