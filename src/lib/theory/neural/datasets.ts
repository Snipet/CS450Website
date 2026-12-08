/**
 * Two-input data sets for training a small network: the Boolean functions of
 * slide 5 (XOR, AND, OR), and seeded random point clouds like the ones the
 * slides' demo uses (circle, spiral; slide 18), plus a text format for typed
 * points.
 *
 * Points are (x1, x2) with a class number 0, 1, 2, …; the same seed always
 * gives the same points.
 */
import type { HighlightToken } from '$lib/components/ui/types';
import type { Diagnostic } from '../diagnostics';
import { gaussian, seededRandom } from './random';

export interface DataPoint {
	x: [number, number];
	/** Class number from 0. */
	label: number;
}

export interface Dataset {
	points: DataPoint[];
	/** Number of classes (the largest label + 1). */
	classes: number;
}

export type DatasetId =
	'xor' | 'and' | 'or' | 'blobs' | 'xor-blobs' | 'circle' | 'spiral' | 'three-blobs';

export const DATASET_IDS: readonly DatasetId[] = [
	'xor',
	'and',
	'or',
	'blobs',
	'xor-blobs',
	'circle',
	'spiral',
	'three-blobs'
];

export interface DatasetInfo {
	id: DatasetId;
	name: string;
	description: string;
	/** Whether the points depend on the seed. */
	random: boolean;
}

export const DATASETS: Readonly<Record<DatasetId, DatasetInfo>> = {
	xor: {
		id: 'xor',
		name: 'XOR',
		description: 'The four inputs of x1 xor x2: class 1 for (0, 1) and (1, 0).',
		random: false
	},
	and: {
		id: 'and',
		name: 'AND',
		description: 'The four inputs of x1 and x2: class 1 for (1, 1) only.',
		random: false
	},
	or: {
		id: 'or',
		name: 'OR',
		description: 'The four inputs of x1 or x2: class 0 for (0, 0) only.',
		random: false
	},
	blobs: {
		id: 'blobs',
		name: 'Two clusters',
		description: '60 points in two clusters that one straight line separates.',
		random: true
	},
	'xor-blobs': {
		id: 'xor-blobs',
		name: 'XOR clusters',
		description: '80 points around the four corners, labelled as XOR.',
		random: true
	},
	circle: {
		id: 'circle',
		name: 'Circle',
		description: '100 points: class 1 inside a circle, class 0 in a ring around it.',
		random: true
	},
	spiral: {
		id: 'spiral',
		name: 'Spiral',
		description: '100 points on two interleaved spirals.',
		random: true
	},
	'three-blobs': {
		id: 'three-blobs',
		name: 'Three clusters',
		description: '90 points in three clusters: three classes, so the output is a softmax.',
		random: true
	}
};

export const isDatasetId = (v: unknown): v is DatasetId =>
	(DATASET_IDS as readonly unknown[]).includes(v);

const round3 = (v: number) => Math.round(v * 1000) / 1000;
const point = (x1: number, x2: number, label: number): DataPoint => ({
	x: [round3(x1), round3(x2)],
	label
});

function corners(table: string): Dataset {
	const inputs: [number, number][] = [
		[0, 0],
		[0, 1],
		[1, 0],
		[1, 1]
	];
	return { points: inputs.map(([a, b], i) => point(a, b, Number(table[i]))), classes: 2 };
}

/** The data set's points for a seed (Boolean sets ignore the seed). Coordinates have three decimals. */
export function makeDataset(id: DatasetId, seed = 1): Dataset {
	const rand = seededRandom(seed);
	const normal = () => gaussian(rand);
	const points: DataPoint[] = [];
	switch (id) {
		case 'xor':
			return corners('0110');
		case 'and':
			return corners('0001');
		case 'or':
			return corners('0111');
		case 'blobs':
			for (let i = 0; i < 60; i++) {
				const c = i % 2;
				const m = c ? 0.6 : -0.6;
				points.push(point(m + 0.3 * normal(), m + 0.3 * normal(), c));
			}
			return { points, classes: 2 };
		case 'xor-blobs':
			for (let i = 0; i < 80; i++) {
				const a = i % 2;
				const b = Math.floor(i / 2) % 2;
				points.push(point(a + 0.15 * normal(), b + 0.15 * normal(), a ^ b));
			}
			return { points, classes: 2 };
		case 'circle':
			for (let i = 0; i < 100; i++) {
				const inside = i % 2 === 1;
				const r = inside ? 0.5 * Math.sqrt(rand()) : 0.75 + 0.25 * rand();
				const t = 2 * Math.PI * rand();
				points.push(point(r * Math.cos(t), r * Math.sin(t), inside ? 1 : 0));
			}
			return { points, classes: 2 };
		case 'spiral':
			for (let i = 0; i < 100; i++) {
				const c = i % 2;
				const k = Math.floor(i / 2) / 50;
				const r = 0.1 + 0.9 * k;
				const t = 1.75 * 2 * Math.PI * k + c * Math.PI;
				points.push(point(r * Math.sin(t) + 0.03 * normal(), r * Math.cos(t) + 0.03 * normal(), c));
			}
			return { points, classes: 2 };
		case 'three-blobs': {
			const centers = [
				[-0.6, -0.5],
				[0.6, -0.5],
				[0, 0.6]
			];
			for (let i = 0; i < 90; i++) {
				const c = i % 3;
				points.push(point(centers[c][0] + 0.25 * normal(), centers[c][1] + 0.25 * normal(), c));
			}
			return { points, classes: 3 };
		}
	}
}

