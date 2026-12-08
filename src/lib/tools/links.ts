/**
 * Cross-tool links. Each tool accepts the state shape listed here in its URL
 * hash (its own saved state may add fields), so any tool can open another one
 * on a specific example: "Open in the search tool", "Check this heuristic",
 * and so on.
 */
import type { Inference, ValueOrdering, VariableOrdering } from '$lib/theory/csp';
import type { GridHeuristic } from '$lib/theory/grid';
import type { RepeatMode, StrategyId } from '$lib/theory/search';
import { encode } from '$lib/url-state';
import { toolHref } from '$lib/site';
import type { ApproachId } from './approaches/content';
import type { CspProblemId } from './csp/state';
import type { GridAlgorithm } from './grid/state';
import { toolBySlug } from './registry';

export interface LinkStates {
	/** `graph` uses the graph text format (formatGraphText). */
	search: {
		graph: string;
		strategy?: StrategyId;
		mode?: RepeatMode;
		/** Weighted A* α. */
		weight?: number;
		/** DLS limit, or the largest IDS limit. */
		depthLimit?: number;
		goalTest?: 'expand' | 'generate';
		/** Nodes taken off the frontier before the run stops. */
		maxExpansions?: number;
	};
	heuristics: { graph: string };
	strategies: { graph?: string; mode?: RepeatMode };
	'state-spaces': { problem?: 'vacuum' | 'romania' | 'puzzle' | 'robot'; squares?: number };
	/** Boards as nine digits, row by row, 0 for the blank ("724506831"). */
	'eight-puzzle': { start: string; goal?: string };
	/** `grid` uses the grid text encoding (encodeGrid). */
	grid: {
		grid: string;
		algorithm?: GridAlgorithm;
		compare?: GridAlgorithm | null;
		diagonal?: boolean;
		heuristic?: GridHeuristic;
		weight?: number;
	};
	environments: { preset?: string };
	vacuum: {
		program?: 'reflex' | 'reflex-state' | 'random' | 'table';
		/** A vacuum state name such as "A DD" (agent in A, both squares dirty). */
		initial?: string;
		measure?: 'clean-squares' | 'clean-minus-moves';
	};
	approaches: { approach?: ApproachId };
	history: { era?: string | null };
	/** `tree` uses the game tree text format (formatGameTree). */
	minimax: { tree: string; algorithm?: 'minimax' | 'alphabeta' };
	/** A board as nine characters, row by row: X, O, or . for an empty square. */
	'tic-tac-toe': { board?: string };
	/** `code`: Lisp source for the editor; `exercise`: an exercise id to open. */
	lisp: { code?: string; exercise?: string };
	/** `graph` uses the graph text format (formatGraphText); it needs h values. */
	rbfs: { graph?: string };

