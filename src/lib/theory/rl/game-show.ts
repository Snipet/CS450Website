/**
 * The game show of Reinforcement Learning slides 15–16, solved by working backward
 * (backward induction): before each question you may quit and keep your winnings, or
 * answer; a wrong answer loses everything. The value of a question is the better of
 * quitting or going on, where going on is worth P(correct) × the value of the next
 * question (after the last one, the total of all prizes):
 *
 *   V(Qk) = max( quit amount before Qk, pk × V(Qk+1) )
 *
 * Ties go to quitting (going on is chosen only when it is worth strictly more).
 */
import type { Diagnostic } from '../diagnostics';

export interface Question {
	/** What answering correctly adds to the winnings ($100, $1,000, …). */
	prize: number;
	/** Chance of answering correctly, in [0, 1]. */
	p: number;
}

export const MAX_QUESTIONS = 8;
export const MAX_PRIZE = 10_000_000;

/** Slide 15: $100, $1,000, $10,000, $50,000 with chances 9/10, 3/4, 1/2, 1/10. */
export const SLIDE_GAME_SHOW: readonly Question[] = [
	{ prize: 100, p: 0.9 },
	{ prize: 1000, p: 0.75 },
	{ prize: 10000, p: 0.5 },
	{ prize: 50000, p: 0.1 }
];

export interface GameShowRow {
	/** 0-based question index; the label is Q{index + 1}. */
	index: number;
	/** Winnings kept by quitting before this question. */
	quit: number;
	/** Chance of answering correctly. */
	p: number;
	/** The value of what comes after a correct answer (the next question, or the total). */
	next: number;
	/** p × next (a wrong answer is worth $0). */
	goOn: number;
	/** max(quit, goOn). */
	value: number;
	decision: 'quit' | 'go';
}

export interface GameShowSolution {
	/** Rows from the last question back to the first, as on slide 16. */
	rows: GameShowRow[];
	/** Winnings with every answer right. */
	total: number;
	/** The value of the first question: the expected winnings of playing optimally. */
	value: number;
	diagnostics: Diagnostic[];
}

export function solveGameShow(questions: readonly Question[]): GameShowSolution {
	const diagnostics: Diagnostic[] = [];
	const qs = questions.slice(0, MAX_QUESTIONS).map((q, i) => {
		let p = q.p;
		let prize = q.prize;
		if (!(p >= 0 && p <= 1)) {
			diagnostics.push({
				severity: 'error',
				message: `Q${i + 1}: the chance of answering correctly must be between 0 and 1.`
			});
			p = Math.min(1, Math.max(0, Number.isFinite(p) ? p : 0));
		}
		if (!(prize >= 0 && prize <= MAX_PRIZE)) {
			diagnostics.push({
				severity: 'error',
				message: `Q${i + 1}: prizes must be between $0 and $${MAX_PRIZE.toLocaleString('en-US')}.`
			});
			prize = Math.min(MAX_PRIZE, Math.max(0, Number.isFinite(prize) ? prize : 0));
		}
		return { prize, p };
	});
	if (questions.length > MAX_QUESTIONS)
		diagnostics.push({
			severity: 'warning',
			message: `Only the first ${MAX_QUESTIONS} questions are used.`
		});
	const before: number[] = [];
	let total = 0;
	for (const q of qs) {
		before.push(total);
		total += q.prize;
	}
	const rows: GameShowRow[] = [];
	let next = total;
	for (let i = qs.length - 1; i >= 0; i--) {
		const goOn = qs[i].p * next;
		const quit = before[i];
		const decision = goOn > quit ? 'go' : 'quit';
		const value = Math.max(goOn, quit);
		rows.push({ index: i, quit, p: qs[i].p, next, goOn, value, decision });
		next = value;
	}
	return { rows, total, value: qs.length ? next : 0, diagnostics };
}
