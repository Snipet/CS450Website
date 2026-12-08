/**
 * The activation-function charts of slide 8 and the vanishing-gradient
 * product: value and slope of sgn (the step), sigmoid, and ReLU at a total z,
 * and the best case of the product of slopes over n layers.
 */
import {
	ACTIVATIONS,
	activate,
	formatFixed,
	formatNumber,
	formatScientific,
	maxSlope,
	slope,
	slopeProduct,
	superscript,
	type ActivationId
} from '$lib/theory/neural';

/** The three activations of slide 8, in the slide's order. */
export const CHART_ACTIVATIONS: readonly ActivationId[] = ['sgn', 'sigmoid', 'relu'];

export interface ChartSpec {
	id: ActivationId;
	title: string;
	/** y range of the plot and its ticks (sigmoid: 0, 0.5, 1 — not the slide chart's −0.1, 0.4, 0.9). */
	y: [number, number];
	ticks: number[];
	/** Where the function jumps (sgn at 0). */
	jumps: number[];
}

export const CHART_SPECS: Readonly<Record<'sgn' | 'sigmoid' | 'relu', ChartSpec>> = {
	sgn: {
		id: 'sgn',
		title: 'Step (sgn): +1 above 0, else −1',
		y: [-1.3, 1.3],
		ticks: [-1, 0, 1],
		jumps: [0]
	},
	sigmoid: {
		id: 'sigmoid',
		title: 'Sigmoid: squashes to 0–1',
		y: [-0.1, 1.1],
		ticks: [0, 0.5, 1],
		jumps: []
	},
	relu: {
		id: 'relu',
		title: 'ReLU: max(0, x), today’s default',
		y: [-1, 6],
		ticks: [0, 2, 4, 6],
		jumps: []
	}
};

export interface ActivationReading {
	id: ActivationId;
	name: string;
	value: number;
	slope: number;
	valueText: string;
	slopeText: string;
}

/** Value and slope of each slide 8 activation at z. */
export function readingsAt(z: number): ActivationReading[] {
	return CHART_ACTIVATIONS.map((id) => {
		const value = activate(id, z);
		const s = slope(id, z);
		return {
			id,
			name: ACTIVATIONS[id].name,
			value,
			slope: s,
			valueText: id === 'sigmoid' ? formatFixed(value, 4) : formatNumber(value, 3),
			slopeText: id === 'sigmoid' ? formatFixed(s, 4) : formatNumber(s, 3)
		};
	});
}

export interface DepthRow {
	id: ActivationId;
	name: string;
	/** "0.25¹⁰". */
	power: string;
	product: number;
	productText: string;
	note: string;
}

/** 1 / p as a whole number with separators, or in scientific notation when huge. */
function oneIn(p: number): string {
	const n = 1 / p;
	return n < 1e15 ? Math.round(n).toLocaleString('en-US') : formatScientific(n, 3);
}

/** The product of the steepest slopes over `layers` layers, per activation. */
export function depthRows(layers: number): DepthRow[] {
	return CHART_ACTIVATIONS.map((id) => {
		const product = slopeProduct(id, layers);
		const base = formatNumber(maxSlope(id), 2);
		const note =
			id === 'sgn'
				? 'no signal at all'
				: id === 'sigmoid'
					? `1 in ${oneIn(product)}`
					: 'the signal survives (positive inputs)';
		return {
			id,
			name: ACTIVATIONS[id].name,
			power: `${base}${superscript(layers)}`,
			product,
			productText: formatScientific(product, 3),
			note
		};
	});
}
