import { describe, expect, it } from 'vitest';
import {
	EARTHQUAKES,
	EXPLOSIONS,
	KNN_FIGURE,
	NN_TOY,
	SEISMIC,
	SLIDE_21,
	SLIDE_61,
	SLIDE_92
} from './lecture-data';
import { classCounts } from './points';

describe('lecture data', () => {
	it('has the slide 6 seismic data: 37 earthquakes, 27 explosions', () => {
		expect(SEISMIC.classes).toEqual([EARTHQUAKES, EXPLOSIONS]);
		expect(classCounts(SEISMIC)).toEqual([37, 27]);
	});
	it('has the slides 16/20 toy set: six of each class', () => {
		expect(classCounts(NN_TOY)).toEqual([6, 6]);
		expect(NN_TOY.points.map((p) => p.name)).toEqual([
			'S1',
			'S2',
			'S3',
			'S4',
			'S5',
			'S6',
			'C1',
			'C2',
			'C3',
			'C4',
			'C5',
			'C6'
		]);
	});
	it('has the slide 17 figure: 31 black, 32 red', () => {
		expect(classCounts(KNN_FIGURE)).toEqual([31, 32]);
	});
	it('has the slide 21 numbers and the slide 92 grid', () => {
		expect(SLIDE_21.W).toHaveLength(3);
		expect(SLIDE_21.printed).toEqual([-96.8, 437.9, 61.95]);
		expect(SLIDE_92.scores[2][1]).toBe(0.93);
	});
	it('has the slide 61 tables', () => {
		expect(SLIDE_61.training).toHaveLength(10);
		expect(SLIDE_61.test.map((r) => r.tid)).toEqual([11, 12, 13, 14, 15]);
		expect(SLIDE_61.training.filter((r) => r.cls === 'Yes').map((r) => r.tid)).toEqual([5, 8, 10]);
	});
});
