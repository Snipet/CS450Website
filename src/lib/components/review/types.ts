/**
 * The shape of a review sheet (the midterm and final review pages): numbered
 * sections of lettered items, each with facts from the slides, links into
 * the tools, slide questions, and optional page-specific extras and practice.
 */
import type { Citation } from '$lib/lectures';
import type { LinkSlug, LinkStates } from '$lib/tools/links';

/** A link into a tool, opened on `state`. */
export type ToolExample = {
	[S in LinkSlug]: { slug: S; state: LinkStates[S]; label: string; note?: string };
}[LinkSlug];

export interface SlideQuestion {
	question: string;
	answer: string;
	cite: Citation;
}

export interface Term {
	term: string;
	meaning: string;
	cite?: Citation;
}

/** Review text may use the inline markup of rich-text.ts (bold lead, code, sub- and superscripts). */
export interface Fact {
	text: string;
	cite?: Citation;
}

/**
 * One item of the sheet. `E` names the page's extra content (tables and
 * glossaries the page renders by id), `P` its practice drills.
 */
export interface ReviewItem<P = unknown, E extends string = string> {
	/** Stable id, also the checklist key and the element id ("search-bfs"). */
	id: string;
	letter: string;
	/** The topic as the sheet words it. */
	title: string;
	/** Short heading for the side navigation when the title is long. */
	short?: string;
	/** The key points, each opening with a bold lead (see rich-text.ts for the markup). */
	facts: Fact[];
	/** Examples, numbers, and secondary points, shown when the reader asks for more. */
	details?: Fact[];
	extra?: E;
	examples: ToolExample[];
	questions?: SlideQuestion[];
	practice?: P;
	/** Shown when an item has no lecture material. */
	note?: string;
}

export interface ReviewSection<I extends ReviewItem = ReviewItem> {
	id: string;
	number: number;
	title: string;
	items: I[];
}

/** Part of the exam: its weight as the sheet gives it ("10–15 points", "15–20%") and its sections. */
export interface PointGroup {
	label: string;
	weight: string;
	sections: string[];
}

/** A row of a review table: the row header, then one text per remaining column. */
export interface TableRow {
	cells: string[];
	cite?: Citation;
}
