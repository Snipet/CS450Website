/**
 * Statements and questions from the Decision Trees and Machine Learning decks
 * shown by the overfitting tool, each with the slide it comes from.
 */
import type { Citation } from '$lib/lectures';
import type { OverfittingTab } from './presets';

export interface NoteSection {
	id: string;
	title: string;
	cite: Citation;
	points: readonly string[];
	preset?: { id: string; label: string };
}

export const NOTES: Readonly<Record<OverfittingTab, readonly NoteSection[]>> = {
	complexity: [
		{
			id: 'overfitting',
			title: 'Overfitting',
			cite: { deck: 'decision-trees', slide: 66 },
			points: [
				'Occurs when the model “memorizes” the training set data: a very low error rate on training data, yet a high error rate on test data.',
				'The model does not generalize to the overall problem.'
			]
		},
		{
			id: 'complexity',
			title: 'Model complexity and error',
			cite: { deck: 'decision-trees', slide: 67 },
			points: [
				'The error rate on the training set decreases as the model gets more complex.',
				'The error rate on the validation set falls, then rises: its minimum is the optimal level of model complexity.',
				'Simpler than that: underfitting. More complex: overfitting.'
			],
			preset: { id: 'tree-depth', label: 'Tree depth' }
		},
		{
			id: 'errors',
			title: 'Training and generalization errors',
			cite: { deck: 'decision-trees', slide: [72, 73] },
			points: [
				'Training errors: misclassification on training set records. Generalization (testing) errors: errors on the test set, previously unseen instances.',
				'A good model has low training error and low generalization error. Overfitting: low training error rate, but high generalization errors.',
				'When the tree is small: underfitting, large training and testing error rates, the structure of the data isn’t yet learned.',
				'When the tree gets too large: the training error rate decreases while the testing error rate increases; the tree “almost perfectly fits” the training data but doesn’t generalize.'
			]
		},
		{
			id: 'reasons',
			title: 'Reasons for overfitting',
			cite: { deck: 'decision-trees', slide: 74 },
			points: ['Presence of noise.', 'Lack of representative samples.'],
			preset: { id: 'noise', label: 'Presence of noise' }
		},
		{
			id: 'trees',
			title: 'Overfitting and decision trees',
			cite: { deck: 'decision-trees', slide: 79 },
			points: [
				'The likelihood of overfitting increases as a tree gets deeper: the classifications are based on smaller subsets of the full training dataset.',
				'Overfitting involves splitting the data on an irrelevant feature.'
			]
		},
		{
			id: 'occam',
			title: 'Occam’s Razor',
			cite: { deck: 'decision-trees', slide: 88 },
			points: [
				'Given two models with the same generalization (testing) errors, the simpler model is preferred over the more complex model.',
				'Here a tie in validation error goes to the simpler level.'
			]
		}
	],
	'bias-variance': [
		{
			id: 'definitions',
			title: 'Bias and variance',
			cite: { deck: 'decision-trees', slide: 68 },
			points: [
				'Bias: the error introduced by modeling a real-life problem (usually extremely complicated) by a much simpler problem. The more flexible (complex) a method is, the less bias it will generally have.',
				'Variance: how much the learned model will change if the training set was different. Does changing a few observations in the training set dramatically affect the model? Generally, the more flexible (complex) a method is, the more variance it has.'
			],
			preset: { id: 'bias-variance', label: 'A simple and a complex model' }
		},
		{
			id: 'models',
			title: 'A simple and a complex model',
			cite: { deck: 'decision-trees', slide: [69, 71] },
			points: [
				'Simple, linear model: some classification error; low variance, bias present.',
				'More complex model (a curvy line instead of linear): zero classification error for these data points; no linear model bias, higher variance.',
				'More data added and both models retrained: the linear model doesn’t change much, the curvy line significantly changes.'
			]
		}
	],
	mammals: [
		{
			id: 'example',
			title: 'Overfitting example',
			cite: { deck: 'decision-trees', slide: [75, 78] },
			points: [
				'Two training records are mislabeled (Bat and Whale). M1 perfectly fits the training data.',
				'M1: training error rate 0%, test error rate 30%: overfitting. M2: training error rate 20%, test error rate 10%.'
			],
			preset: { id: 'mammals-test', label: 'M1 and M2 on the test set' }
		},
		{
			id: 'wrong',
			title: 'What went wrong',
			cite: { deck: 'decision-trees', slide: 77 },
			points: [
				'Mislabeled records in the training data.',
				'An “exceptional case” (Spiny Anteater): unavoidable, the minimal error rate achievable by any classifier.'
			],
			preset: { id: 'mammals-training', label: 'M1 and M2 on the training set' }
		}
	]
};

export interface Question {
	id: string;
	question: string;
	cite: Citation;
	answer: string;
	preset?: { id: string; label: string };
}

export const QUESTIONS: readonly Question[] = [
	{
		id: 'variance',
		question: 'Does the complex model have higher variance?',
		cite: { deck: 'decision-trees', slide: [70, 71] },
		answer:
			'Yes. When more data is added and both models are retrained, the straight line barely moves while the curvy boundary changes in many places: the complex model depends much more on which training points it saw.',
		preset: { id: 'bias-variance', label: 'A simple and a complex model' }
	},
	{
		id: 'better',
		question: 'Which model is better?',
		cite: { deck: 'decision-trees', slide: 71 },
		answer:
			'The slide leaves it open. Judge by error on data the models were not trained on: a validation set or cross-validation picks the complexity. Between models with the same generalization error, Occam’s Razor prefers the simpler one (slide 88); in the mammal example the simpler M2 has the lower test error.',
		preset: { id: 'mammals-test', label: 'M1 and M2 on the test set' }
	},
	{
		id: 'which-overfits',
		question: 'Which of M1 and M2 overfits, and why?',
		cite: { deck: 'decision-trees', slide: 78 },
		answer:
			'M1: it fits the training set perfectly (0%), including the mislabeled Bat and Whale, by testing Four-legged; on the test set that test calls Human and Dolphin non-mammals, and with Spiny Anteater M1 makes 3 test errors (30%). M2 makes 2 training errors (the mislabeled records) but only 1 test error (10%, Spiny Anteater, an exceptional case).',
		preset: { id: 'mammals-test', label: 'M1 and M2 on the test set' }
	},
	{
		id: 'underfit',
		question: 'What does underfitting look like?',
		cite: { deck: 'decision-trees', slide: 73 },
		answer:
			'Both the training and the test error are large: the model is too simple to learn the structure of the data (a very small tree, k close to the number of training points, a low-degree polynomial).',
		preset: { id: 'tree-depth', label: 'Tree depth' }
	}
];
