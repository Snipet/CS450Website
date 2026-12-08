import { describe, expect, it } from 'vitest';
import {
	EPISODE_PROMPT,
	EPISODE_TOKENS,
	MAX_GROUP,
	MIN_GROUP,
	describeEpisodeStep,
	episodeSteps,
	formatScores,
	linePath,
	linear,
	niceDomain,
	niceStep,
	parseScores,
	resizeGroup,
	ticks,
	toggleScore
} from './view';

describe('GRPO groups as text', () => {
	it('parse, format, toggle and resize', () => {
		expect(parseScores('10110101')).toEqual([1, 0, 1, 1, 0, 1, 0, 1]);
		expect(formatScores([1, 0, 1])).toBe('101');
		expect(toggleScore('101', 1)).toBe('111');
		expect(resizeGroup('10', -1)).toBe('10');
		expect(resizeGroup('101', -1)).toBe('10');
		expect(resizeGroup('10', 1)).toBe('100');
		expect(resizeGroup('1'.repeat(MAX_GROUP), 1).length).toBe(MAX_GROUP);
		expect(MIN_GROUP).toBe(2);
	});
});

describe('the episode (slide 44)', () => {
	const steps = episodeSteps();

	it('has one step per token, then the end with the checker’s reward', () => {
		expect(steps.length).toBe(EPISODE_TOKENS.length + 1);
		expect(steps[0]).toEqual({
			index: 0,
			state: EPISODE_PROMPT,
			action: '3x',
			reward: 0,
			done: false
		});
		expect(steps[2].state).toBe(`${EPISODE_PROMPT} 3x =`);
		expect(steps.at(-1)).toMatchObject({ action: null, reward: 1, done: true });
		expect(steps.slice(0, -1).every((s) => s.reward === 0)).toBe(true);
		expect(episodeSteps(['x', '=', '4']).at(-1)!.reward).toBe(0);
	});

	it('describes each step', () => {
		expect(describeEpisodeStep(steps, 0)).toBe(
			'Step 1: state = “Solve: 3x + 5 = 20”. The policy (the LLM) gives a probability to every next token; the action is the token “3x”. Reward so far: 0 (it comes only at the end).'
		);
		expect(describeEpisodeStep(steps, 99)).toMatch(/^End of the episode: .* gives reward 1/);
	});
});

describe('chart geometry', () => {
	it('maps, ticks and draws', () => {
		const s = linear([0, 10], [0, 100]);
		expect(s(5)).toBe(50);
		expect(s.domain).toEqual([0, 10]);
		expect(linear([1, 1], [0, 10])(1)).toBe(0);
		expect(ticks(0.4, 1.8, 0.2)).toEqual([0.4, 0.6, 0.8, 1, 1.2, 1.4, 1.6, 1.8]);
		expect(
			linePath([
				[0, 0],
				[1.26, 2.04]
			])
		).toBe('M0 0 L1.3 2');
		expect(niceStep(0, 1.2, 4)).toBe(0.2);
		expect(niceStep(-1.8, 0, 4)).toBe(0.5);
		expect(niceStep(0, 0)).toBe(0.2);
		expect(niceDomain(-1.8, 0, 0.5)).toEqual([-2, 0]);
		expect(niceDomain(0, 0, 1)).toEqual([-1, 1]);
	});
});
