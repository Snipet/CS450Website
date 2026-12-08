/**
 * The corridor panel's sentences (slide 20): for each sweep, the backups of the squares
 * whose value changed — "Sweep 1: V(C) = 0 + 0.9 × 10 = 9" — or "no value changes: done".
 */
import { backup, isExit, type Mdp, type ValueIterationResult } from '$lib/theory/rl';
import { backupArithmetic } from './describe';

/** At most this many squares are written out per sweep. */
const PER_SWEEP = 3;
/** Sweeps written out (the table lists them all). */
const MAX_LINES = 8;

export function corridorLines(mdp: Mdp, run: ValueIterationResult): string[] {
	const lines: string[] = [];
	for (let k = 1; k < run.sweeps.length && lines.length < MAX_LINES; k++) {
		const prev = run.sweeps[k - 1].values;
		const now = run.sweeps[k].values;
		const changed = mdp.states
			.map((_, s) => s)
			.filter((s) => !isExit(mdp, s) && now[s] !== prev[s]);
		if (!changed.length) {
			lines.push(`Sweep ${k}: no value changes, so stop (done).`);
			break;
		}
		const parts = [...changed]
			.reverse()
			.slice(0, PER_SWEEP)
			.map((s) => {
				const b = backup(mdp, prev, s);
				return `V(${mdp.states[s]}) = ${backupArithmetic(mdp, b.actions[b.best[0]])}`;
			});
		const more = changed.length > PER_SWEEP ? `; ${changed.length - PER_SWEEP} more` : '';
		lines.push(`Sweep ${k}: ${parts.join('; ')}${more}.`);
	}
	return lines;
}
