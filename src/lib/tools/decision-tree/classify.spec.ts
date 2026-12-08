import { describe, expect, it } from 'vitest';
import {
	LOAN_DATA,
	LOAN_MODEL_1,
	TENNIS_DATA,
	annotateTree,
	parseDataset,
	parseTreeText
} from '$lib/theory/trees';
import { defaultRecord, fitsRecord, recordText, recordValues, walkAt, walkSteps } from './classify';

const loan = parseDataset(LOAN_DATA).data!;
const model1 = parseTreeText(LOAN_MODEL_1, loan.attributes, loan.classes).tree!;

describe('records', () => {
	it('reads and writes record values', () => {
		expect(recordText(loan.test[0], loan.attributes)).toEqual(['No', 'Married', '80K']);
		expect(recordValues(['No', 'Married', '80K'], loan.attributes)).toEqual(['No', 'Married', 80]);
		expect(recordValues(['?', '', '85'], loan.attributes)).toEqual([null, null, 85]);
		expect(recordValues(['No', 'Married', 'lots'], loan.attributes)).toEqual([
			'No',
			'Married',
			null
		]);
	});

	it('starts with the first test record, else the first training example', () => {
		expect(defaultRecord(loan)).toEqual(['No', 'Married', '80K']);
		const tennis = parseDataset(TENNIS_DATA).data!;
		expect(defaultRecord(tennis)).toEqual(['Sunny', 'Hot', 'High', 'Weak']);
		expect(defaultRecord({ ...tennis, training: [] })).toEqual(['?', '?', '?', '?']);
	});

	it('checks a record against the attributes', () => {
		expect(fitsRecord(['No', 'Married', '80K'], loan.attributes)).toBe(true);
		expect(fitsRecord(['No', '?', '80'], loan.attributes)).toBe(true);
		expect(fitsRecord(['No', 'Widowed', '80K'], loan.attributes)).toBe(false);
		expect(fitsRecord(['No'], loan.attributes)).toBe(false);
		expect(fitsRecord(['No', 'Married', 'x'], loan.attributes)).toBe(false);
	});
});

describe('walking the tree (Decision Trees, slides 8–13)', () => {
	it('the slide 8 record takes six steps: start, read, follow, read, follow, leaf', () => {
		const steps = walkSteps(model1, loan.attributes, ['No', 'Married', 80]);
		expect(steps.map((s) => s.kind)).toEqual(['start', 'read', 'follow', 'read', 'follow', 'leaf']);
		expect(steps[1]).toEqual({
			kind: 'read',
			node: 0,
			from: 0,
			attribute: 'Home Owner',
			value: 'No'
		});
		expect(steps[3].value).toBe('Married');
		expect(walkAt(steps, 0)).toEqual({ visited: [0], edges: [], current: 0, attribute: null });
		expect(walkAt(steps, 1).attribute).toBe('Home Owner');
		expect(walkAt(steps, 5)).toEqual({
			visited: [0, 2, 6],
			edges: [2, 6],
			current: 6,
			attribute: null
		});
		expect(walkAt(steps, 99).current).toBe(6);
	});

	it('stops where no branch matches (80K is neither < 80K nor > 80K)', () => {
		const annotated = annotateTree(model1, loan, loan.training);
		const steps = walkSteps(annotated, loan.attributes, ['No', 'Single', 80]);
		expect(steps.map((s) => s.kind)).toEqual([
			'start',
			'read',
			'follow',
			'read',
			'follow',
			'read',
			'no-branch'
		]);
		expect(walkAt(steps, 6).attribute).toBe('Annual Income');
	});

	it('handles a single leaf and an unknown attribute', () => {
		const leaf = parseTreeText('No').tree!;
		expect(walkSteps(leaf, loan.attributes, [])).toEqual([
			{ kind: 'start', node: 0 },
			{ kind: 'leaf', node: 0 }
		]);
		const odd = parseTreeText('Color?\n  red: No\n  blue: Yes').tree!;
		expect(walkSteps(odd, loan.attributes, ['No', 'Married', 80]).map((s) => s.kind)).toEqual([
			'start',
			'unknown-attribute'
		]);
	});
});
