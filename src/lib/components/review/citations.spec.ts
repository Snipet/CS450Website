import { describe, expect, it } from 'vitest';
import { cardDeck, mainDeck, sameCitation, sharedCitation } from './citations';

describe('sameCitation', () => {
	it('compares deck and slide or slide range', () => {
		expect(sameCitation({ deck: 'csp', slide: 3 }, { deck: 'csp', slide: 3 })).toBe(true);
		expect(sameCitation({ deck: 'csp', slide: 3 }, { deck: 'csp-pm', slide: 3 })).toBe(false);
		expect(sameCitation({ deck: 'csp', slide: [3, 4] }, { deck: 'csp', slide: [3, 4] })).toBe(true);
		expect(sameCitation({ deck: 'csp', slide: [3, 4] }, { deck: 'csp', slide: 3 })).toBe(false);
		expect(sameCitation({ deck: 'csp' }, { deck: 'csp' })).toBe(true);
		expect(sameCitation({ deck: 'csp' }, { deck: 'csp', slide: 1 })).toBe(false);
	});
});

describe('mainDeck and cardDeck', () => {
	it('picks the deck cited most, the first one on a tie', () => {
		expect(mainDeck([{ deck: 'csp-pm' }, { deck: 'csp' }, { deck: 'csp', slide: 4 }])).toBe('csp');
		expect(mainDeck([{ deck: 'csp-pm' }, undefined, { deck: 'csp' }])).toBe('csp-pm');
		expect(mainDeck([undefined])).toBeNull();
	});

	it('reads a card’s key points and details', () => {
		const item = {
			facts: [{ text: 'a', cite: { deck: 'rl' as const, slide: 1 } }, { text: 'b' }],
			details: [
				{ text: 'c', cite: { deck: 'llm' as const, slide: 2 } },
				{ text: 'd', cite: { deck: 'llm' as const } }
			]
		};
		expect(cardDeck(item)).toBe('llm');
		expect(cardDeck({ facts: [] })).toBeNull();
	});
});

describe('sharedCitation', () => {
	it('returns the citation all rows share', () => {
		const c = { deck: 'decision-trees' as const, slide: [46, 47] as const };
		expect(sharedCitation([c, { ...c }, { deck: 'decision-trees', slide: [46, 47] }])).toEqual(c);
	});

	it('returns null for one row, a row without a citation, or different citations', () => {
		const c = { deck: 'llm' as const, slide: 9 };
		expect(sharedCitation([c])).toBeNull();
		expect(sharedCitation([c, undefined])).toBeNull();
		expect(sharedCitation([undefined, c])).toBeNull();
		expect(sharedCitation([c, { deck: 'llm', slide: 10 }])).toBeNull();
		expect(sharedCitation([])).toBeNull();
	});
});
