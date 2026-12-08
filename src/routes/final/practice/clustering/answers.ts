/**
 * Reading and grading typed answers for the clustering drills: numbers
 * written as decimals (a Unicode minus or a leading + is fine), fractions a/b
 * or percentages, compared with the exact value within a tolerance, and
 * choices made with segmented controls or selects. (The other final-review
 * drill groups keep the same helpers in their own folders.)
 */

/** Longest answer text read (anything longer is not a number). */
export const MAX_ANSWER_LENGTH = 24;

const DECIMAL = /^[+-]?(\d+(\.\d*)?|\.\d+)$/;

/**
 * The number typed in a field: a decimal ("0.705", "−1.5", "+1", ".5"), a
 * fraction ("7.39/10.48") or a percentage ("70.5%"). null for a blank field,
 * NaN for text that is not a number.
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

/** Whether `value` is within `tolerance` of one of the accepted values. */
export function near(value: number, accepted: number | readonly number[], tolerance: number) {
	const list = typeof accepted === 'number' ? [accepted] : accepted;
	return list.some((a) => Math.abs(value - a) <= tolerance + 1e-9);
}

export interface NumberGrade {
	status: PartStatus;
	/** The text is not a number. */
	unreadable: boolean;
}

/** Grades one typed number against the accepted value(s). */
export function gradeNumber(
	text: string,
	accepted: number | readonly number[],
	tolerance: number
): NumberGrade {
	const v = readNumber(text);
	if (v === null) return { status: 'blank', unreadable: false };
	if (Number.isNaN(v)) return { status: 'wrong', unreadable: true };
	return { status: near(v, accepted, tolerance) ? 'right' : 'wrong', unreadable: false };
}

export interface FieldsGrade {
	/** 'blank' when every field is empty; 'right' when every field is right. */
	status: PartStatus;
	/** Fields that are wrong (including unreadable ones and blanks among answered fields). */
	wrong: number[];
	/** Fields whose text is not a number. */
	unreadable: number[];
}

/** Grades a row of typed numbers, each against its accepted value(s). */
export function gradeFields(
	typed: readonly string[],
	accepted: readonly (number | readonly number[])[],
	tolerance: number
): FieldsGrade {
	const grades = accepted.map((a, i) => gradeNumber(typed[i] ?? '', a, tolerance));
	const blank = grades.every((g) => g.status === 'blank');
	const wrong = grades.flatMap((g, i) => (g.status === 'right' ? [] : [i]));
	return {
		status: blank ? 'blank' : wrong.length ? 'wrong' : 'right',
		wrong: blank ? [] : wrong,
		unreadable: grades.flatMap((g, i) => (g.unreadable ? [i] : []))
	};
}

/** Grades a single choice (null: not answered). */
export function gradeChoice<T>(given: T | null, expected: T): PartStatus {
	return given === null ? 'blank' : given === expected ? 'right' : 'wrong';
}

/** Per-item choices: 'blank' when none is made, else 'right' only when all are right. */
export interface ChoicesGrade {
	status: PartStatus;
	/** Items answered wrong, or left blank when others are answered. */
	wrong: number[];
}

/** Grades a row of choices (null: not answered), each against its expected value. */
export function gradeChoices<T>(
	given: readonly (T | null)[],
	expected: readonly T[]
): ChoicesGrade {
	const grades = expected.map((e, j) => gradeChoice(given[j] ?? null, e));
	if (grades.every((g) => g === 'blank')) return { status: 'blank', wrong: [] };
	const wrong = grades.flatMap((g, j) => (g === 'right' ? [] : [j]));
	return { status: wrong.length ? 'wrong' : 'right', wrong };
}

export interface FeedbackLine {
	status: PartStatus;
	text: string;
}

/** "Name: right." / "Name: not answered." / "Name: wrong." (or the given wrong text). */
export function line(name: string, status: PartStatus, wrongText = 'wrong.'): FeedbackLine {
	const what = status === 'right' ? 'right.' : status === 'blank' ? 'not answered.' : wrongText;
	return { status, text: `${name}: ${what}` };
}

/** A number grade as a feedback line, with a hint when the text is not a number. */
export function numberLine(name: string, g: NumberGrade): FeedbackLine {
	return line(name, g.status, g.unreadable ? 'not a number (write 3.67, 0.15 or 11/3).' : 'wrong.');
}

/** "Name: 1 of 3 wrong (outlined in red)." with a hint for fields that are not numbers. */
export function fieldsLine(name: string, g: FieldsGrade, count: number): FeedbackLine {
	if (g.status !== 'wrong') return line(name, g.status);
	let text = `${name}: ${g.wrong.length} of ${count} wrong (outlined in red).`;
	if (g.unreadable.length)
		text += ` ${g.unreadable.length === 1 ? 'One field is' : `${g.unreadable.length} fields are`} not a number.`;
	return { status: 'wrong', text };
}

/** The callout tone for a list of feedback lines. */
export function feedbackTone(lines: readonly FeedbackLine[]): 'success' | 'error' | 'info' {
	if (lines.every((l) => l.status === 'right')) return 'success';
	return lines.some((l) => l.status === 'wrong') ? 'error' : 'info';
}

/** "Name: 2 of 8 points wrong (outlined in red)." */
export function choicesLine(
	name: string,
	g: ChoicesGrade,
	count: number,
	items: string
): FeedbackLine {
	if (g.status !== 'wrong') return line(name, g.status);
	return {
		status: 'wrong',
		text: `${name}: ${g.wrong.length} of ${count} ${items} wrong (outlined in red).`
	};
}
