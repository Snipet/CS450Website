/**
 * Number formatting shared by the clustering tools (k-means, hierarchical
 * clustering, DBSCAN): a Unicode minus, grouping, and a number of decimals
 * that fits the data's scale.
 */

/** "−0.08", "16,535", "0.59". At most `digits` decimals, trailing zeros dropped. */
export function num(x: number, digits = 2): string {
	if (!Number.isFinite(x)) return x > 0 ? '∞' : x < 0 ? '−∞' : '–';
	const s = x.toLocaleString('en-US', { maximumFractionDigits: digits, minimumFractionDigits: 0 });
	return s === '-0' ? '0' : s.replace('-', '−');
}

/** Fixed decimals ("0.150"), with a Unicode minus. */
export function fixed(x: number, digits = 2): string {
	if (!Number.isFinite(x)) return num(x);
	const s = x.toFixed(digits);
	return (Number(s) === 0 ? s.replace('-', '') : s).replace('-', '−');
}

/** Decimals for coordinates spanning `span` units: 3 below 10, 2 below 100, 1 below 10,000, else 0. */
export function coordDigits(span: number): number {
	if (!(span > 0)) return 3;
	return span < 10 ? 3 : span < 100 ? 2 : span < 10_000 ? 1 : 0;
}

/** "(−0.08, 2.747)". */
export function coord(p: readonly number[], digits = 3): string {
	const one = (v: number) => {
		const t = v.toLocaleString('en-US', { maximumFractionDigits: digits, useGrouping: false });
		return t === '-0' ? '0' : t.replace('-', '−');
	};
	return `(${p.map(one).join(', ')})`;
}

/** Decimals for SSE-like totals: 2, or 0 from 1,000 up. */
export function totalDigits(x: number): number {
	return Math.abs(x) >= 1000 ? 0 : 2;
}

/** Decimals for chart labels: 0 from 1,000 up, 1 from 10 up, else 2. */
export function chartDigits(max: number): number {
	return Math.abs(max) >= 1000 ? 0 : Math.abs(max) >= 10 ? 1 : 2;
}

/** "a, b and c". */
export function listText(items: readonly string[]): string {
	if (items.length <= 1) return items.join('');
	return `${items.slice(0, -1).join(', ')} and ${items[items.length - 1]}`;
}

/** At most `max` items, then "and N more". */
export function shortList(items: readonly string[], max = 8): string {
	if (items.length <= max) return listText(items);
	return `${items.slice(0, max).join(', ')} and ${items.length - max} more`;
}

/** "1 point", "3 points". */
export function plural(n: number, one: string, many = `${one}s`): string {
	return `${n.toLocaleString('en-US')} ${n === 1 ? one : many}`;
}
