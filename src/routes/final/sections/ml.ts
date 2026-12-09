/** Final review sheet, part 3: Machine learning: general. The text format is described in ../sheet.ts. */
import type { FinalSection } from '../sheet-types';

export const section: FinalSection = {
	id: 'ml',
	number: 3,
	title: 'Machine learning: general',
	items: [
		{
			id: 'ml-types',
			letter: 'a',
			title: 'Supervised vs. unsupervised learning; classification vs. regression',
			short: 'Types of learning',
			facts: [
				{
					text: '**Supervised learning**: `y = f(x)`, with output y, classification function f and input x. The parameters of f are estimated from a training set of labeled examples.',
					cite: { deck: 'ml-intro', slide: 10 }
				},
				{
					text: '**Classification**: the output is a class label from a fixed set, such as spam or not spam.',
					cite: { deck: 'ml-intro', slide: [4, 7] }
				},
				{
					text: '**Regression**: the output is a continuous value, such as a person’s age estimated from a photo.',
					cite: { deck: 'ml-intro', slide: 28 }
				},
				{
					text: '**Unsupervised learning**: given only unlabeled data as input, learn some sort of structure.',
					cite: { deck: 'ml-intro', slide: 34 }
				},
				{
					text: '**Continuum of supervision**: unsupervised, semi-supervised, weakly supervised, supervised. It runs from no labels to clean, complete training labels for the task of interest.',
					cite: { deck: 'ml-intro', slide: 41 }
				}
			],
			details: [
				{
					text: '**Machine learning**: getting a computer to do well on a task without explicitly programming it. Improving performance on a task based on experience.',
					cite: { deck: 'ml-intro', slide: 2 }
				},
				{
					text: '**Episodic environments**: the agent gets a series of unrelated problem instances and makes a decision or inference about each. The experience comes in the form of training data.',
					cite: { deck: 'ml-intro', slide: 3 }
				},
				{
					text: '**Decision and regression trees**: decision trees are a classification technique for nominal target variables. Regression trees are for continuous target variables.',
					cite: { deck: 'decision-trees', slide: 4 }
				},
				{
					text: '**Predictor features**: a tree’s predictor features can be binary, nominal, ordinal, discrete, or continuous.',
					cite: { deck: 'decision-trees', slide: 4 }
				},
				{
					text: '**Unsupervised objective**: often more vague or subjective than in supervised learning. Unsupervised learning is more of an exploratory/descriptive data analysis.',
					cite: { deck: 'ml-intro', slide: 34 }
				}
			],
			terms: [
				{
					term: 'Learning',
					meaning:
						'Given a training set of labeled examples {(x_{1}, y_{1}), …, (x_{N}, y_{N})}, estimate the parameters of the prediction function f.',
					cite: { deck: 'ml-intro', slide: 10 }
				},
				{
					term: 'Inference',
					meaning:
						'Apply f to a never before seen test example x and output the predicted value `y = f(x)`.',
					cite: { deck: 'ml-intro', slide: 10 }
				},
				{
					term: 'Clustering',
					meaning: 'Unsupervised task: discover groups of “similar” data points.',
					cite: { deck: 'ml-intro', slide: 35 }
				},
				{
					term: 'Quantization',
					meaning: 'Unsupervised task: map a continuous input to a discrete, more compact output.',
					cite: { deck: 'ml-intro', slide: 37 }
				},
				{
					term: 'Dimensionality reduction, manifold learning',
					meaning:
						'Unsupervised task: discover a lower-dimensional surface on which the data lives.',
					cite: { deck: 'ml-intro', slide: 38 }
				},
				{
					term: 'Density estimation',
					meaning:
						'Unsupervised task: approximate the probability density of the data, or produce samples that mimic the training set. The density can be used for anomaly detection.',
					cite: { deck: 'ml-intro', slide: [39, 40] }
				}
			],
			table: {
				caption: 'Prediction and supervision scenarios',
				columns: ['Scenario', 'Training data', 'Slide examples'],
				rows: [
					{
						cells: [
							'Classification (supervised)',
							'Labeled examples (x, y); y is a class from a fixed set',
							'Images (apple, pear, tomato, cow, dog, horse); seismic data (earthquake or nuclear explosion); spam filter (spam or not spam)'
						],
						cite: { deck: 'ml-intro', slide: [4, 7] }
					},
					{
						cells: [
							'Regression (supervised)',
							'Labeled examples (x, y); y is a continuous value',
							'Age estimation from a photo; when the object or photo shown was made (“When was that made?”); where a photo was taken'
						],
						cite: { deck: 'ml-intro', slide: 28 }
					},
					{
						cells: [
							'Structured prediction (supervised)',
							'Labeled examples (x, y); y is a structure',
							'Handwritten letters → “brace”; sentence → parse tree; two-language sentence → word alignment; amino-acid sequence → bond structure; image → body pose'
						],
						cite: { deck: 'ml-intro', slide: [29, 33] }
					},
					{
						cells: [
							'Unsupervised',
							'Unlabeled data only',
							'Clustering, quantization, dimensionality reduction, density estimation'
						],
						cite: { deck: 'ml-intro', slide: [34, 40] }
					},
					{
						cells: ['Semi-supervised', 'Labels for a small portion of the training data', '—'],
						cite: { deck: 'ml-intro', slide: 41 }
					},
					{
						cells: [
							'Weakly supervised',
							'Noisy labels, or labels not exactly for the task of interest',
							'—'
						],
						cite: { deck: 'ml-intro', slide: 41 }
					},
					{
						cells: [
							'Self-supervised (predictive)',
							'Part of the data is used to predict other parts of the data',
							'Image colorization; future prediction from a still frame'
						],
						cite: { deck: 'ml-intro', slide: [42, 43] }
					},
					{
						cells: [
							'Active learning',
							'The learning algorithm can choose its own training examples, or ask a “teacher” for an answer on selected inputs',
							'Annotators asked for a full segmentation of a chosen image'
						],
						cite: { deck: 'ml-intro', slide: 44 }
					},
					{
						cells: [
							'Lifelong learning',
							'Keeps acquiring data and learning while it runs',
							'A system reading the web continuously since January 2010; a system that extracts visual common-sense facts from web images'
						],
						cite: { deck: 'ml-intro', slide: [45, 47] }
					}
				],
				note: 'Lifelong learning: the slides show examples only. Each day the web-reading system extracts facts from web pages and improves its reading competence.'
			},
			extra: 'content',
			examples: [
				{
					slug: 'classifiers',
					state: { preset: 'framework' },
					label: 'The supervised learning framework',
					note: 'y = f(x), training and testing, learning and inference'
				},
				{
					slug: 'classifiers',
					state: { preset: 'nearest-neighbor' },
					label: 'Nearest neighbor classifier',
					note: 'labeled training examples and the class of a test example'
				},
				{
					slug: 'k-means',
					state: { preset: 'ml-intro' },
					label: 'Three groups of points',
					note: 'unlabeled points grouped by k-means'
				}
			],
			questions: [
				{
					question:
						'Estimating a person’s age from a photo: classification or regression? Deciding whether an email is spam?',
					answer:
						'Regression for age: the output is a continuous value. Classification for spam: the output is one of two classes, spam or not spam.',
					cite: { deck: 'ml-intro', slide: 28 }
				},
				{
					question:
						'True or false: clustering is supervised learning, since it gives every object a cluster label.',
					answer:
						'False. The cluster (class) labels are derived exclusively from the data: there is no model from training data with class labels. Cluster analysis is sometimes called unsupervised classification.',
					cite: { deck: 'clustering', slide: 9 }
				},
				{
					question:
						'Fill in the blanks: in `y = f(x)`, estimating the parameters of f from a training set of labeled examples is ____; applying f to a never before seen test example is ____.',
					answer: 'Learning; inference.',
					cite: { deck: 'ml-intro', slide: 10 }
				},
				{
					question:
						'Why is the objective of unsupervised learning harder to pin down than that of supervised learning?',
					answer:
						'There are no labels to compare against: the input is only unlabeled data. The objective is often more vague or subjective, and the analysis is exploratory/descriptive.',
					cite: { deck: 'ml-intro', slide: 34 }
				},
				{
					question:
						'Only a small portion of the training data has labels. Where does that sit on the continuum of supervision?',
					answer:
						'Semi-supervised, between unsupervised (no labels) and supervised (clean, complete training labels).',
					cite: { deck: 'ml-intro', slide: 41 }
				},
				{
					question:
						'What kind of target variable does a classification tree predict? A regression tree?',
					answer: 'A nominal target variable; a continuous target variable.',
					cite: { deck: 'decision-trees', slide: 4 }
				}
			]
		},
		{
			id: 'ml-data-splits',
			letter: 'b',
			title: 'Training, validation, and test sets, including k-fold cross-validation',
			short: 'Data splits, cross-validation',
			facts: [
				{
					text: '**Experimentation cycle**: learn parameters on the training set, tune hyperparameters on the held out validation set, evaluate performance on the test set.',
					cite: { deck: 'ml-intro', slide: 24 }
				},
				{
					text: '**Test set**: evaluates performance on never before seen data. Very important: do not peek at the test set!',
					cite: { deck: 'ml-intro', slide: 24 }
				},
				{
					text: '**Held-out validation set**: holding out part of the training set wastes data, and the score depends on which examples were held out. Better: k-fold cross-validation.',
					cite: { deck: 'decision-trees', slide: 90 }
				},
				{
					text: '**k-fold cross-validation**: split the training set into k folds. Each round trains on k − 1 folds and scores on the held-out one. Average the k scores.',
					cite: { deck: 'decision-trees', slide: 91 }
				},
				{
					text: '**Grid search**: try every combination of candidate hyperparameter values, score each with cross-validation, keep the best. Look at the test set once, at the very end.',
					cite: { deck: 'decision-trees', slide: 92 }
				}
			],
			details: [
				{
					text: '**Dataset division**: the overall dataset is divided into a training set, used to build the model, and a test set, used to evaluate it. Sometimes a validation set is also used.',
					cite: { deck: 'decision-trees', slide: 61 }
				},
				{
					text: '**Induction and deduction**: in induction the learning algorithm learns the model from the training set. In deduction the model is applied to the test records.',
					cite: { deck: 'decision-trees', slide: 61 }
				},
				{
					text: '**Test-set misuse**: in an image-recognition challenge, one team submitted to the test server at least 200 times, using at least 30 accounts. The limit was two submissions per week. Period: November 28th, 2014 to May 13th, 2015.',
					cite: { deck: 'ml-intro', slide: [25, 26] }
				},
				{
					text: '**Repeated test submissions**: testing many slightly different solutions lets a team select the best by test performance. The team can also choose methods from the test data instead of using only the training and validation data.',
					cite: { deck: 'ml-intro', slide: [25, 26] }
				},
				{
					text: '**Optimistic estimate**: hyperparameters such as `max_depth` and `min_samples_leaf` are not chosen with the test set. Tuning on the test set makes its score an optimistic estimate.',
					cite: { deck: 'decision-trees', slide: 90 }
				},
				{
					text: '**Reduced error pruning**: pruning uses held-out data as well. A change is kept if accuracy on a validation set is not affected. The validation set is set aside from the training set.',
					cite: { deck: 'decision-trees', slide: 85 }
				},
				{
					text: '**Cost complexity pruning**: compares pruned subtrees on a validation sample.',
					cite: { deck: 'decision-trees', slide: 86 }
				},
				{
					text: '**Grid search example**: in the slide’s example numbers (5-fold CV accuracy), `max_depth = 8` with `min_samples_leaf = 5` scores best: 0.93.',
					cite: { deck: 'decision-trees', slide: 92 }
				}
			],
			table: {
				caption: 'What each set is used for',
				columns: ['Set', 'Used to'],
				rows: [
					{
						cells: ['Training set', 'Learn parameters: build the model.'],
						cite: { deck: 'ml-intro', slide: 24 }
					},
					{
						cells: ['Validation (held-out) set', 'Tune hyperparameters (implementation choices).'],
						cite: { deck: 'ml-intro', slide: 24 }
					},
					{
						cells: [
							'Test set',
							'Evaluate performance on never before seen data. Do not peek at it.'
						],
						cite: { deck: 'ml-intro', slide: 24 }
					},
					{
						cells: [
							'k folds of the training set',
							'Each fold is held out in one round and trained on in the other k − 1. The average of the k scores replaces a single validation score.'
						],
						cite: { deck: 'decision-trees', slide: 91 }
					}
				]
			},
			code: {
				kind: 'steps',
				label: 'k-fold cross-validation',
				text: 'Split the training set into k folds\nEach round, hold out one fold\n  – Train on the other k − 1 folds\n  – Score on the held-out fold\nAverage the k scores\n\ncross_val_score(model, X, y, cv=5)\n\n          Fold 1  Fold 2  Fold 3  Fold 4  Fold 5\nRound 1   score   train   train   train   train\nRound 2   train   score   train   train   train\nRound 3   train   train   score   train   train\nRound 4   train   train   train   score   train\nRound 5   train   train   train   train   score',
				note: 'Decision Trees, slide 91. With k = 5, round r holds out fold r.'
			},
			extra: 'content',
			examples: [
				{
					slug: 'evaluation',
					state: { preset: 'cycle-tree' },
					label: 'Tune `max_depth` on a validation set',
					note: 'training, validation and test sets in the experimentation cycle'
				},
				{
					slug: 'evaluation',
					state: { preset: 'kfold-5' },
					label: '5-fold cross-validation',
					note: 'the fold each round holds out, and the average of the scores'
				},
				{
					slug: 'evaluation',
					state: { preset: 'grid-slide' },
					label: 'Grid search',
					note: '`max_depth` × `min_samples_leaf`, each scored by cross-validation'
				}
			],
			practice: { drills: ['ml-cross-validation'] },
			questions: [
				{
					question: 'How do we pick `max_depth`, `min_samples_leaf`, …?',
					answer:
						'By grid search on held-out data, preferably with k-fold cross-validation: score every combination of candidate values and keep the best. Not with the test set: tuning on it makes its score an optimistic estimate.',
					cite: { deck: 'decision-trees', slide: [90, 92] }
				},
				{
					question:
						'Like `max_depth`, α (the cost-complexity pruning penalty) is a hyperparameter: how do we choose it?',
					answer:
						'The same way: score candidate values of α with cross-validation, keep the best one, and use the test set only once at the end.',
					cite: { deck: 'decision-trees', slide: [90, 92] }
				},
				{
					question:
						'What’s the big deal about one team submitting to a challenge’s test server at least 200 times?',
					answer:
						'It breaks “do not peek at the test set!” Every submission is a look at the test set. Picking the best of very similar solutions by test performance makes the reported score an optimistic estimate, not a measure on never before seen data.',
					cite: { deck: 'ml-intro', slide: [25, 26] }
				},
				{
					question: 'True or false: hyperparameters are learned on the training set.',
					answer:
						'False. Parameters are learned on the training set. Hyperparameters (implementation choices) are tuned on the held out validation set.',
					cite: { deck: 'ml-intro', slide: 24 }
				},
				{
					question:
						'Fill in the blanks: in 5-fold cross-validation each round trains on ____ folds and scores on ____; the result is the ____ of the 5 scores.',
					answer: '4; the held-out fold; average.',
					cite: { deck: 'decision-trees', slide: 91 }
				},
				{
					question: 'What are the two drawbacks of a single held-out validation set?',
					answer:
						'It wastes data (the held-out examples are not used for training), and the score depends on which examples were held out.',
					cite: { deck: 'decision-trees', slide: 90 }
				}
			]
		},
		{
			id: 'ml-evaluation',
			letter: 'c',
			title: 'Evaluating performance: error rate, confusion matrices',
			short: 'Evaluating performance',
			facts: [
				{
					text: '**Error rate**: the proportion of mistakes made by applying the model f̂ to the testing observations, `(1/n) Σ_{i=1}^{n} I(y_{i} ≠ ŷ_{i})`.',
					cite: { deck: 'decision-trees', slide: 62 }
				},
				{
					text: '**Confusion matrix**: a tabulation of the counts of test records correctly and incorrectly predicted by the model.',
					cite: { deck: 'decision-trees', slide: 63 }
				},
				{
					text: '**Rows and columns**: rows are the actual class, columns the predicted class. In the 2-class matrix the diagonal entries f_{11} and f_{00} are the correct predictions.',
					cite: { deck: 'decision-trees', slide: 63 }
				},
				{
					text: '**Accuracy**: number of correct predictions / total number of predictions, `(f_{11} + f_{00}) / (f_{11} + f_{10} + f_{01} + f_{00})`.',
					cite: { deck: 'decision-trees', slide: 64 }
				},
				{
					text: '**Error rate from counts**: number of wrong predictions / total number of predictions, `(f_{10} + f_{01}) / (f_{11} + f_{10} + f_{01} + f_{00})`. So `error rate = 1 − accuracy`.',
					cite: { deck: 'decision-trees', slide: 64 }
				}
			],
			details: [
				{
					text: '**Testing observations**: {(x_{1}, y_{1}), …, (x_{n}, y_{n})}, where ŷ_{i} is the predicted class for the ith record.',
					cite: { deck: 'decision-trees', slide: 62 }
				},
				{
					text: '**Indicator**: `I(y_{i} ≠ ŷ_{i})` is 1 if `y_{i} ≠ ŷ_{i}` and 0 if `y_{i} = ŷ_{i}`.',
					cite: { deck: 'decision-trees', slide: 62 }
				},
				{
					text: '**c classes**: the confusion matrix is c × c. Entry (i, j) counts the test records of actual class i predicted as class j. Accuracy is the sum of the diagonal divided by the total.'
				},
				{
					text: '**Highest accuracy**: most classification tasks seek models that attain the highest accuracy when applied to the test set.',
					cite: { deck: 'decision-trees', slide: 64 }
				},
				{
					text: '**Mean squared error**: regression models are evaluated by `MSE = (1/n) Σ_{i=1}^{n} (y_{i} − f̂(x_{i}))^{2}`. It is small if the predicted responses are very close to the true responses.',
					cite: { deck: 'decision-trees', slide: 65 }
				}
			],
			table: {
				caption: 'Confusion matrix for a 2-class problem',
				columns: ['', 'Predicted Class = 1', 'Predicted Class = 0'],
				rows: [
					{
						cells: ['Actual Class = 1', 'f_{11}', 'f_{10}'],
						cite: { deck: 'decision-trees', slide: 63 }
					},
					{
						cells: ['Actual Class = 0', 'f_{01}', 'f_{00}'],
						cite: { deck: 'decision-trees', slide: 63 }
					}
				]
			},
			code: {
				label: 'Tree M1 on the mammal test set',
				text: 'Class 1 = mammal. M1’s predictions:\n  Human, Dolphin    Warm-blooded, Gives Birth, not Four-legged\n                    → Non-mammals  (actual: mammal)\n  Spiny Anteater    Warm-blooded, does not give birth\n                    → Non-mammals  (actual: mammal)\n  Elephant          Warm-blooded, Gives Birth, Four-legged\n                    → Mammals      (correct)\n  other 6 records   → Non-mammals  (correct)\n\n                        Predicted Class\n                        Class = 1   Class = 0\n  Actual    Class = 1   f_{11} = 1     f_{10} = 3\n  Class     Class = 0   f_{01} = 0     f_{00} = 6\n\n  Accuracy   = (f_{11} + f_{00}) / total = (1 + 6) / 10 = 0.7\n  Error rate = (f_{10} + f_{01}) / total = (3 + 0) / 10 = 0.3\n               (slide 76: "Test error rate: 30%")',
				note: 'Decision Trees, slides 76–78: the 10-record mammal test set. The counts are computed from the slides; the slides state the 30%.'
			},
			extra: 'content',
			examples: [
				{
					slug: 'evaluation',
					state: { preset: 'm1-test' },
					label: 'M1 on the mammal test set',
					note: 'the confusion matrix f_{11}, f_{10}, f_{01}, f_{00} and the error rate'
				},
				{
					slug: 'evaluation',
					state: { preset: 'm2-test' },
					label: 'M2 on the mammal test set',
					note: 'the same test set, a different tree'
				},
				{
					slug: 'evaluation',
					state: { preset: 'three-classes' },
					label: 'Three classes',
					note: 'a confusion matrix with three classes'
				},
				{
					slug: 'classifiers',
					state: { preset: 'linear-seismic' },
					label: 'Seismic data and the dotted line',
					note: 'the points on the wrong side of a linear boundary'
				}
			],
			practice: { drills: ['ml-confusion-matrix'] },
			questions: [
				{
					question:
						'Fill in the blanks: `accuracy = (____) / (f_{11} + f_{10} + f_{01} + f_{00})`; `error rate = (____) / (f_{11} + f_{10} + f_{01} + f_{00})`.',
					answer: '`f_{11} + f_{00}`; `f_{10} + f_{01}`.',
					cite: { deck: 'decision-trees', slide: 64 }
				},
				{
					question:
						'Tree M2 classifies the 10 test records of slide 76 with `f_{11} = 3`, `f_{10} = 1`, `f_{01} = 0`, `f_{00} = 6` (class 1 = mammal). What are its accuracy and error rate?',
					answer:
						'`Accuracy = (3 + 6) / 10 = 0.9` and `error rate = (1 + 0) / 10 = 0.1`, the 10% test error rate on slide 78. Its one error is Spiny Anteater, a mammal predicted as a non-mammal.',
					cite: { deck: 'decision-trees', slide: [76, 78] }
				},
				{
					question: 'In the confusion matrix, what does f_{10} count?',
					answer: 'Test records whose actual class is 1 and whose predicted class is 0.',
					cite: { deck: 'decision-trees', slide: 63 }
				},
				{
					question: 'True or false: `error rate = 1 − accuracy`.',
					answer:
						'True. Both divide by the total number of predictions. The correct predictions `f_{11} + f_{00}` and the wrong predictions `f_{10} + f_{01}` add up to that total.',
					cite: { deck: 'decision-trees', slide: 64 }
				},
				{
					question:
						'In the error rate `(1/n) Σ I(y_{i} ≠ ŷ_{i})`, what does a correctly classified record contribute?',
					answer: '0. The indicator `I(y_{i} ≠ ŷ_{i})` is 1 only when `y_{i} ≠ ŷ_{i}`.',
					cite: { deck: 'decision-trees', slide: 62 }
				},
				{
					question: 'Which measure evaluates a regression model on a test set?',
					answer: 'Mean squared error, `(1/n) Σ_{i=1}^{n} (y_{i} − f̂(x_{i}))^{2}`.',
					cite: { deck: 'decision-trees', slide: 65 }
				}
			]
		},
		{
			id: 'ml-overfitting',
			letter: 'd',
			title: 'Overfitting vs. underfitting, model complexity, bias and variance, sources of error',
			short: 'Overfitting, bias, variance',
			facts: [
				{
					text: '**Overfitting**: the model “memorizes” the training set. Its error rate is very low on training data, yet high on test data. It does not generalize to the overall problem.',
					cite: { deck: 'decision-trees', slide: 66 }
				},
				{
					text: '**Underfitting**: when the tree is small, the training and testing error rates are both large. The structure of the data isn’t yet learned.',
					cite: { deck: 'decision-trees', slide: 73 }
				},
				{
					text: '**Model complexity**: as it grows, the training error rate keeps falling. The validation error rate falls and then rises. The optimal level is at the validation minimum.',
					cite: { deck: 'decision-trees', slide: 67 }
				},
				{
					text: '**Bias**: the error introduced by modeling a real-life problem, usually extremely complicated, by a much simpler problem. More flexible (complex) methods generally have less bias.',
					cite: { deck: 'decision-trees', slide: 68 }
				},
				{
					text: '**Variance**: how much the learned model will change if the training set was different. More flexible (complex) methods generally have more variance.',
					cite: { deck: 'decision-trees', slide: 68 }
				},
				{
					text: '**Sources of error**: the reasons for overfitting are the presence of noise and a lack of representative samples.',
					cite: { deck: 'decision-trees', slide: 74 }
				}
			],
			details: [
				{
					text: '**Generalization**: the goal is a classifier that does well on never before seen data. Overfitting is good performance on the training/validation set and poor performance on the test set.',
					cite: { deck: 'ml-intro', slide: 24 }
				},
				{
					text: '**Variance check**: the slide asks whether changing a few observations in the training set dramatically affects the model.',
					cite: { deck: 'decision-trees', slide: 68 }
				},
				{
					text: '**Straight line**: a simple, linear model for separating dark points from light points in the slide example. It has some classification error, low variance, and bias present.',
					cite: { deck: 'decision-trees', slide: 69 }
				},
				{
					text: '**Curvy line**: a more complex model. It has zero classification error on these points and no linear model bias. Slide 70 asks “Higher Variance?”.',
					cite: { deck: 'decision-trees', slide: 70 }
				},
				{
					text: '**More data**: when more data is added and both models are retrained, the linear model doesn’t change much. The curvy line significantly changes: it has the higher variance.',
					cite: { deck: 'decision-trees', slide: 71 }
				},
				{
					text: '**Mammal example**: two training records, Bat and Whale, are mislabeled as non-mammals. Test misclassifications come from these mislabeled records and from an unavoidable “exceptional case”.',
					cite: { deck: 'decision-trees', slide: [75, 77] }
				},
				{
					text: '**Expected test error**: for squared error, the expected test error of a learned model splits into `bias^{2} + variance + irreducible error`.'
				},
				{
					text: '**Lowest test error**: lowering bias with a more complex model generally raises variance. The lowest test error therefore typically lies at an intermediate complexity.'
				}
			],
			terms: [
				{
					term: 'Training errors',
					meaning: 'Misclassification on training set records.',
					cite: { deck: 'decision-trees', slide: 72 }
				},
				{
					term: 'Generalization errors',
					meaning: 'Testing errors: errors made on the testing set / previously unseen instances.',
					cite: { deck: 'decision-trees', slide: 72 }
				},
				{
					term: 'Good model',
					meaning:
						'Has low training error and low generalization error. An overfit model has low training error rate but high generalization errors.',
					cite: { deck: 'decision-trees', slide: 72 }
				},
				{
					term: 'Exceptional case',
					meaning:
						'An unavoidable reason for misclassifications: the minimal error rate achievable by any classifier.',
					cite: { deck: 'decision-trees', slide: 77 }
				},
				{
					term: 'Irreducible error',
					meaning:
						'`Var(ε)`, the variance of the noise ε in `Y = f(X) + ε`, which no model removes.'
				}
			],
			table: {
				caption: 'Underfitting vs. overfitting',
				columns: ['', 'Underfitting', 'Overfitting'],
				rows: [
					{
						cells: ['Model', 'Tree is small; too simple', 'Tree gets too large; too complex'],
						cite: { deck: 'decision-trees', slide: 73 }
					},
					{
						cells: ['Model complexity', 'Left of the optimal level', 'Right of the optimal level'],
						cite: { deck: 'decision-trees', slide: 67 }
					},
					{
						cells: [
							'Training error rate',
							'Large',
							'Decreases: the tree “almost perfectly fits” the training data'
						],
						cite: { deck: 'decision-trees', slide: 73 }
					},
					{
						cells: [
							'Testing error rate',
							'Large',
							'Increases: the tree doesn’t generalize to testing examples'
						],
						cite: { deck: 'decision-trees', slide: 73 }
					},
					{
						cells: [
							'What went wrong',
							'Structure of the data isn’t yet learned',
							'The tree fits noise: overfitting involves splitting the data on an irrelevant feature'
						],
						cite: { deck: 'decision-trees', slide: [73, 79] }
					},
					{
						cells: [
							'Bias and variance',
							'Simple model: bias present, low variance',
							'Flexible (complex) model: less bias, more variance'
						],
						cite: { deck: 'decision-trees', slide: [68, 69] }
					}
				]
			},
			extra: 'content',
			examples: [
				{
					slug: 'overfitting',
					state: { preset: 'tree-depth' },
					label: 'Tree depth',
					note: 'training and test error against model complexity'
				},
				{
					slug: 'overfitting',
					state: { preset: 'bias-variance' },
					label: 'A simple and a complex model',
					note: 'how far each boundary moves when data is added'
				},
				{
					slug: 'overfitting',
					state: { preset: 'noise' },
					label: 'Presence of noise',
					note: 'a complex model fits the flipped labels'
				},
				{
					slug: 'overfitting',
					state: { preset: 'small-sample' },
					label: 'Lack of representative samples',
					note: 'too few training points'
				},
				{
					slug: 'overfitting',
					state: { preset: 'mammals-test' },
					label: 'M1 and M2 on the test set',
					note: 'the tree with no training error does worse on the test set'
				}
			],
			questions: [
				{
					question: 'Higher variance? (the curvy-line model)',
					answer:
						'Yes. With more data added and both models retrained, the linear model doesn’t change much, but the curvy line significantly changes.',
					cite: { deck: 'decision-trees', slide: 71 }
				},
				{
					question: 'Which model is better, the straight line or the curvy line?',
					answer:
						'The slide leaves it open. The better model has the lower generalization (test) error, not the lower training error. The curvy line’s zero training error comes with high variance. At equal generalization errors, Occam’s Razor prefers the simpler model.',
					cite: { deck: 'decision-trees', slide: 88 }
				},
				{
					question:
						'Tree M1 has training error rate 0% and test error rate 30%; tree M2 has 20% and 10%. Which tree overfits, and where do M1’s test errors come from?',
					answer:
						'M1 overfits: low training error, high generalization error. Its extra Four-legged test fits the two mislabeled training records (Bat and Whale) and misclassifies Human and Dolphin. Spiny Anteater is an exceptional case that M2 also misclassifies.',
					cite: { deck: 'decision-trees', slide: [75, 78] }
				},
				{
					question: 'Which classifier is more robust to outliers, NN or 5-NN?',
					answer:
						'5-NN, going by the slide’s figure; the slide leaves it open. The vote over the 5 nearest points smooths the decision regions. The 1-NN regions have small islands around single outlying points.',
					cite: { deck: 'ml-intro', slide: 18 }
				},
				{
					question:
						'True or false: the more flexible (complex) a method is, the more bias it generally has.',
					answer: 'False. More flexibility means less bias and more variance.',
					cite: { deck: 'decision-trees', slide: 68 }
				},
				{
					question:
						'Fill in the blanks: a tree that is too small is ____ (large training and testing error rates); a tree that is too large is ____ (training error rate decreases while testing error rate increases).',
					answer: 'Underfitting; overfitting.',
					cite: { deck: 'decision-trees', slide: 73 }
				},
				{
					question: 'Name two reasons for overfitting.',
					answer: 'Presence of noise; lack of representative samples.',
					cite: { deck: 'decision-trees', slide: 74 }
				}
			]
		},
		{
			id: 'ml-clustering',
			letter: 'e',
			title: 'Clustering concepts',
			short: 'Clustering',
			facts: [
				{
					text: '**Cluster analysis**: dividing data into groups (clusters) whose objects are similar to one another and different from the objects in other groups.',
					cite: { deck: 'clustering', slide: [3, 4] }
				},
				{
					text: '**Unsupervised classification**: clustering can be regarded as a form of classification, but its labels are derived exclusively from the data.',
					cite: { deck: 'clustering', slide: 9 }
				},
				{
					text: '**K-means**: prototype-based clustering. Assign each point to the closest centroid, recompute each centroid as the mean of its cluster, repeat until the centroids don’t change.',
					cite: { deck: 'clustering', slide: 17 }
				},
				{
					text: '**SSE**: the Sum of the Squared Error evaluates a clustering. A data point’s error is its distance to the centroid. Of two runs of k-means, prefer the clustering with the smaller SSE.',
					cite: { deck: 'clustering', slide: 25 }
				},
				{
					text: '**Hierarchical clustering**: nested clusters organized as a tree, visualized as a dendrogram. Cutting the dendrogram at the proper level gives any desired number of clusters.',
					cite: { deck: 'clustering', slide: [31, 33] }
				},
				{
					text: '**DBSCAN**: density-based clustering with two parameters, a radius Eps and a count MinPts. Core points within Eps are linked. Each connected group is a cluster.',
					cite: { deck: 'clustering', slide: 46 }
				}
			],
			details: [
				{
					text: '**Natural structure**: clustering divides data in some meaningful or useful way that captures the “natural structure of the data”. Intra-cluster distances are minimized and inter-cluster distances are maximized.',
					cite: { deck: 'clustering', slide: [3, 4] }
				},
				{
					text: '**Ambiguous clusters**: the notion of a cluster may not be well defined. The 20 points of slides 7–8 look like two clusters, yet four or six clusters may not be unreasonable.',
					cite: { deck: 'clustering', slide: [7, 8] }
				},
				{
					text: '**K-means choices**: the data analyst chooses k, the number of clusters, and the distance (Euclidean or Manhattan). With randomly chosen initial centroids, different runs may produce different final clusters.',
					cite: { deck: 'clustering', slide: [17, 23] }
				},
				{
					text: '**Elbow method**: to choose k, plot SSE against k and look for where adding clusters stops helping much. SSE always decreases as k grows, so smaller SSE is only “better” when k is fixed. On slide 50 the elbow is at k = 4.',
					cite: { deck: 'clustering', slide: 50 }
				},
				{
					text: '**Silhouette coefficient**: `s(i) = (b(i) − a(i)) / max(a(i), b(i))` ranges from −1 to 1. Near 1: well clustered. Near 0: on a boundary. Negative: likely misassigned. Prefer the k with the highest average s(i).',
					cite: { deck: 'clustering', slide: 51 }
				},
				{
					text: '**Cluster proximity**: MIN (single-link), MAX (complete-link), group average, or distance between centroids. Ward’s linkage merges the two clusters whose union increases total SSE the least.',
					cite: { deck: 'clustering', slide: [35, 40] }
				},
				{
					text: '**DBSCAN clusters**: border points are attached and noise is discarded. Clusters can have arbitrary shapes, their number is not fixed in advance, and the result is a partial clustering.',
					cite: { deck: 'clustering', slide: [46, 47] }
				},
				{
					text: '**Two-moons data**: on slide 47, k-means with k = 2 cuts both moons. DBSCAN, which finds arbitrary-shaped (contiguous) clusters, finds each moon as one cluster.',
					cite: { deck: 'clustering', slide: 47 }
				}
			],
			terms: [
				{
					term: 'Unsupervised classification',
					meaning:
						'What cluster analysis is sometimes called: there is no model from training data with class labels.',
					cite: { deck: 'clustering', slide: 9 }
				},
				{
					term: 'Well-separated clusters',
					meaning:
						'Any point in a cluster is closer to every other point in the cluster than to any point not in the cluster.',
					cite: { deck: 'clustering', slide: 13 }
				},
				{
					term: 'Center-based clusters',
					meaning:
						'An object in a cluster is closer to the center of its cluster than to the center of any other cluster.',
					cite: { deck: 'clustering', slide: 14 }
				},
				{
					term: 'Contiguous clusters',
					meaning:
						'A point in a cluster is closer to one or more other points in the cluster than to any point not in the cluster.',
					cite: { deck: 'clustering', slide: 15 }
				},
				{
					term: 'Centroid',
					meaning: 'The mean of all the points in the cluster (usually for continuous attributes).',
					cite: { deck: 'clustering', slide: 14 }
				},
				{
					term: 'Medoid',
					meaning:
						'The most “representative” point of a cluster (usually for categorical attributes).',
					cite: { deck: 'clustering', slide: 14 }
				},
				{
					term: 'Dendrogram',
					meaning: 'A tree-like diagram that records the sequences of merges or splits.',
					cite: { deck: 'clustering', slide: 31 }
				},
				{
					term: 'Agglomerative (bottom-up)',
					meaning:
						'Starts with each data point as a cluster and merges the two closest clusters at each step until only a single cluster remains.',
					cite: { deck: 'clustering', slide: [32, 34] }
				},
				{
					term: 'Divisive (top-down)',
					meaning: 'Splits clusters instead of merging them.',
					cite: { deck: 'clustering', slide: 32 }
				},
				{
					term: 'MIN (single-link)',
					meaning: 'Pro: can handle non-elliptical shapes. Con: sensitive to noise and outliers.',
					cite: { deck: 'clustering', slide: 39 }
				},
				{
					term: 'MAX (complete-link)',
					meaning:
						'Pro: less susceptible to noise and outliers. Cons: tends to break large clusters; biased towards globular clusters.',
					cite: { deck: 'clustering', slide: 39 }
				},
				{
					term: 'Group Average',
					meaning: 'A compromise between MIN and MAX.',
					cite: { deck: 'clustering', slide: 39 }
				},
				{
					term: 'Core point',
					meaning: 'In DBSCAN, a point with at least MinPts points (itself included) within Eps.',
					cite: { deck: 'clustering', slide: 46 }
				},
				{
					term: 'Border point',
					meaning: 'In DBSCAN, a point that is not core but within Eps of a core point.',
					cite: { deck: 'clustering', slide: 46 }
				},
				{
					term: 'Noise',
					meaning: 'In DBSCAN, a point that is neither core nor border.',
					cite: { deck: 'clustering', slide: 46 }
				},
				{
					term: 'a(i)',
					meaning: 'For point i, the average distance within its own cluster.',
					cite: { deck: 'clustering', slide: 51 }
				},
				{
					term: 'b(i)',
					meaning: 'For point i, the smallest average distance to the nearest other cluster.',
					cite: { deck: 'clustering', slide: 51 }
				}
			],
			table: {
				caption: 'Types of clusterings',
				columns: ['Distinction', 'First kind', 'Second kind'],
				rows: [
					{
						cells: [
							'Partitional vs. hierarchical',
							'Partitional: non-overlapping clusters, with each data object in exactly one subset',
							'Hierarchical: nested clusters organized as a tree. Root: the cluster containing all data objects. Leaves: singleton clusters'
						],
						cite: { deck: 'clustering', slide: 10 }
					},
					{
						cells: [
							'Complete vs. partial',
							'Complete: every object is assigned to a cluster',
							'Partial: not every object needs to be assigned (noise, outliers, or “uninteresting background” data)'
						],
						cite: { deck: 'clustering', slide: 11 }
					},
					{
						cells: [
							'Exclusive vs. non-exclusive',
							'Exclusive: assignment is to one cluster',
							'Non-exclusive: data objects may belong to multiple clusters (“student employee”)'
						],
						cite: { deck: 'clustering', slide: 12 }
					}
				]
			},
			code: {
				label: 'K-means and agglomerative clustering',
				kind: 'pseudocode',
				text: "Basic K-means (slide 17)\n1: Select K points as the initial centroids.\n2: repeat\n3:    Form K clusters by assigning all points to the closest centroid.\n4:    Recompute the centroid of each cluster.\n5: until The centroids don't change\n\nAgglomerative clustering (slide 34)\n1. Compute the proximity matrix\n2. Let each data point be a cluster\n3. Repeat\n4.     Merge the two closest clusters\n5.     Update the proximity matrix\n6. Until only a single cluster remains",
				note: 'Clustering, slides 17 and 34.'
			},
			extra: 'content',
			examples: [
				{
					slug: 'k-means',
					state: { preset: 'slide-18' },
					label: 'k-means: three clusters',
					note: 'assignment and update steps on the slide 18 data'
				},
				{
					slug: 'k-means',
					state: { preset: 'poor-start' },
					label: 'Poor initial centroids',
					note: 'a worse local optimum with a larger SSE'
				},
				{
					slug: 'hierarchical-clustering',
					state: { preset: 'slide-41-min' },
					label: 'MIN (single link)',
					note: 'the merges and the dendrogram of slide 41’s distance matrix'
				},
				{
					slug: 'hierarchical-clustering',
					state: { preset: 'slide-41-max' },
					label: 'MAX (complete link)',
					note: 'the same matrix with a different proximity'
				},
				{
					slug: 'dbscan',
					state: { preset: 'slide-46' },
					label: 'Core, border and noise',
					note: 'DBSCAN’s labels for Eps and MinPts'
				}
			],
			practice: { drills: ['clustering-k-means', 'clustering-linkage'] },
			questions: [
				{
					question: 'How many clusters? (the 20 points of slide 7)',
					answer:
						'It depends on the characteristics of the data. To the human visual system it looks like two clusters, but six or four clusters may not be unreasonable.',
					cite: { deck: 'clustering', slide: 8 }
				},
				{
					question: 'What’s the first merge? (MIN on the proximity matrix of slide 41)',
					answer:
						'{3,6} at 0.11, the smallest entry of the matrix. The second is {2,5} at 0.14, leaving the clusters {3,6}, {2,5}, {4}, {1}.',
					cite: { deck: 'clustering', slide: [41, 42] }
				},
				{
					question: 'With clusters {3,6}, {2,5}, {4}, {1}, what’s the next merge?',
					answer:
						'{3,6} with {2,5}: `MIN({3,6},{2,5}) = 0.15` is the next smallest value. It is the smallest of `d(3,2) = 0.15`, `d(3,5) = 0.28`, `d(6,2) = 0.25`, `d(6,5) = 0.39`. `MIN({3,6},{4})` is also 0.15: the slide’s dendrogram adds {4} next at 0.15 and {1} last at 0.22.',
					cite: { deck: 'clustering', slide: 42 }
				},
				{
					question: 'Smiley data: why can’t k-means find the outline of the face?',
					answer:
						'The slides leave it open. K-means finds center-based clusters: each point joins its nearest centroid, so the clusters are compact regions around the centroids. The outline is a contiguous, non-globular shape, like the two moons of slide 47.',
					cite: { deck: 'clustering', slide: 47 }
				},
				{
					question:
						'True or false: of two k-means clusterings with different k, the one with the smaller SSE is better.',
					answer:
						'False. SSE always decreases as k grows: k = n gives SSE = 0. Smaller SSE is only “better” when k is fixed.',
					cite: { deck: 'clustering', slide: 50 }
				},
				{
					question: 'Fill in the blank: with `a(i) = 1.05` and `b(i) = 2.55`, `s(i) = ____`.',
					answer:
						'0.59, from `(2.55 − 1.05) / 2.55`. It is positive: point i is closer on average to its own cluster than to the nearest other cluster.',
					cite: { deck: 'clustering', slide: 51 }
				},
				{
					question: 'Do two runs of k-means on the same data give the same clusters?',
					answer:
						'Not necessarily. With initial centroids chosen at random, different runs produce different iterations and may produce different final clusters. A poor start can split one natural group in two and merge two others (slide 21). Compare the runs by SSE.',
					cite: { deck: 'clustering', slide: [20, 21] }
				},
				{
					question: 'Why scale features before k-means?',
					answer:
						'Distance measures treat every unit as equal. Income in dollars (0–200,000) swamps age in years (0–100), so the clusters reflect measurement units, not structure. Standardize each attribute first: z-score `(x − mean) / standard deviation`, or min–max scaling to [0, 1].',
					cite: { deck: 'clustering', slide: 24 }
				}
			]
		}
	]
};
