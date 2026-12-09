/**
 * Statements and questions from the Ensemble Methods deck shown under the
 * ensemble methods tool, each with the slides it comes from. The text uses
 * the inline markup (rich-text.ts): e^{z} superscripts, X_{i} subscripts.
 */
import type { Citation } from '$lib/lectures';

export interface NoteSection {
	id: string;
	title: string;
	cite: Citation;
	points: readonly string[];
	/** A preset that shows the section. */
	preset?: { id: string; label: string };
}

export const NOTES: readonly NoteSection[] = [
	{
		id: 'voting',
		title: 'Ensembles and voting',
		cite: { deck: 'ensembles', slide: [2, 9] },
		points: [
			'An ensemble method constructs and uses a set of base classifiers instead of one classifier induced from the training data.',
			'To predict a test instance, each model votes on the class; the class with the most votes is assigned.',
			'Ensembles usually greatly improve decision tree accuracy and can be applied to other learning algorithms (also called “classifier combination” methods).',
			'General procedure: construct a set of base classifiers from the training data, then predict unseen records by aggregating the predictions of every base classifier.'
		]
	},
	{
		id: 'conditions',
		title: 'Conditions for success',
		cite: { deck: 'ensembles', slide: [4, 7] },
		points: [
			'25 identical binary classifiers with ε = 0.35 vote the same way on every test instance: the ensemble error is 0.35.',
			'25 independent classifiers (uncorrelated errors) are wrong only when more than half are wrong: Σᵢ₌₁₃²⁵ C(25, i) εⁱ(1 − ε)²⁵⁻ⁱ = 0.06.',
			'Base classifiers should be independent of each other, and should not do worse than random guessing: ε < .5 for two classes.',
			'Completely independent base classifiers are difficult to get in practice; ensembles still improve accuracy with some correlation.',
			'When ε > 0.5 the ensemble performs worse than a single base classifier.'
		],
		preset: { id: 'vote-25', label: '25 classifiers, ε = 0.35' }
	},
	{
		id: 'unstable',
		title: 'Unstable classifiers',
		cite: { deck: 'ensembles', slide: 16 },
		points: [
			'Ensemble methods work best with unstable classifiers: base classifiers that are sensitive to minor perturbations in the training set, for example decision trees.',
			'Unstable classifiers have high variability.'
		]
	},
	{
		id: 'bagging',
		title: 'Bagging',
		cite: { deck: 'ensembles', slide: [17, 24] },
		points: [
			'Bagging (bootstrap aggregating) manipulates the training set: it samples with replacement according to a uniform distribution, so every instance has an equal chance of being picked.',
			'Each bootstrap sample Dᵢ has the size of the training set; some instances are picked several times, others not at all.',
			'An instance is selected for Dᵢ with probability 1 − (1 − 1/N)^{N}, which converges to 1 − 1/e = 0.632: on average each Dᵢ contains 63% of the original training data.',
			'In the example, decision stumps (depth 1) aggregated by bagging act like a decision tree of depth 2.',
			'Bagging helps to reduce variance; it does not focus on any particular instance, so it is less susceptible to overfitting with noisy data and robust to minor perturbations.',
			'With stable base classifiers (not much variance) bagging can degrade performance: “Training set is ~37% smaller than original data.”'
		],
		preset: { id: 'bagging-slides', label: 'Bagging with stumps: 10 rounds' }
	},
	{
		id: 'boosting',
		title: 'Boosting',
		cite: { deck: 'ensembles', slide: [25, 28] },
		points: [
			'Boosting samples with a nonuniform distribution, to focus on instances that are harder to classify: they get more weight in later rounds.',
			'Instances start with weights 1/N; a sample Dᵢ is drawn with replacement; a classifier is induced on Dᵢ; misclassified instances get higher weights and correctly classified ones lower weights.',
			'Instances not chosen in a round are likely to be predicted wrong, since they were not trained on, so they may be more likely to be chosen next.',
			'Boosting algorithms differ by how the weights are updated after each round and by how the predictions of the classifiers (one per round) are combined.'
		],
		preset: { id: 'compare-slides', label: 'Bootstrap samples vs reweighted examples' }
	},
	{
		id: 'adaboost',
		title: 'AdaBoost',
		cite: { deck: 'ensembles', slide: [29, 38] },
		points: [
			'Error rate of base classifier Cᵢ: εᵢ = (1/N) [Σⱼ₌₁ᴺ ωⱼ I(Cᵢ(xⱼ) ≠ yⱼ)], where I(p) = 1 if the predicate p is true and 0 otherwise.',
			'Importance of the classifier: αᵢ = ½ ln((1 − εᵢ)/εᵢ), large and positive when ε is close to 0, large and negative when ε is close to 1.',
			'Weight update: ωᵢ⁽ʲ⁺¹⁾ = (ωᵢ⁽ʲ⁾/Zⱼ) × e^{−αⱼ} if Cⱼ(xᵢ) = yᵢ, × e^{αⱼ} if Cⱼ(xᵢ) ≠ yᵢ, with Zⱼ the normalization factor (the new weights sum to 1).',
			'Each base classifier’s prediction is weighted by αᵢ, instead of the majority vote of bagging.',
			'Algorithm 5.7: when εᵢ > 0.5 the weights are reset to 1/N and the round starts again from the sampling step.'
		],
		preset: { id: 'adaboost-slides', label: 'AdaBoost: 3 rounds' }
	},
	{
		id: 'summary',
		title: 'Summary',
		cite: { deck: 'ensembles', slide: [45, 46] },
		points: [
			'Table 5.5 compares a decision tree with bagging, boosting, and random forests on 24 data sets.',
			'Advantages: astonishingly good performance; like making a judgment from many trusted advisors, each with their own specialty.',
			'Disadvantage: combined models of tens or hundreds of individual models are rather hard to analyze.'
		]
	}
];

