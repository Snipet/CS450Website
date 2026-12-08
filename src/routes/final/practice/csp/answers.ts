/**
 * Grading helpers shared by the constraint satisfaction drills: the status of
 * a part, sets of marked items compared with the expected set, whole numbers
 * typed in a field, and the tone of the feedback box.
 */

export type PartStatus = 'right' | 'wrong' | 'blank';

export interface FeedbackLine {
	status: PartStatus;
	text: string;
}

/** Longest answer text read (anything longer is not a number). */
export const MAX_ANSWER_LENGTH = 24;

/** A whole number typed in a field ("3"); null for a blank field, NaN for anything else. */
export function readCount(text: string): number | null {
	const t = text.trim();
	if (!t) return null;
	if (t.length > MAX_ANSWER_LENGTH || !/^\d+$/.test(t)) return NaN;
	return Number(t);
}

/** Grades a typed count: right when it equals `want`. */
export function gradeCount(text: string, want: number): PartStatus {
	const v = readCount(text);
	if (v === null) return 'blank';
	return v === want ? 'right' : 'wrong';
}

/** Grades a choice (null: not answered). */
export function gradeChoice<T>(given: T | null, expected: T): PartStatus {
	return given === null ? 'blank' : given === expected ? 'right' : 'wrong';
}

export interface SetGrade {
	status: PartStatus;
	/** Expected items not marked. */
	missing: number;
	/** Marked items that are not expected. */
	extra: number;
}

/** Compares the marked items with the expected ones (nothing marked: blank). */
export function gradeSet<T>(given: Iterable<T>, expected: Iterable<T>): SetGrade {
	const g = new Set(given);
	const e = new Set(expected);
	if (!g.size) return { status: 'blank', missing: e.size, extra: 0 };
	const missing = [...e].filter((x) => !g.has(x)).length;
	const extra = [...g].filter((x) => !e.has(x)).length;
	return { status: missing || extra ? 'wrong' : 'right', missing, extra };
}

/** "right." / "not answered." / the wrong text. */
export function verdict(status: PartStatus, wrongText = 'wrong.'): string {
	return status === 'right' ? 'right.' : status === 'blank' ? 'not answered.' : wrongText;
}

/** What is off in a set answer, without naming the items: "1 missing, 2 extra". */
export function setProblems(g: SetGrade, missing: string, extra: string): string {
	const parts: string[] = [];
	if (g.missing) parts.push(`${g.missing} ${missing}`);
	if (g.extra) parts.push(`${g.extra} ${extra}`);
	return parts.join('; ');
}

/** The tone of the feedback box for a set of lines. */
export function feedbackTone(lines: readonly FeedbackLine[]): 'success' | 'error' | 'info' {
	if (lines.every((l) => l.status === 'right')) return 'success';
	return lines.some((l) => l.status === 'wrong') ? 'error' : 'info';
}
