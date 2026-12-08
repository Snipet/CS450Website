/**
 * One sentence per step of the Q-learning tool, in the slides' words:
 *
 * | Step     | Sentence                                                                                                         |
 * | -------- | ---------------------------------------------------------------------------------------------------------------- |
 * | start    | All Q values start at 0. Episode 1 starts at A.                                                                   |
 * | update   | Episode 1, step 3: in C the agent takes Right (it always walks Right) and lands in Goal (10) with r = 0. Target …  |
 *
 * Action choices: "it always walks Right", "the best Q value", "a tie among the best Q values, broken at random",
 * "a random action (exploring, probability ε = 0.1)".
 */
import type { ActionChoice } from '$lib/theory/rl';
import { formatNumber } from './format';
import { placeLabel, qName, type QSetup } from './view';

const CHOICE: Record<ActionChoice, (epsilon: number) => string> = {
	fixed: () => 'it always walks Right',
	greedy: () => 'the best Q value',
	tie: () => 'a tie among the best Q values, broken at random',
	explore: (e) => `a random action: exploring, probability ε = ${formatNumber(e)}`
};

export function describeStep(setup: QSetup, index: number): string {
	const { mdp, run } = setup;
	const i = Math.max(0, Math.min(index, run.steps.length));
	if (i === 0) {
		if (!run.steps.length) return 'No experience: the start is an exit.';
		return `All Q values start at ${formatNumber(run.options.initialQ)}. Episode 1 starts at ${placeLabel(mdp, mdp.start)}.`;
	}
	const st = run.steps[i - 1];
	const target =
		run.options.rule === 'sarsa' && st.nextAction !== null
			? `r + γ Q(s′, a′) with a′ = ${mdp.actions[st.nextAction]}`
			: st.terminal
				? `r + γ × ${formatNumber(st.nextValue)} (the exit’s value)`
				: 'r + γ max Q(s′, ·)';
	const parts = [
		`Episode ${st.episode}, step ${st.t}: in ${placeLabel(mdp, st.state)} the agent takes ${mdp.actions[st.action]} (${CHOICE[st.choice](run.options.epsilon)})`,
		st.move !== mdp.actions[st.action] ? `, slips ${st.move},` : '',
		` and lands in ${placeLabel(mdp, st.next)} with r = ${formatNumber(st.reward)}.`,
		` Target ${target} = ${formatNumber(st.reward)} + ${formatNumber(mdp.gamma)} × ${formatNumber(st.nextValue)} = ${formatNumber(st.target)};`,
		` TD error ${formatNumber(st.target)} − ${formatNumber(st.old)} = ${formatNumber(st.tdError)};`,
		` ${qName(mdp, st.state, st.action)} ← ${formatNumber(st.old)} + ${formatNumber(st.alpha)} × ${formatNumber(st.tdError)} = ${formatNumber(st.value)}.`
	];
	if (st.terminal) parts.push(' The episode ends.');
	else if (i === run.steps.length || run.steps[i].episode !== st.episode)
		parts.push(' The episode is cut off here.');
	return parts.join('');
}
