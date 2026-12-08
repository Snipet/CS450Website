import { describe, expect, it } from 'vitest';
import { describeFrequencies, describeResult, describeStep } from './describe';
import { presetById } from './presets';
import { analyze } from './view';

const a = analyze(presetById('wedding')!.value);

describe('describeStep', () => {
	it('says what each derivation line does', () => {
		expect([0, 1, 2, 3, 4].map((i) => describeStep(a, i))).toEqual([
			'Bayes’ rule: the posterior P(rain | predict) is the likelihood P(predict | rain) times the prior P(rain), divided by the evidence P(predict).',
			'Law of total probability: P(predict) = P(predict | rain) P(rain) + P(predict | ¬rain) P(¬rain).',
			'The numbers: P(rain) = 0.0137, so P(¬rain) = 1 − 0.0137 = 0.986; P(predict | rain) = 0.9; P(predict | ¬rain) = 0.1.',
			'Multiply: P(predict | rain) P(rain) = 0.0123 and P(predict | ¬rain) P(¬rain) = 0.0986, so P(predict) = 0.111.',
			'Divide: P(rain | predict) = 0.0123 / 0.111 = 0.111.'
		]);
	});

	it('handles inputs with problems', () => {
		const bad = analyze({ ...presetById('wedding')!.value, prior: 'x' });
		expect(describeStep(bad, 2)).toMatch(/fix the inputs/);
		expect(describeStep(bad, 3)).toMatch(/fix the inputs/);
		expect(describeStep(bad, 4)).toMatch(/fix the inputs/);
		expect(describeResult(bad)).toMatch(/problems/);
		expect(describeFrequencies(bad, 'days')).toBe('');
	});
});

describe('summaries', () => {
	it('compares posterior and prior, and reads the counts', () => {
		expect(describeResult(a)).toBe(
			'Observing predict raises the probability of rain from the prior 0.0137 to the posterior 0.111.'
		);
		expect(describeFrequencies(a, 'days')).toBe(
			'Of 730 days, 81 have predict: 9 with rain and 72 with ¬rain. So P(rain | predict) = 9 / 81 = 0.111.'
		);
		const lower = analyze({ ...presetById('wedding')!.value, likelihood: '0.05' });
		expect(describeResult(lower)).toMatch(/lowers/);
		const same = analyze({ ...presetById('wedding')!.value, likelihood: '0.1' });
		expect(describeResult(same)).toMatch(/does not change/);
		const tenK = analyze({ ...presetById('screening')!.value, population: 10_000 });
		expect(describeFrequencies(tenK, 'women')).toMatch(/80 with cancer and 950.4 with ¬cancer/);
	});
});
