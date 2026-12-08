import { describe, expect, it } from 'vitest';
import { presetById } from './presets';
import { treeScene } from './tree';
import { analyze } from './view';

const a = analyze(presetById('screening')!.value);

describe('treeScene', () => {
	it('lays out hypothesis, then evidence, with joint probabilities at the leaves', () => {
		const s = treeScene(a, 'probabilities', 'women')!;
		expect(s.boxes.map((b) => [b.id, b.label, b.value])).toEqual([
			['root', 'all', '1'],
			['h', 'cancer', '0.01'],
			['nh', '¬cancer', '0.99'],
			['he', 'cancer, positive', '0.008'],
			['hne', 'cancer, ¬positive', '0.002'],
			['nhe', '¬cancer, positive', '0.095'],
			['nhne', '¬cancer, ¬positive', '0.895']
		]);
		expect(s.boxes.filter((b) => b.evidence).map((b) => b.id)).toEqual(['he', 'nhe']);
		expect(s.boxes.filter((b) => b.numerator).map((b) => b.id)).toEqual(['he']);
		expect(s.edges.map((e) => e.label)).toEqual([
			'P(cancer) = 0.01',
			'P(¬cancer) = 0.99',
			'P(positive | cancer) = 0.8',
			'P(¬positive | cancer) = 0.2',
			'P(positive | ¬cancer) = 0.096',
			'P(¬positive | ¬cancer) = 0.904'
		]);
		// Columns do not overlap, and the drawing is wide enough for every box.
		const x = (id: string) => s.boxes.find((b) => b.id === id)!;
		expect(x('h').x).toBeGreaterThan(x('root').x + x('root').w);
		expect(x('he').x).toBeGreaterThan(x('h').x + x('h').w);
		expect(s.width).toBeGreaterThanOrEqual(x('he').x + x('he').w);
		expect(s.edges[0].path).toMatch(/^M\d+(\.\d+)? 125H/);
	});

	it('shows counts out of the population', () => {
		const s = treeScene(a, 'counts', 'women')!;
		expect(s.boxes.map((b) => b.value)).toEqual([
			'12,500',
			'125',
			'12,375',
			'100',
			'25',
			'1,188',
			'11,187'
		]);
		expect(s.boxes[0].label).toBe('women');
		expect(s.edges[0].label).toBe('× 0.01');
		expect(
			treeScene(analyze({ ...presetById('screening')!.value, prior: '2' }), 'counts', 'x')
		).toBeNull();
	});
});
