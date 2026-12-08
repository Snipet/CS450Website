import { describe, expect, it } from 'vitest';
import {
	DEFAULT_DECODING,
	MAX_SAMPLES,
	decide,
	drawIntervals,
	isRandomMethod,
	pick,
	rankOrder,
	sampleCounts,
	temperatureTable,
	type DecodingSettings
} from './decoding';

/** Slide 33: mat, floor, sofa, roof, other. */
const SLIDE_33 = [0.4, 0.25, 0.15, 0.1, 0.1];
const settings = (patch: Partial<DecodingSettings>): DecodingSettings => ({
	...DEFAULT_DECODING,
	...patch
});
const kept = (probs: number[], s: Partial<DecodingSettings>) =>
	decide(probs, settings(s))
		.kept.map((k, i) => (k ? i : -1))
		.filter((i) => i >= 0);
const r4 = (xs: number[]) => xs.map((x) => Number(x.toFixed(4)));

describe('rankOrder', () => {
	it('sorts by probability, ties in listed order', () => {
		expect(rankOrder(SLIDE_33)).toEqual([0, 1, 2, 3, 4]);
		expect(rankOrder([0.1, 0.3, 0.3, 0.3])).toEqual([1, 2, 3, 0]);
	});
});

describe('decide', () => {
	it('greedy keeps the top token (mat), at any temperature', () => {
		expect(kept(SLIDE_33, { method: 'greedy' })).toEqual([0]);
		expect(kept(SLIDE_33, { method: 'greedy', temperature: 5 })).toEqual([0]);
		const d = decide(SLIDE_33, settings({ method: 'greedy' }));
		expect(d.final).toEqual([1, 0, 0, 0, 0]);
		expect(d.keptCount).toBe(1);
	});

	it('top-k on slide 33: k = 1 is greedy; the kept set renormalized', () => {
		expect(kept(SLIDE_33, { method: 'top-k', k: 1 })).toEqual([0]);
		const k2 = decide(SLIDE_33, settings({ method: 'top-k', k: 2 }));
		expect(r4(k2.final)).toEqual([0.6154, 0.3846, 0, 0, 0]);
		const k3 = decide(SLIDE_33, settings({ method: 'top-k', k: 3 }));
		expect(r4(k3.final)).toEqual([0.5, 0.3125, 0.1875, 0, 0]);
		// roof and other tie at 0.10: chart order puts roof first.
		const k4 = decide(SLIDE_33, settings({ method: 'top-k', k: 4 }));
		expect(r4(k4.final)).toEqual([0.4444, 0.2778, 0.1667, 0.1111, 0]);
		expect(decide(SLIDE_33, settings({ method: 'top-k', k: 99 })).k).toBe(5);
		expect(decide(SLIDE_33, settings({ method: 'top-k', k: 0 })).k).toBe(1);
	});

	it('top-p on slide 33: smallest set adding to p (0.9 reached exactly)', () => {
		for (const p of [0.5, 0.6, 0.65])
			expect(kept(SLIDE_33, { method: 'top-p', p })).toEqual([0, 1]);
		for (const p of [0.7, 0.8]) expect(kept(SLIDE_33, { method: 'top-p', p })).toEqual([0, 1, 2]);
		expect(kept(SLIDE_33, { method: 'top-p', p: 0.9 })).toEqual([0, 1, 2, 3]);
		expect(kept(SLIDE_33, { method: 'top-p', p: 0.95 })).toEqual([0, 1, 2, 3, 4]);
		expect(kept(SLIDE_33, { method: 'top-p', p: 0.1 })).toEqual([0]);
		expect(kept(SLIDE_33, { method: 'top-p', p: 1 })).toEqual([0, 1, 2, 3, 4]);
	});

	it('sampling keeps every token with a positive probability', () => {
		expect(kept(SLIDE_33, { method: 'sampling' })).toEqual([0, 1, 2, 3, 4]);
		expect(kept([0.5, 0, 0.5], { method: 'sampling' })).toEqual([0, 2]);
		const d = decide(SLIDE_33, settings({ method: 'sampling' }));
		expect(r4(d.final)).toEqual(SLIDE_33);
	});

	it('applies temperature before the cut and records cumulative sums', () => {
		const d = decide(SLIDE_33, settings({ method: 'top-p', p: 0.9, temperature: 0.5 }));
		expect(d.adjusted[0]).toBeGreaterThan(0.6);
		expect(d.keptCount).toBeLessThan(4);
		expect(r4(decide(SLIDE_33, settings({})).cumulative)).toEqual([0.4, 0.65, 0.8, 0.9, 1]);
		expect(decide(SLIDE_33, settings({})).rank).toEqual([0, 1, 2, 3, 4]);
	});

	it('normalizes the input and rejects a zero sum', () => {
		expect(r4(decide([2, 2], settings({ method: 'sampling' })).base)).toEqual([0.5, 0.5]);
		expect(() => decide([0, 0], settings({}))).toThrow(RangeError);
	});
});

