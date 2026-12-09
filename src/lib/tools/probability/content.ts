/**
 * Definitions and questions from the Probability Review deck shown under the
 * probability tool, each with its slide.
 */
import type { Citation } from '$lib/lectures';

export interface Note {
	id: string;
	title: string;
	cite: Citation;
	points: readonly string[];
}

export const NOTES: readonly Note[] = [
	{
		id: 'variables',
		title: 'Random variables and events',
		cite: { deck: 'probability', slide: [10, 11] },
		points: [
			'Random variables describe the uncertain state of the world; they are written with capital letters (R, W, D, S).',
			'Their domain values are mutually exclusive and exhaustive: R in {True, False}, W in {Sunny, Cloudy, Rainy, Snow}, D in {(1,1), …, (6,6)}, S in [0, 200].',
			'Events are sets of world states, described by propositions: R = True; W = “Cloudy” ∨ W = “Snowy”; D ∈ {(5,6), (6,5)}; 30 ≤ S ≤ 50.',
			'P(A) is the probability of the set of world states in which proposition A holds.'
		]
	},
	{
		id: 'axioms',
		title: 'Axioms of probability',
		cite: { deck: 'probability', slide: 12 },
		points: [
			'0 ≤ P(A) ≤ 1.',
			'P(True) = 1 and P(False) = 0.',
			'P(A ∨ B) = P(A) + P(B) − P(A ∧ B): the subtraction accounts for double-counting.',
			'For continuous variables, density functions are needed.'
		]
	},
	{
		id: 'joint',
		title: 'Atomic events and joint distributions',
		cite: { deck: 'probability', slide: [13, 16] },
		points: [
			'An atomic event is a complete assignment of domain values to all random variables; atomic events are mutually exclusive and exhaustive.',
			'A joint distribution assigns a probability to every atomic event.',
			'P(x₁, x₂, …, xₙ) is one entry of the table; P(X₁, X₂, …, Xₙ) is the whole table.'
		]
	},
	{
		id: 'marginal',
		title: 'Marginalization',
		cite: { deck: 'probability', slide: 18 },
		points: [
			'To find P(X = x), sum the probabilities of all atomic events where X = x: P(X = x) = Σᵢ P(x, yᵢ).',
			'This is called marginalization: all the variables except X are marginalized out.'
		]
	},
	{
		id: 'conditional',
		title: 'Conditional probability and the normalization trick',
		cite: { deck: 'probability', slide: [19, 23] },
		points: [
			'P(A | B) = P(A ∧ B) / P(B) = P(A, B) / P(B).',
			'A conditional distribution is a distribution over the values of one variable given fixed values of other variables.',
			'To get P(X | Y = y) at once, select the entries matching Y = y and renormalize them to sum to one: P(x, y) / Σ_{x′} P(x′, y) = P(x, y) / P(y).'
		]
	},
	{
		id: 'product',
		title: 'Product rule and chain rule',
		cite: { deck: 'probability', slide: [24, 25] },
		points: [
			'Product rule: P(A, B) = P(A | B) P(B) = P(B | A) P(A).',
			'Chain rule: P(A₁, …, Aₙ) = P(A₁) P(A₂ | A₁) P(A₃ | A₁, A₂) … P(Aₙ | A₁, …, Aₙ₋₁) = Πᵢ P(Aᵢ | A₁, …, Aᵢ₋₁).'
		]
	},
	{
		id: 'independence',
		title: 'Independence and conditional independence',
		cite: { deck: 'probability', slide: [26, 29] },
		points: [
			'A and B are independent iff P(A ∧ B) = P(A) P(B); then P(A | B) = P(A) and P(B | A) = P(B).',
			'A and B are conditionally independent given C iff P(A ∧ B | C) = P(A | C) P(B | C); equivalently P(A | B, C) = P(A | C).',
			'Conditional independence usually shrinks the representation of the joint from exponential in n to linear in n.'
		]
	}
];

export interface Question {
	id: string;
	question: string;
	answer: string;
	cite: Citation;
	preset?: { id: string; label: string };
}