	// The second half of the course. Every tool accepts `{ preset }` (a preset id
	// from its presets.ts); the fields after it are what each tool adds.
	/** `text` uses the CSP text format (src/lib/theory/csp/text.ts); it opens as a custom problem. */
	csp: {
		preset?: string;
		problem?: CspProblemId;
		text?: string;
		/** Values by variable name. */
		assignment?: Record<string, string | number>;
	};
	/** `text`: CSP text; `first`: assignments to make first, e.g. "WA = red, Q = green". */
	backtracking: {
		preset?: string;
		text?: string;
		variableOrdering?: VariableOrdering;
		valueOrdering?: ValueOrdering;
		inference?: Inference;
		first?: string;
	};
	/**
	 * `text`: CSP text; `algorithm`: generalized arc consistency on the constraint
	 * network or AC-3; `arcs`: AC-3 arcs to check in order, e.g. "SA → NSW, NSW → SA".
	 */
	'arc-consistency': { preset?: string; text?: string; algorithm?: 'gac' | 'ac3'; arcs?: string };
	/** `text`: CSP text; `root`, `cutset`: variable names. */
	'csp-structure': {
		preset?: string;
		mode?: 'tree' | 'cutset';
		text?: string;
		root?: string;
		cutset?: string[];
	};
	/** `board`: the queens' rows, one digit per column ("3232"); `columns`: the columns moved, 0-based. */
	'min-conflicts': {
		preset?: string;
		board?: string;
		mode?: 'random' | 'manual';
		seed?: number;
		columns?: number[];
	};
	/** `table` uses the joint table text format (formatJointText); `tab` picks the computation. */
	probability: {
		preset?: string;
		table?: string;
		tab?: 'marginal' | 'conditional' | 'events' | 'independence' | 'chain';
	};
	/** Names of h and e and the probabilities P(h), P(e | h), P(e | ¬h) as typed (decimals, 5/365, 9.6%). */
	'bayes-rule': {
		preset?: string;
		h?: string;
		e?: string;
		prior?: string;
		likelihood?: string;
		falseAlarm?: string;
	};
	/** `corpus`: training documents, one per line as "class: text"; `source` 'slide' uses slide 26's parameters. */
	'naive-bayes': {
		preset?: string;
		source?: 'trained' | 'slide';
		corpus?: string;
		k?: number;
		message?: string;
	};
	/**
	 * `network` uses the network text format (formatNetwork); `tab` picks the computation;
	 * `xs`, `ys`, `given`: node names of the independence question (is X independent of Y given Z?).
	 */
	'bayes-net': {
		preset?: string;
		network?: string;
		tab?: 'independence' | 'counts' | 'joint' | 'inference' | 'ordering';
		xs?: string[];
		ys?: string[];
		given?: string[];
	};
	/**
	 * `data`: training points in the points text format (formatPoints), one `x y class`
	 * per line; `query`: the k-NN test example; `w`, `b`: the line sgn(w · x + b).
	 */
	classifiers: {
		preset?: string;
		tab?: 'supervised' | 'knn' | 'linear';
		data?: string;
		query?: [number, number];
		k?: number;
		tie?: 'nearest' | 'none';
		w?: [number, number];
		b?: number;
	};
	/**
	 * `records`: test records in the records text format (formatRecords), one
	 * `[name:] actual predicted` per line; `folds`: k of k-fold cross-validation.
	 */
	evaluation: {
		preset?: string;
		tab?: 'cycle' | 'cv' | 'grid' | 'matrix';
		records?: string;
		folds?: number;
	};
	/** `family`: the model whose complexity is varied; `noise`: label flips (0–0.5) or ε's spread. */
	overfitting: {
		preset?: string;
		tab?: 'complexity' | 'bias-variance' | 'mammals';
		family?: 'tree' | 'knn' | 'polynomial';
		noise?: number;
		seed?: number;
	};
	/**
	 * `points`: points text (formatPointsText; `centroid:` lines are the manual
	 * initial centroids, and set k with `init: 'manual'`); `k` for random and
	 * k-means++ initialization.
	 */
	'k-means': {
		preset?: string;
		points?: string;
		k?: number;
		init?: 'manual' | 'random' | 'kmeans++';
		seed?: number;
		metric?: 'euclidean' | 'manhattan';
		scaling?: 'none' | 'z-score' | 'min-max';
	};
	/**
	 * `points`: points text, optionally with a `matrix:` block (a proximity
	 * matrix, one row per point); `k`: the number of clusters at the cut.
	 */
	'hierarchical-clustering': {
		preset?: string;
		points?: string;
		linkage?: 'min' | 'max' | 'average' | 'centroid' | 'ward';
		k?: number;
	};
	/** `points`: points text (formatPointsText). */
	dbscan: {
		preset?: string;
		points?: string;
		eps?: number;
		minPts?: number;
		metric?: 'euclidean' | 'manhattan';
	};
	/**
	 * `data`: a data table in the data text format (formatDataset); `tree`: a
	 * tree in the tree text format (formatTreeText), shown instead of the
	 * learned tree; `view`: the tab to open.
	 */
	'decision-tree': {
		preset?: string;
		view?: 'build' | 'classify' | 'prune' | 'regions' | 'impurity';
		data?: string;
		tree?: string;
		algorithm?: 'id3' | 'hunt';
		measure?: 'entropy' | 'gini' | 'misclassification';
	};
	/**
	 * `view`: the tab to open; `n`, `eps`: the number of base classifiers (odd) and
	 * their error rate; `data`: 1-D data text, an `x:` row and a `y:` row of 1 and -1
	 * (formatData1D), used by the bagging and AdaBoost views.
	 */
	ensembles: {
		preset?: string;
		view?: 'why' | 'construct' | 'bagging' | 'boosting' | 'compare';
		n?: number;
		eps?: number;
		data?: string;
	};
	/**
	 * `data`: a data table in the data text format (formatDataset); `trees`: forest
	 * size (1–30); `m`: features drawn at each split (omit for ⌊√d⌋); `bootstrap`:
	 * bootstrap samples (default true); `view`: the tab to open.
	 */
	'random-forest': {
		preset?: string;
		view?: 'build' | 'vote' | 'curves' | 'compare';
		data?: string;
		trees?: number;
		m?: number;
		bootstrap?: boolean;
		seed?: number;
	};
	/**
	 * `x`, `w`: a neuron's inputs and weights (both or neither, 1–6 each); `table`: a
	 * two-input truth table, outputs for (0,0), (0,1), (1,0), (1,1) ("0110" is XOR);
	 * `lineW1`, `lineW2`, `lineB`: the line w1·x1 + w2·x2 + b drawn on its plot (|value| ≤ 100).
	 */
	neuron: {
		preset?: string;
		x?: number[];
		w?: number[];
		b?: number;
		activation?: 'sgn' | 'sigmoid' | 'relu';
		table?: string;
		lineW1?: number;
		lineW2?: number;
		lineB?: number;
	};
	/**
	 * `weights`: the nine weights of the 2-2-1 network (x1→H1, x2→H1, bias→H1, x1→H2,
	 * x2→H2, bias→H2, H1→O, H2→O, bias→O); `names` and `scores`: softmax classes and their
	 * raw scores; `points`: training points as `x1 x2 class` lines (with `dataset: 'custom'`).
	 */
	'neural-network': {
		preset?: string;
		tab?: 'forward' | 'activations' | 'softmax' | 'training';
		weights?: number[];
		names?: string[];
		scores?: number[];
		temperature?: number;
		correct?: number;
		dataset?:
			'xor' | 'and' | 'or' | 'blobs' | 'xor-blobs' | 'circle' | 'spiral' | 'three-blobs' | 'custom';
		points?: string;
	};
	/**
	 * `start`, `alpha`, `steps`: gradient descent on loss = w² from w = start; `examples`,
	 * `batch`, `epochs`: the mini-batch counts.
	 */
	'gradient-descent': {
		preset?: string;
		start?: number;
		alpha?: number;
		steps?: number;
		examples?: number;
		batch?: number;
		epochs?: number;
	};
	/**
	 * `text`: BPE training text; `input`: text to tokenize with the learned merges; `count`: text
	 * for the token-count rules of thumb.
	 */
	tokenizer: {
		preset?: string;
		text?: string;
		merges?: number;
		tie?: 'older' | 'first' | 'alphabetical';
		naming?: 'letters' | 'joined';
		input?: string;
		count?: string;
	};
	/**
	 * `dist`: next-token distribution text, one "token number" line each; `prompt`: a toy-model
	 * prompt id; `maxTokens`: passes of the run (1–8); `pairs`: text for the training pairs.
	 */
	decoding: {
		preset?: string;
		dist?: string;
		kind?: 'probabilities' | 'scores';
		method?: 'greedy' | 'sampling' | 'top-k' | 'top-p';
		temperature?: number;
		k?: number;
		p?: number;
		seed?: number;
		prompt?: string;
		maxTokens?: number;
		pairs?: string;
	};
	/**
	 * `input`: attention text (a query, then each word's key and value); `sentence`: causal-mask
	 * tokens; `row`: the selected matrix row (0-based, at most 9); `view`: what the matrix shows;
	 * `scores`: the matrix's scores from invented vectors or all equal.
	 */
	attention: {
		preset?: string;
		input?: string;
		scale?: boolean;
		sentence?: string;
		row?: number;
		view?: 'mask' | 'scores' | 'weights';
		scores?: 'toy' | 'equal';
	};
	mdp: {
		preset?: string;
		/** Grid text: one line per row from the top; `.` open, `#` wall, `S` start, a number an exit. */
		world?: string;
		stepReward?: number;
		gamma?: number;
		/** Chance of moving as intended (0.8); each side gets half the rest. */
		forward?: number;
		algorithm?: 'vi' | 'pi';
		/** Policy iteration's starting policy: U/D/L/R per state row by row from the top, `.` for exits. */
		policy?: string;
	};
	'q-learning': {
		preset?: string;
		/** `corridor` (slide 32) or `grid` (the grid world given by `world`). */
		problem?: 'corridor' | 'grid';
		/** Grid text, as for `mdp`. */
		world?: string;
		alpha?: number;
		epsilon?: number;
		episodes?: number;
		seed?: number;
	};
	/** `scores`: a GRPO group, one 0/1 score per sampled answer ("10110101"). */
	rlhf: { preset?: string; scores?: string };
}

export type LinkSlug = keyof LinkStates;

/**
 * URL of `slug` opened on `state`, or null when that tool is not part of the
 * site (so callers can hide the link rather than point at a missing page).
 */
export function toolLink<S extends LinkSlug>(slug: S, state: LinkStates[S]): string | null {
	if (!toolBySlug(slug)) return null;
	return `${toolHref(slug)}#${encode(state)}`;
}
