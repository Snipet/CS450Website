/**
 * Polynomial regression: the model whose degree the overfitting tool varies
 * for a regression problem, scored by mean squared error (Decision Trees,
 * slide 65: MSE = (1/n) Σ (y_i − f̂(x_i))²).
 *
 * The fit minimizes the training MSE (least squares) with x rescaled to
 * [−1, 1] for numerical stability, solved by Householder QR.
 */

export interface PolynomialFit {
	degree: number;
	/** x is mapped to t = (x − center) / scale before the powers are taken. */
	center: number;
	scale: number;
	/** Coefficients of t⁰, t¹, …, t^degree. */
	coefficients: number[];
}

export const MAX_DEGREE = 15;

/**
 * Least-squares polynomial of the given degree. The degree is lowered to
 * n − 1 when there are fewer points than coefficients (n points determine a
 * polynomial of degree n − 1). Throws on empty input.
 */
export function fitPolynomial(
	xs: readonly number[],
	ys: readonly number[],
	degree: number
): PolynomialFit {
	const n = Math.min(xs.length, ys.length);
	if (n === 0) throw new Error('fitPolynomial: no points');
	const d = Math.max(0, Math.min(Math.floor(degree), MAX_DEGREE, n - 1));
	let lo = Infinity,
		hi = -Infinity;
	for (let i = 0; i < n; i++) {
		lo = Math.min(lo, xs[i]);
		hi = Math.max(hi, xs[i]);
	}
	const center = (lo + hi) / 2;
	const scale = hi - lo > 1e-12 ? (hi - lo) / 2 : 1;
	const cols = d + 1;
	// A: n × cols Vandermonde in t; b: ys.
	const A: number[][] = [];
	for (let i = 0; i < n; i++) {
		const t = (xs[i] - center) / scale;
		const row = [1];
		for (let j = 1; j < cols; j++) row.push(row[j - 1] * t);
		A.push(row);
	}
	const b = ys.slice(0, n);
	const coefficients = leastSquares(A, b, cols);
	return { degree: d, center, scale, coefficients };
}

/** The fitted polynomial's value at x. */
export function evalPolynomial(fit: PolynomialFit, x: number): number {
	const t = (x - fit.center) / fit.scale;
	let v = 0;
	for (let j = fit.coefficients.length - 1; j >= 0; j--) v = v * t + fit.coefficients[j];
	return v;
}

/** Mean squared error (1/n) Σ (y_i − ŷ_i)²; 0 for no points. */
export function meanSquaredError(actual: readonly number[], predicted: readonly number[]): number {
	const n = Math.min(actual.length, predicted.length);
	if (!n) return 0;
	let s = 0;
	for (let i = 0; i < n; i++) s += (actual[i] - predicted[i]) ** 2;
	return s / n;
}

/** Householder QR least squares; a column that is (nearly) dependent gets coefficient 0. */
function leastSquares(A: number[][], b: number[], cols: number): number[] {
	const m = A.length;
	const R = A.map((r) => r.slice());
	const y = b.slice();
	for (let k = 0; k < cols && k < m; k++) {
		let norm = 0;
		for (let i = k; i < m; i++) norm += R[i][k] ** 2;
		norm = Math.sqrt(norm);
		if (norm < 1e-14) continue;
		const alpha = R[k][k] > 0 ? -norm : norm;
		const v = new Array<number>(m).fill(0);
		v[k] = R[k][k] - alpha;
		for (let i = k + 1; i < m; i++) v[i] = R[i][k];
		let vv = 0;
		for (let i = k; i < m; i++) vv += v[i] ** 2;
		if (vv < 1e-300) continue;
		for (let j = k; j < cols; j++) {
			let s = 0;
			for (let i = k; i < m; i++) s += v[i] * R[i][j];
			const f = (2 * s) / vv;
			for (let i = k; i < m; i++) R[i][j] -= f * v[i];
		}
		let s = 0;
		for (let i = k; i < m; i++) s += v[i] * y[i];
		const f = (2 * s) / vv;
		for (let i = k; i < m; i++) y[i] -= f * v[i];
	}
	const x = new Array<number>(cols).fill(0);
	const tol = 1e-10 * Math.max(1e-300, ...R.slice(0, cols).map((r, i) => Math.abs(r[i] ?? 0)));
	for (let k = Math.min(cols, m) - 1; k >= 0; k--) {
		let s = y[k];
		for (let j = k + 1; j < cols; j++) s -= R[k][j] * x[j];
		x[k] = Math.abs(R[k][k]) > tol ? s / R[k][k] : 0;
	}
	return x;
}
