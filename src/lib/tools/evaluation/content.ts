/**
 * Statements and questions from the Machine Learning and Decision Trees decks
 * shown by the evaluation tool, each with the slide it comes from. The text
 * uses the inline markup (rich-text.ts): identifiers in backticks.
 */
import type { Citation } from '$lib/lectures';
import type { EvaluationTab } from './presets';

export interface NoteSection {
	id: string;
	title: string;
	cite: Citation;
	points: readonly string[];
	preset?: { id: string; label: string };
}

export const NOTES: Readonly<Record<EvaluationTab, readonly NoteSection[]>> = {
	cycle: [
		{
			id: 'cycle',
			title: 'Experimentation cycle',
			cite: { deck: 'ml-intro', slide: 24 },
			points: [
				'Learn parameters on the training set.',
				'Tune hyperparameters (implementation choices) on the held out validation set.',
				'Evaluate performance on the test set.',
				'Very important: do not peek at the test set!',
				'Generalization: want a classifier that does well on never before seen data. Overfitting: good performance on the training/validation set, poor performance on the test set.'
			],
			preset: { id: 'cycle-tree', label: 'Tune `max_depth` on a validation set' }
		},
		{
			id: 'train-test',
			title: 'Training set vs. test set',
			cite: { deck: 'decision-trees', slide: 61 },
			points: [
				'The overall dataset is divided into a training set, used to build the model, and a test set, which evaluates the model.',
				'Sometimes a validation set is also used.'
			]
		},
		{
			id: 'choosing',
			title: 'Choosing hyperparameters',
			cite: { deck: 'decision-trees', slide: 90 },
			points: [
				'Not with the test set: tuning on it makes its score an optimistic estimate.',
				'Hold out part of the training set as a validation set: this wastes data, and the score depends on which examples were held out.',
				'Better: k-fold cross-validation.'
			]
		}
	],
	cv: [
		{
			id: 'kfold',
			title: 'k-Fold Cross-Validation',
			cite: { deck: 'decision-trees', slide: 91 },
			points: [
				'Split the training set into k folds.',
				'Each round, hold out one fold: train on the other k − 1 folds and score on the held-out fold.',
				'Average the k scores.',
				'`cross_val_score(model, X, y, cv=5)`'
			],
			preset: { id: 'kfold-5', label: '5-fold cross-validation' }
		},
		{
			id: 'choosing',
			title: 'Choosing hyperparameters',
			cite: { deck: 'decision-trees', slide: 90 },
			points: [
				'Not with the test set: tuning on it makes its score an optimistic estimate.',
				'A single validation set wastes data, and its score depends on which examples were held out. Cross-validation uses every training example for scoring once and for training k − 1 times.'
			]
		}
	],
	grid: [
		{
			id: 'grid',
			title: 'Grid Search',
			cite: { deck: 'decision-trees', slide: 92 },
			points: [
				'Choose candidate values for each hyperparameter.',
				'Try every combination; score each with cross-validation.',
				'Keep the best combination. `GridSearchCV` does all of this.',
				'Look at the test set once, at the very end.'
			],
			preset: { id: 'grid-slide', label: 'Grid search (the slide’s example numbers)' }
		},
		{
			id: 'hyper',
			title: 'Hyperparameters',
			cite: { deck: 'decision-trees', slide: 82 },
			points: [
				'Hyperparameters are set before training: `max_depth` (the most levels the tree may have), `min_samples_leaf` (the fewest training examples a leaf may hold).',
				'For k-nearest neighbors, k is a hyperparameter.'
			]
		}
	],
	matrix: [
		{
			id: 'error',
			title: 'Error rate',
			cite: { deck: 'decision-trees', slide: 62 },
			points: [
				'The proportion of mistakes made by applying the model f̂ to the test observations: (1/n) Σᵢ₌₁ⁿ I(yᵢ ≠ ŷᵢ).',
				'ŷᵢ is the predicted class for the ith record; I(yᵢ ≠ ŷᵢ) is an indicator variable: it equals 1 if yᵢ ≠ ŷᵢ and 0 if yᵢ = ŷᵢ.'
			],
			preset: { id: 'm1-test', label: 'M1 on the mammal test set' }
		},
		{
			id: 'matrix',
			title: 'Confusion matrix',
			cite: { deck: 'decision-trees', slide: [63, 64] },
			points: [
				'A tabulation of counts of test records correctly and incorrectly predicted by the model.',
				'Accuracy = number of correct predictions / total number of predictions = (f11 + f00) / (f11 + f10 + f01 + f00).',
				'Error rate = number of wrong predictions / total number of predictions = (f10 + f01) / (f11 + f10 + f01 + f00).',
				'Most classification tasks seek models that attain the highest accuracy when applied to the test set.'
			],
			preset: { id: 'counts', label: 'Counts f11, f10, f01, f00' }
		},
		{
			id: 'mse',
			title: 'Regression: mean squared error',
			cite: { deck: 'decision-trees', slide: 65 },
			points: [
				'For a regression model: MSE = (1/n) Σᵢ₌₁ⁿ (yᵢ − f̂(xᵢ))².',
				'It is small when the predicted responses are very close to the true responses.'
			]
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
		id: 'sets',
		question:
			'Which set learns the parameters, which tunes the hyperparameters, and which reports the final performance?',
		cite: { deck: 'ml-intro', slide: 24 },
		answer:
			'Parameters are learned on the training set, hyperparameters are tuned on the held-out validation set, and performance is evaluated on the test set, which is not used for anything else.',
		preset: { id: 'cycle-tree', label: 'Tune `max_depth` on a validation set' }
	},
	{
		id: 'big-deal',
		question: 'What’s the big deal?',
		cite: { deck: 'ml-intro', slide: [25, 26] },
		answer:
			'A team in an image-recognition challenge submitted to the test server at least 200 times from at least 30 accounts between November 2014 and May 2015, against a limit of two submissions per week (more than 40 submissions in 5 days at the peak). Testing many slightly different solutions on the test server selects the best one by test performance: the test set is used for tuning, and its score is no longer an estimate for never before seen data.'
	},
	{
		id: 'optimistic',
		question: 'Why not pick `max_depth` with the test set?',
		cite: { deck: 'decision-trees', slide: 90 },
		answer:
			'Tuning on the test set makes its score an optimistic estimate: the depth was chosen because it did well on exactly those examples. Choose with a validation set or cross-validation, and look at the test set once, at the very end.'
	},
	{
		id: 'models',
		question: 'How many models does k-fold cross-validation train?',
		cite: { deck: 'decision-trees', slide: 91 },
		answer:
			'k: one per round, each trained on k − 1 folds and scored on the fold held out. Every training example is scored exactly once. A grid search with c combinations trains c · k models.',
		preset: { id: 'kfold-5', label: '5-fold cross-validation' }
	},
	{
		id: 'alpha',
		question: 'Like `max_depth`, α is a hyperparameter: how do we choose it?',
		cite: { deck: 'decision-trees', slide: 87 },
		answer:
			'The same way: not with the test set. Try candidate values, score each with k-fold cross-validation, and keep the best (grid search, slides 90–92).',
		preset: { id: 'grid-tree', label: 'Grid search over `max_depth` and `min_samples_leaf`' }
	}
];
