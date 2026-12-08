/**
 * Reading and grading typed answers for the LLM drills: numbers written as
 * decimals (a Unicode minus is fine), fractions a/b or percentages, compared
 * with the exact value within a tolerance; and sets of tokens marked by
 * check boxes or chips.
 */
import { trim } from '$lib/theory/llm';

/** Longest answer text read (anything longer is not a number). */
export const MAX_ANSWER_LENGTH = 24;

const DECIMAL = /^[+-]?(\d+(\.\d*)?|\.\d+)$/;

/**
 * The number typed in a field: a decimal ("0.615", "−1.41", ".5"), a fraction
 * ("8/13") or a percentage ("61.5%"). null for a blank field, NaN for text
 * that is not a number.
 */
export function readNumber(text: string): number | null {
	const t = text.trim().replace(/[−–]/g, '-').replace(/,/g, '.');
	if (!t) return null;
	if (t.length > MAX_ANSWER_LENGTH) return NaN;
	const pct = t.endsWith('%');
	const body = pct ? t.slice(0, -1).trim() : t;
	let value: number;
	const slash = body.indexOf('/');
	if (slash >= 0) {
		const a = body.slice(0, slash).trim();
		const b = body.slice(slash + 1).trim();
		if (!DECIMAL.test(a) || !DECIMAL.test(b) || Number(b) === 0) return NaN;
		value = Number(a) / Number(b);
	} else {
		if (!DECIMAL.test(body)) return NaN;
		value = Number(body);
	}
	return pct ? value / 100 : value;
}

export type PartStatus = 'right' | 'wrong' | 'blank';

export interface FieldsGrade {
	/** 'blank' when every field is empty; 'right' when every field is right. */
	status: PartStatus;
	/** Fields that are wrong (including unreadable ones and blanks among answered fields). */
	wrong: number[];
	/** Fields whose text is not a number. */
	unreadable: number[];
	/** Sum of the numbers typed (blank fields count 0); null if a field is unreadable. */
	total: number | null;
}

/**
 * Grades typed numbers against the expected values. An expected `null` means
 * the field should be left blank (0 counts as blank). A field is right when
 * it is within `tolerance` of the exact value.
 */
export function gradeFields(
	typed: readonly string[],
	expected: readonly (number | null)[],
	tolerance: number
): FieldsGrade {
	const values = expected.map((_, i) => readNumber(typed[i] ?? ''));
	const unreadable = values.flatMap((v, i) => (v !== null && Number.isNaN(v) ? [i] : []));
	const blank = values.every((v) => v === null);
	const wrong = expected.flatMap((want, i) => {
		const v = values[i];
		if (v !== null && Number.isNaN(v)) return [i];
		if (want === null) return v === null || Math.abs(v) <= 1e-12 ? [] : [i];
		return v !== null && Math.abs(v - want) <= tolerance + 1e-9 ? [] : [i];
	});
	const total = unreadable.length
		? null
		: values.reduce<number>((a, v) => a + (v === null || Number.isNaN(v) ? 0 : v), 0);
	return {
		status: blank ? 'blank' : wrong.length ? 'wrong' : 'right',
		wrong,
		unreadable,
		total
	};
}

export interface SelectionGrade {
	/** 'blank' when nothing is marked. */
	status: PartStatus;
	/** Items marked differently from the answer. */
	wrong: number[];
	/** How many are marked, and how many the answer has. */
	marked: number;
	expected: number;
}

/** Grades a set of marked items against the expected set. */
export function gradeSelection(
	marked: readonly boolean[],
	expected: readonly boolean[]
): SelectionGrade {
	const count = expected.filter((_, i) => marked[i]).length;
	const wrong = expected.flatMap((want, i) => (Boolean(marked[i]) === want ? [] : [i]));
	return {
		status: count === 0 ? 'blank' : wrong.length ? 'wrong' : 'right',
		wrong,
		marked: count,
		expected: expected.filter(Boolean).length
	};
}

/** Grades a single choice (null: not answered). */
export function gradeChoice<T>(given: T | null, expected: T): PartStatus {
	return given === null ? 'blank' : given === expected ? 'right' : 'wrong';
}

export interface FeedbackLine {
	status: PartStatus;
	text: string;
}

/** "right." / "not answered." / the wrong text. */
export function verdict(status: PartStatus, wrongText = 'wrong.'): string {
	return status === 'right' ? 'right.' : status === 'blank' ? 'not answered.' : wrongText;
}

/** "1 of 4 wrong (outlined in red)." and the hints for unreadable fields and sums. */
export function fieldsText(
	name: string,
	g: FieldsGrade,
	count: number,
	options: { sumsToOne?: boolean } = {}
): FeedbackLine {
	if (g.status !== 'wrong') return { status: g.status, text: `${name}: ${verdict(g.status)}` };
	let text = `${name}: ${g.wrong.length} of ${count} wrong (outlined in red).`;
	if (g.unreadable.length)
		text += ` ${g.unreadable.length === 1 ? 'One field is' : `${g.unreadable.length} fields are`} not a number (write 0.615, 8/13 or 61.5%).`;
	else if (options.sumsToOne && g.total !== null && Math.abs(g.total - 1) > 0.011)
		text += ` Your values add up to ${trim(g.total, 3)}, not 1.`;
	return { status: 'wrong', text };
}