export const QUESTIONS: readonly Question[] = [
	{
		id: 'switch',
		question:
			'Three doors, one prize; you pick a door, the host opens another door with no prize behind it and offers a switch. Should you take it?',
		answer:
			'Yes: with probability 1/3 the first pick was right and with 2/3 wrong, so EU(Switch) = (1/3) × 0 + (2/3) × Prize and EU(Not switch) = (1/3) × Prize + (2/3) × 0.',
		cite: { deck: 'probability', slide: [6, 7] }
	},
	{
		id: 'bet',
		question:
			'If the agent believes P(A) = 0.4, should it bet $4 that A will occur against $6 that A will not occur?',
		answer:
			'It wins $6 if A occurs and loses $4 otherwise: EU(bet) = 0.4 × 6 − 0.6 × 4 = 0, a fair bet. Beliefs that break the axioms can be exploited by a combination of bets that is guaranteed to lose money.',
		cite: { deck: 'probability', slide: 9 }
	},
	{
		id: 'not-a',
		question: 'Based on these axioms, what is P(¬A)?',
		answer:
			'1 − P(A): A ∨ ¬A is True and A ∧ ¬A is False, so P(A) + P(¬A) − 0 = 1. (Slide 9 states P(A) + P(¬A) = 1; slide 12 leaves the question open.)',
		cite: { deck: 'probability', slide: 12 },
		preset: { id: 'axioms', label: 'P(A ∨ B) for Cavity = true and Toothache = true' }
	},
	{
		id: 'sum-one',
		question:
			'Why does it follow from the axioms that the probabilities of all atomic events sum to 1?',
		answer:
			'Atomic events are mutually exclusive and exhaustive: their disjunction is True, which has probability 1, and the ∨ axiom with P(A ∧ B) = 0 adds their probabilities. (Derived; the slide does not answer it.)',
		cite: { deck: 'probability', slide: 14 }
	},
	{
		id: 'size',
		question:
			'A joint distribution of n random variables with domain sizes d: what is the size of the probability table?',
		answer:
			'dⁿ entries, dⁿ − 1 of them independent (they sum to 1). For three Boolean variables, 2³ − 1 = 7 (slide 29). (The slide does not answer it.)',
		cite: { deck: 'probability', slide: 15 }
	},
	{
		id: 'marginals',
		question: 'What are the marginal distributions P(Cavity) and P(Toothache)?',
		answer: 'P(Cavity): false 0.9, true 0.1. P(Toothache): false 0.85, true 0.15.',
		cite: { deck: 'probability', slide: [17, 20] },
		preset: { id: 'marginals', label: 'Marginals P(Cavity) and P(Toothache)' }
	},
	{
		id: 'q1',
		question: 'What is P(Cavity = true | Toothache = false)?',
		answer: '0.05 / 0.85 = 0.059.',
		cite: { deck: 'probability', slide: 20 },
		preset: { id: 'cavity-given-no-toothache', label: 'P(Cavity = true | Toothache = false)' }
	},
	{
		id: 'q2',
		question: 'What is P(Cavity = false | Toothache = true)?',
		answer: '0.1 / 0.15 = 0.667.',
		cite: { deck: 'probability', slide: 20 },
		preset: { id: 'cavity-given-toothache', label: 'P(Cavity = false | Toothache = true)' }
	},
	{
		id: 'why-normalize',
		question: 'Why does the normalization trick work?',
		answer:
			'P(x, y) / Σ_{x′} P(x′, y) = P(x, y) / P(y) by marginalization: the sum of the selected entries is P(y).',
		cite: { deck: 'probability', slide: 23 },
		preset: { id: 'normalization', label: 'Normalization trick: P(Toothache | Cavity = false)' }
	},
	{
		id: 'exclusive',
		question: 'Are two mutually exclusive events independent?',
		answer:
			'No, but for mutually exclusive events P(A ∨ B) = P(A) + P(B). (P(A ∧ B) = 0, while P(A) P(B) > 0 when both events are possible.)',
		cite: { deck: 'probability', slide: 26 },
		preset: { id: 'mutually-exclusive', label: 'Mutually exclusive events' }
	},
	{
		id: 'seven',
		question:
			'How many numbers are needed to represent the joint table P(Toothache, Cavity, Catch)?',
		answer: '2³ − 1 = 7 independent entries.',
		cite: { deck: 'probability', slide: 29 },
		preset: { id: 'chain-rule', label: 'Chain rule: 7 numbers become 5' }
	},
	{
		id: 'five',
		question:
			'How many numbers are needed to represent P(Cavity), P(Catch | Cavity) and P(Toothache | Cavity)?',
		answer: '1 + 2 + 2 = 5 independent numbers.',
		cite: { deck: 'probability', slide: 29 },
		preset: { id: 'chain-rule', label: 'Chain rule: 7 numbers become 5' }
	}
];
