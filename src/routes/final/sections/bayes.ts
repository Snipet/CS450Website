/** Final review sheet, part 2: Probability and Bayesian networks. The text format is described in ../sheet.ts. */
import type { FinalSection } from '../sheet-types';

export const section: FinalSection = {
	id: 'bayes',
	number: 2,
	title: 'Uncertainty and probabilistic reasoning',
	items: [
		{
			id: 'bayes-independence',
			letter: 'a',
			title: 'Independence and conditional independence',
			short: 'Independence',
			facts: [
				{
					text: '**Independence**: events A and B are independent if and only if `P(A ∧ B) = P(A, B) = P(A) P(B)`. Equivalently, `P(A | B) = P(A)` and `P(B | A) = P(B)`.',
					cite: { deck: 'probability', slide: 26 }
				},
				{
					text: '**Conditional independence**: A and B are conditionally independent given C iff `P(A ∧ B | C) = P(A | C) P(B | C)`. Equivalently, `P(A | B, C) = P(A | C)` or `P(B | A, C) = P(B | C)`.',
					cite: { deck: 'probability', slide: 27 }
				},
				{
					text: '**Mutually exclusive events**: they are not independent. For them, `P(A ∨ B) = P(A) + P(B)`.',
					cite: { deck: 'probability', slide: 26 }
				},
				{
					text: '**Size of the joint**: in most cases conditional independence reduces the representation of the joint distribution from exponential in n to linear in n.',
					cite: { deck: 'probability', slide: 29 }
				}
			],
			details: [
				{
					text: '**Simplifying assumption**: independence is an important simplifying assumption for modeling. Toothache and Weather can be assumed to be independent.',
					cite: { deck: 'probability', slide: 26 }
				},
				{
					text: '**Complete independence**: in a Bayesian network, it means no interactions. N independent coin flips are nodes X₁, X₂, …, Xₙ with no arcs.',
					cite: { deck: 'bayes-nets', slide: 4 }
				},
				{
					text: '**Weather node**: Weather has no arcs. It stands apart from Cavity → Toothache and Cavity → Catch.',
					cite: { deck: 'bayes-nets', slide: 3 }
				},
				{
					text: '**Dentist example**: given a cavity, the probability that the probe catches in it does not depend on whether the patient has a toothache. `P(Catch | Toothache, Cavity) = P(Catch | Cavity)`.',
					cite: { deck: 'probability', slide: 28 }
				},
				{
					text: '**Catch and Toothache**: each is conditionally independent of the other given Cavity. For Toothache, `P(Toothache | Catch, Cavity) = P(Toothache | Cavity)`.',
					cite: { deck: 'probability', slide: 28 }
				},
				{
					text: '**Equivalent statement**: `P(Toothache, Catch | Cavity) = P(Toothache | Cavity) P(Catch | Cavity)`.',
					cite: { deck: 'probability', slide: 28 }
				}
			],
			code: {
				label: 'Conditional independence in the dentist joint',
				text: 'P(Toothache, Catch, Cavity)\n  = P(Cavity) P(Catch | Cavity) P(Toothache | Catch, Cavity)   chain rule\n  = P(Cavity) P(Catch | Cavity) P(Toothache | Cavity)          Toothache and Catch\n                                                               conditionally independent\n                                                               given Cavity\n\nnumbers: 2³ − 1 = 7 independent entries  →  1 + 2 + 2 = 5 independent numbers'
			},
			extra: 'content',
			examples: [
				{
					slug: 'probability',
					state: { preset: 'cavity-toothache-independent' },
					label: 'Are Cavity and Toothache independent?',
					note: 'the check with the joint table’s numbers'
				},
				{
					slug: 'probability',
					state: { preset: 'dentist-ci' },
					label: 'Toothache and Catch given Cavity',
					note: 'conditional independence checked value by value'
				},
				{
					slug: 'probability',
					state: { preset: 'chain-rule' },
					label: 'Chain rule: 7 numbers become 5',
					note: 'the factorization the independences allow'
				},
				{
					slug: 'bayes-net',
					state: { preset: 'dentist' },
					label: 'Weather, Cavity, Toothache, Catch',
					note: 'the network of slide 3: Weather independent of the rest'
				}
			],
			questions: [
				{
					question: 'Are two mutually exclusive events independent?',
					answer:
						'No. If both events have nonzero probability, `P(A ∧ B) = 0` but `P(A) P(B) > 0`, so `P(A ∧ B) ≠ P(A) P(B)`. For mutually exclusive events, `P(A ∨ B) = P(A) + P(B)`.',
					cite: { deck: 'probability', slide: 26 }
				},
				{
					question:
						'The joint P(Cavity, Toothache) of the slides: neither 0.8, Toothache only 0.1, Cavity only 0.05, both 0.05. Are Cavity and Toothache independent?',
					answer:
						'No. `P(Cavity = true) P(Toothache = true) = 0.1 × 0.15 = 0.015`, but `P(Cavity = true, Toothache = true) = 0.05`. Equivalently, `P(Cavity = true | Toothache = true) = 0.05 / 0.15 = 0.333`, not `P(Cavity = true) = 0.1`.',
					cite: { deck: 'probability', slide: [20, 21] }
				},
				{
					question:
						'True or false: if A and B are conditionally independent given C, then `P(A | B, C) = P(A | C)`.',
					answer: 'True. It is one of the equivalent forms of `P(A ∧ B | C) = P(A | C) P(B | C)`.',
					cite: { deck: 'probability', slide: 27 }
				},
				{
					question:
						'Fill in the blank: Catch is conditionally independent of Toothache given Cavity, so `P(Toothache, Catch | Cavity) = ____`.',
					answer: '`P(Toothache | Cavity) P(Catch | Cavity)`.',
					cite: { deck: 'probability', slide: 28 }
				},
				{
					question:
						'True or false: Toothache and Catch, being conditionally independent given Cavity, are also independent when Cavity is not known.',
					answer:
						'False. Cavity is their common cause. A toothache makes a cavity more likely, which makes a catch more likely. With a common cause Y, X and Z are not independent but are conditionally independent given Y.',
					cite: { deck: 'bayes-nets', slide: 22 }
				},
				{
					question:
						'True or false: two independent variables stay independent when a third variable is observed.',
					answer:
						'False. In a common effect X → Y ← Z (Raining → Traffic ← Ballgame), X and Z are independent but not conditionally independent given Y.',
					cite: { deck: 'bayes-nets', slide: 22 }
				}
			]
		},
		{
			id: 'bayes-rule',
			letter: 'b',
			title:
				'Bayes’ rule; diagnostic vs. causal probabilities; prior and posterior probability; worked problems (Marie’s wedding, screening test)',
			short: 'Bayes’ rule',
			facts: [
				{
					text: '**Bayes’ rule**: `P(A | B) = P(B | A) P(A) / P(B)`. It updates beliefs about A based on evidence B.',
					cite: { deck: 'bayes-inference', slide: 2 }
				},
				{
					text: '**Prior and posterior**: P(A) is the prior, the probability of A before the evidence. P(A | B) is the posterior, the probability of A given the evidence B.',
					cite: { deck: 'bayes-inference', slide: 2 }
				},
				{
					text: '**Diagnostic vs. causal**: diagnostic means cause given effect, causal means effect given cause. Bayes’ rule gets a diagnostic probability from a causal one.',
					cite: { deck: 'bayes-inference', slide: 2 }
				},
				{
					text: '**Law of total probability**: `P(X = x) = Σᵢ P(X = x | Y = yᵢ) P(Y = yᵢ)`. It expands the denominator of Bayes’ rule.',
					cite: { deck: 'bayes-inference', slide: [4, 5] }
				},
				{
					text: '**Marie’s wedding**: it has rained only 5 days each year (`5/365 = 0.014`). Rain is forecast 90% of the time when it rains, 10% when it does not. `P(rain | predict) = 0.111`.',
					cite: { deck: 'bayes-inference', slide: 6 }
				},
				{
					text: '**Screening test**: 1% of women at age forty in routine screening have breast cancer. 80% of them and 9.6% of the others get positive mammographies. `P(cancer | positive) = 0.0776`.',
					cite: { deck: 'bayes-inference', slide: 7 }
				}
			],
			details: [
				{
					text: '**Product rule**: gives two ways to factor a joint probability, `P(A, B) = P(A | B) P(B) = P(B | A) P(A)`. Bayes’ rule follows.',
					cite: { deck: 'bayes-inference', slide: 2 }
				},
				{
					text: '**Query and evidence**: A is the query variable, an unobservable aspect of the world to predict. B is the observable evidence.',
					cite: { deck: 'bayes-inference', slide: 2 }
				},
				{
					text: '**Probabilistic inference**: Bayes’ rule is a key tool for probabilistic inference. It gets a diagnostic probability from a causal one.',
					cite: { deck: 'bayes-inference', slide: 2 }
				},
				{
					text: '**Wedding denominator**: `P(predict) = P(predict | rain) P(rain) + P(predict | ¬rain) P(¬rain)`.',
					cite: { deck: 'bayes-inference', slide: [4, 5] }
				},
				{
					text: '**Posterior, likelihood, prior**: the posterior is proportional to the likelihood times the prior, `P(x | e) ∝ P(e | x) P(x)`.',
					cite: { deck: 'bayes-inference', slide: [10, 11] }
				},
				{
					text: '**MAP decision**: the Maximum a Posteriori decision takes the value of X with the highest posterior, `x̂ = argmaxₓ P(E = e | X = x) P(X = x)`.',
					cite: { deck: 'bayes-inference', slide: [10, 11] }
				},
				{
					text: '**Expected loss**: the loss is 0 for a correct prediction and 1 otherwise. The MAP decision then has the smallest expected loss, `1 − P(x | e)`.',
					cite: { deck: 'bayes-inference', slide: [10, 11] }
				}
			],
			terms: [
				{
					term: 'Prior',
					meaning: 'P(A): the probability of the query before the evidence.',
					cite: { deck: 'bayes-inference', slide: 2 }
				},
				{
					term: 'Posterior',
					meaning: 'P(A | B): the probability of the query given the evidence B.',
					cite: { deck: 'bayes-inference', slide: 2 }
				},
				{
					term: 'Likelihood',
					meaning: 'P(e | x): the probability of the evidence given a value of the query.',
					cite: { deck: 'bayes-inference', slide: 11 }
				},
				{
					term: 'Causal probability',
					meaning:
						'The probability of an effect given its cause, e.g., `P(Toothache = true | Cavity = true)`.',
					cite: { deck: 'bayes-inference', slide: 2 }
				},
				{
					term: 'Diagnostic probability',
					meaning:
						'The probability of a cause given its effect, e.g., `P(Cavity = true | Toothache = true)`.',
					cite: { deck: 'bayes-inference', slide: 2 }
				},
				{
					term: 'Law of total probability',
					meaning: '`P(X = x) = Σᵢ P(X = x, Y = yᵢ) = Σᵢ P(X = x | Y = yᵢ) P(Y = yᵢ)`.',
					cite: { deck: 'bayes-inference', slide: 5 }
				},
				{
					term: 'MAP decision',
					meaning:
						'The value of X with the highest posterior probability given the evidence. It minimizes the expected loss when every wrong prediction costs 1.',
					cite: { deck: 'bayes-inference', slide: [10, 11] }
				}
			],
			code: {
				label: 'Marie’s wedding and the screening test',
				text: 'Marie’s wedding\nP(rain | predict) = P(predict | rain)P(rain) / P(predict)\n  = P(predict | rain)P(rain) / [P(predict | rain)P(rain)\n                                + P(predict | ¬rain)P(¬rain)]\n  = 0.9×0.014 / (0.9×0.014 + 0.1×0.986)\n  = 0.0126 / (0.0126 + 0.0986)\n  = 0.111\n\nScreening test\nP(cancer | positive) = P(positive | cancer)P(cancer) / P(positive)\n  = P(positive | cancer)P(cancer) / [P(positive | cancer)P(cancer)\n                                     + P(positive | ¬cancer)P(¬cancer)]\n  = 0.8×0.01 / (0.8×0.01 + 0.096×0.99)\n  = 0.008 / (0.008 + 0.095)\n  = 0.0776',
				note: 'Marie’s wedding: with `P(rain) = 5/365` exactly, the result is `4.5 / 40.5 = 1/9 ≈ 0.111`. The rounded terms as printed, `0.0126 / 0.1112`, give 0.113. Screening test: 0.095 is 0.09504 rounded.'
			},
			extra: 'content',
			examples: [
				{
					slug: 'bayes-rule',
					state: { preset: 'wedding' },
					label: 'Marie’s wedding',
					note: 'prior, likelihood, the evidence by total probability, and the posterior'
				},
				{
					slug: 'bayes-rule',
					state: { preset: 'screening' },
					label: 'Screening test',
					note: 'the posterior as a formula, a probability tree and natural frequencies'
				},
				{
					slug: 'bayes-rule',
					state: { preset: 'nova' },
					label: 'Has the sun gone nova?',
					note: 'a tiny prior against a strong likelihood'
				},
				{
					slug: 'probability',
					state: { preset: 'normalization' },
					label: 'Normalization trick',
					note: 'select the matching entries of the joint table, sum them, divide'
				}
			],
			practice: { drills: ['bayes-rule'] },
			questions: [
				{
					question: 'Why is Bayes’ rule useful?',
					answer:
						'It updates beliefs about A based on evidence B: the prior P(A) becomes the posterior P(A | B). It also gets a diagnostic probability from a causal one, e.g., `P(Cavity = true | Toothache = true)` from `P(Toothache = true | Cavity = true)`.',
					cite: { deck: 'bayes-inference', slide: 2 }
				},
				{
					question:
						'Marie’s wedding: it rains 5 days a year (`5/365 = 0.014`). Rain is forecast 90% of the time when it rains and 10% when it does not. Rain is forecast for the wedding. What is the probability of rain?',
					answer:
						'0.111: `0.9×0.014 / (0.9×0.014 + 0.1×0.986)`. With 5/365 exactly, `4.5 / (4.5 + 36) = 1/9 ≈ 0.111`. The rounded terms `0.0126 / (0.0126 + 0.0986)` give 0.113.',
					cite: { deck: 'bayes-inference', slide: 6 }
				},
				{
					question:
						'Why is the probability of rain so low when the forecast is right 90% of the time?',
					answer:
						'The prior is small. The false forecasts on dry days (`0.1 × 0.986 = 0.0986`) outweigh the correct forecasts on rainy days (`0.9 × 0.014 = 0.0126`).',
					cite: { deck: 'bayes-inference', slide: 6 }
				},
				{
					question:
						'Screening test: 1% of the women screened have breast cancer. 80% of them and 9.6% of the others get positive mammographies. A woman tests positive. What is the probability that she has breast cancer?',
					answer:
						'0.0776, under 8%: `0.8×0.01 / (0.8×0.01 + 0.096×0.99) = 0.008 / (0.008 + 0.095)`. The false positives (0.095) outnumber the true positives (0.008) by about 12 to 1.',
					cite: { deck: 'bayes-inference', slide: 7 }
				},
				{
					question:
						'A detector reports whether the sun has gone nova, but lies when two dice both come up six. It says yes. With prior `P(nova) = ε`, what are the posterior odds against a nova?',
					answer:
						'`(1 − ε)/(35ε)`. `P(yes | nova) = 35/36` and `P(yes | ¬nova) = 1/36`, so `P(¬nova | yes) / P(nova | yes) = (1/36)(1 − ε) / ((35/36)ε)`. For any prior below 1/36 the sun more likely has not exploded.',
					cite: { deck: 'bayes-inference', slide: 8 }
				},
				{
					question:
						'Short answer: is `P(Toothache = true | Cavity = true)` a diagnostic or a causal probability?',
					answer:
						'Causal: the probability of the effect given the cause. `P(Cavity = true | Toothache = true)` is the diagnostic probability.',
					cite: { deck: 'bayes-inference', slide: 2 }
				},
				{
					question:
						'Fill in the blanks: in `P(x | e) ∝ P(e | x) P(x)`, P(x | e) is the ____, P(e | x) is the ____, and P(x) is the ____.',
					answer: 'Posterior, likelihood, prior.',
					cite: { deck: 'bayes-inference', slide: 11 }
				},
				{
					question: 'What is the estimate of X that minimizes the expected loss?',
					answer:
						'The Maximum a Posteriori (MAP) decision: the one that has the greatest posterior probability P(x | e). Its expected loss is `Σ_{x* ≠ x} P(x* | e) = 1 − P(x | e)`.',
					cite: { deck: 'bayes-inference', slide: 10 }
				}
			]
		},
		{
			id: 'bayes-naive',
			letter: 'c',
			title: 'Naïve Bayes (bag-of-words classification, smoothing)',
			short: 'Naïve Bayes',
			facts: [
				{
					text: '**Naïve Bayes model**: many observations (symptoms, features) E₁, …, Eₙ give evidence about an underlying hypothesis X. They are assumed conditionally independent given X.',
					cite: { deck: 'bayes-inference', slide: [12, 13] }
				},
				{
					text: '**Text classification**: a document is assigned to the class with the highest posterior, `P(class | document) ∝ P(document | class) P(class)`.',
					cite: { deck: 'bayes-inference', slide: [15, 16] }
				},
				{
					text: '**Bag of words**: the order of the words is not important. Each word is conditionally independent of the others given the document class, so `P(document | class) = ∏ᵢ P(wᵢ | class)`.',
					cite: { deck: 'bayes-inference', slide: 25 }
				},
				{
					text: '**Maximum likelihood (ML) estimate**: P(word | class) is the number of occurrences of the word in docs from the class, divided by the total number of words in those docs.',
					cite: { deck: 'bayes-inference', slide: 27 }
				},
				{
					text: '**Parameter smoothing**: deals with words that were never seen or seen too few times.',
					cite: { deck: 'bayes-inference', slide: 28 }
				},
				{
					text: '**Laplacian smoothing**: P(word | class) = (occurrences in docs from this class + 1) / (total words in docs from this class + V). V is the total number of unique words.',
					cite: { deck: 'bayes-inference', slide: 28 }
				}
			],
			details: [
				{
					text: '**Simplifying assumption**: the features are conditionally independent given the hypothesis. `P(E₁ = e₁, …, Eₙ = eₙ | X = x) = ∏ᵢ P(Eᵢ = eᵢ | X = x)`.',
					cite: { deck: 'bayes-inference', slide: [12, 13] }
				},
				{
					text: '**MAP decision**: `x̂ = argmaxₓ P(x) ∏ᵢ P(eᵢ | x)`, the prior times the likelihood.',
					cite: { deck: 'bayes-inference', slide: 14 }
				},
				{
					text: '**Spam classification**: a message is classified as spam if `P(spam | message) > P(¬spam | message)`.',
					cite: { deck: 'bayes-inference', slide: [15, 16] }
				},
				{
					text: '**Word likelihoods**: the document is a sequence of words (w₁, …, wₙ), so `P(document | class) = P(w₁, …, wₙ | class)`. The problem reduces to estimating the marginal likelihoods of individual words P(wᵢ | class).',
					cite: { deck: 'bayes-inference', slide: 25 }
				},
				{
					text: '**Model parameters**: the priors P(class) and the likelihoods P(word | class). They come from a training set of labeled samples from both classes.',
					cite: { deck: 'bayes-inference', slide: 27 }
				},
				{
					text: '**Vocabulary words**: Laplacian smoothing pretends every vocabulary word was seen one more time than it actually was.',
					cite: { deck: 'bayes-inference', slide: 28 }
				},
				{
					text: '**Logs of probabilities**: by convention one works with logs, `L(class | document) = log P(class) + Σᵢ log P(wᵢ | class)`. This can help to avoid underflow.',
					cite: { deck: 'bayes-inference', slide: 30 }
				}
			],
			table: {
				caption: 'Spam model parameters',
				columns: ['Word', 'P(word | spam)', 'P(word | ¬spam)'],
				rows: [
					{
						cells: ['prior P(class)', '0.33', '0.67'],
						cite: { deck: 'bayes-inference', slide: 26 }
					},
					{ cells: ['the', '0.0156', '0.0210'], cite: { deck: 'bayes-inference', slide: 26 } },
					{ cells: ['to', '0.0153', '0.0133'], cite: { deck: 'bayes-inference', slide: 26 } },
					{ cells: ['and', '0.0115', '0.0105'], cite: { deck: 'bayes-inference', slide: 26 } },
					{ cells: ['of', '0.0095', '0.0119'], cite: { deck: 'bayes-inference', slide: 26 } },
					{
						cells: ['you', '0.0093', 'not listed'],
						cite: { deck: 'bayes-inference', slide: 26 }
					},
					{ cells: ['a', '0.0086', '0.0100'], cite: { deck: 'bayes-inference', slide: 26 } },
					{ cells: ['with', '0.0080', '0.0108'], cite: { deck: 'bayes-inference', slide: 26 } },
					{ cells: ['from', '0.0075', '0.0107'], cite: { deck: 'bayes-inference', slide: 26 } },
					{
						cells: ['2002', 'not listed', '0.0110'],
						cite: { deck: 'bayes-inference', slide: 26 }
					}
				],
				note: 'From slide 26. Each column is the top of its list. The lists continue.'
			},
			code: {
				kind: 'formulas',
				label: 'Naïve Bayes for document classification',
				text: 'P(class | document) ∝ P(class) ∏ᵢ P(wᵢ | class)             i = 1 … n,\n                                                            the document’s words\nL(class | document) = log P(class) + Σᵢ log P(wᵢ | class)   avoids underflow\n\nML estimate:\nP(word | class) = # of occurrences of this word in docs from this class\n                  / total # of words in docs from this class\n\nLaplacian smoothing:\nP(word | class) = (# of occurrences of this word in docs from this class + 1)\n                  / (total # of words in docs from this class + V)\nV: total number of unique words'
			},
			extra: 'content',
			examples: [
				{
					slug: 'naive-bayes',
					state: { preset: 'spam-slide' },
					label: 'Spam: “the to and”',
					note: 'the slide’s parameters, the product of probabilities and the log scores'
				},
				{
					slug: 'naive-bayes',
					state: { preset: 'hand-corpus' },
					label: 'Counting by hand, Laplacian smoothing',
					note: 'word counts per class and the smoothed likelihoods'
				},
				{
					slug: 'naive-bayes',
					state: { preset: 'no-smoothing' },
					label: 'No smoothing (k = 0)',
					note: 'an unseen word sends the product to 0'
				},
				{
					slug: 'naive-bayes',
					state: { preset: 'underflow' },
					label: 'A long message: underflow',
					note: 'the product reaches 0 in floating point; the sum of logs does not'
				}
			],
			questions: [
				{
					question:
						'Model parameters are feature likelihoods P(word | class) and priors P(class). How do we obtain the values of these parameters?',
					answer:
						'From a training set of labeled samples from both classes. The maximum likelihood estimate of P(word | class) divides the word’s occurrences in docs from the class by the total words in those docs. Laplacian smoothing adds 1 to the count and V to the total.',
					cite: { deck: 'bayes-inference', slide: [27, 28] }
				},
				{
					question: 'Why are the word likelihoods smoothed?',
					answer:
						'So that no estimate is zero. A word never seen in a class’s training documents gets `P(word | class) = 0`, which makes `P(class) ∏ᵢ P(wᵢ | class)` zero whatever the other words are. Laplacian smoothing counts every vocabulary word one more time.',
					cite: { deck: 'bayes-inference', slide: 28 }
				},
				{
					question:
						'A class’s training docs hold 100 words, 3 of them “free”. The vocabulary has `V = 50` unique words. Give the ML and Laplacian estimates of P(free | class), and of a word seen 0 times.',
					answer:
						'ML: `3/100 = 0.03`. Laplacian: `(3 + 1)/(100 + 50) = 4/150 ≈ 0.027`. A word seen 0 times: `0/100 = 0` without smoothing, `(0 + 1)/150 ≈ 0.0067` with it.',
					cite: { deck: 'bayes-inference', slide: 28 }
				},
				{
					question:
						'With the parameters of the slides (prior spam 0.33, ¬spam 0.67, and the word likelihoods in the table), which class does naïve Bayes give the message “the to and”?',
					answer:
						'¬spam. For spam, `0.33 × 0.0156 × 0.0153 × 0.0115 ≈ 9.06 × 10⁻⁷`. For ¬spam, `0.67 × 0.0210 × 0.0133 × 0.0105 ≈ 1.96 × 10⁻⁶`. Normalized, `P(spam | message) ≈ 0.32`.',
					cite: { deck: 'bayes-inference', slide: 26 }
				},
				{
					question:
						'True or false: in the bag-of-words representation, the order of the words in the document matters.',
					answer:
						'False. The order of the words is not important. Each word is conditionally independent of the others given the document class.',
					cite: { deck: 'bayes-inference', slide: 25 }
				},
				{
					question:
						'True or false: working with logs of probabilities can change which class is chosen.',
					answer:
						'False. log is increasing, so the class with the largest `L(class | document)` is the class with the largest posterior. Logs avoid the underflow of multiplying many small probabilities.',
					cite: { deck: 'bayes-inference', slide: 30 }
				},
				{
					question:
						'Fill in the blank: the naïve Bayes model assumes that the features are ____ given the hypothesis.',
					answer: 'Conditionally independent.',
					cite: { deck: 'bayes-inference', slide: 13 }
				}
			]
		},
		{
			id: 'bayes-cpts',
			letter: 'd',
			title: 'Conditional probability tables and parameter counts',
			short: 'CPTs and parameter counts',
			facts: [
				{
					text: '**Conditional probability table (CPT)**: the conditional distribution of a node given its parents, P(X | Parents(X)).',
					cite: { deck: 'bayes-nets', slide: 18 }
				},
				{
					text: '**Model parameters**: the conditional probability tables, one for each node. Together they specify the full joint distribution.',
					cite: { deck: 'bayes-nets', slide: [18, 19] }
				},
				{
					text: '**Rows of a CPT**: a Boolean variable Xᵢ with k Boolean parents has a table of 2ᵏ rows, one for each combination of parent values.',
					cite: { deck: 'bayes-nets', slide: 23 }
				},
				{
					text: '**One number per row**: each row of a Boolean variable’s table requires one number, `P(Xᵢ = true | parent values)`. The entry for false is 1 minus that number.',
					cite: { deck: 'bayes-nets', slide: 23 }
				},
				{
					text: '**Compactness**: if each variable has no more than k parents, the complete network requires `O(n · 2ᵏ)` numbers, against `O(2ⁿ)` for the full joint distribution.',
					cite: { deck: 'bayes-nets', slide: 23 }
				}
			],
			details: [
				{
					text: '**Node with parents**: a node X with parents Z₁, …, Zₙ has the table P(X | Z₁, …, Zₙ).',
					cite: { deck: 'bayes-nets', slide: 18 }
				},
				{
					text: '**Burglary network**: `1 + 1 + 4 + 2 + 2 = 10` numbers, against `2⁵ − 1 = 31` for the full joint.',
					cite: { deck: 'bayes-nets', slide: 23 }
				},
				{
					text: '**Ordering M, J, A, B, E**: a network built with this ordering is less compact. It needs `1 + 2 + 4 + 2 + 4 = 13` numbers, against 10 for the causal ordering.',
					cite: { deck: 'bayes-nets', slide: 33 }
				},
				{
					text: '**Dentist joint table**: P(Toothache, Cavity, Catch), three Boolean variables, needs `2³ − 1 = 7` independent entries.',
					cite: { deck: 'probability', slide: 29 }
				},
				{
					text: '**Dentist joint, factored**: with conditional independence, `P(Cavity) P(Catch | Cavity) P(Toothache | Cavity)` needs `1 + 2 + 2 = 5` independent numbers.',
					cite: { deck: 'probability', slide: 29 }
				}
			],
			table: {
				caption: 'Burglar alarm CPTs',
				columns: ['Node', 'Parents', 'CPT', 'Numbers'],
				rows: [
					{
						cells: ['Burglary (B)', 'none', '`P(B) = .001`', '1'],
						cite: { deck: 'bayes-nets', slide: 19 }
					},
					{
						cells: ['Earthquake (E)', 'none', '`P(E) = .002`', '1'],
						cite: { deck: 'bayes-nets', slide: 19 }
					},
					{
						cells: [
							'Alarm (A)',
							'Burglary, Earthquake',
							'`P(A | B, E) = .95 (T, T), .94 (T, F), .29 (F, T), .001 (F, F)`',
							'4'
						],
						cite: { deck: 'bayes-nets', slide: 19 }
					},
					{
						cells: ['JohnCalls (J)', 'Alarm', '`P(J | A) = .90 (T), .05 (F)`', '2'],
						cite: { deck: 'bayes-nets', slide: 19 }
					},
					{
						cells: ['MaryCalls (M)', 'Alarm', '`P(M | A) = .70 (T), .01 (F)`', '2'],
						cite: { deck: 'bayes-nets', slide: 19 }
					},
					{
						cells: ['Network', '', '', '10 (full joint: `2⁵ − 1 = 31`)'],
						cite: { deck: 'bayes-nets', slide: 23 }
					}
				],
				note: 'Each entry is `P(node = true | parent values)`. The letters in parentheses are the parent values: (B, E) for Alarm, A for JohnCalls and MaryCalls.'
			},
			code: {
				label: 'A joint entry from the CPTs',
				text: 'P(X₁, …, Xₙ) = ∏ᵢ P(Xᵢ | Parents(Xᵢ))\n\nP(j, m, a, ¬b, ¬e) = P(¬b) P(¬e) P(a | ¬b, ¬e) P(j | a) P(m | a)\n                   = .999 × .998 × .001 × .90 × .70\n                   ≈ 0.000628',
				note: 'The slide stops at the factors. The numbers are the CPT entries, with `P(¬b) = 1 − .001` and `P(¬e) = 1 − .002`.'
			},
			extra: 'content',
			examples: [
				{
					slug: 'bayes-net',
					state: { preset: 'burglary' },
					label: 'The burglar alarm network: 10 numbers',
					note: 'the CPTs and the count against 31 for the full joint'
				},
				{
					slug: 'bayes-net',
					state: { preset: 'joint' },
					label: 'P(j, m, a, ¬b, ¬e)',
					note: 'one CPT entry per node, multiplied'
				},
				{
					slug: 'bayes-net',
					state: { preset: 'ordering-mjabe' },
					label: 'Ordering M, J, A, B, E: 13 numbers',
					note: 'the network built in a non-causal order'
				},
				{
					slug: 'bayes-net',
					state: { preset: 'ordering-mjeba' },
					label: 'Ordering M, J, E, B, A: 31 numbers',
					note: 'an order that needs as many numbers as the full joint'
				}
			],
			practice: { drills: ['parameter-counts'] },
			questions: [
				{
					question:
						'Suppose we have a Boolean variable Xᵢ with k Boolean parents. How many rows does its conditional probability table have?',
					answer:
						'2ᵏ rows, for all the combinations of parent values. Each row requires one number, `P(Xᵢ = true | parent values)`.',
					cite: { deck: 'bayes-nets', slide: 23 }
				},
				{
					question:
						'If each variable has no more than k parents, how many numbers does the complete network require?',
					answer: '`O(n · 2ᵏ)` numbers, against `O(2ⁿ)` for the full joint distribution.',
					cite: { deck: 'bayes-nets', slide: 23 }
				},
				{
					question: 'How many numbers for the burglary network?',
					answer:
						'10: `1 + 1 + 4 + 2 + 2` for Burglary, Earthquake, Alarm, JohnCalls, MaryCalls. The full joint distribution needs `2⁵ − 1 = 31`.',
					cite: { deck: 'bayes-nets', slide: 23 }
				},
				{
					question: 'Why does each row of a Boolean node’s CPT need only one number?',
					answer:
						'The two entries of a row sum to 1: `P(Xᵢ = false | parent values) = 1 − P(Xᵢ = true | parent values)`. For example, `P(¬a | ¬b, ¬e) = 1 − .001 = .999`.',
					cite: { deck: 'bayes-nets', slide: 23 }
				},
				{
					question:
						'Suppose we have a joint distribution of n random variables with domain sizes d. What is the size of the probability table?',
					answer:
						'dⁿ entries, `dⁿ − 1` of them independent, since the entries sum to 1. It is impossible to write out completely for all but the smallest distributions.',
					cite: { deck: 'probability', slide: 15 }
				},
				{
					question:
						'How many numbers do we need to represent the joint probability table P(Toothache, Cavity, Catch)? And P(Cavity), P(Catch | Cavity), P(Toothache | Cavity)?',
					answer:
						'The joint table: `2³ − 1 = 7` independent entries. The three distributions: `1 + 2 + 2 = 5` independent numbers.',
					cite: { deck: 'probability', slide: 29 }
				},
				{
					question: 'How many numbers does the network built with the ordering M, J, A, B, E need?',
					answer:
						'13: `1 + 2 + 4 + 2 + 4`. MaryCalls has no parents (1), JohnCalls has MaryCalls (2), Alarm has MaryCalls and JohnCalls (4), Burglary has Alarm (2), Earthquake has Alarm and Burglary (4).',
					cite: { deck: 'bayes-nets', slide: 33 }
				},
				{
					question:
						'Naïve Bayes for documents with K classes and a vocabulary w_{1}, …, w_{n}: what are the model parameters?',
					answer:
						'The priors P(class_{1}), …, P(class_{K}). For each class k, the likelihoods P(w_{1} | class_{k}), …, P(w_{n} | class_{k}). In all, `K + K · n` numbers.',
					cite: { deck: 'bayes-inference', slide: 29 }
				},
				{
					question:
						'Fill in the blank: the naïve Bayes document model with a Boolean class X and n Boolean word variables W₁, …, Wₙ needs ____ numbers.',
					answer: '`1 + 2n`: 1 for P(X) and 2 for each P(Wᵢ | X).',
					cite: { deck: 'bayes-nets', slide: 5 }
				}
			]
		},
		{
			id: 'bayes-networks',
			letter: 'e',
			title:
				'Bayesian networks including conditional independence relationships: which nodes influence which, and under what conditions (common cause, causal chain, common effect, etc.; burglar alarm example)',
			short: 'Bayesian networks',
			facts: [
				{
					text: '**Bayesian network**: depicts conditional independence relationships and compactly specifies the full joint distribution. Nodes are random variables. Arcs are interactions.',
					cite: { deck: 'bayes-nets', slide: [2, 3] }
				},
				{
					text: '**General rule**: each node is conditionally independent of its non-descendants given its parents.',
					cite: { deck: 'bayes-nets', slide: 16 }
				},
				{
					text: '**Causal chain, common cause**: X → Y → Z and X ← Y → Z. In both, X and Z are dependent but conditionally independent given Y.',
					cite: { deck: 'bayes-nets', slide: [21, 22] }
				},
				{
					text: '**Common effect**: X → Y ← Z. X and Z are independent but not conditionally independent given Y.',
					cite: { deck: 'bayes-nets', slide: 22 }
				},
				{
					text: '**Burglar alarm**: a burglar or an earthquake can set the alarm off. The alarm can cause John or Mary to call. Arcs: Burglary → Alarm ← Earthquake, Alarm → JohnCalls, Alarm → MaryCalls.',
					cite: { deck: 'bayes-nets', slide: [7, 8] }
				},
				{
					text: '**Joint distribution**: with the nodes in topological order, the chain rule gives `P(X₁, …, Xₙ) = ∏ᵢ P(Xᵢ | X₁, …, Xᵢ₋₁)`. By the general rule, this equals `∏ᵢ P(Xᵢ | Parents(Xᵢ))`.',
					cite: { deck: 'bayes-nets', slide: [17, 20] }
				}
			],
			details: [
				{
					text: '**Children and ancestors**: children are conditionally independent of ancestors given parents, a special case of the general rule. John and Mary are conditionally independent of Burglary and Earthquake given Alarm.',
					cite: { deck: 'bayes-nets', slide: [13, 16] }
				},
				{
					text: '**Siblings**: siblings are conditionally independent of each other given parents. John and Mary are conditionally independent of each other given Alarm.',
					cite: { deck: 'bayes-nets', slide: [13, 16] }
				},
				{
					text: '**Parents given children**: parents are not conditionally independent given children. Burglary and Earthquake are not conditionally independent of each other given Alarm.',
					cite: { deck: 'bayes-nets', slide: [13, 16] }
				},
				{
					text: '**Node and children**: nodes are not conditionally independent of children given parents. Alarm is not conditionally independent of John and Mary given Burglary and Earthquake.',
					cite: { deck: 'bayes-nets', slide: [13, 16] }
				},
				{
					text: '**Alarm story**: “I have a burglar alarm that is sometimes set off by minor earthquakes. My two neighbors, John and Mary, promised to call me at work if they hear the alarm.”',
					cite: { deck: 'bayes-nets', slide: [7, 8] }
				},
				{
					text: '**Joint entry**: `P(j, m, a, ¬b, ¬e) = P(¬b) P(¬e) P(a | ¬b, ¬e) P(j | a) P(m | a)`.',
					cite: { deck: 'bayes-nets', slide: [17, 20] }
				},
				{
					text: '**Noncausal directions**: deciding conditional independence is hard in noncausal directions, as with the ordering M, J, A, B, E.',
					cite: { deck: 'bayes-nets', slide: [24, 33] }
				},
				{
					text: '**Ordering M, J, A, B, E**: the network is less compact than the causal one. Arcs: MaryCalls → JohnCalls, MaryCalls → Alarm, JohnCalls → Alarm, Alarm → Burglary, Alarm → Earthquake, Burglary → Earthquake.',
					cite: { deck: 'bayes-nets', slide: [24, 33] }
				}
			],
			terms: [
				{
					term: 'Graphical models',
					meaning: 'The more common name for Bayesian networks.',
					cite: { deck: 'bayes-nets', slide: 2 }
				},
				{
					term: 'Arc',
					meaning:
						'An arrow from one variable to another: direct influence. The arcs must form a directed, acyclic graph.',
					cite: { deck: 'bayes-nets', slide: 3 }
				},
				{
					term: 'Parents, children',
					meaning:
						'The parents of X are the nodes with an arc into X. Its children are the nodes X has an arc into. Each node has the table P(X | Parents(X)).'
				},
				{
					term: 'Siblings',
					meaning: 'Nodes with a common parent, such as JohnCalls and MaryCalls (parent Alarm).',
					cite: { deck: 'bayes-nets', slide: 14 }
				},
				{
					term: 'Non-descendants',
					meaning:
						'The nodes other than X that cannot be reached from X by following arcs forward. They include X’s parents and other ancestors.'
				},
				{
					term: 'Topological order',
					meaning: 'An ordering of the nodes with parents before children.',
					cite: { deck: 'bayes-nets', slide: 17 }
				}
			],
			table: {
				caption: 'Three-node patterns',
				columns: [
					'Pattern',
					'Structure and slide example',
					'In the burglar alarm network',
					'X, Z independent?',
					'Given Y?'
				],
				rows: [
					{
						cells: [
							'Causal chain',
							'X → Y → Z: Low pressure → Rain → Traffic',
							'Burglary → Alarm → JohnCalls',
							'No',
							'Yes'
						],
						cite: { deck: 'bayes-nets', slide: 21 }
					},
					{
						cells: [
							'Common cause',
							'X ← Y → Z: Newsgroup busy ← Project due → Lab full',
							'JohnCalls ← Alarm → MaryCalls',
							'No',
							'Yes'
						],
						cite: { deck: 'bayes-nets', slide: 22 }
					},
					{
						cells: [
							'Common effect',
							'X → Y ← Z: Raining → Traffic ← Ballgame',
							'Burglary → Alarm ← Earthquake',
							'Yes',
							'No'
						],
						cite: { deck: 'bayes-nets', slide: 22 }
					}
				],
				note: 'The causal-chain slide poses its two questions without answers. The answers here are the standard ones.'
			},
			code: {
				kind: 'steps',
				label: 'Constructing Bayesian networks',
				text: '1. Choose an ordering of variables X₁, … , Xₙ\n2. For i = 1 to n\n     – add Xᵢ to the network\n     – select parents from X₁, … , Xᵢ₋₁ such that\n       P(Xᵢ | Parents(Xᵢ)) = P(Xᵢ | X₁, … , Xᵢ₋₁)'
			},
			extra: 'content',
			examples: [
				{
					slug: 'bayes-net',
					state: { preset: 'slide-9' },
					label: 'Alarm went off: does Burglary change P(John)?',
					note: 'the burglar alarm questions of slides 9–16, with active and blocked paths'
				},
				{
					slug: 'bayes-net',
					state: { preset: 'chain-given' },
					label: 'Causal chain given the middle node',
					note: 'observing Y blocks the path from X to Z'
				},
				{
					slug: 'bayes-net',
					state: { preset: 'common-cause-given' },
					label: 'Common cause given Y',
					note: 'observing the cause blocks the path'
				},
				{
					slug: 'bayes-net',
					state: { preset: 'common-effect-given' },
					label: 'Common effect given Y',
					note: 'observing the effect opens the path between its causes'
				},
				{
					slug: 'bayes-net',
					state: { preset: 'john-and-mary' },
					label: 'John and Mary call: burglary?',
					note: 'P(B | j, m) by enumeration'
				},
				{
					slug: 'bayes-net',
					state: { preset: 'car' },
					label: 'Car diagnosis',
					note: 'the larger network of slide 34'
				}
			],
			practice: { drills: ['network-independence'] },
			questions: [
				{
					question:
						'Burglar alarm: what are the random variables? What are the direct influence relationships?',
					answer:
						'Burglary, Earthquake, Alarm, John, Mary. A burglar can set the alarm off, and so can an earthquake. The alarm can cause Mary to call, and John to call.',
					cite: { deck: 'bayes-nets', slide: 7 }
				},
				{
					question:
						'Suppose the alarm went off. Does knowing whether there was a burglary change the probability of John calling?',
					answer: 'No: `P(John | Alarm, Burglary) = P(John | Alarm)`.',
					cite: { deck: 'bayes-nets', slide: 9 }
				},
				{
					question:
						'Suppose the alarm went off. Does knowing whether John called change the probability of Mary calling?',
					answer: 'No: `P(Mary | Alarm, John) = P(Mary | Alarm)`.',
					cite: { deck: 'bayes-nets', slide: 10 }
				},
				{
					question:
						'Suppose the alarm went off. Does knowing whether there was an earthquake change the probability of burglary?',
					answer:
						'Yes: `P(Burglary | Alarm, Earthquake) ≠ P(Burglary | Alarm)`. The earthquake accounts for the alarm. With the slide CPTs, `P(b | a) ≈ 0.374` but `P(b | a, e) ≈ 0.003`.',
					cite: { deck: 'bayes-nets', slide: 11 }
				},
				{
					question:
						'Suppose there was a burglary. Does knowing whether John called change the probability that the alarm went off?',
					answer:
						'Yes: `P(Alarm | Burglary, John) ≠ P(Alarm | Burglary)`. JohnCalls is a child of Alarm, and a node is not conditionally independent of its children given its parents. With the slide CPTs, `P(a | b) ≈ 0.940` and `P(a | b, j) ≈ 0.996`.',
					cite: { deck: 'bayes-nets', slide: 12 }
				},
				{
					question:
						'Causal chain X → Y → Z (Low pressure → Rain → Traffic): are X and Z independent? Is Z independent of X given Y?',
					answer:
						'Independent: no. Low pressure makes rain more likely, and rain makes traffic more likely. Given Y: yes. Z’s only parent is Y and X is a non-descendant of Z, so once Rain is known, Low pressure tells nothing more about Traffic.',
					cite: { deck: 'bayes-nets', slide: 21 }
				},
				{
					question:
						'Common cause (Project due → Newsgroup busy, Lab full) and common effect (Raining → Traffic ← Ballgame): are X and Z independent? Are they conditionally independent given Y?',
					answer:
						'Common cause: not independent, but conditionally independent given Y. Common effect: independent, but not conditionally independent given Y.',
					cite: { deck: 'bayes-nets', slide: 22 }
				},
				{
					question: 'Is P(Raining | Traffic) the same as P(Raining | Traffic, Ballgame)?',
					answer:
						'No. Raining and Ballgame are parents of a common effect, so they are dependent once Traffic is observed. When either cause alone can produce the traffic, a ballgame accounts for the traffic and lowers the probability of rain.',
					cite: { deck: 'bayes-nets', slide: 22 }
				},
				{
					question:
						'Suppose there is a burglary and no earthquake. What is the probability of John calling?',
					answer:
						'0.849: `P(j | b, ¬e) = P(a | b, ¬e) P(j | a) + P(¬a | b, ¬e) P(j | ¬a) = .94 × .90 + .06 × .05 = 0.846 + 0.003`. The question is posed on slide 6 and left open. The numbers are the slide-19 CPTs.',
					cite: { deck: 'bayes-nets', slide: 19 }
				},
				{
					question:
						'True or false: each node is conditionally independent of its descendants given its parents.',
					answer:
						'False. Each node is conditionally independent of its non-descendants given its parents. Nodes are not conditionally independent of their children given their parents.',
					cite: { deck: 'bayes-nets', slide: 16 }
				},
				{
					question:
						'True or false: Burglary and Earthquake are independent when nothing is observed, but not once the alarm is known to have gone off.',
					answer:
						'True. Neither has parents and neither descends from the other, so they are independent. Given Alarm, their common effect, they are not conditionally independent.',
					cite: { deck: 'bayes-nets', slide: [15, 16] }
				},
				{
					question:
						'True or false: if only JohnCalls is observed, Burglary and Earthquake stay independent.',
					answer:
						'False. JohnCalls is evidence about Alarm, their common effect, so it also makes them dependent. With the slide CPTs, `P(b | j) ≈ 0.0163` but `P(b | j, e) ≈ 0.0029`.',
					cite: { deck: 'bayes-nets', slide: 22 }
				}
			]
		}
	]
};
