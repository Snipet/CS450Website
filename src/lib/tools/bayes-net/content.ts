/**
 * Statements and questions from the Bayesian Networks deck shown under the
 * Bayesian network tool.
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
		id: 'structure',
		title: 'Structure',
		cite: { deck: 'bayes-nets', slide: [2, 3] },
		points: [
			'Bayesian networks (graphical models) depict conditional independence relationships between random variables and give a compact specification of full joint distributions.',
			'Nodes are random variables; an arc from one variable to another indicates direct influence.',
			'The arcs must form a directed, acyclic graph.'
		]
	},
	{
		id: 'rule',
		title: 'Conditional independence relationships',
		cite: { deck: 'bayes-nets', slide: [13, 16] },
		points: [
			'Children are conditionally independent of ancestors given parents.',
			'Siblings are conditionally independent of each other given parents.',
			'Parents are not conditionally independent given children.',
			'Nodes are not conditionally independent of children given parents.',
			'General rule: each node is conditionally independent of its non-descendants given its parents.'
		]
	},
	{
		id: 'patterns',
		title: 'Chain, common cause, common effect',
		cite: { deck: 'bayes-nets', slide: [21, 22] },
		points: [
			'Causal chain X → Y → Z (Low pressure → Rain → Traffic).',
			'Common cause X ← Y → Z (Project due → Newsgroup busy, Lab full): X and Z are not independent, but they are conditionally independent given Y.',
			'Common effect X → Y ← Z (Raining → Traffic ← Ballgame): X and Z are independent, but not conditionally independent given Y.',
			'Not on the slides (the textbook’s rule, which the tool uses for longer paths): on a path between two variables, each middle node blocks the path or lets it through by these patterns; the variables are independent (given what is observed) when every path is blocked. A common effect also lets the path through when one of its descendants is observed.'
		]
	},
	{
		id: 'joint',
		title: 'CPTs and the joint distribution',
		cite: { deck: 'bayes-nets', slide: [17, 20] },
		points: [
			'Each node has a conditional distribution given its parents, P(X | Parents(X)); the conditional probability tables are the model parameters.',
			'With the nodes in topological order (parents before children), the chain rule gives P(X₁, …, Xₙ) = Πᵢ P(Xᵢ | X₁, …, Xᵢ₋₁) = Πᵢ P(Xᵢ | Parents(Xᵢ)).',
			'For example P(j, m, a, ¬b, ¬e) = P(¬b) P(¬e) P(a | ¬b, ¬e) P(j | a) P(m | a).'
		]
	},
	{
		id: 'compact',
		title: 'Compactness',
		cite: { deck: 'bayes-nets', slide: 23 },
		points: [
			'A Boolean variable with k Boolean parents has 2ᵏ CPT rows, one number each: P(Xᵢ = true | parent values).',
			'With at most k parents per variable the network needs O(n · 2ᵏ) numbers, against O(2ⁿ) for the full joint distribution.',
			'The burglar alarm network: 1 + 1 + 4 + 2 + 2 = 10 numbers (vs. 2⁵ − 1 = 31).'
		]
	},
	{
		id: 'construct',
		title: 'Constructing Bayesian networks',
		cite: { deck: 'bayes-nets', slide: [24, 33] },
		points: [
			'Choose an ordering of variables X₁, …, Xₙ.',
			'For i = 1 to n: add Xᵢ to the network, and select parents from X₁, …, Xᵢ₋₁ such that P(Xᵢ | Parents(Xᵢ)) = P(Xᵢ | X₁, …, Xᵢ₋₁).',
			'Deciding conditional independence is hard in noncausal directions; the causal direction seems much more natural. The ordering M, J, A, B, E needs 1 + 2 + 4 + 2 + 4 = 13 numbers.'
		]
	},
	{
		id: 'inference',
		title: 'Inference',
		cite: { deck: 'bayes-nets', slide: 1 },
		points: [
			'Query variables X, evidence variables E = e, unobserved variables Y.',
			'P(X | E = e) = P(X, e) / P(e) ∝ Σ_{y} P(X, e, y): every term is a full assignment, a product of CPT entries.'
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
		id: 'variables',
		question:
			'Burglar alarm: what are the random variables, and the direct influence relationships?',
		answer:
			'Burglary, Earthquake, Alarm, John (calls), Mary (calls). A burglar can set the alarm off; an earthquake can set the alarm off; the alarm can cause Mary to call; the alarm can cause John to call.',
		cite: { deck: 'bayes-nets', slide: 7 },
		preset: { id: 'burglary', label: 'The burglar alarm network: 10 numbers' }
	},
	{
		id: 'q9',
		question:
			'Suppose the alarm went off. Does knowing whether there was a burglary change the probability of John calling?',
		answer: 'No: P(John | Alarm, Burglary) = P(John | Alarm).',
		cite: { deck: 'bayes-nets', slide: 9 },
		preset: { id: 'slide-9', label: 'Alarm went off: does Burglary change P(John)?' }
	},
	{
		id: 'q11',
		question:
			'Suppose the alarm went off. Does knowing whether there was an earthquake change the probability of burglary?',
		answer: 'Yes: P(Burglary | Alarm, Earthquake) != P(Burglary | Alarm).',
		cite: { deck: 'bayes-nets', slide: 11 },
		preset: { id: 'slide-11', label: 'Alarm went off: does Earthquake change P(Burglary)?' }
	},
	{
		id: 'q12',
		question:
			'Suppose there was a burglary. Does knowing whether John called change the probability that the alarm went off?',
		answer: 'Yes: P(Alarm | Burglary, John) != P(Alarm | Burglary).',
		cite: { deck: 'bayes-nets', slide: 12 },
		preset: { id: 'slide-12', label: 'Burglary: does John change P(Alarm)?' }
	},
	{
		id: 'q21',
		question: 'Causal chain X → Y → Z: are X and Z independent? Is Z independent of X given Y?',
		answer: 'No; yes. (Not answered on the slide.)',
		cite: { deck: 'bayes-nets', slide: 21 },
		preset: { id: 'chain', label: 'Causal chain: are X and Z independent?' }
	},
	{
		id: 'q22',
		question:
			'Common cause and common effect: are X and Z independent? Are they conditionally independent given Y?',
		answer: 'Common cause: no; yes. Common effect: yes; no.',
		cite: { deck: 'bayes-nets', slide: 22 },
		preset: { id: 'common-effect-given', label: 'Common effect: independent given Y?' }
	},
	{
		id: 'rows',
		question:
			'A Boolean variable has k Boolean parents. How many rows does its conditional probability table have?',
		answer:
			'2ᵏ rows, one for each combination of parent values; each row needs one number, P(Xᵢ = true | parent values).',
		cite: { deck: 'bayes-nets', slide: 23 }
	},
	{
		id: 'ten',
		question: 'How many numbers does the burglary network need?',
		answer: '1 + 1 + 4 + 2 + 2 = 10 numbers (vs. 2⁵ − 1 = 31 for the full joint).',
		cite: { deck: 'bayes-nets', slide: 23 },
		preset: { id: 'burglary', label: 'The burglar alarm network: 10 numbers' }
	},
	{
		id: 'thirteen',
		question: 'With the ordering M, J, A, B, E, how many numbers does the network need?',
		answer:
			'1 + 2 + 4 + 2 + 4 = 13: the network is less compact than with the causal ordering (10).',
		cite: { deck: 'bayes-nets', slide: 33 },
		preset: { id: 'ordering-mjabe', label: 'Ordering M, J, A, B, E: 13 numbers' }
	}
];
