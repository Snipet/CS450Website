/** Final review sheet, part 5: Ensemble methods and random forests. The text format is described in ../sheet.ts. */
import type { FinalSection } from '../sheet-types';

export const section: FinalSection = {
	id: 'ensembles',
	number: 5,
	title: 'Ensemble methods / random forests',
	items: [
		{
			id: 'ensembles-why',
			letter: 'a',
			title: 'Why ensembles are effective: conditions for success',
			short: 'Why ensembles work',
			facts: [
				{
					text: '**Ensemble method**: constructs and uses a set of base classifiers. Each model votes on a test instance’s class. The class with the most votes is assigned.',
					cite: { deck: 'ensembles', slide: 3 }
				},
				{
					text: '**Conditions for success**: for an ensemble to perform better than a single classifier, base classifiers should be independent of each other and no worse than random guessing.',
					cite: { deck: 'ensembles', slide: 6 }
				},
				{
					text: '**Independent classifiers**: their errors are uncorrelated. The ensemble is wrong only when more than half of them are wrong.',
					cite: { deck: 'ensembles', slide: 5 }
				},
				{
					text: '**Base classifier error**: for a two-class problem it must be ε < 0.5. When ε > 0.5 the ensemble performs worse than a single base classifier.',
					cite: { deck: 'ensembles', slide: [6, 7] }
				},
				{
					text: '**Unstable classifiers**: ensemble methods work best with them. They are sensitive to minor perturbations in the training set and have high variability (decision trees, for example).',
					cite: { deck: 'ensembles', slide: 16 }
				}
			],
			details: [
				{
					text: '**Decision tree accuracy**: ensemble methods usually greatly improve it. They can also be applied to other learning algorithms.',
					cite: { deck: 'ensembles', slide: 2 }
				},
				{
					text: '**Some correlation**: completely independent base classifiers are difficult to get in practice. Ensembles have been shown to improve classification accuracy even with some correlation.',
					cite: { deck: 'ensembles', slide: 6 }
				},
				{
					text: '**Identical classifiers**: 25 identical binary base classifiers, each with ε = 0.35, vote the same way on every test instance. The ensemble error rate is still 0.35.',
					cite: { deck: 'ensembles', slide: 4 }
				},
				{
					text: '**25 independent classifiers**: with ε = 0.35 each, the ensemble is wrong only when 13 or more are wrong. Its error rate is 0.06, much less than 35%.',
					cite: { deck: 'ensembles', slide: 5 }
				},
				{
					text: '**Error rate comparison**: ensemble error of 25 base classifiers as ε varies. The dashed diagonal shows identical classifiers (ensemble error = ε). The solid curve shows independent classifiers.',
					cite: { deck: 'ensembles', slide: 7 }
				},
				{
					text: '**Solid curve**: below the diagonal for ε < 0.5, at 0.5 when ε = 0.5, and above the diagonal for ε > 0.5.',
					cite: { deck: 'ensembles', slide: 7 }
				}
			],
			table: {
				caption: 'Ensemble error of a majority vote of 25 binary classifiers',
				columns: [
					'Base classifier error ε',
					'25 identical classifiers',
					'25 independent classifiers'
				],
				rows: [
					{ cells: ['0.20', '0.20', '0.0004'], cite: { deck: 'ensembles', slide: 7 } },
					{ cells: ['0.35', '0.35', '0.06'], cite: { deck: 'ensembles', slide: [4, 5] } },
					{ cells: ['0.45', '0.45', '0.306'], cite: { deck: 'ensembles', slide: 7 } },
					{ cells: ['0.50', '0.50', '0.50'], cite: { deck: 'ensembles', slide: 7 } },
					{ cells: ['0.55', '0.55', '0.694'], cite: { deck: 'ensembles', slide: 7 } },
					{ cells: ['0.65', '0.65', '0.940'], cite: { deck: 'ensembles', slide: 7 } }
				],
				note: 'The independent column is computed from the slide 5 formula; slide 7 plots it as the solid curve.'
			},
			code: {
				label: 'Ensemble error, 25 independent classifiers',
				text: 'e_{ensemble} = Σ_{i=13}^{25} C(25, i) · ε^{i} · (1 − ε)^{25−i}\n\nε = 0.35:  e_{ensemble} = 0.06    (6% much less than 35%)\nε = 0.50:  e_{ensemble} = 0.50\nε > 0.5:   e_{ensemble} > ε       (worse than a single base classifier)'
			},
			extra: 'content',
			examples: [
				{
					slug: 'ensembles',
					state: { preset: 'vote-25' },
					label: '25 classifiers, ε = 0.35',
					note: 'the binomial error of a majority vote of independent classifiers'
				},
				{
					slug: 'ensembles',
					state: { preset: 'vote-half' },
					label: 'ε = 0.5',
					note: 'base classifiers no better than a coin flip'
				},
				{
					slug: 'ensembles',
					state: { preset: 'vote-worse' },
					label: 'ε = 0.6: worse than one classifier',
					note: 'above ε = 0.5 the vote is worse than one base classifier'
				}
			],
			practice: { drills: ['trees-ensemble-vote'] },
			questions: [
				{
					question:
						'How can an ensemble method improve a classifier’s performance? (25 binary classifiers, each with ε = 0.35)',
					answer:
						'By combining independent base classifiers (uncorrelated errors). Identical classifiers vote alike, so the error stays at 0.35. With independent ones, the vote is wrong only when 13 or more of the 25 are wrong. That has probability 0.06, much less than 35%.',
					cite: { deck: 'ensembles', slide: [4, 5] }
				},
				{
					question:
						'Short answer: three independent binary classifiers each have error rate 0.3. What is the error rate of their majority vote?',
					answer:
						'0.216, which is below 0.3. The vote is wrong when 2 or 3 of the classifiers are wrong: `C(3, 2)(0.3)^{2}(0.7) + (0.3)^{3} = 0.189 + 0.027 = 0.216`.',
					cite: { deck: 'ensembles', slide: 5 }
				},
				{
					question:
						'True or false: a majority vote of 25 independent classifiers, each with error rate 0.6, has an error rate below 0.6.',
					answer:
						'False. When ε > 0.5 the ensemble performs worse than a single base classifier. For ε = 0.6 the ensemble error is 0.846.',
					cite: { deck: 'ensembles', slide: 7 }
				},
				{
					question:
						'True or false: an ensemble of 25 identical classifiers is more accurate than one of them.',
					answer:
						'False. Identical classifiers vote the same way on every test instance, so the ensemble error rate equals the base error rate (0.35 in the slide example).',
					cite: { deck: 'ensembles', slide: 4 }
				},
				{
					question:
						'Fill in the blank: for a two-class problem, each base classifier’s error rate must be less than ____.',
					answer:
						'0.5, written ε < .5 on the slide. A base classifier must do no worse than random guessing.',
					cite: { deck: 'ensembles', slide: 6 }
				},
				{
					question:
						'Why do ensemble methods work best with unstable classifiers such as decision trees?',
					answer:
						'They are sensitive to minor perturbations in the training set. Different training sets therefore give different classifiers, whose errors are less correlated. The vote averages out their high variability.',
					cite: { deck: 'ensembles', slide: 16 }
				}
			]
		},
		{
			id: 'ensembles-construct',
			letter: 'b',
			title:
				'Ways to construct an ensemble (manipulating training set, input features, class labels, learning algorithm)',
			short: 'Constructing an ensemble',
			facts: [
				{
					text: '**Training set**: resample the original data into multiple training sets and build a classifier from each. Bagging and boosting do this.',
					cite: { deck: 'ensembles', slide: 12 }
				},
				{
					text: '**Input features**: choose a subset of the input features at random, so each training set has a different feature set. Random forest does this.',
					cite: { deck: 'ensembles', slide: 13 }
				},
				{
					text: '**Class labels**: transform a problem with a large number of classes into many binary class problems. Each base classifier gets a random partition of the classes into two subsets.',
					cite: { deck: 'ensembles', slide: 14 }
				},
				{
					text: '**Learning algorithm**: change the algorithm so that applying it to the same training data can give different models.',
					cite: { deck: 'ensembles', slide: 15 }
				}
			],
			details: [
				{
					text: '**General procedure**: construct a set of base classifiers from the training data. Then predict the class label of an unseen record by aggregating their predictions.',
					cite: { deck: 'ensembles', slide: 9 }
				},
				{
					text: '**Three-step diagram**: step 1 creates multiple data sets D_{1} … D_{t} from the original training data D. Step 2 builds multiple classifiers C_{1} … C_{t}. Step 3 combines the classifiers into C*.',
					cite: { deck: 'ensembles', slide: 10 }
				},
				{
					text: '**Sampling distribution**: resampling follows a sampling distribution, such as equal probability or weighted. It determines how likely each example is to be selected for training.',
					cite: { deck: 'ensembles', slide: 12 }
				},
				{
					text: '**Redundant features**: random forest works well with datasets that contain highly redundant features.',
					cite: { deck: 'ensembles', slide: 13 }
				},
				{
					text: '**Class-label training**: randomly partition the class labels into two disjoint subsets, A_{0} (class 0) and A_{1} (class 1). Train a base classifier on this reassignment. Repeat once for each base classifier.',
					cite: { deck: 'ensembles', slide: 14 }
				},
				{
					text: '**Class-label testing**: each base classifier predicts one of its two subsets. Every class in that subset receives a vote. The class with the highest count wins.',
					cite: { deck: 'ensembles', slide: 14 }
				},
				{
					text: '**Top k attributes**: in decision tree induction, randomly choose one of the top k attributes at each node instead of the best splitting attribute.',
					cite: { deck: 'ensembles', slide: 15 }
				}
			],
			table: {
				caption: 'Four ways to construct an ensemble classifier',
				columns: ['Method', 'What is varied', 'Example'],
				rows: [
					{
						cells: [
							'Manipulating the training set',
							'Training sets resampled from the original data (equal probability or weighted)',
							'Bagging, boosting'
						],
						cite: { deck: 'ensembles', slide: 12 }
					},
					{
						cells: [
							'Manipulating the input features',
							'Each training set gets a random subset of the input features',
							'Random forest'
						],
						cite: { deck: 'ensembles', slide: 13 }
					},
					{
						cells: [
							'Manipulating the class labels',
							'Each base classifier gets a random partition of the classes into A_{0} (class 0) and A_{1} (class 1)',
							'A large number of classes, turned into binary problems'
						],
						cite: { deck: 'ensembles', slide: 14 }
					},
					{
						cells: [
							'Manipulating the learning algorithm',
							'The algorithm is randomized, so the same data gives different models',
							'Decision trees that split on a random one of the top k attributes'
						],
						cite: { deck: 'ensembles', slide: 15 }
					}
				]
			},
			extra: 'content',
			examples: [
				{
					slug: 'ensembles',
					state: { preset: 'four-ways' },
					label: 'Four ways to construct an ensemble',
					note: 'training set, input features, class labels, learning algorithm'
				},
				{
					slug: 'random-forest',
					state: { preset: 'tennis-top-k' },
					label: 'Play Tennis: one of the top 2 splits',
					note: 'randomness in the learning algorithm'
				},
				{
					slug: 'random-forest',
					state: { preset: 'tennis-forest' },
					label: 'Play Tennis: a random forest',
					note: 'a random subset of the input features at each split'
				}
			],
			questions: [
				{
					question: 'How can randomness be introduced into decision tree induction?',
					answer:
						'Randomly choose one of the top k attributes for splitting at each node, instead of the best splitting attribute. This manipulates the learning algorithm.',
					cite: { deck: 'ensembles', slide: 15 }
				},
				{
					question:
						'Short answer: which construction method do bagging, boosting and random forests use?',
					answer:
						'Bagging and boosting manipulate the training set, resampling it with equal or weighted probability. Random forests manipulate the input features, choosing a random subset of them.',
					cite: { deck: 'ensembles', slide: [12, 13] }
				},
				{
					question:
						'Problem: classes {a, b, c, d}. Three base classifiers have A_{1} = {c, d}, {b, d} and {b, c}; each A_{0} holds the other two classes. On a test instance they predict class 1, 1 and 0. Which class wins?',
					answer:
						'Class d. The predicted subsets are {c, d}, {b, d} and {a, d}. Every class in a predicted subset gets a vote: a 1, b 1, c 1, d 3.',
					cite: { deck: 'ensembles', slide: 14 }
				},
				{
					question:
						'Fill in the blank: random forest is an ensemble method that manipulates the ____.',
					answer: 'Input features (a random subset of the features).',
					cite: { deck: 'ensembles', slide: 13 }
				},
				{
					question:
						'True or false: manipulating the class labels turns a problem with many classes into many binary class problems.',
					answer: 'True.',
					cite: { deck: 'ensembles', slide: 14 }
				}
			]
		},
		{
			id: 'ensembles-bagging-boosting',
			letter: 'c',
			title:
				'Bagging and boosting: what each does to the training data (bootstrap samples vs. reweighted examples)',
			short: 'Bagging and boosting',
			facts: [
				{
					text: '**Bagging**: bootstrap aggregating. It repeatedly samples the training set with replacement. Every instance has an equal chance of being picked (uniform distribution).',
					cite: { deck: 'ensembles', slide: 17 }
				},
				{
					text: '**Bootstrap sample**: each D_{i} is the same size as the training set. An instance may be picked several times or not at all. On average D_{i} contains 63% of the original training data.',
					cite: { deck: 'ensembles', slide: 17 }
				},
				{
					text: '**Boosting**: samples with a nonuniform distribution to focus on the instances that are harder to classify. Each round induces a classifier on its sample D_{i}.',
					cite: { deck: 'ensembles', slide: [25, 26] }
				},
				{
					text: '**Reweighted examples**: every instance starts with weight 1/N. After each round, incorrectly classified instances get more weight and correctly classified ones get less.',
					cite: { deck: 'ensembles', slide: 26 }
				},
				{
					text: '**AdaBoost**: a base classifier’s importance α_{i} depends on its error rate ε_{i}. α_{i} is also used to update the instance weights after each round.',
					cite: { deck: 'ensembles', slide: [29, 31] }
				}
			],
			details: [
				{
					text: '**Bagging algorithm**: each of t iterations samples n instances with replacement from the n training instances, applies the learning algorithm, and stores the model. To classify, return the class the t models predict most often.',
					cite: { deck: 'ensembles', slide: 18 }
				},
				{
					text: '**Selection probability**: an instance is selected for D_{i} with probability `1 − (1 − 1/N)^{N}`, which converges to `1 − 1/e = 0.632`. About 37% of the instances are left out.',
					cite: { deck: 'ensembles', slide: 17 }
				},
				{
					text: '**Bagging example**: 10 instances with x = 0.1 … 1 and y = 1, 1, 1, −1, −1, −1, −1, 1, 1, 1. The best single decision stump (`x <= 0.35` or `x <= 0.75`) is 70% accurate.',
					cite: { deck: 'ensembles', slide: 19 }
				},
				{
					text: '**10 bagged stumps**: one stump per bootstrap sample. Their majority vote classifies all 10 instances correctly (100%). In effect the ensemble is a decision tree of depth 2.',
					cite: { deck: 'ensembles', slide: [19, 24] }
				},
				{
					text: '**Reduced variance**: bagging reduces variance. It does not focus on any particular training instance. It is therefore less susceptible to overfitting with noisy data, and robust to minor perturbations in the training set.',
					cite: { deck: 'ensembles', slide: 24 }
				},
				{
					text: '**Stable classifiers**: not much variance. Bagging them can degrade performance, because the “training set is ~37% smaller than original data”. A sample of the original size holds only about 63% of the distinct original instances.',
					cite: { deck: 'ensembles', slide: 24 }
				},
				{
					text: '**Error and importance**: the error is `ε_{i} = (1/N) [Σ_{j} ω_{j} I(C_{i}(x_{j}) ≠ y_{j})]`. The importance is `α_{i} = ½ ln((1 − ε_{i})/ε_{i})`. α_{i} is large and positive when ε_{i} is close to 0, large and negative when ε_{i} is close to 1.',
					cite: { deck: 'ensembles', slide: [29, 30] }
				},
				{
					text: '**Weight update**: after round j, a weight is multiplied by `e^{−α_{j}}` if its instance was classified correctly and by `e^{α_{j}}` if not. All weights are then divided by the normalization factor Z_{j}, so they sum to 1.',
					cite: { deck: 'ensembles', slide: 31 }
				}
			],
			terms: [
				{
					term: 'Bagging (bootstrap aggregating)',
					meaning:
						'An ensemble method that manipulates the training set: it repeatedly samples with replacement under a uniform distribution and builds one classifier from each sample.',
					cite: { deck: 'ensembles', slide: [17, 18] }
				},
				{
					term: 'Bootstrap sample (D_{i})',
					meaning:
						'A sample drawn with replacement, the same size as the training set. On average it contains 63% of the original training data.',
					cite: { deck: 'ensembles', slide: 17 }
				},
				{
					term: 'Decision stump',
					meaning:
						'A one-level binary decision tree. Its splitting condition is `x <= k`, where k is the split point.',
					cite: { deck: 'ensembles', slide: 19 }
				},
				{
					term: 'Boosting',
					meaning:
						'An ensemble method that samples with a nonuniform distribution and gives harder instances more weight in future rounds.',
					cite: { deck: 'ensembles', slide: 25 }
				},
				{
					term: 'AdaBoost',
					meaning:
						'A popular boosting algorithm in which a base classifier’s importance depends on its error rate.',
					cite: { deck: 'ensembles', slide: 29 }
				},
				{
					term: 'α_{i} (importance of classifier)',
					meaning:
						'`α_{i} = ½ ln((1 − ε_{i})/ε_{i})`, the importance of base classifier C_{i}. It also sets the factor `e^{±α}` by which the instance weights are updated after the round.',
					cite: { deck: 'ensembles', slide: [29, 31] }
				},
				{
					term: 'Z_{j} (normalization factor)',
					meaning:
						'The sum that the updated weights are divided by, so that the weights for round j+1 sum to 1.',
					cite: { deck: 'ensembles', slide: 31 }
				}
			],
			table: {
				caption: 'What bagging and boosting do to the training data',
				columns: ['', 'Bagging', 'Boosting (AdaBoost)'],
				rows: [
					{
						cells: [
							'Sampling distribution',
							'Uniform: every instance has an equal chance of being selected',
							'Nonuniform: harder instances get more weight in future rounds'
						],
						cite: { deck: 'ensembles', slide: 25 }
					},
					{
						cells: [
							'Each D_{i}',
							'Bootstrap sample: drawn with replacement, same size as the training set, holding about 63% of the distinct original instances',
							'Drawn with replacement according to the current weights ω (1/N each at the start)'
						]
					},
					{
						cells: [
							'After each round',
							'Nothing changes; no instance gets special focus',
							'Misclassified: weight × `e^{α}`. Correctly classified: weight × `e^{−α}`. Then all weights are divided by Z_{j}.'
						]
					},
					{
						cells: [
							'Combining predictions',
							'Majority vote',
							'Each base classifier’s prediction is weighted by α_{i}'
						],
						cite: { deck: 'ensembles', slide: 36 }
					},
					{
						cells: [
							'Effect',
							'Reduces variance. Less susceptible to overfitting with noisy data. Can degrade performance with stable base classifiers.',
							'Focuses on the instances that are harder to classify'
						],
						cite: { deck: 'ensembles', slide: [24, 25] }
					}
				]
			},
			code: {
				label: 'AdaBoost round 1: error, importance, new weights',
				text: 'Stump: If x <= 0.75 then y = -1;  If x > 0.75 then y = 1\nWrong: x = 0.1, 0.2, 0.3   (ω = 0.1 each)\n\nε_{1} = (1/10) [Σ ω_{j} · I] = (1/10)(0.1 × 3) = 0.03\nα_{1} = ½ ln((1 − .03)/.03) ≈ 1.738\n\nwrong:  0.1 × e^{1.738}  = 0.568\nright:  0.1 × e^{-1.738} = 0.018\nΣ = .568 × 3 + .018 × 7 = 1.83\nω_{2} = each ÷ 1.83:  0.311 (x = 0.1–0.3),  0.01 (x = 0.4–1)'
			},
			extra: 'content',
			examples: [
				{
					slug: 'ensembles',
					state: { preset: 'bagging-slides' },
					label: 'Bagging with stumps: 10 rounds',
					note: 'bootstrap samples, a stump per sample, and the vote'
				},
				{
					slug: 'ensembles',
					state: { preset: 'adaboost-slides' },
					label: 'AdaBoost: 3 rounds',
					note: 'example weights, ε, α and the weighted vote'
				},
				{
					slug: 'ensembles',
					state: { preset: 'compare-slides' },
					label: 'Bootstrap samples vs reweighted examples',
					note: 'what each method does to the training data'
				}
			],
			questions: [
				{
					question:
						'What is the best performance of a decision stump on this data (x = 0.1 … 1, y = 1, 1, 1, −1, −1, −1, −1, 1, 1, 1)?',
					answer:
						'70% accuracy. The best splits are `x <= 0.35` and `x <= 0.75`. Each of them misclassifies three instances.',
					cite: { deck: 'ensembles', slide: 19 }
				},
				{
					question:
						'The round 1 bootstrap sample is x = 0.1, 0.2, 0.2, 0.3, 0.4, 0.4, 0.5, 0.6, 0.9, 0.9 with y = 1, 1, 1, 1, −1, −1, −1, −1, 1, 1. What stump will be learned?',
					answer: 'If `x <= 0.35` then y = 1; if `x > 0.35` then y = −1.',
					cite: { deck: 'ensembles', slide: 21 }
				},
				{
					question:
						'Problem: at x = 0.1 the ten bagged stumps vote 1, 1, 1, 1, 1, −1, −1, −1, −1, 1. What does the ensemble predict?',
					answer:
						'Class 1, the true class. The sum is 6 − 4 = 2, so the sign is 1. Across all ten test instances the sums are 2, 2, 2, −6, −6, −6, −6, 2, 2, 2. Every sign matches the true class: 100% accuracy.',
					cite: { deck: 'ensembles', slide: 23 }
				},
				{
					question:
						'What is the chance that a particular instance is not picked for a bootstrap sample of size N?',
					answer:
						'`(1 − 1/N)^{N} ≈ e^{−1} = 0.368`, a 36.8% chance. Each of the N draws misses the instance with probability `1 − 1/N`. The sample therefore holds about 63.2% of the original instances. For N = 10 the chance is `0.9^{10} ≈ 0.349`.',
					cite: { deck: 'ensembles', slide: 17 }
				},
				{
					question:
						'Why may examples that were not chosen in the previous boosting round (instances #1 and #5) have a better chance of being selected in the next round?',
					answer:
						'The classifier was not trained on them, so its predictions for them are likely to be wrong. Misclassified instances have their weights increased. As the rounds proceed, the hardest instances become even more prevalent: instance #4 is drawn 1, then 3, then 5 times.',
					cite: { deck: 'ensembles', slide: 27 }
				},
				{
					question:
						'AdaBoost round 1: the stump `x <= 0.75` → −1, `x > 0.75` → 1 misclassifies x = 0.1, 0.2 and 0.3, each with weight 0.1. What are ε_{1} and α_{1}?',
					answer:
						'`ε_{1} = (1/10)(0.1 + 0.1 + 0.1) = 0.03` and `α_{1} = ½ ln((1 − .03)/.03) ≈ 1.738`.',
					cite: { deck: 'ensembles', slide: 34 }
				},
				{
					question:
						'AdaBoost final prediction: at x = 0.1 the three stumps, with α = 1.738, 2.7784 and 4.1195, predict −1, 1 and 1. What is the prediction?',
					answer:
						'Class 1: `−1 × 1.738 + 1 × 2.7784 + 1 × 4.1195 = 5.16 > 0`. The sums are 5.16 for x = 0.1–0.3, −3.08 for x = 0.4–0.7 and 0.397 for x = 0.8–1. All ten instances are classified correctly. The slide’s Sign row prints −1 at x = 0.3, but the sum 5.16 gives sign 1.',
					cite: { deck: 'ensembles', slide: 37 }
				},
				{
					question:
						'True or false: boosting increases the weights of correctly classified instances.',
					answer:
						'False. Boosting increases the weights of incorrectly classified instances and decreases the weights of correctly classified ones.',
					cite: { deck: 'ensembles', slide: 26 }
				},
				{
					question:
						'True or false: bagging can degrade performance when the base classifiers are stable.',
					answer:
						'True. A stable classifier has little variance for bagging to reduce. Each bootstrap sample also has about 37% fewer distinct instances than the original data.',
					cite: { deck: 'ensembles', slide: 24 }
				},
				{
					question:
						'Fill in the blank: an AdaBoost base classifier with error rate ε_{i} = 0.5 has importance α_{i} = ____.',
					answer:
						'0, because `ln(0.5/0.5) = 0`. α_{i} is large and positive as ε_{i} approaches 0 and large and negative as ε_{i} approaches 1.',
					cite: { deck: 'ensembles', slide: [29, 30] }
				}
			]
		},
		{
			id: 'ensembles-forests',
			letter: 'd',
			title:
				'Random forests: how trees are built (bootstrap sample, random subset of features at each split) and used (majority vote); effects of the number of trees and of the feature subset; forests vs. single trees',
			short: 'Random forests',
			facts: [
				{
					text: '**Bootstrap sample**: each tree trains on a bootstrap sample of the training data. This is scikit-learn’s default, `bootstrap=True`.',
					cite: { deck: 'ensembles', slide: 42 }
				},
				{
					text: '**Random feature subset**: Forest-RI selects a random subset of features to determine each split. “Normal” decision tree induction uses the full set of features.',
					cite: { deck: 'ensembles', slide: 41 }
				},
				{
					text: '**Majority vote**: the overall prediction is the majority vote of all the individually trained trees.',
					cite: { deck: 'ensembles', slide: 41 }
				},
				{
					text: '**Number of trees**: `n_estimators` sets how many trees to grow. More trees rarely hurts, but costs time.',
					cite: { deck: 'ensembles', slide: 42 }
				},
				{
					text: '**Feature subset size**: a smaller subset makes the trees more different (less correlated votes) but each tree weaker. A larger subset makes each tree stronger but the trees more alike.'
				},
				{
					text: '**Forests vs. single trees**: on 24 classic data sets the random forest is more accurate than a single decision tree on 20, equal on 2 and less accurate on 2.',
					cite: { deck: 'ensembles', slide: 45 }
				}
			],
			details: [
				{
					text: '**Decision tree classifiers**: random forests are designed for them. Bagging and boosting can be applied to other learning algorithms.',
					cite: { deck: 'ensembles', slide: 39 }
				},
				{
					text: '**Input features**: random forests are an example of manipulating the input features.',
					cite: { deck: 'ensembles', slide: 39 }
				},
				{
					text: '**Random vectors**: each tree is induced from an independent set of random vectors, generated from a fixed probability distribution (unlike boosting).',
					cite: { deck: 'ensembles', slide: 39 }
				},
				{
					text: '**Bagged decision trees**: a special case of random forests. A forest that considers all d features at each split (with bootstrap samples) is just bagged decision trees.',
					cite: { deck: 'ensembles', slide: 39 }
				},
				{
					text: '**Full-size trees**: each tree is grown to full size, without pruning.',
					cite: { deck: 'ensembles', slide: 41 }
				},
				{
					text: '**Common subset sizes**: `log_{2}d + 1` for d features is commonly used. scikit-learn’s default for classification is `sqrt(d)`, set by `max_features`. For d = 16 these give 5 and 4 features.',
					cite: { deck: 'ensembles', slide: [41, 42] }
				},
				{
					text: '**24 data sets**: the forest equals the tree on Credit and Horse and is less accurate on Iris and Led7. Among the 20 gains, Glass goes from 67.29% to 78.04% and Tic-tac-toe from 83.72% to 95.82%.',
					cite: { deck: 'ensembles', slide: 45 }
				},
				{
					text: '**Disadvantage**: combined models are rather hard to analyze, with tens or hundreds of individual models.',
					cite: { deck: 'ensembles', slide: 46 }
				}
			],
			terms: [
				{
					term: 'Random forest',
					meaning:
						'An ensemble of decision trees, each induced from an independent set of random vectors. Its prediction is the majority vote of the trees.',
					cite: { deck: 'ensembles', slide: [39, 41] }
				},
				{
					term: 'Forest-RI',
					meaning: 'Selection of a random subset of features to determine each split.',
					cite: { deck: 'ensembles', slide: 41 }
				},
				{
					term: '`n_estimators`',
					meaning: 'How many trees to grow.',
					cite: { deck: 'ensembles', slide: 42 }
				},
				{
					term: '`max_features`',
					meaning:
						'How many randomly chosen features each split may consider. The default for classification is `sqrt(d)`.',
					cite: { deck: 'ensembles', slide: 42 }
				},
				{
					term: '`bootstrap` (scikit-learn)',
					meaning: 'True by default: each tree trains on a bootstrap sample (bagging).',
					cite: { deck: 'ensembles', slide: 42 }
				},
				{
					term: 'Out-of-bag (OOB) error',
					meaning:
						'Each example is predicted using only the trees that never saw it: a validation estimate with no separate split and no extra training.',
					cite: { deck: 'ensembles', slide: 43 }
				},
				{
					term: '`oob_score_`',
					meaning: 'The out-of-bag estimate, reported by the forest when `oob_score=True`.',
					cite: { deck: 'ensembles', slide: 43 }
				},
				{
					term: '`feature_importances_`',
					meaning:
						'How much each feature’s splits reduce impurity, averaged over all trees. The scores sum to 1, and are computed from the training data.',
					cite: { deck: 'ensembles', slide: 44 }
				}
			],
			table: {
				caption: 'Single decision tree vs. random forest',
				columns: ['', 'Single decision tree', 'Random forest'],
				rows: [
					{
						cells: [
							'Training data',
							'The whole training set',
							'A bootstrap sample per tree (scikit-learn default)'
						],
						cite: { deck: 'ensembles', slide: 42 }
					},
					{
						cells: [
							'Features at each split',
							'The full set of features',
							'A random subset: `log_{2}d + 1`, or `sqrt(d)` in scikit-learn'
						],
						cite: { deck: 'ensembles', slide: 41 }
					},
					{
						cells: ['Tree size', 'Can be pruned', 'Grown to full size, without pruning'],
						cite: { deck: 'ensembles', slide: 41 }
					},
					{
						cells: ['Prediction', 'The leaf the instance reaches', 'Majority vote of all trees'],
						cite: { deck: 'ensembles', slide: 41 }
					},
					{
						cells: [
							'Accuracy on 24 data sets',
							'Mean 81.65%',
							'Mean 85.36%. Higher than the tree on 20 data sets, equal on 2, lower on 2.'
						],
						cite: { deck: 'ensembles', slide: 45 }
					},
					{
						cells: [
							'Validation estimate',
							'Needs a held-out set or cross-validation',
							'Out-of-bag error, from the ~37% of examples each tree never saw'
						],
						cite: { deck: 'ensembles', slide: 43 }
					},
					{
						cells: [
							'Interpretability',
							'One tree, readable as rules',
							'Tens or hundreds of models, rather hard to analyze'
						],
						cite: { deck: 'ensembles', slide: 46 }
					}
				],
				note: 'The means and the counts of data sets are computed from the 24 rows of the slide 45 table.'
			},
			code: {
				kind: 'pseudocode',
				label: 'Random forest algorithm',
				text: 'Model generation:\n  For each of t trees (n_estimators):\n    Sample n instances with replacement from the training data.\n    Grow a decision tree on the sample to full size, without pruning;\n      at each split consider only a random subset of the d features\n      (log_{2} d + 1, or sqrt(d) in scikit-learn).\nClassification:\n  Predict the class with each tree.\n  Return the majority vote.',
				note: 'From slides 41–42, written in the form of the slide 18 bagging algorithm.'
			},
			extra: 'content',
			examples: [
				{
					slug: 'random-forest',
					state: { preset: 'tennis-forest' },
					label: 'Play Tennis: 5 trees, m = 2',
					note: 'bootstrap samples, the features tried at each split, and the vote'
				},
				{
					slug: 'random-forest',
					state: { preset: 'mammal-vote' },
					label: 'Mammals: the vote, out-of-bag error, importance',
					note: 'using a forest'
				},
				{
					slug: 'random-forest',
					state: { preset: 'curves-box' },
					label: 'Number of trees and m',
					note: 'accuracy as the number of trees and the subset size change'
				},
				{
					slug: 'random-forest',
					state: { preset: 'compare-box' },
					label: '25 trees against one',
					note: 'a forest’s decision regions next to a single tree’s'
				}
			],
			questions: [
				{
					question: 'How large should the feature subset be?',
					answer:
						'`log_{2}d + 1` for d features is commonly used, and scikit-learn’s default for classification is `sqrt(d)`. For d = 16 that is 5 features (`log_{2}16 + 1`) or 4 (`sqrt(16)`).',
					cite: { deck: 'ensembles', slide: 41 }
				},
				{
					question:
						'Problem: a forest of 7 trees votes yes, no, yes, yes, no, yes, no on a test instance. What does it predict?',
					answer: 'Yes. The overall prediction is the majority vote of all the trees, here 4 to 3.',
					cite: { deck: 'ensembles', slide: 41 }
				},
				{
					question: 'True or false: each tree in a random forest is pruned to avoid overfitting.',
					answer: 'False. Each tree is grown to full size, without pruning.',
					cite: { deck: 'ensembles', slide: 41 }
				},
				{
					question:
						'True or false: growing more trees (a larger `n_estimators`) makes a random forest overfit.',
					answer: 'False. More trees rarely hurts, but costs time.',
					cite: { deck: 'ensembles', slide: 42 }
				},
				{
					question:
						'Short answer: what changes when each split may consider fewer features (a smaller `max_features`)?',
					answer:
						'The trees become more different, so their errors are less correlated. That is closer to independent base classifiers, the first condition for success. Each tree is weaker, because each split sees fewer features.',
					cite: { deck: 'ensembles', slide: 6 }
				},
				{
					question: 'Fill in the blank: bagging using decision trees is a special case of ____.',
					answer:
						'Random forests. Bagged decision trees are a random forest whose splits may consider all d features, so the trees differ only in their bootstrap samples.',
					cite: { deck: 'ensembles', slide: 39 }
				},
				{
					question:
						'How does a random forest estimate its accuracy without a separate validation set?',
					answer:
						'With the out-of-bag error. Each bootstrap sample leaves out about 37% of the training examples. Each example is predicted using only the trees that never saw it, which is similar in spirit to cross-validation.',
					cite: { deck: 'ensembles', slide: 43 }
				},
				{
					question:
						'Short answer: how do random forests differ from boosting in how the training data for each tree is generated?',
					answer:
						'A forest generates each tree’s random vectors (its bootstrap sample and feature subsets) independently, from the same fixed probability distribution. Boosting changes the sampling weights after each round to focus on misclassified instances.',
					cite: { deck: 'ensembles', slide: 39 }
				}
			]
		}
	]
};
