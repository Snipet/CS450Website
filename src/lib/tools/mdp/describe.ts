/**
 * Sentences and arithmetic of the MDP tool, in the slides' words and number style:
 *
 * | Step              | Sentence                                                                                                  |
 * | ----------------- | --------------------------------------------------------------------------------------------------------- |
 * | sweep 0           | Start: every square is worth 0 and the exits keep +1 and −1. Each sweep backs up every square …            |
 * | sweep k           | Sweep 2: every square is backed up from the values after sweep 1. Largest change: 0.600 at (2,3). …        |
 * | last sweep        | Sweep 37: no value changes by more than 10⁻⁹: stop. The values are V*; π(s) is the action …                 |
 * | evaluate          | Round 1, evaluate: Vπ of the starting policy (no max: one linear equation per square). Start (1,1) …        |
 * | improve           | Round 1, improve: (1,1) switches Right → Up (0.673 > 0.508).                                               |
 * | improve, no change| Round 4, improve: no square has a better action: the policy is optimal and Vπ = V*.                         |
 *
 * Backups are written as on slides 18 and 22: "0.8(−0.04 + 1) + 0.1(−0.04 + 0.918) +
 * 0.1(−0.04 + 0.660) = 0.918"; with γ < 1 the value is multiplied: "0.8(0 + 0.9 × 10)".
 */
import {
	isExit,
	placeName,
	type ActionBackup,
	type BackupTerm,
	type GridMdp
} from '$lib/theory/rl';
import { formatNumber, formatSigned, formatTolerance, formatValue } from './format';
import type { MdpRun } from './view';

const MINUS = '−';

/** A value in arithmetic: short when exact to three decimals (0.76, 0.04, 1), else 0.918. */
export function shortValue(v: number): string {
	if (!Number.isFinite(v)) return formatValue(v);
	const rounded = Number(v.toFixed(3));
	return Math.abs(rounded - v) < 1e-12 ? formatNumber(v, 3) : formatValue(v, 3);
}

/** "−0.04 + 0.918", "−0.04 − 1", "0 + 0.9 × 10", "−0.04 + 0.9 × (−0.04)". */
function rewardPlusValue(mdp: GridMdp | { gamma: number }, t: BackupTerm): string {
	const r = formatNumber(t.reward, 4);
	if (mdp.gamma === 1) {
		const sign = t.next < 0 ? MINUS : '+';
		return `${r} ${sign} ${shortValue(Math.abs(t.next))}`;
	}
	const v = t.next < 0 ? `(${shortValue(t.next)})` : shortValue(t.next);
	return `${r} + ${formatNumber(mdp.gamma, 4)} × ${v}`;
}

/** One action's backup as arithmetic: "0.8(−0.04 + 1) + 0.1(−0.04 + 0.918) + … = 0.918". */
export function backupArithmetic(mdp: GridMdp | { gamma: number }, b: ActionBackup): string {
	const parts = b.terms.map((t) =>
		t.outcome.probability === 1
			? rewardPlusValue(mdp, t)
			: `${formatNumber(t.outcome.probability, 4)}(${rewardPlusValue(mdp, t)})`
	);
	return `${parts.join(' + ')} = ${shortValue(b.value)}`;
}

/** Where an outcome lands: "+1", "stay (0.918)", "(3,2) (0.660)". */
export function outcomeTarget(mdp: GridMdp, t: BackupTerm): string {
	const to = t.outcome.to;
	if (isExit(mdp, to)) return placeName(mdp, to);
	const where = t.outcome.stay ? 'stay' : mdp.states[to];
	return `${where} (${formatValue(t.next)})`;
}

/** The outcomes of an action as slide 22 lists them: "0.8 → +1, 0.1 → stay (0.918), …". */
export function outcomesText(mdp: GridMdp, b: ActionBackup): string {
	return b.terms
		.map((t) => `${formatNumber(t.outcome.probability, 4)} → ${outcomeTarget(mdp, t)}`)
		.join(', ');
}

/** The exits in prose: "+1 and −1", "+1, −1 and +10". */
export function exitsText(mdp: GridMdp): string {
	const values = mdp.exits.flatMap((e) => (e === null ? [] : [formatSigned(e)]));
	if (!values.length) return '';
	if (values.length === 1) return values[0];
	return `${values.slice(0, -1).join(', ')} and ${values[values.length - 1]}`;
}

