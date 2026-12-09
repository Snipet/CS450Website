/**
 * Citations on a review card. A card names its main deck once, so its
 * citations to that deck can show only the slides, and a table whose rows all
 * cite the same slides shows that citation once.
 */
import type { Citation, DeckId } from '$lib/lectures';
import type { Fact } from './types';

export function sameCitation(a: Citation, b: Citation): boolean {
	if (a.deck !== b.deck) return false;
	if (a.slide === undefined || b.slide === undefined) return a.slide === b.slide;
	if (typeof a.slide === 'number' || typeof b.slide === 'number') return a.slide === b.slide;
	return a.slide[0] === b.slide[0] && a.slide[1] === b.slide[1];
}

/** The deck cited most often (the first of a tie), or null when nothing is cited. */
export function mainDeck(cites: readonly (Citation | undefined)[]): DeckId | null {
	const counts = new Map<DeckId, number>();
	for (const c of cites) if (c) counts.set(c.deck, (counts.get(c.deck) ?? 0) + 1);
	let best: DeckId | null = null;
	for (const [deck, n] of counts) if (best === null || n > (counts.get(best) ?? 0)) best = deck;
	return best;
}

/** The main deck of a card: the deck its key points and details cite most. */
export function cardDeck(item: {
	facts: readonly Fact[];
	details?: readonly Fact[];
}): DeckId | null {
	return mainDeck([...item.facts, ...(item.details ?? [])].map((f) => f.cite));
}

/** The citation every row carries, when there are at least two rows and all carry the same one. */
export function sharedCitation(cites: readonly (Citation | undefined)[]): Citation | null {
	const [first] = cites;
	if (cites.length < 2 || !first) return null;
	return cites.every((c) => c !== undefined && sameCitation(c, first)) ? first : null;
}
