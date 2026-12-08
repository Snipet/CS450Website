/**
 * Plans typed as moves ("Up, Up, Right, Right, Right" or "U U R R R") for the fixed-plan
 * panel (slide 8).
 */
import { GRID_ACTIONS } from '$lib/theory/rl';

/** Slide 8's plan. */
export const PLAN_TEXT = 'Up, Up, Right, Right, Right';
export const MAX_PLAN = 30;

/** Action indices in GRID_ACTIONS order, or an error message. */
export function parsePlan(text: string): { actions: number[] | null; error: string | null } {
	const words = text.split(/[\s,;]+/).filter(Boolean);
	if (!words.length) return { actions: null, error: 'Type at least one move.' };
	if (words.length > MAX_PLAN) return { actions: null, error: `At most ${MAX_PLAN} moves.` };
	const actions: number[] = [];
	for (const w of words) {
		const a = GRID_ACTIONS.findIndex(
			(name) => name.toLowerCase() === w.toLowerCase() || name[0] === w.toUpperCase()
		);
		if (a < 0) return { actions: null, error: `“${w}” is not a move: use Up, Down, Left, Right.` };
		actions.push(a);
	}
	return { actions, error: null };
}
