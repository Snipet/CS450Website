/**
 * Presets of the CSP structure tool (Constraint Satisfaction Problems,
 * slides 43–48).
 */
import type { Preset } from '$lib/components/ui/types';
import { AUSTRALIA_TEXT, TREE_TEXT } from '$lib/theory/csp';
import type { StructureScenario } from './state';

const TREE = 'Tree-structured CSPs';
const CUTSET = 'Nearly tree-structured CSPs';

export const STRUCTURE_PRESETS: readonly Preset<StructureScenario>[] = [
	{
		id: 'tree',
		group: TREE,
		label: 'Tree-structured CSP',
		description:
			'Root A, order A, B, C, D, E, F. Backward removal crosses out blue from D, green from B and blue from A; the forward phase then assigns A = red, B = blue, C = green, D = red, E = blue, F = blue (the first consistent value each time).',
		cite: { deck: 'csp', slide: [43, 46] },
		value: { mode: 'tree', text: TREE_TEXT, root: 'A', pick: 'first', cutset: [] }
	},
	{
		id: 'tree-slide-46',
		group: TREE,
		label: 'The values slide 46 picks',
		description:
			'The same run taking the last consistent value each time: D = green and E = blue, as circled on slide 46. The slide gives no rule for the choice; D = red is just as valid.',
		cite: { deck: 'csp', slide: 46 },
		value: { mode: 'tree', text: TREE_TEXT, root: 'A', pick: 'last', cutset: [] }
	},
	{
		id: 'cutset',
		group: CUTSET,
		label: 'Cutset conditioning, cutset {SA}',
		description:
			'Removing SA leaves the path WA – NT – Q – NSW – V and T: a tree. Each of the three values of SA prunes its neighbors’ domains, and the tree algorithm solves the rest.',
		cite: { deck: 'csp', slide: 48 },
		value: { mode: 'cutset', text: AUSTRALIA_TEXT, root: 'WA', pick: 'first', cutset: ['SA'] }
	}
];

export const presetById = (id: string): StructureScenario | null => {
	const p = STRUCTURE_PRESETS.find((x) => x.id === id);
	return p ? { ...p.value, cutset: [...p.value.cutset] } : null;
};

export function matchPreset(s: StructureScenario): Preset<StructureScenario> | undefined {
	return STRUCTURE_PRESETS.find((p) => {
		const v = p.value;
		if (v.mode !== s.mode || v.text !== s.text) return false;
		return s.mode === 'tree'
			? v.root === s.root && v.pick === s.pick
			: [...v.cutset].sort().join() === [...s.cutset].sort().join();
	});
}
