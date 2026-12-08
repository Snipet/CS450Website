import { describe, expect, it } from 'vitest';
import {
	LOAN_DATA,
	MAMMAL_DATA,
	RESTAURANT_DATA,
	TENNIS_DATA,
	formatTreeText,
	parseDataset
} from '$lib/theory/trees';
import {
	type BuildSettings,
	choicePath,
	gainRows,
	learnOptions,
	nodeName,
	nodePath,
	pathKey,
	resolveSplit,
	rowsAt,
	runBuild,
	splitKey,
	thresholdTable,
	withChoice
} from './build';

const settings: BuildSettings = {
	algorithm: 'id3',
	measure: 'entropy',
	criterion: 'gain',
	nominal: 'multiway',
	thresholds: 'all',
	maxDepth: null,
	minSplit: 2,
	minLeaf: 1,
	minGain: 0
};
const tennis = parseDataset(TENNIS_DATA).data!;
const loan = parseDataset(LOAN_DATA).data!;

describe('learnOptions', () => {
	it('maps the settings; no depth limit is Infinity', () => {
		expect(learnOptions(settings).maxDepth).toBe(Infinity);
		expect(learnOptions({ ...settings, maxDepth: 2 }).maxDepth).toBe(2);
	});
});

describe('node paths and names', () => {
	const r = runBuild(tennis, settings);

	it('names nodes by the conditions from the root', () => {
		expect(nodeName(r.tree, 0, tennis.attributes)).toBe('the root');
		expect(nodeName(r.tree, 2, tennis.attributes)).toBe('Outlook = Sunny, Humidity = High');
		expect(nodePath(r.tree, 2)).toEqual([
			{ attribute: 'Outlook', condition: { op: 'in', values: ['Sunny'] } },
			{ attribute: 'Humidity', condition: { op: 'in', values: ['High'] } }
		]);
		expect(pathKey(nodePath(r.tree, 2), tennis.attributes)).toBe('Outlook=Sunny / Humidity=High');
		expect(choicePath(r, 0, tennis.attributes)).toBe('');
	});

	it('writes thresholds and groups', () => {
		const hunt = runBuild(loan, {
			...settings,
			algorithm: 'hunt',
			measure: 'gini',
			nominal: 'binary'
		});
		const income = hunt.tree.nodes.find((n) => n.condition?.op === '<=')!;
		expect(nodeName(hunt.tree, income.id, loan.attributes)).toMatch(
			/Annual Income <= \d+(\.\d+)?K$/
		);
		expect(nodeName(hunt.tree, 1, loan.attributes)).toBe('Marital Status in {Single, Divorced}');
	});
});

describe('hand-picked splits', () => {
	it('keys splits and resolves them among the candidates', () => {
		const r = runBuild(loan, { ...settings, measure: 'gini', nominal: 'binary' });
		const root = r.steps[0];
		const keys = root.candidates.map((c) => splitKey(c.best!, loan.attributes));
		expect(keys).toEqual([
			'Home Owner in Yes',
			'Marital Status in Single, Divorced',
			'Annual Income <= 97.5'
		]);
		expect(resolveSplit('Annual Income <= 80', root.candidates, loan.attributes)).toMatchObject({
			threshold: 80
		});
		expect(resolveSplit('leaf', root.candidates, loan.attributes)).toBe('leaf');
		expect(resolveSplit('Nope', root.candidates, loan.attributes)).toBeNull();
	});

	it('runBuild follows the choices and ignores stale ones', () => {
		const r = runBuild(
			loan,
			{ ...settings, algorithm: 'hunt', measure: 'gini', nominal: 'binary' },
			{
				'': 'Home Owner in Yes',
				'Home Owner=Yes': 'leaf',
				'Somewhere=else': 'Outlook'
			}
		);
		expect(r.tree.nodes[0].attribute).toBe('Home Owner');
		expect(r.steps[1].reason).toBe('pure');
		const leafAtRoot = runBuild(tennis, settings, { '': 'leaf' });
		expect(leafAtRoot.tree.nodes).toHaveLength(1);
		expect(leafAtRoot.steps[0].reason).toBe('chosen');
	});

	it('withChoice sets a choice and drops the ones below it', () => {
		const choices = { '': 'A', 'A=x': 'B', 'A=x / B=y': 'C', 'A=z': 'D' };
		expect(withChoice(choices, 'A=x', 'E')).toEqual({ '': 'A', 'A=x': 'E', 'A=z': 'D' });
		expect(withChoice(choices, '', null)).toEqual({});
		expect(withChoice(choices, 'A=z', null)).toEqual({ '': 'A', 'A=x': 'B', 'A=x / B=y': 'C' });
	});
});

