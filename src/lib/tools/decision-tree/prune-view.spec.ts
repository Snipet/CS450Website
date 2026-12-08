import { describe, expect, it } from 'vitest';
import {
	MAMMAL_DATA,
	MODEL_M1,
	parseDataset,
	parseTreeText,
	reducedErrorPrune
} from '$lib/theory/trees';
import { pruneViewSteps } from './prune-view';

describe('pruneViewSteps', () => {
	it('start, one step per internal node, end, with the running count of correct predictions', () => {
		const d = parseDataset(MAMMAL_DATA.replace('\ntest:\n', '\nvalidation:\n')).data!;
		const t = parseTreeText(MODEL_M1, d.attributes, d.classes).tree!;
		const steps = pruneViewSteps(reducedErrorPrune(t, d, d.validation));
		expect(steps.map((s) => [s.kind, s.step?.node ?? null, s.pruned, s.correct])).toEqual([
			['start', null, [], 7],
			['consider', 2, [2], 9],
			['consider', 1, [2], 9],
			['consider', 0, [2], 9],
			['end', null, [2], 9]
		]);
	});
});
