/**
 * Data set helpers: building a data set from code, class counts, the
 * majority class, and how values and numbers are written.
 *
 * Defaults where the slides are silent:
 * - Majority-class ties go to the class listed first in `classes` (the
 *   order the data declares, else first appearance). Slide 45's tie rule for
 *   attributes ("pick one rule, for example the first attribute listed, and
 *   use it every time") applied to classes.
 */
import type { Attribute, AttributeKind, Dataset, Example, Value } from './types';

/** Up to `decimals` decimals, trailing zeros removed: 97.5, 0.35, 125. */
export function numberText(x: number, decimals = 4): string {
	if (!Number.isFinite(x)) return x > 0 ? '∞' : x < 0 ? '−∞' : '–';
	const s = Number(x.toFixed(decimals)).toString();
	return s.startsWith('-') ? `−${s.slice(1)}` : s;
}

/**
 * An impurity or gain value with `decimals` decimals (default 3, as most
 * slides print them: 0.940, 0.247), or fewer when the value is exact with
 * fewer (0, 1, 0.5, 0.32, 0.08), as slides 35 and 49–57 print those.
 */
export function formatMeasure(x: number, decimals = 3): string {
	if (!Number.isFinite(x)) return '–';
	for (let k = 0; k < decimals; k++) {
		const r = Number(x.toFixed(k));
		if (Math.abs(r - x) < 1e-9) return r.toFixed(k);
	}
	return x.toFixed(decimals);
}

/** A cell as written: the value, a number with its unit ("125K"), or "?". */
export function valueText(attribute: Attribute | undefined, value: Value): string {
	if (value === null) return '?';
	if (typeof value === 'number') return `${numberText(value)}${attribute?.unit ?? ''}`;
	return value;
}

/**
 * Palette index (`--tok-*`) of the k-th class: the first class green
 * (tok-1), the second orange (tok-2), then blue, purple, pink, olive.
 */
export function classTone(k: number): number {
	const tones = [1, 2, 0, 3, 4, 5];
	return k < 0 ? 0 : tones[k % tones.length];
}

/** Index of the attribute named `name` (exact match), or -1. */
export function attributeIndex(data: Pick<Dataset, 'attributes'>, name: string): number {
	return data.attributes.findIndex((a) => a.name === name);
}

/** Class counts, in `classes` order, of the examples (optionally weighted). */
export function classCounts(
	classes: readonly string[],
	examples: readonly Example[],
	weights?: readonly number[]
): number[] {
	const counts = classes.map(() => 0);
	examples.forEach((e, i) => {
		if (e.label === null) return;
		const k = classes.indexOf(e.label);
		if (k >= 0) counts[k] += weights ? weights[i] : 1;
	});
	return counts;
}

/**
 * The majority (most popular) class of the counts; ties go to the class
 * listed first. Null when every count is 0.
 */
export function majority(classes: readonly string[], counts: readonly number[]): string | null {
	let best = -1;
	for (let k = 0; k < counts.length; k++) {
		if (counts[k] > 1e-12 && (best < 0 || counts[k] > counts[best] + 1e-12)) best = k;
	}
	return best < 0 ? null : classes[best];
}

/** Whether more than one class has the largest count. */
export function majorityTied(counts: readonly number[]): boolean {
	const top = Math.max(0, ...counts);
	return top > 0 && counts.filter((c) => Math.abs(c - top) < 1e-12).length > 1;
}

/** "9 Yes, 5 No" (slide 46): the counts with their classes, in class order. */
export function countsText(classes: readonly string[], counts: readonly number[]): string {
	return classes.map((c, k) => `${numberText(counts[k] ?? 0, 3)} ${c}`).join(', ');
}

export interface AttributeSpec {
	name: string;
	kind?: AttributeKind;
	values?: readonly string[];
	unit?: string;
}

export interface ExampleSpec {
	id?: string;
	values: readonly Value[];
	label: string | null;
}

export interface DatasetSpec {
	attributes: readonly (AttributeSpec | string)[];
	className?: string;
	classes?: readonly string[];
	idName?: string | null;
	/** Attribute names in the order for gain tables and ties (default: as listed). */
	order?: readonly string[];
	training: readonly ExampleSpec[];
	validation?: readonly ExampleSpec[];
	test?: readonly ExampleSpec[];
}

/**
 * A data set from code (for generated data and other tools). Kinds default
 * to numeric when every value of the attribute is a number; categorical
 * values and classes default to the order of first appearance. Programming
 * errors (a row of the wrong length, a string in a numeric column) throw.
 */
export function makeDataset(spec: DatasetSpec): Dataset {
	const all = [...spec.training, ...(spec.validation ?? []), ...(spec.test ?? [])];
	const attributes: Attribute[] = spec.attributes.map((a, j) => {
		const s: AttributeSpec = typeof a === 'string' ? { name: a } : a;
		const column = all.map((e) => e.values[j]).filter((v) => v !== null && v !== undefined);
		const kind: AttributeKind =
			s.kind ??
			(column.length > 0 && column.every((v) => typeof v === 'number') ? 'numeric' : 'categorical');
		const values: string[] = [];
		if (kind === 'categorical') {
			for (const v of s.values ?? []) if (!values.includes(v)) values.push(v);
			for (const v of column) {
				const text = String(v);
				if (!values.includes(text)) values.push(text);
			}
		}
		return { name: s.name, kind, values, unit: s.unit ?? '' };
	});
	const classes: string[] = [...(spec.classes ?? [])];
	for (const e of all) if (e.label !== null && !classes.includes(e.label)) classes.push(e.label);
	const convert = (rows: readonly ExampleSpec[] | undefined, offset: number): Example[] =>
		(rows ?? []).map((e, i) => {
			if (e.values.length !== attributes.length)
				throw new Error(
					`Row ${offset + i + 1}: ${e.values.length} values for ${attributes.length} attributes`
				);
			const values = e.values.map((v, j) => {
				if (v === null || v === undefined) return null;
				if (attributes[j].kind === 'numeric') {
					if (typeof v !== 'number')
						throw new Error(`Row ${offset + i + 1}: ${attributes[j].name} is numeric`);
					return v;
				}
				return String(v);
			});
			return { id: e.id ?? String(offset + i + 1), values, label: e.label };
		});
	const order: number[] = [];
	for (const name of spec.order ?? []) {
		const j = attributes.findIndex((a) => a.name === name);
		if (j < 0) throw new Error(`Unknown attribute in order: ${name}`);
		if (!order.includes(j)) order.push(j);
	}
	attributes.forEach((_, j) => {
		if (!order.includes(j)) order.push(j);
	});
	const training = convert(spec.training, 0);
	const validation = convert(spec.validation, training.length);
	const test = convert(spec.test, training.length + validation.length);
	return {
		attributes,
		className: spec.className ?? 'Class',
		classes,
		idName: spec.idName ?? null,
		order,
		training,
		validation,
		test
	};
}
