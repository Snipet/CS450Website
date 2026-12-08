/**
 * The Regions view: the points (the data table's two numeric attributes, or
 * points drawn from the boundaries of slides 93–94), the tree's decision
 * regions, the least-squares line, error rates, and the error curve.
 */
import type { Diagnostic } from '$lib/theory/diagnostics';
import {
	type Bounds,
	type BoundaryRule,
	type CurvePoint,
	type Dataset,
	type DecisionTree,
	type ImpurityMeasure,
	type Line,
	type Region,
	RULE_BOUNDS,
	decisionRegions,
	errorCurve,
	errorRate,
	learnTree,
	leastSquaresLine,
	lineErrors,
	pointsOf,
	sampleDataset
} from '$lib/theory/trees';
import { niceBounds } from './plots';
import { MAX_DEPTH_LIMIT, type RegionSettings } from './state';

export interface PlotPoint {
	x: number;
	y: number;
	label: string | null;
	id: string;
}

export interface RegionsRun {
	data: Dataset;
	/** Numeric attributes of the data (axis choices). */
	numeric: string[];
	x: string;
	y: string;
	tree: DecisionTree | null;
	/** Whether the tree is the given tree text (not learned). */
	given: boolean;
	regions: Region[];
	diagnostics: Diagnostic[];
	bounds: Bounds;
	points: PlotPoint[];
	testPoints: PlotPoint[];
	rule: BoundaryRule | null;
	line: Line | null;
	/** Errors of the tree and of the line on the training and test points. */
	errors: {
		tree: { training: number; test: number | null };
		line: { training: number; test: number | null } | null;
		training: number;
		test: number;
	};
	curve: CurvePoint[] | null;
}

function plotPoints(
	data: Dataset,
	examples: Dataset['training'],
	x: string,
	y: string
): PlotPoint[] {
	const ix = data.attributes.findIndex((a) => a.name === x);
	const iy = data.attributes.findIndex((a) => a.name === y);
	return examples
		.filter((e) => typeof e.values[ix] === 'number' && typeof e.values[iy] === 'number')
		.map((e) => ({
			x: e.values[ix] as number,
			y: e.values[iy] as number,
			label: e.label,
			id: e.id
		}));
}

/** Everything the Regions view shows. */
export function runRegions(
	settings: RegionSettings,
	table: Dataset,
	options: { measure: ImpurityMeasure; given: DecisionTree | null }
): RegionsRun {
	const generated = settings.source !== 'data';
	const data = generated
		? sampleDataset({
				rule: settings.source as BoundaryRule,
				n: settings.n,
				seed: settings.seed,
				noise: settings.noise
			})
		: table;
	const numeric = data.attributes.filter((a) => a.kind === 'numeric').map((a) => a.name);
	const x = numeric.includes(settings.x) ? settings.x : (numeric[0] ?? '');
	const y =
		numeric.includes(settings.y) && settings.y !== x
			? settings.y
			: (numeric.find((n) => n !== x) ?? '');
	const empty: RegionsRun = {
		data,
		numeric,
		x,
		y,
		tree: null,
		given: false,
		regions: [],
		diagnostics: [],
		bounds: { x0: 0, x1: 1, y0: 0, y1: 1 },
		points: [],
		testPoints: [],
		rule: null,
		line: null,
		errors: { tree: { training: 0, test: null }, line: null, training: 0, test: 0 },
		curve: null
	};
	if (!x || !y) {
		return {
			...empty,
			diagnostics: [
				{
					severity: 'error',
					message: 'Decision regions need two numeric attributes; this data has fewer.'
				}
			]
		};
	}
	const points = plotPoints(data, data.training, x, y);
	const testPoints = plotPoints(
		data,
		data.test.filter((e) => e.label !== null),
		x,
		y
	);
	const bounds = generated ? RULE_BOUNDS : niceBounds([...points, ...testPoints]);
	const ix = data.attributes.findIndex((a) => a.name === x);
	const iy = data.attributes.findIndex((a) => a.name === y);
	const learnOptions = {
		measure: options.measure,
		algorithm: 'hunt' as const,
		attributes: [ix, iy],
		maxDepth: settings.depth ?? Infinity,
		// Only the trees are drawn, not the threshold tables.
		lean: true
	};
	const useGiven = !generated && options.given !== null;
	const tree = useGiven ? options.given! : learnTree(data, learnOptions).tree;
	const { regions, diagnostics } = decisionRegions(tree, x, y, bounds);
	const two = data.classes.length === 2;
	const pts = pointsOf(data, data.training, x, y);
	const testPts = pointsOf(data, data.test, x, y);
	const line = two ? leastSquaresLine(pts) : null;
	const treeTest = testPts.length ? errorRate(tree, data.attributes, data.test).wrong.length : null;
	const curve =
		!useGiven && data.test.some((e) => e.label !== null)
			? errorCurve(data, learnOptions, MAX_DEPTH_LIMIT)
			: null;
	return {
		data,
		numeric,
		x,
		y,
		tree,
		given: useGiven,
		regions,
		diagnostics,
		bounds,
		points,
		testPoints,
		rule: generated ? (settings.source as BoundaryRule) : null,
		line,
		errors: {
			tree: {
				training: errorRate(tree, data.attributes, data.training).wrong.length,
				test: treeTest
			},
			line: line
				? {
						training: lineErrors(line, pts),
						test: testPts.length ? lineErrors(line, testPts) : null
					}
				: null,
			training: pts.length,
			test: testPts.length
		},
		curve
	};
}
