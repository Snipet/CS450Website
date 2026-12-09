/**
 * The shape of the final review sheet: review items with the page's extra
 * content (a glossary, a table, a worked computation) and practice drills.
 */
import type { ReviewItem, ReviewSection, TableRow, Term } from '$lib/components/review/types';
import type { DrillId } from './practice';

export interface FinalTable {
	/** Short name of the table, shown on its disclosure. */
	caption?: string;
	columns: string[];
	rows: TableRow[];
	/** Where the numbers come from, or how to read the table; shown under it. */
	note?: string;
}

/** The practice drills of an item, shown together in its practice disclosure. */
export type FinalPractice = { drills: DrillId[] };

export type FinalItem = ReviewItem<FinalPractice, 'content'> & {
	terms?: Term[];
	table?: FinalTable;
	/**
	 * Preformatted text: a worked example by default, or what `kind` says (an
	 * algorithm's pseudocode, the steps of a procedure, a set of formulas).
	 * `label` names it; `note` says where the numbers come from.
	 */
	code?: {
		label: string;
		text: string;
		note?: string;
		kind?: 'pseudocode' | 'steps' | 'formulas';
	};
};

export type FinalSection = ReviewSection<FinalItem>;
