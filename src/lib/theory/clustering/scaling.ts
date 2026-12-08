/**
 * Feature scaling before clustering (Clustering, slide 24: "Standardize each
 * attribute first — z-score: (x − mean) / standard deviation, or min–max
 * scaling to [0, 1]").
 *
 * Conventions: the z-score uses the population standard deviation (divide by
 * n). A feature with a single value (spread 0) scales to 0.
 */
import type { Vector } from './vector';

export type Scaling = 'none' | 'z-score' | 'min-max';

export const SCALINGS: readonly Scaling[] = ['none', 'z-score', 'min-max'];

export const isScaling = (v: unknown): v is Scaling => (SCALINGS as readonly unknown[]).includes(v);

/** x' = (x − center) / spread. */
export interface FeatureScale {
	center: number;
	spread: number;
}

export interface Scaled {
	points: Vector[];
	scales: FeatureScale[];
	/** Features (0-based) whose values are all equal. */
	constant: number[];
}

/** Center and spread of each feature for the chosen scaling. */
export function featureScales(points: readonly Vector[], scaling: Scaling): FeatureScale[] {
	const dim = points[0]?.length ?? 0;
	const out: FeatureScale[] = [];
	for (let d = 0; d < dim; d++) {
		const col = points.map((p) => p[d]);
		if (scaling === 'z-score') {
			const mean = col.reduce((a, b) => a + b, 0) / col.length;
			const variance = col.reduce((a, b) => a + (b - mean) ** 2, 0) / col.length;
			out.push({ center: mean, spread: Math.sqrt(variance) });
		} else if (scaling === 'min-max') {
			const min = Math.min(...col);
			out.push({ center: min, spread: Math.max(...col) - min });
		} else out.push({ center: 0, spread: 1 });
	}
	return out;
}

export function applyScales(p: Vector, scales: readonly FeatureScale[]): Vector {
	return p.map((v, d) => (scales[d].spread > 0 ? (v - scales[d].center) / scales[d].spread : 0));
}

/** Back to the original units (a feature with spread 0 maps to its center). */
export function unscale(p: Vector, scales: readonly FeatureScale[]): Vector {
	return p.map((v, d) => v * (scales[d].spread > 0 ? scales[d].spread : 0) + scales[d].center);
}

export function scaleFeatures(points: readonly Vector[], scaling: Scaling): Scaled {
	const scales = featureScales(points, scaling);
	return {
		points:
			scaling === 'none' ? points.map((p) => [...p]) : points.map((p) => applyScales(p, scales)),
		scales,
		constant: scaling === 'none' ? [] : scales.flatMap((s, d) => (s.spread > 0 ? [] : [d]))
	};
}
