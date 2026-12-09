import type { Citation } from '$lib/lectures';

/**
 * Where a tool sits in the course. The home page groups tools by topic and the
 * course map shows every topic, including ones later lectures will fill in.
 */
export type Topic =
	| 'intro'
	| 'lisp'
	| 'agents'
	| 'search'
	| 'informed'
	| 'games'
	| 'csp'
	| 'planning'
	| 'bayes'
	| 'ml'
	| 'trees'
	| 'neural'
	| 'llm'
	| 'mdp'
	| 'rl';

export interface ToolMeta {
	/** URL path without leading slash, e.g. 'search' → /search. Must match the route folder. */
	slug: string;
	title: string;
	/**
	 * One sentence describing what the tool does (no teaching claims). It may
	 * use the inline markup of `rich-text.ts`; the page's meta description
	 * gets the plain text.
	 */
	summary: string;
	topic: Topic;
	/** Sort order within the topic (ascending). */
	order: number;
	/** Lecture material the tool follows. */
	cites: Citation[];
	/** Search keywords. */
	keywords?: string[];
}
