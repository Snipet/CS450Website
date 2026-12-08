import { describe, expect, it } from 'vitest';
import {
	DATASETS,
	DATASET_IDS,
	MAX_POINTS,
	formatPointsText,
	highlightPointsText,
	isDatasetId,
	makeDataset,
	parsePointsText
} from './datasets';

describe('data sets', () => {
	it('gives the Boolean functions as four points', () => {
		expect(makeDataset('xor')).toEqual({
			points: [
				{ x: [0, 0], label: 0 },
				{ x: [0, 1], label: 1 },
				{ x: [1, 0], label: 1 },
				{ x: [1, 1], label: 0 }
			],
			classes: 2
		});
		expect(makeDataset('and').points.map((p) => p.label)).toEqual([0, 0, 0, 1]);
		expect(makeDataset('or').points.map((p) => p.label)).toEqual([0, 1, 1, 1]);
	});

	it('makes the random sets from a seed, with balanced classes', () => {
		const sizes: Record<string, number> = {
			blobs: 60,
			'xor-blobs': 80,
			circle: 100,
			spiral: 100,
			'three-blobs': 90
		};
		for (const id of DATASET_IDS) {
			expect(isDatasetId(id)).toBe(true);
			expect(DATASETS[id].id).toBe(id);
			const d = makeDataset(id, 3);
			expect(makeDataset(id, 3)).toEqual(d);
			if (!DATASETS[id].random) continue;
			expect(d.points).toHaveLength(sizes[id]);
			for (let c = 0; c < d.classes; c++)
				expect(d.points.filter((p) => p.label === c)).toHaveLength(sizes[id] / d.classes);
			expect(makeDataset(id, 4)).not.toEqual(d);
			for (const p of d.points) for (const v of p.x) expect(Math.abs(v)).toBeLessThan(3);
		}
		expect(makeDataset('three-blobs').classes).toBe(3);
		expect(isDatasetId('moons')).toBe(false);
	});

	it('puts the circle classes inside and outside', () => {
		for (const p of makeDataset('circle', 2).points) {
			const r = Math.hypot(...p.x);
			if (p.label === 1) expect(r).toBeLessThanOrEqual(0.501);
			else expect(r).toBeGreaterThanOrEqual(0.749);
		}
	});
});

describe('points text', () => {
	it('reads one point per line with comments and commas', () => {
		const r = parsePointsText('# XOR\n0 0 0\n0, 1, 1\n\n1 0 1  # right\n1 1 0\n-0.5 .25 2');
		expect(r.diagnostics).toEqual([]);
		expect(r.dataset!.classes).toBe(3);
		expect(r.dataset!.points[4]).toEqual({ x: [-0.5, 0.25], label: 2 });
	});

	it('round-trips formatted points', () => {
		const d = makeDataset('spiral', 1);
		const back = parsePointsText(formatPointsText(d.points)).dataset!;
		expect(back.points).toEqual(d.points);
		expect(formatPointsText([{ x: [0.12345, -2], label: 1 }])).toBe('0.123 -2 1');
	});

	it('reports problems with spans', () => {
		const text = '0 0 0\n1 x 1\n2 2\n3 3 9\n200 1 1';
		const r = parsePointsText(text);
		expect(r.dataset).toBeNull();
		const msgs = r.diagnostics.map((d) => d.message);
		expect(msgs[0]).toBe('“x” is not a number.');
		expect(text.slice(r.diagnostics[0].span!.start, r.diagnostics[0].span!.end)).toBe('x');
		expect(msgs[1]).toMatch(/Line 3: write a point as x1 x2 class/);
		expect(msgs[2]).toMatch(/class must be a whole number from 0 to 5/);
		expect(msgs[3]).toMatch(/between −100 and 100/);
		expect(text.slice(r.diagnostics[3].span!.start, r.diagnostics[3].span!.end)).toBe('200');
	});

	it('needs points of two classes and warns about empty classes', () => {
		expect(parsePointsText('').diagnostics[0].message).toMatch(/No points/);
		expect(parsePointsText('# only a comment').dataset).toBeNull();
		expect(parsePointsText('0 0 0\n1 1 0').diagnostics[0].message).toMatch(/two classes/);
		const gap = parsePointsText('0 0 0\n1 1 2');
		expect(gap.dataset!.classes).toBe(3);
		expect(gap.diagnostics).toEqual([{ severity: 'warning', message: 'No point has class 1.' }]);
		const many = Array.from({ length: MAX_POINTS + 5 }, (_, i) => `${i % 50} 0 ${i % 2}`).join(
			'\n'
		);
		const capped = parsePointsText(many);
		expect(capped.dataset).toBeNull();
		expect(capped.diagnostics[0].message).toMatch(/At most 300 points/);
	});

	it('highlights numbers, classes, and comments', () => {
		const text = '0.5 1 1 # c\n2,3,0';
		const tokens = highlightPointsText(text);
		expect(tokens.map((t) => [text.slice(t.from, t.to), t.className])).toEqual([
			['0.5', 'hl-number'],
			['1', 'hl-number'],
			['1', 'hl-keyword'],
			['# c', 'hl-comment'],
			['2', 'hl-number'],
			['3', 'hl-number'],
			['0', 'hl-keyword']
		]);
	});
});