/** A list of names in prose: "(1,1)", "(1,1) and (2,1)", "(1,1), (2,1) and (3,1)". */
export function nameList(names: readonly string[], max = 6): string {
	const shown = names.length > max ? [...names.slice(0, max), `${names.length - max} more`] : names;
	if (shown.length <= 1) return shown.join('');
	return `${shown.slice(0, -1).join(', ')} and ${shown[shown.length - 1]}`;
}

/** A change per sweep: 0.600, or 4.2 × 10⁻¹⁰ when tiny. */
export function formatChange(c: number): string {
	if (c === 0) return '0';
	if (c >= 0.001) return formatValue(c, 3);
	const exp = Math.floor(Math.log10(c));
	const mant = c / 10 ** exp;
	return `${mant.toFixed(1)} × ${formatTolerance(10 ** exp)}`;
}

const actionName = (mdp: GridMdp, a: number | null) => (a === null ? '—' : mdp.actions[a]);

/** V of a square in the slides' style: "V(3,3)" for the square (3,3), "V(A)" for A. */
export function valueOf(name: string, symbol = 'V'): string {
	return name.startsWith('(') ? `${symbol}${name}` : `${symbol}(${name})`;
}

export function describeStep(run: MdpRun, step: number): string {
	const { mdp } = run;
	if (run.pi) {
		const rounds = run.pi.rounds;
		const round = rounds[Math.min(rounds.length - 1, Math.floor(step / 2))];
		const start = mdp.start;
		const startText = `Start ${mdp.states[start]} is ${round.index === 1 ? 'worth' : 'now worth'} ${formatValue(round.values[start])}.`;
		if (step % 2 === 0)
			return round.index === 1
				? `Round 1, evaluate: compute Vπ of the starting policy (no max, so one linear equation per square). ${startText}`
				: `Round ${round.index}, evaluate: Vπ of the improved policy. ${startText}`;
		if (round.changes.length)
			return `Round ${round.index}, improve: switch each square to its best action under Vπ: ${round.changes
				.map(
					(c) =>
						`${mdp.states[c.state]} ${actionName(mdp, c.from)} → ${actionName(mdp, c.to)} (${formatValue(c.toValue)} > ${formatValue(c.fromValue)})`
				)
				.join('; ')}.`;
		return run.pi.converged
			? `Round ${round.index}, improve: no square has a better action, so the policy stops changing: it is optimal, and Vπ = V*.`
			: `Round ${round.index}, improve: no single switch makes the infinite values finite, so policy iteration stops here.`;
	}
	const { sweeps, converged, tolerance, policyStableFrom } = run.vi;
	const k = Math.min(step, sweeps.length - 1);
	if (k === 0) {
		const exits = exitsText(mdp);
		return `Start: every square is worth 0${exits ? ` and the exits keep ${exits}` : ''}. Each sweep computes V′(s) = maxₐ Σ P(s′|s,a)[R + γV(s′)] for every square from the previous values.`;
	}
	const sweep = sweeps[k];
	const last = k === sweeps.length - 1;
	if (last && converged)
		return `Sweep ${k}: no value changes by more than ${formatTolerance(tolerance)} (largest change ${formatChange(sweep.change)}), so stop. The values are V*, and π(s) is the action that achieved the max in each square${policyStableFrom < k ? `; the greedy policy has not changed since sweep ${policyStableFrom}` : ''}.`;
	const prev = sweeps[k - 1];
	const parts = [
		`Sweep ${k}: every square is backed up from the values after sweep ${k - 1}.`,
		`Largest change: ${formatChange(sweep.change)}${sweep.changedMost !== null ? ` at ${mdp.states[sweep.changedMost]}` : ''}.`
	];
	const changed = sweep.policy.flatMap((a, s) => (a !== prev.policy[s] ? [mdp.states[s]] : []));
	if (changed.length) parts.push(`The greedy policy changes at ${nameList(changed)}.`);
	if (k === policyStableFrom) parts.push('From here on it no longer changes.');
	if (last) parts.push('The run stops here (the limit for this run).');
	return parts.join(' ');
}