export interface SlideQuestion {
	id: string;
	question: string;
	answer: string;
	cite: Citation;
	preset?: { id: string; label: string };
}

export const QUESTIONS: readonly SlideQuestion[] = [
	{
		id: 'many-trees',
		question: 'What if we used multiple decision trees?',
		answer:
			'Ensemble methods work surprisingly well and usually greatly improve decision tree accuracy; they can also be applied to other learning algorithms.',
		cite: { deck: 'ensembles', slide: 2 }
	},
	{
		id: 'predict',
		question: 'How to predict a test instance?',
		answer:
			'Let each model have a vote on the correct class prediction, and assign the class with the most votes.',
		cite: { deck: 'ensembles', slide: 3 }
	},
	{
		id: 'improve',
		question:
			'How can an ensemble method improve a classifier’s performance? (25 binary classifiers, each with error rate ε = 0.35)',
		answer:
			'If the 25 classifiers are identical, the ensemble error stays 0.35. If they are independent, the ensemble is wrong only when 13 or more are wrong: e_{ensemble} = 0.06, much less than 35%.',
		cite: { deck: 'ensembles', slide: [4, 5] },
		preset: { id: 'vote-25', label: '25 classifiers, ε = 0.35' }
	},
	{
		id: 'not-picked',
		question:
			'What is the chance that a particular instance will not be picked for the training set?',
		answer:
			'Each draw picks it with probability 1/n, so it is missed with probability 1 − 1/n each time; over n draws (1 − 1/n)ⁿ ≈ e⁻¹ = 0.368. The sample ends up with about 63.2% of the original instances.',
		cite: { deck: 'ensembles', slide: 8 },
		preset: { id: 'compare-slides', label: 'Bootstrap samples vs reweighted examples' }
	},
	{
		id: 'randomness',
		question: 'How to introduce randomness into decision tree induction?',
		answer:
			'Instead of choosing the best splitting attribute at each node, randomly choose one of the top k attributes for splitting (manipulating the learning algorithm).',
		cite: { deck: 'ensembles', slide: 15 }
	},
	{
		id: 'best-stump',
		question: 'What’s the best performance of a decision stump on this data?',
		answer:
			'The best splits are x <= 0.35 or x <= 0.75; each misclassifies 3 instances: 70% accuracy.',
		cite: { deck: 'ensembles', slide: 19 },
		preset: { id: 'bagging-slides', label: 'Bagging with stumps: 10 rounds' }
	},
	{
		id: 'round-1',
		question: 'Bagging round 1: what stump will be learned?',
		answer: 'If x <= 0.35 then y = 1; If x > 0.35 then y = -1.',
		cite: { deck: 'ensembles', slide: 21 },
		preset: { id: 'bagging-slides', label: 'Bagging with stumps: 10 rounds' }
	},
	{
		id: 'not-chosen',
		question:
			'Why may instances not chosen in a boosting round have a better chance of being selected in the next round?',
		answer:
			'Predictions in the previous round are likely to be wrong for them, since they weren’t trained on; wrongly classified instances get higher weights.',
		cite: { deck: 'ensembles', slide: 27 },
		preset: { id: 'compare-slides', label: 'Bootstrap samples vs reweighted examples' }
	},
	{
		id: 'adaboost-model',
		question: 'AdaBoost round 1: what is the model?',
		answer:
			'If x <= 0.75 then y = -1; If x > 0.75 then y = 1. It misclassifies x = 0.1, 0.2, 0.3: ε₁ = (1/10)(0.1 + 0.1 + 0.1) = 0.03 and α₁ = ½ ln((1 − .03)/.03) ≈ 1.738.',
		cite: { deck: 'ensembles', slide: 34 },
		preset: { id: 'adaboost-slides', label: 'AdaBoost: 3 rounds' }
	}
];