describe('pick and drawIntervals', () => {
	it('walks the kept set in rank order', () => {
		const d = decide(SLIDE_33, settings({ method: 'sampling' }));
		expect(pick(d, 0)).toBe(0);
		expect(pick(d, 0.39)).toBe(0);
		expect(pick(d, 0.4)).toBe(1);
		expect(pick(d, 0.79)).toBe(2);
		expect(pick(d, 0.85)).toBe(3);
		expect(pick(d, 0.95)).toBe(4);
		expect(pick(d, 0.9999999999)).toBe(4);
		const intervals = drawIntervals(d);
		expect(intervals[1]!.from).toBeCloseTo(0.4, 12);
		expect(intervals[1]!.to).toBeCloseTo(0.65, 12);
	});

	it('greedy ignores the draw; dropped tokens have no interval', () => {
		const g = decide(SLIDE_33, settings({ method: 'greedy' }));
		expect(pick(g, 0.99)).toBe(0);
		expect(drawIntervals(g)).toEqual([{ from: 0, to: 1 }, null, null, null, null]);
		const k2 = decide(SLIDE_33, settings({ method: 'top-k', k: 2 }));
		expect(pick(k2, 0.7)).toBe(1);
		expect(drawIntervals(k2).slice(2)).toEqual([null, null, null]);
	});

	it('isRandomMethod', () => {
		expect(isRandomMethod('greedy')).toBe(false);
		expect(isRandomMethod('top-p')).toBe(true);
	});
});

describe('sampleCounts', () => {
	it('is reproducible, follows the probabilities, and is capped', () => {
		const d = decide(SLIDE_33, settings({ method: 'sampling' }));
		const a = sampleCounts(d, 7, 5000);
		expect(sampleCounts(d, 7, 5000)).toEqual(a);
		expect(a.reduce((x, y) => x + y, 0)).toBe(5000);
		expect(a[0] / 5000).toBeCloseTo(0.4, 1);
		expect(sampleCounts(d, 7, MAX_SAMPLES * 10).reduce((x, y) => x + y, 0)).toBe(MAX_SAMPLES);
		expect(sampleCounts(d, 1, -5)).toEqual([0, 0, 0, 0, 0]);
		const g = decide(SLIDE_33, settings({ method: 'greedy' }));
		expect(sampleCounts(g, 3, 20)).toEqual([20, 0, 0, 0, 0]);
		const k1 = decide(SLIDE_33, settings({ method: 'top-k', k: 1 }));
		expect(sampleCounts(k1, 3, 20)).toEqual([20, 0, 0, 0, 0]);
	});
});

describe('temperatureTable', () => {
	it('gives one column per temperature (slide 65)', () => {
		const t = temperatureTable([2, 1, 0, -1], [0.5, 1, 2]);
		expect(t.map((c) => c.T)).toEqual([0.5, 1, 2]);
		expect(t[0].probs[0].toFixed(3)).toBe('0.865');
		expect(t[2].probs[3].toFixed(3)).toBe('0.102');
	});
});