// ---------------------------------------------------------------------------
// Text format
// ---------------------------------------------------------------------------

export const MAX_POINTS = 300;
export const MAX_DATA_CLASSES = 6;
export const COORD_LIMIT = 100;

/**
 * The points text format: one point per line, `x1 x2 class` (spaces or
 * commas between), `#` starts a comment, blank lines are ignored. Classes are
 * whole numbers 0 to 5; at most 300 points with |x| ≤ 100.
 */
export function parsePointsText(text: string): {
	dataset: Dataset | null;
	diagnostics: Diagnostic[];
} {
	const diagnostics: Diagnostic[] = [];
	const points: DataPoint[] = [];
	const err = (message: string, start: number, end: number) =>
		diagnostics.push({ severity: 'error', message, span: { start, end, source: null } });
	let offset = 0;
	let lineNo = 0;
	for (const raw of text.split('\n')) {
		lineNo++;
		const lineStart = offset;
		offset += raw.length + 1;
		const hash = raw.indexOf('#');
		const body = hash >= 0 ? raw.slice(0, hash) : raw;
		const fields = [...body.matchAll(/[^\s,;]+/g)];
		if (!fields.length) continue;
		const at = (i: number) => lineStart + (fields[i].index ?? 0);
		const end = (i: number) => at(i) + fields[i][0].length;
		if (fields.length !== 3) {
			err(
				`Line ${lineNo}: write a point as x1 x2 class, e.g. 0.5 -1 1.`,
				at(0),
				end(fields.length - 1)
			);
			continue;
		}
		const nums = fields.slice(0, 2).map((f) => f[0]);
		let ok = true;
		nums.forEach((t, i) => {
			const v = Number(t);
			if (!/^[+-]?(\d+\.?\d*|\.\d+)$/.test(t) || !Number.isFinite(v)) {
				err(`“${t}” is not a number.`, at(i), end(i));
				ok = false;
			} else if (Math.abs(v) > COORD_LIMIT) {
				err(`Coordinates must be between −${COORD_LIMIT} and ${COORD_LIMIT}.`, at(i), end(i));
				ok = false;
			}
		});
		const c = fields[2][0];
		if (!/^\d+$/.test(c) || Number(c) >= MAX_DATA_CLASSES) {
			err(`The class must be a whole number from 0 to ${MAX_DATA_CLASSES - 1}.`, at(2), end(2));
			ok = false;
		}
		if (!ok) continue;
		if (points.length === MAX_POINTS) {
			err(`At most ${MAX_POINTS} points.`, at(0), end(2));
			break;
		}
		points.push({ x: [Number(nums[0]), Number(nums[1])], label: Number(c) });
	}
	if (!points.length && !diagnostics.length)
		diagnostics.push({ severity: 'error', message: 'No points: write one point per line.' });
	const classes = points.reduce((m, p) => Math.max(m, p.label + 1), 0);
	if (points.length && classes < 2)
		diagnostics.push({
			severity: 'error',
			message: 'The points need at least two classes (0 and 1).'
		});
	for (let c = 0; c < classes; c++)
		if (!points.some((p) => p.label === c))
			diagnostics.push({ severity: 'warning', message: `No point has class ${c}.` });
	const failed = diagnostics.some((d) => d.severity === 'error');
	return { dataset: failed ? null : { points, classes }, diagnostics };
}

const num = (v: number) => String(round3(v));

/** One `x1 x2 class` line per point; parsePointsText reads it back. */
export function formatPointsText(points: readonly DataPoint[]): string {
	return points.map((p) => `${num(p.x[0])} ${num(p.x[1])} ${p.label}`).join('\n');
}

/** Token colors for the CodeEditor: numbers, the class, comments. */
export function highlightPointsText(text: string): HighlightToken[] {
	const out: HighlightToken[] = [];
	let offset = 0;
	for (const raw of text.split('\n')) {
		const hash = raw.indexOf('#');
		const body = hash >= 0 ? raw.slice(0, hash) : raw;
		let field = 0;
		for (const m of body.matchAll(/[^\s,;]+/g)) {
			const from = offset + (m.index ?? 0);
			out.push({
				from,
				to: from + m[0].length,
				className: field === 2 ? 'hl-keyword' : 'hl-number'
			});
			field++;
		}
		if (hash >= 0)
			out.push({ from: offset + hash, to: offset + raw.length, className: 'hl-comment' });
		offset += raw.length + 1;
	}
	return out;
}
