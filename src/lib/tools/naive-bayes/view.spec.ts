import { describe, expect, it } from 'vitest';
import { SPAM_PARAMETERS } from '$lib/theory/probability';
import { HAND_CORPUS } from './presets';
import {
	buildModel,
	classifyMessage,
	likelihoodText,
	stepCount,
	windowAround,
	wordsIn
} from './view';

const hand = (k: number) =>
	buildModel({ source: 'trained', corpus: HAND_CORPUS, k, message: '' }).model!;

describe('buildModel', () => {
	it('trains on the corpus or takes slide 26’s parameters', () => {
		expect(buildModel({ source: 'slide', corpus: '', k: 1, message: '' }).model).toBe(
			SPAM_PARAMETERS
		);
		const m = hand(1);
		expect(m.kind).toBe('trained');
		const bad = buildModel({ source: 'trained', corpus: 'no colon here', k: 1, message: '' });
		expect(bad.model).toBeNull();
		expect(bad.diagnostics[0].severity).toBe('error');
	});
});

describe('classifyMessage', () => {
	it('keeps running products and logs per class', () => {
		const v = classifyMessage(hand(1), 'money at noon now');
		expect(stepCount(v)).toBe(6);
		expect(v.products[0]).toHaveLength(5);
		expect(v.products[0][4]).toBeCloseTo(5e-5, 15);
		expect(v.products[1][4]).toBeCloseTo((0.5 * 18) / 130321, 15);
		expect(v.logs[0][0]).toBeCloseTo(Math.log(0.5), 12);
		expect([wordsIn(v, 0), wordsIn(v, 2), wordsIn(v, 5), wordsIn(v, 99)]).toEqual([0, 2, 4, 4]);
	});
});

describe('likelihoodText', () => {
	it('shows the smoothed estimate as on slide 28', () => {
		expect(likelihoodText(hand(1), 1, 'now')).toBe('(0 + 1) / (8 + 11) = 0.0526');
		expect(likelihoodText(hand(0), 0, 'now')).toBe('1 / 9 = 0.111');
		expect(likelihoodText(hand(0.5), 0, 'now')).toBe('(1 + 0.5) / (9 + 0.5 × 11) = 0.103');
		expect(likelihoodText(SPAM_PARAMETERS, 0, 'the')).toBe('0.0156');
		expect(likelihoodText(SPAM_PARAMETERS, 0, 'with')).toBe('0.0080');
		expect(likelihoodText(SPAM_PARAMETERS, 1, 'you')).toBe('—');
	});
});

describe('windowAround', () => {
	it('follows the current word in long messages', () => {
		expect(windowAround(10, 3)).toEqual([0, 10]);
		expect(windowAround(100, 0)).toEqual([0, 30]);
		expect(windowAround(100, 50)).toEqual([35, 65]);
		expect(windowAround(100, 99)).toEqual([70, 100]);
	});
});