describe('gain rows', () => {
	it('one row per attribute with the parts, best and chosen marks (slide 47)', () => {
		const r = runBuild(tennis, settings);
		const rows = gainRows(r.steps[0], tennis, 'gain');
		expect(rows.map((x) => [x.name, x.score?.toFixed(3), x.best, x.chosen])).toEqual([
			['Outlook', '0.247', true, true],
			['Temperature', '0.029', false, false],
			['Humidity', '0.152', false, false],
			['Wind', '0.048', false, false]
		]);
		expect(rows[0].parts.map((p) => [p.label, p.counts])).toEqual([
			['Sunny', [2, 3]],
			['Overcast', [4, 0]],
			['Rain', [3, 2]]
		]);
		expect(rows[0].key).toBe('Outlook');
	});

	it('marks ties and attributes that cannot split', () => {
		const mammals = parseDataset(MAMMAL_DATA).data!;
		const r = runBuild(mammals, { ...settings, measure: 'gini' });
		const rows = gainRows(r.steps[1], mammals, 'gain');
		expect(rows.filter((x) => x.tie).map((x) => x.name)).toEqual(['Gives Birth', 'Body Temp.']);
		const restaurant = parseDataset(RESTAURANT_DATA).data!;
		const rr = runBuild(restaurant, settings);
		const deep = rr.steps.find((s) => s.candidates.some((c) => c.reason === 'one-value'))!;
		const note = gainRows(deep, restaurant, 'gain').find((x) => x.note)!;
		expect(note.note).toBe('one value only: no split');
		expect(note.key).toBeNull();
		const strict = runBuild(tennis, { ...settings, minLeaf: 6 });
		expect(gainRows(strict.steps[0], tennis, 'gain')[0].note).toBe(
			'every split leaves a branch below the minimum'
		);
	});
});

describe('thresholdTable (slide 41)', () => {
	it('adds the outer positions with the parent impurity', () => {
		const r = runBuild(loan, { ...settings, algorithm: 'hunt', measure: 'gini' });
		const income = r.steps[0].candidates[2];
		const table = thresholdTable(income, r.steps[0].impurity)!;
		expect(table.values.map((v) => v.value)).toEqual([60, 70, 75, 85, 90, 95, 100, 120, 125, 220]);
		expect(table.columns.map((c) => c.position)).toEqual([
			null,
			65,
			72.5,
			80,
			87.5,
			92.5,
			97.5,
			110,
			122.5,
			172.5,
			null
		]);
		expect(table.columns.map((c) => c.weighted.toFixed(3))).toEqual([
			'0.420',
			'0.400',
			'0.375',
			'0.343',
			'0.417',
			'0.400',
			'0.300',
			'0.343',
			'0.375',
			'0.400',
			'0.420'
		]);
		expect(table.columns[0]).toMatchObject({ below: [0, 0], above: [3, 7] });
		expect(table.columns.filter((c) => c.change).map((c) => c.position)).toEqual([80, 97.5]);
		expect(table.columns.find((c) => c.best)!.position).toBe(97.5);
		expect(thresholdTable(r.steps[0].candidates[0], 0.42)).toBeNull();
	});
});

describe('rowsAt', () => {
	it('lists each row once with how often it appears', () => {
		const r = runBuild(tennis, { ...settings }, {});
		expect(rowsAt(r.steps[1]).map((x) => x.row)).toEqual([0, 1, 7, 8, 10]);
		expect(rowsAt({ ...r.steps[1], rows: [3, 1, 3] })).toEqual([
			{ row: 1, times: 1 },
			{ row: 3, times: 2 }
		]);
		expect(formatTreeText(r.tree, tennis.attributes)).toMatch(/^Outlook\?/);
	});
});
