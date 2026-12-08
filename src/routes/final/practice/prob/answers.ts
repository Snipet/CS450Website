/**
 * Reading and grading typed answers for the probability drills: probabilities
 * written as decimals, fractions or percentages (read with the engine's
 * `parseNumber`), and whole-number counts.
 */
import { parseNumber } from '$lib/theory/probability';

/** Longest answer text read (anything longer is not a number). */
export const MAX_ANSWER_LENGTH = 24;

/**
 * Relative tolerance for typed probabilities: any value rounded to three
 * significant digits is within 0.5% of the exact one, so 1.5% accepts those
 * (and two digits when the leading digit is large) but not coarser rounding.
 */
export const RELATIVE_TOLERANCE = 0.015;

/**
 * The number typed in a field: a decimal ("0.0776", ".5"), a fraction
 * ("25/322") or a percentage ("7.76%"); a leading "=" or "≈" is ignored.
 * null for a blank field, NaN for text that is not a number.
 */
export function readProbability(text: string): number | null {
	const t = text.trim().replace(/^[=≈~]\s*/u, '');
	if (!t) return null;
	if (t.length > MAX_ANSWER_LENGTH) return NaN;
	const r = parseNumber(t);
	return r.value ?? NaN;
}

/** A whole number typed in a field ("31", "1,023"); null for blank, NaN otherwise. */
export function readCount(text: string): number | null {
	const t = text.trim();
	if (!t) return null;
	if (t.length > MAX_ANSWER_LENGTH) return NaN;
	if (!/^(\d{1,3}(,\d{3})+|\d+)$/.test(t)) return NaN;
	return Number(t.replace(/,/g, ''));
}

/** Whether `x` is within the relative tolerance of `want`. */
export function close(x: number, want: number, tolerance = RELATIVE_TOLERANCE): boolean {
	return Math.abs(x - want) <= tolerance * Math.abs(want) + 1e-12;
}

export type PartStatus = 'right' | 'wrong' | 'blank';

export interface NumberGrade {
	status: PartStatus;
	/** The text is not a number. */
	unreadable: boolean;
	/** The value read (null when blank or unreadable). */
	value: number | null;
}

/** Grades a typed probability: right when it is close to any accepted value. */
export function gradeProbability(text: string, accepted: readonly number[]): NumberGrade {
	const v = readProbability(text);
	if (v === null) return { status: 'blank', unreadable: false, value: null };
	if (Number.isNaN(v)) return { status: 'wrong', unreadable: true, value: null };
	return {
		status: accepted.some((a) => close(v, a)) ? 'right' : 'wrong',
		unreadable: false,
		value: v
	};
}

/** Grades a typed count: right when it equals `want`. */
export function gradeCount(text: string, want: number): NumberGrade {
	const v = readCount(text);
	if (v === null) return { status: 'blank', unreadable: false, value: null };
	if (Number.isNaN(v)) return { status: 'wrong', unreadable: true, value: null };
	return { status: v === want ? 'right' : 'wrong', unreadable: false, value: v };
}

/** Grades a choice (null: not answered). */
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

/** The tone of the feedback box for a set of lines. */
export function feedbackTone(lines: readonly FeedbackLine[]): 'success' | 'error' | 'info' {
	if (lines.every((l) => l.status === 'right')) return 'success';
	return lines.some((l) => l.status === 'wrong') ? 'error' : 'info';
}

/** A whole number with thousands separators ("12,500"). */
export const countText = (n: number): string => n.toLocaleString('en-US');
