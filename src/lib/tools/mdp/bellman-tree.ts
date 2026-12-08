/**
 * The Bellman equation as a game tree (slide 17): a max node for the square (you choose
 * the action), a chance node per action (the world picks the outcome; take the average),
 * and a leaf per outcome with its probability and V(s′). Positions in drawing units.
 */
import { placeName, type GridMdp, type StateBackup } from '$lib/theory/rl';
import { formatNumber, formatValue } from './format';

export const LEAF_WIDTH = 46;
export const GROUP_GAP = 14;
export const ROW_Y = { root: 26, chance: 96, leaf: 168 } as const;

export interface TreeLeaf {
	x: number;
	probability: string;
	/** Where the outcome lands and its value: "+1", "stay 0.918", "(3,2) 0.660". */
	place: string;
	value: string;
}

export interface TreeChance {
	x: number;
	action: string;
	/** The action's expected value. */
	value: string;
	best: boolean;
	leaves: TreeLeaf[];
}

export interface BellmanTreeLayout {
	width: number;
	height: number;
	root: { x: number; label: string; value: string };
	chances: TreeChance[];
}

export function bellmanTree(mdp: GridMdp, b: StateBackup): BellmanTreeLayout {
	let x = GROUP_GAP / 2;
	const chances: TreeChance[] = b.actions.map((a) => {
		const leaves = a.terms.map((t) => {
			const lx = x + LEAF_WIDTH / 2;
			x += LEAF_WIDTH;
			const exit = mdp.exits[t.outcome.to] !== null;
			return {
				x: lx,
				probability: formatNumber(t.outcome.probability, 4),
				place: exit
					? placeName(mdp, t.outcome.to)
					: t.outcome.stay
						? 'stay'
						: mdp.states[t.outcome.to],
				value: exit ? '' : formatValue(t.next)
			};
		});
		x += GROUP_GAP;
		return {
			x: leaves.reduce((sum, l) => sum + l.x, 0) / Math.max(1, leaves.length),
			action: mdp.actions[a.action],
			value: formatValue(a.value),
			best: b.best.includes(a.action),
			leaves
		};
	});
	const width = Math.max(x - GROUP_GAP / 2, 2 * LEAF_WIDTH);
	return {
		width,
		height: ROW_Y.leaf + 40,
		root: {
			x: chances.length ? chances.reduce((s, c) => s + c.x, 0) / chances.length : width / 2,
			label: mdp.states[b.state],
			value: formatValue(b.value)
		},
		chances
	};
}
