/** Final review sheet, part 4: Decision trees. The text format is described in ../sheet.ts. */
import type { FinalSection } from '../sheet-types';

export const section: FinalSection = {
	id: 'trees',
	number: 4,
	title: 'Decision trees',
	items: [
		{
			id: 'trees-structure',
			letter: 'a',
			title:
				'Structure of a tree (root, internal, leaf nodes); classifying a new example; reading rules from a tree',
			short: 'Tree structure and rules',
			facts: [
				{
					text: '**Root node**: no incoming edges and zero or more outgoing edges.',
					cite: { deck: 'decision-trees', slide: 14 }
				},
				{
					text: '**Internal nodes**: exactly one incoming edge and two or more outgoing edges.',
					cite: { deck: 'decision-trees', slide: 14 }
				},
				{
					text: '**Leaf (terminal) nodes**: exactly one incoming edge and no outgoing edges. Each is assigned a class label.',
					cite: { deck: 'decision-trees', slide: 14 }
				},
				{
					text: '**Classifying a record**: start from the root, apply the node’s attribute test, follow the matching edge, and repeat until a leaf. The leaf’s class is the prediction.',
					cite: { deck: 'decision-trees', slide: [8, 13] }
				},
				{
					text: '**Rules from a tree**: each root-to-leaf path is one rule, so a tree gives one rule per leaf. The tests on the path, joined by And, imply the leaf’s class.',
					cite: { deck: 'decision-trees', slide: 59 }
				}
			],
			details: [
				{
					text: '**Attribute test conditions**: contained in the non-terminal nodes. They separate records with different characteristics.',
					cite: { deck: 'decision-trees', slide: 14 }
				},
				{
					text: '**Loan Model #1**: Home Owner is the root node, Marital Status and Annual Income are internal nodes, and the YES/NO boxes are leaf (terminal) nodes.',
					cite: { deck: 'decision-trees', slide: [5, 6] }
				},
				{
					text: '**Loan Model #2**: Marital Status is at the root. Both models are consistent with the 10 training records, so more than one tree can fit the same data.',
					cite: { deck: 'decision-trees', slide: [5, 6] }
				},
				{
					text: '**Model #1 test record**: Home Owner = No, Marital Status = Married, Annual Income = 80K. Path: Home Owner → No → Marital Status → Married → leaf NO. Predict that this person will not default.',
					cite: { deck: 'decision-trees', slide: [8, 13] }
				},
				{
					text: '**Classification cost**: O(d), where d is the depth of the tree. There is one test per level.',
					cite: { deck: 'decision-trees', slide: 97 }
				}
			],
			terms: [
				{
					term: 'Root node',
					meaning:
						'The node with no incoming edges and zero or more outgoing edges; classification starts here.',
					cite: { deck: 'decision-trees', slide: 14 }
				},
				{
					term: 'Internal node',
					meaning:
						'A node with exactly one incoming edge and two or more outgoing edges; it holds an attribute test condition.',
					cite: { deck: 'decision-trees', slide: 14 }
				},
				{
					term: 'Leaf (terminal) node',
					meaning:
						'A node with exactly one incoming edge and no outgoing edges; it is assigned a class label.',
					cite: { deck: 'decision-trees', slide: 14 }
				},
				{
					term: 'Splitting attributes',
					meaning:
						'The attributes tested at the root and internal nodes (Home Owner, Marital Status and Annual Income in Model #1).',
					cite: { deck: 'decision-trees', slide: 5 }
				},
				{
					term: 'Consistent (with the training dataset)',
					meaning: 'The tree classifies every training record correctly.',
					cite: { deck: 'decision-trees', slide: 5 }
				}
			],
			code: {
				label: 'The 4-legged / Gives Birth tree and its rules',
				text: '4-legged?\n├─ Yes → Gives Birth?\n│        ├─ Yes → Yes (2 Yes, 0 No)\n│        └─ No  → No (0 Yes, 2 No)\n└─ No  → No (0 Yes, 6 No)\n\nIf 4-legged And GivesBirth Then Yes\nIf 4-legged And Not GivesBirth Then No\nIf Not 4-legged Then No',
				note: 'The tree of slides 58–59 and the rules read off it on slide 59.'
			},
			extra: 'content',
			examples: [
				{
					slug: 'decision-tree',
					state: { preset: 'model-1' },
					label: 'Model #1 and the slide 8 record',
					note: 'the path from the root to a leaf, test by test'
				},
				{
					slug: 'decision-tree',
					state: { preset: 'mammal-rules' },
					label: 'Mammal tree and its rules',
					note: 'one rule per leaf'
				},
				{
					slug: 'decision-tree',
					state: { preset: 'restaurant-tree' },
					label: 'Restaurant tree and example X4',
					note: 'the restaurant tree applied to an example'
				}
			],
			questions: [
				{
					question:
						'Classify the test record Home Owner = No, Marital Status = Married, Annual Income = 80K with Model #1.',
					answer:
						'NO: predict that this person will not default. Home Owner = No leads to Marital Status, and Married leads to the leaf NO. The Annual Income test is never reached.',
					cite: { deck: 'decision-trees', slide: [8, 13] }
				},
				{
					question:
						'True or false: an internal node has exactly one incoming edge and two or more outgoing edges.',
					answer:
						'True. The root has no incoming edge; a leaf has one incoming edge and no outgoing edges.',
					cite: { deck: 'decision-trees', slide: 14 }
				},
				{
					question: 'Fill in the blank: each ____ node is assigned a class label.',
					answer: 'Leaf (terminal).',
					cite: { deck: 'decision-trees', slide: 14 }
				},
				{
					question:
						'Restaurant tree: Patrons = Full, WaitEstimate = 10–30, Hungry = Yes, Alternate = Yes, Raining = No. Wait or not?',
					answer:
						'F (do not wait): Patrons? Full → WaitEstimate? 10–30 → Hungry? Yes → Alternate? Yes → Raining? No → F.',
					cite: { deck: 'ml-intro', slide: 15 }
				},
				{
					question: 'Write the rule for the T leaf under Raining? in the restaurant tree.',
					answer:
						'If Patrons = Full And WaitEstimate = 10–30 And Hungry And Alternate And Raining Then T.',
					cite: { deck: 'ml-intro', slide: 15 }
				},
				{
					question: 'How many rules does a decision tree give?',
					answer:
						'One per leaf (one per root-to-leaf path). The 4-legged / Gives Birth tree has three leaves and three rules.',
					cite: { deck: 'decision-trees', slide: [58, 59] }
				}
			]
		},
		{
			id: 'trees-id3',
			letter: 'b',
			title: 'ID3 (the greedy tree-building algorithm) and its special cases',
			short: 'ID3',
			facts: [
				{
					text: '**ID3**: choose the attribute with the highest information gain, make one branch per value seen in the examples, and recurse on each branch with that attribute removed.',
					cite: { deck: 'decision-trees', slide: 44 }
				},
				{
					text: '**Greedy**: a split, once chosen, is never revisited.',
					cite: { deck: 'decision-trees', slide: 45 }
				},
				{
					text: '**Stopping cases**: a node whose examples are all in one class becomes a leaf with that class. With no attributes left, or a best gain of 0, it becomes a leaf with the majority class.',
					cite: { deck: 'decision-trees', slide: 44 }
				},
				{
					text: '**Value with no examples**: it gets no branch. A test record with that value gets the majority class at that node.',
					cite: { deck: 'decision-trees', slide: [44, 45] }
				},
				{
					text: '**Ties**: pick one rule, for example the first attribute listed, and use it every time.',
					cite: { deck: 'decision-trees', slide: 45 }
				}
			],
			details: [
				{
					text: '**Attributes in ID3**: each is used at most once on any path. ID3 handles categorical attributes only. Continuous attributes must be split at a threshold (C4.5) or binned first.',
					cite: { deck: 'decision-trees', slide: 45 }
				},
				{
					text: '**Play Tennis root**: 9 Yes, 5 No, entropy 0.940. The root gains are Outlook 0.247, Humidity 0.152, Wind 0.048, Temperature 0.029, so Outlook is the root.',
					cite: { deck: 'decision-trees', slide: [46, 48] }
				},
				{
					text: '**Play Tennis branches**: Overcast is all Yes, a leaf. Under Sunny, Humidity has the highest gain (0.971). Under Rain it is Wind (0.971). Gain is recomputed from scratch at each node, and every leaf ends pure.',
					cite: { deck: 'decision-trees', slide: [46, 48] }
				},
				{
					text: '**Tree-building algorithms**: Hunt’s algorithm, CART, ID3, C4.5, … usually employ a greedy strategy. Exponentially many trees can be built from a set of attributes, so trying them all to find the optimal tree is infeasible.',
					cite: { deck: 'decision-trees', slide: 15 }
				},
				{
					text: '**Hunt’s algorithm**: the general recursive procedure on D_{t}, the training records that reach node t. All in one class: t is a leaf with that class (y_{t}). More than one class: split with an attribute test and recurse on each subset.',
					cite: { deck: 'decision-trees', slide: 16 }
				},
				{
					text: '**Growing a tree**: Hunt’s algorithm begins with a single node labelled with the majority class. The tree is refined while a node holds records from both classes.',
					cite: { deck: 'decision-trees', slide: 17 }
				},
				{
					text: '**scikit-learn trees**: `DecisionTreeClassifier` is CART-style. Every split is binary, such as `x ≤ v` on a numeric feature. Gini impurity is the default, and `criterion="entropy"` is also available.',
					cite: { deck: 'decision-trees', slide: 60 }
				},
				{
					text: '**scikit-learn and ID3**: both grow greedily, choosing the split that most reduces impurity. In scikit-learn, categorical features must be encoded as numbers first.',
					cite: { deck: 'decision-trees', slide: 60 }
				}
			],
			terms: [
				{
					term: 'Decision tree induction',
					meaning: 'Building a decision tree from training data.',
					cite: { deck: 'decision-trees', slide: 15 }
				},
				{
					term: 'Greedy strategy',
					meaning:
						'Always split the records on the immediate best attribute test, judged by the “goodness” of each test.',
					cite: { deck: 'decision-trees', slide: 20 }
				},
				{
					term: 'ID3',
					meaning:
						'Builds a tree from categorical attributes with one branch per value, choosing splits by entropy and information gain.',
					cite: { deck: 'decision-trees', slide: 60 }
				},
				{
					term: 'C4.5',
					meaning: 'Uses gain ratio to choose splits; splits continuous attributes at a threshold.',
					cite: { deck: 'decision-trees', slide: [43, 45] }
				},
				{
					term: 'CART',
					meaning:
						'Creates only binary splits; scikit-learn’s `DecisionTreeClassifier` is CART-style, with Gini impurity by default.',
					cite: { deck: 'decision-trees', slide: 60 }
				},
				{
					term: 'D_{t}',
					meaning: 'The set of training records that reach node t (Hunt’s algorithm).',
					cite: { deck: 'decision-trees', slide: 16 }
				}
			],
			table: {
				caption: 'Special cases: ID3 and Hunt’s algorithm',
				columns: ['Case', 'ID3', 'Hunt’s algorithm'],
				rows: [
					{
						cells: [
							'All records in one class',
							'Leaf with that class',
							'Leaf with that class (y_{t})'
						]
					},
					{
						cells: [
							'No split possible',
							'No attributes left: leaf with the majority class',
							'Identical attributes, different class labels: leaf with the majority class of D_{t}'
						]
					},
					{
						cells: [
							'Best gain is 0',
							'Leaf with the majority class',
							'Not a stopping case: keep splitting until no split is possible'
						]
					},
					{
						cells: [
							'Attribute value with no records',
							'No branch; a test record with that value gets the majority class at the node',
							'Empty child: leaf with the majority class of its parent'
						]
					},
					{
						cells: [
							'Tied gains',
							'One fixed rule used every time, for example the first attribute listed',
							'Not specified'
						],
						cite: { deck: 'decision-trees', slide: 45 }
					}
				]
			},
			code: {
				label: 'ID3',
				kind: 'pseudocode',
				text: 'ID3(examples, attributes) builds a tree recursively\nexamples   = the records at this node;\nattributes = the attributes not yet used on this path\n  – All examples in one class: return a leaf with that class\n  – No attributes left: return a leaf with the majority class\n  – Otherwise choose the attribute with the highest information gain\n  – If even the best gain is 0, return a leaf with the majority class\n  – Make one branch for each value of that attribute seen in the examples\n      • Values with no examples get no branch\n  – Recurse on each branch, with that attribute removed',
				note: 'Pseudocode from slide 44.'
			},
			extra: 'content',
			examples: [
				{
					slug: 'decision-tree',
					state: { preset: 'tennis-id3' },
					label: 'Play Tennis: ID3',
					note: 'the gain of every attribute at every node, step by step'
				},
				{
					slug: 'decision-tree',
					state: { preset: 'loan-hunt' },
					label: 'Hunt’s algorithm: growing a tree',
					note: 'the loan data split node by node'
				},
				{
					slug: 'decision-tree',
					state: { preset: 'restaurant-id3' },
					label: 'Restaurant: ties and an empty branch',
					note: 'ID3’s special cases'
				},
				{
					slug: 'decision-tree',
					state: { preset: 'loan-identical' },
					label: 'Identical records, different classes',
					note: 'no attribute separates the records: a majority leaf'
				}
			],
			practice: { drills: ['trees-id3'] },
			questions: [
				{
					question: 'Exponentially many decision trees can be built. How is one constructed?',
					answer:
						'Greedily: split the records on the immediate best attribute test (for ID3, the highest information gain). Trying every possible tree is computationally infeasible.',
					cite: { deck: 'decision-trees', slide: [15, 20] }
				},
				{
					question:
						'Hunt’s algorithm works if every combination of attribute values is present. Realistic or unrealistic?',
					answer:
						'Unrealistic: at least 2^{n} records are needed for n binary attributes. Example: no record for {HomeOwner=Yes, Marital=Single, Income=60K}.',
					cite: { deck: 'decision-trees', slide: 18 }
				},
				{
					question:
						'Hunt’s algorithm also needs each combination of attribute values to have a unique class label. Realistic or unrealistic?',
					answer:
						'Unrealistic. Two individuals can both have {HomeOwner=Yes, Marital=Single, Income=125K} while one defaulted and the other did not. Such a node becomes a leaf with the majority class.',
					cite: { deck: 'decision-trees', slide: [18, 19] }
				},
				{
					question: 'What does ID3 return when even the best information gain at a node is 0?',
					answer: 'A leaf with the majority class of the examples at that node.',
					cite: { deck: 'decision-trees', slide: 44 }
				},
				{
					question: 'True or false: ID3 can test the same attribute twice on one path.',
					answer:
						'False. Each attribute is used at most once on any path; it is removed before the recursion.',
					cite: { deck: 'decision-trees', slide: [44, 45] }
				},
				{
					question:
						'True or false: ID3 revisits an earlier split when a later node finds a better attribute.',
					answer: 'False. ID3 is greedy: a split, once chosen, is never revisited.',
					cite: { deck: 'decision-trees', slide: 45 }
				},
				{
					question:
						'A test record has a value for which ID3 built no branch at some node. What does the tree predict?',
					answer:
						'The majority class at that node. Values with no training examples get no branch.',
					cite: { deck: 'decision-trees', slide: [44, 45] }
				},
				{
					question:
						'Play Tennis: why is the Overcast branch a leaf while Sunny and Rain are split again?',
					answer:
						'All four Overcast days are Yes (pure), so that branch is a leaf with Yes. Sunny and Rain are still mixed, so ID3 recomputes the gains on those examples: Humidity under Sunny, Wind under Rain (both 0.971).',
					cite: { deck: 'decision-trees', slide: [47, 48] }
				},
				{
					question: 'Is the next day a good day to play?',
					answer:
						'Classify the day with the finished tree: Overcast → Yes; Sunny → Humidity (High → No, Normal → Yes); Rain → Wind (Weak → Yes, Strong → No).',
					cite: { deck: 'decision-trees', slide: [46, 48] }
				},
				{
					question:
						'Mammal data, under 4-legged = Yes: Gives Birth and Body Temperature both have Gini gain .5 (`Gini_{GivesBirth} = .5 − 0 = .5`; `Gini_{BodyTemperature} = .5 − 0 = .5`). Which is chosen?',
					answer:
						'Gives Birth on the slides, though either one fits the training data perfectly. A tie is broken by one fixed rule used every time.',
					cite: { deck: 'decision-trees', slide: [55, 58] }
				}
			]
		},
		{
			id: 'trees-splits',
			letter: 'c',
			title: 'Choosing split attributes: entropy and information gain',
			short: 'Entropy and information gain',
			facts: [
				{
					text: '**Entropy**: scores how mixed (impure) a node is. Lower means purer. `Entropy(n) = −Σ_{i} p_{i} log_{2} p_{i}`, where p_{i} is the fraction of records of class i at the node.',
					cite: { deck: 'decision-trees', slide: 34 }
				},
				{
					text: '**Two-class entropy**: a pure node has entropy 0. An even node has entropy 1, the two-class maximum.',
					cite: { deck: 'decision-trees', slide: [35, 36] }
				},
				{
					text: '**Entropy above 1**: possible with more than two classes.',
					cite: { deck: 'decision-trees', slide: 29 }
				},
				{
					text: '**Information gain**: the reduction in entropy from a split. `InformationGain = Entropy(S) − Σ_{i} (|S_{i}|/|S|) E(S_{i})`.',
					cite: { deck: 'decision-trees', slide: 31 }
				},
				{
					text: '**Choosing the split**: try every feature and pick the split with the highest gain.',
					cite: { deck: 'decision-trees', slide: 31 }
				}
			],
			details: [
				{
					text: '**Entropy sum**: runs over the c classes, with `0 log 0 = 0`.',
					cite: { deck: 'decision-trees', slide: 34 }
				},
				{
					text: '**Nodes N1, N2, N3**: N1 has 0 and 6 records, so it is pure: entropy 0. N2 has 1 and 5: entropy 0.650. N3 has 3 and 3, so it is even (`p = 0.5`): entropy 1.',
					cite: { deck: 'decision-trees', slide: [35, 36] }
				},
				{
					text: '**Card examples**: four equally likely suits give entropy 2. For 52 equally likely cards the slide prints 5.65, because it rounds 1/52 to 0.019. The exact value is `log_{2} 52 = 5.70`.',
					cite: { deck: 'decision-trees', slide: 29 }
				},
				{
					text: '**Gain in general**: compares the parent’s impurity with the weighted impurity of the children. `Δ(gain) = I(parent) − Σ_{j} (N(v_{j})/N) I(v_{j})`. A larger gain is a better split.',
					cite: { deck: 'decision-trees', slide: 38 }
				},
				{
					text: '**Impurity measures**: entropy, the Gini index `1 − Σ p_{i}^{2}`, and misclassification error `1 − max p_{i}`. The gain is named “information gain” when entropy is the impurity measure.',
					cite: { deck: 'decision-trees', slide: [34, 38] }
				},
				{
					text: '**Spam data**: 3 spam and 3 ham, so `Entropy_{START} = 1`. Suspicious Words is the best split (`IG_{SW} = 1`). Splitting on Contains Images reduced nothing: `IG_{CI} = 0`.',
					cite: { deck: 'decision-trees', slide: [32, 33] }
				},
				{
					text: '**Many-valued attributes**: entropy and Gini favor attributes with many distinct values. Student ID gives perfectly pure children and the greatest gain, but should be removed as a predictor.',
					cite: { deck: 'decision-trees', slide: [42, 43] }
				},
				{
					text: '**Gain ratio and binary splits**: two ways to reduce the bias toward many-valued attributes. Gain ratio (C4.5) divides the gain by Split_{Info}, which grows with the number of partitions. CART allows only binary splits.',
					cite: { deck: 'decision-trees', slide: [42, 43] }
				}
			],
			terms: [
				{
					term: 'Entropy',
					meaning:
						'`−Σ p_{i} log_{2} p_{i}`: how mixed (impure) a node is. It is 0 for a pure node, 1 for an even two-class node, and at most log_{2} c for c classes.',
					cite: { deck: 'decision-trees', slide: [34, 36] }
				},
				{
					term: 'Information gain',
					meaning:
						'Entropy of the parent minus the weighted entropy of the children; larger means a better split.',
					cite: { deck: 'decision-trees', slide: 31 }
				},
				{
					term: 'Weighting term',
					meaning: '`|S_{i}|/|S|`, the fraction of the parent’s records that go to child i.',
					cite: { deck: 'decision-trees', slide: 31 }
				},
				{
					term: 'Gini index',
					meaning: '`1 − Σ p_{i}^{2}`: 0 for a pure node, at most 0.5 for two classes.',
					cite: { deck: 'decision-trees', slide: [34, 36] }
				},
				{
					term: 'Misclassification error',
					meaning: '`1 − max p_{i}`: 0 for a pure node, at most 0.5 for two classes.',
					cite: { deck: 'decision-trees', slide: [34, 36] }
				},
				{
					term: 'Gain ratio',
					meaning:
						'`Δ_{info} / Split_{Info}`, with `Split_{Info} = −Σ P(v_{i}) log_{2} P(v_{i})` over the k partitions. It reduces the bias toward many-valued attributes. Used by C4.5.',
					cite: { deck: 'decision-trees', slide: 43 }
				}
			],
			table: {
				caption: 'Play Tennis: root split candidates (parent entropy 0.940)',
				columns: ['Attribute', 'Values (Yes/No)', 'Weighted child entropy', 'Gain'],
				rows: [
					{
						cells: ['Outlook', 'Sunny 2/3, Overcast 4/0, Rain 3/2', '0.694', '0.247'],
						cite: { deck: 'decision-trees', slide: [46, 47] }
					},
					{
						cells: ['Humidity', 'High 3/4, Normal 6/1', '0.788', '0.152'],
						cite: { deck: 'decision-trees', slide: [46, 47] }
					},
					{
						cells: ['Wind', 'Weak 6/2, Strong 3/3', '0.892', '0.048'],
						cite: { deck: 'decision-trees', slide: [46, 47] }
					},
					{
						cells: ['Temperature', 'Hot 2/2, Mild 4/2, Cool 3/1', '0.911', '0.029'],
						cite: { deck: 'decision-trees', slide: [46, 47] }
					}
				],
				note: 'The gains are from slide 47. The Yes/No counts are counted from the slide 46 table, and the weighted child entropy is computed from them, rounded to 3 places. The slides print neither column.'
			},
			code: {
				label: 'Information gain on the spam data',
				text: 'Entropy_{START} = −Σ_{i=1}^{c} p_{i} log_{2} p_{i} = −(3/6 log_{2} 3/6 + 3/6 log_{2} 3/6) = 1\nInformationGain = Entropy(S) − Σ_{i} (|S_{i}|/|S|) E(S_{i})\nIG_{CI} = 1 − ( 2/6 × ( −(1/2 log_{2} 1/2 + 1/2 log_{2} 1/2) )\n           + 4/6 × ( −(2/4 log_{2} 2/4 + 2/4 log_{2} 2/4) ) ) = 0\n\nIG_{SW} = 1 − 0 = 1\nIG_{US} = 1 − .9183 = .0817\nIG_{CI} = 1 − 1 = 0        “Suspicious Words” is the best split.',
				note: 'Slide 32 gives the start entropy, the gain formula and IG_{CI}; slide 33 compares the three gains.'
			},
			extra: 'content',
			examples: [
				{
					slug: 'decision-tree',
					state: { preset: 'spam-gain' },
					label: 'Spam: information gain of each feature',
					note: 'the candidate splits compared by gain'
				},
				{
					slug: 'decision-tree',
					state: { preset: 'n3' },
					label: 'Node impurity',
					note: 'entropy, Gini and misclassification error of a node, and the curves over p'
				},
				{
					slug: 'decision-tree',
					state: { preset: 'loan-income' },
					label: 'Splitting Annual Income',
					note: 'thresholds at the midpoints and the weighted Gini of each'
				},
				{
					slug: 'decision-tree',
					state: { preset: 'car-gain-ratio' },
					label: 'Gain ratio against many values',
					note: 'information gain and gain ratio side by side'
				}
			],
			questions: [
				{
					question: 'How does entropy help determine the best split?',
					answer:
						'It measures the impurity of the class (Defaulted Borrower) at a node. The impurity before a split is compared with the weighted impurity after it. The split with the largest reduction (gain) is best.',
					cite: { deck: 'decision-trees', slide: [30, 31] }
				},
				{
					question:
						'How “impure” is the node Class0: 0, Class1: 6 that a proposed split would create?',
					answer: 'Not at all: Gini 0, entropy 0, misclassification error 0 (node N1).',
					cite: { deck: 'decision-trees', slide: 35 }
				},
				{
					question: 'What does an information gain of 0 mean?',
					answer:
						'The split did not reduce entropy: each child is as mixed as the parent. Splitting the spam data on Contains Images gives children with 1 of 2 and 2 of 4 spam, the parent’s 50/50 mix.',
					cite: { deck: 'decision-trees', slide: 32 }
				},
				{
					question: 'Play Tennis has 9 Yes and 5 No. What is the entropy of the whole set?',
					answer: '0.940, from `−(9/14) log_{2}(9/14) − (5/14) log_{2}(5/14)`.',
					cite: { deck: 'decision-trees', slide: 46 }
				},
				{
					question:
						'Fill in the blank: information gain = entropy of the parent − the ____ entropy of the children.',
					answer:
						'Weighted (average): each child’s entropy times `|S_{i}|/|S|`, the fraction of the records it receives.',
					cite: { deck: 'decision-trees', slide: 31 }
				},
				{
					question: 'True or false: entropy is always between 0 and 1.',
					answer:
						'False. For two classes it is at most 1. With c classes the maximum is log_{2} c: 2 for the 4 suits, and 5.70 for 52 cards (the slide prints 5.65, from rounding 1/52 to 0.019).',
					cite: { deck: 'decision-trees', slide: 29 }
				},
				{
					question:
						'True or false: entropy, Gini and misclassification error always choose the same split attribute.',
					answer:
						'False. The measures are consistent with one another, but the attribute chosen as the test condition may vary with the impurity measure.',
					cite: { deck: 'decision-trees', slide: 37 }
				},
				{
					question:
						'Why does an ID attribute such as Student ID get the highest gain, and what fixes it?',
					answer:
						'Each value holds a single record, so every child is pure and the gain is the greatest possible. Yet the split says nothing about new records. Fixes: remove it as a predictor, use gain ratio (C4.5), or allow only binary splits (CART).',
					cite: { deck: 'decision-trees', slide: [42, 43] }
				},
				{
					question: 'Which thresholds need checking for a binary split on Annual Income?',
					answer:
						'80 and 97: after sorting, only the midpoints between adjacent records with different class labels. The best weighted Gini, 0.300, is at 97.',
					cite: { deck: 'decision-trees', slide: 41 }
				}
			]
		},
		{
			id: 'trees-overfitting',
			letter: 'd',
			title: 'Overfitting in trees; pre-pruning and post-pruning; Occam’s Razor',
			short: 'Overfitting and pruning',
			facts: [
				{
					text: '**Overfitting**: the model “memorizes” the training set. Its error rate is very low on training data yet high on test data, so it does not generalize.',
					cite: { deck: 'decision-trees', slide: [66, 72] }
				},
				{
					text: '**Tree size**: as the number of nodes grows, training error keeps falling while test error first falls, then rises.',
					cite: { deck: 'decision-trees', slide: 73 }
				},
				{
					text: '**Pruning**: removes subtrees likely due to noise and sample variance. The pruned tree is not consistent with the training set, but it generalizes better to new data.',
					cite: { deck: 'decision-trees', slide: [80, 81] }
				},
				{
					text: '**Pre-pruning (early stopping)**: stops growing when a partition has fewer instances than a threshold, the information gain is not sufficient, or the depth passes a limit.',
					cite: { deck: 'decision-trees', slide: [80, 81] }
				},
				{
					text: '**Post-pruning**: grows the tree to its maximum size, then prunes the branches likely due to overfitting. It tends to give better results than pre-pruning but costs more.',
					cite: { deck: 'decision-trees', slide: 83 }
				},
				{
					text: '**Occam’s Razor**: given two models with the same generalization (testing) error, the simpler model is preferred.',
					cite: { deck: 'decision-trees', slide: [88, 89] }
				}
			],
			details: [
				{
					text: '**Good model**: low training error and low generalization (testing) error.',
					cite: { deck: 'decision-trees', slide: 72 }
				},
				{
					text: '**Reasons for overfitting**: presence of noise and lack of representative samples.',
					cite: { deck: 'decision-trees', slide: 74 }
				},
				{
					text: '**Small and large trees**: a small tree underfits, with large training and testing error rates. A tree that is too large “almost perfectly fits” the training data but does not generalize to testing examples.',
					cite: { deck: 'decision-trees', slide: 73 }
				},
				{
					text: '**Deeper trees**: the likelihood of overfitting increases as a tree gets deeper, because its classifications rest on smaller subsets of the training data. Overfitting involves splitting on an irrelevant feature.',
					cite: { deck: 'decision-trees', slide: 79 }
				},
				{
					text: '**Advantages of pruning**: pruned (smaller) trees are easier to interpret and have higher generalization accuracy.',
					cite: { deck: 'decision-trees', slide: [88, 89] }
				},
				{
					text: '**Pre-pruning trade-off**: computationally efficient and works well for small datasets, but stopping too early fails to create the most effective trees.',
					cite: { deck: 'decision-trees', slide: [80, 81] }
				},
				{
					text: '**Cost complexity pruning**: a nonnegative α sets the trade-off between misclassification error and model complexity (tree size). A larger α prefers smaller trees.',
					cite: { deck: 'decision-trees', slide: 86 }
				},
				{
					text: '**Reason for Occam’s Razor**: a more complex model has additional components, and these have a greater chance of being fitted purely by chance.',
					cite: { deck: 'decision-trees', slide: [88, 89] }
				}
			],
			terms: [
				{
					term: 'Overfitting',
					meaning:
						'Low training error rate but high generalization error; the model memorizes the training set and does not generalize.',
					cite: { deck: 'decision-trees', slide: 72 }
				},
				{
					term: 'Underfitting',
					meaning: 'The tree is too small: large training and testing error rates.',
					cite: { deck: 'decision-trees', slide: 73 }
				},
				{
					term: 'Generalization (testing) error',
					meaning: 'Errors made on the test set, on previously unseen instances.',
					cite: { deck: 'decision-trees', slide: 72 }
				},
				{
					term: 'Pre-pruning (early stopping)',
					meaning:
						'Stop growing the tree early: partition size below a threshold, insufficient gain, or depth beyond a limit.',
					cite: { deck: 'decision-trees', slide: [80, 81] }
				},
				{
					term: 'Post-pruning',
					meaning:
						'Grow the tree to its maximum size, then prune branches likely due to overfitting.',
					cite: { deck: 'decision-trees', slide: 83 }
				},
				{
					term: 'Reduced error pruning',
					meaning:
						'From the leaves up, replace a node with its most popular class; keep the change if validation accuracy is not affected.',
					cite: { deck: 'decision-trees', slide: 85 }
				},
				{
					term: 'Cost complexity pruning',
					meaning:
						'A nonnegative penalty α (“complexity parameter”) sets the trade-off between misclassification error and model complexity. Pruned subtrees are compared on a validation sample.',
					cite: { deck: 'decision-trees', slide: 86 }
				},
				{
					term: 'Occam’s Razor',
					meaning: 'Of two models with the same generalization error, prefer the simpler one.',
					cite: { deck: 'decision-trees', slide: 88 }
				}
			],
			table: {
				caption: 'Pre-pruning vs. post-pruning',
				columns: ['', 'Pre-pruning (early stopping)', 'Post-pruning'],
				rows: [
					{
						cells: [
							'When',
							'Stops growing the tree early',
							'Grows the tree to its maximum size, then examines each branch'
						],
						cite: { deck: 'decision-trees', slide: [80, 83] }
					},
					{
						cells: [
							'Techniques',
							'Partition size below a threshold; gain not sufficient; depth beyond a limit',
							'Reduced error pruning; cost complexity pruning'
						],
						cite: { deck: 'decision-trees', slide: [81, 84] }
					},
					{
						cells: [
							'scikit-learn',
							'`max_depth`, `min_samples_leaf`, `min_samples_split`, `min_impurity_decrease`',
							'`ccp_alpha` (0 = no pruning), `cost_complexity_pruning_path`'
						],
						cite: { deck: 'decision-trees', slide: [82, 87] }
					},
					{
						cells: [
							'Cost',
							'Computationally efficient (faster)',
							'More expensive: the entire tree is grown'
						],
						cite: { deck: 'decision-trees', slide: [81, 83] }
					},
					{
						cells: [
							'Results',
							'Stopping too early fails to create the most effective trees',
							'Tends to give better results'
						],
						cite: { deck: 'decision-trees', slide: [81, 83] }
					}
				]
			},
			code: {
				label: 'Models M1 and M2',
				text: 'M1: Body Temperature\n├─ Warm-blooded → Gives Birth\n│                 ├─ Yes → Four-legged\n│                 │        ├─ Yes → Mammals\n│                 │        └─ No  → Non-mammals\n│                 └─ No  → Non-mammals\n└─ Cold-blooded → Non-mammals\nTraining error rate: 0%   Test error rate: 30%   (overfitting)\n\nM2: Body Temperature\n├─ Warm-blooded → Gives Birth\n│                 ├─ Yes → Mammals\n│                 └─ No  → Non-mammals\n└─ Cold-blooded → Non-mammals\nTraining error rate: 20%  Test error rate: 10%',
				note: 'The mammal example of slides 75–78. Two training records (Bat, Whale) are mislabeled. M1 fits the training data perfectly; M2 is the smaller tree.'
			},
			extra: 'content',
			examples: [
				{
					slug: 'decision-tree',
					state: { preset: 'm1-prune' },
					label: 'Reduced-error pruning of M1',
					note: 'post-pruning with a validation set'
				},
				{
					slug: 'decision-tree',
					state: { preset: 'restaurant-depth' },
					label: 'Pre-pruning: depth limit 2',
					note: 'a tree stopped early'
				},
				{
					slug: 'decision-tree',
					state: { preset: 'noisy-overfit' },
					label: 'Overfitting with noisy data',
					note: 'training and test error as the tree grows'
				}
			],
			questions: [
				{
					question: 'Which is faster, pre-pruning or post-pruning?',
					answer:
						'Pre-pruning. Post-pruning is more computationally expensive because the entire tree is grown first.',
					cite: { deck: 'decision-trees', slide: 83 }
				},
				{
					question:
						'M1 has training error 0% and test error 30%; M2 has 20% and 10%. Which overfits, and which tree is better?',
					answer:
						'M1 overfits: it fits the two mislabeled records (Bat, Whale). M2, the simpler tree, has the lower test error and is better.',
					cite: { deck: 'decision-trees', slide: [75, 78] }
				},
				{
					question: 'Why does even M2 misclassify a test record?',
					answer:
						'Its one test error, Spiny Anteater, is an “exceptional case”: warm-blooded and does not give birth, yet a mammal. It is unavoidable, part of the minimal error rate achievable by any classifier.',
					cite: { deck: 'decision-trees', slide: [76, 77] }
				},
				{
					question: 'True or false: a pruned tree is consistent with its training set.',
					answer:
						'False. Pruning gives trees that are not consistent with the training set used to build them, in exchange for better generalization.',
					cite: { deck: 'decision-trees', slide: 80 }
				},
				{
					question: 'True or false: Occam’s Razor says the simpler model is always preferred.',
					answer:
						'False. The simpler model is preferred when both models have the same generalization (testing) error.',
					cite: { deck: 'decision-trees', slide: 88 }
				},
				{
					question:
						'Fill in the blanks: in reduced error pruning, each node is replaced with its ____, and the change is kept if ____.',
					answer:
						'Most popular class; accuracy on the validation set (held out from the training set) is not affected.',
					cite: { deck: 'decision-trees', slide: 85 }
				},
				{
					question: 'In cost complexity pruning, what does a larger α do?',
					answer:
						'It penalizes tree size more, so smaller trees are preferred. In scikit-learn, `ccp_alpha = 0` (the default) means no pruning; larger values prune more.',
					cite: { deck: 'decision-trees', slide: [86, 87] }
				},
				{
					question: 'Like `max_depth`, α is a hyperparameter: how is it chosen?',
					answer:
						'By k-fold cross-validation on the training set, with a grid search over the candidate values. Not with the test set: tuning on it makes its score optimistic. The test set is looked at once, at the very end.',
					cite: { deck: 'decision-trees', slide: [90, 92] }
				},
				{
					question: 'Name the scikit-learn pre-pruning hyperparameters.',
					answer:
						'`max_depth`: the most levels. `min_samples_leaf`: the fewest training examples a leaf may hold. `min_samples_split`: the fewest examples a node needs before it can be split. `min_impurity_decrease`: the smallest gain worth making a split for.',
					cite: { deck: 'decision-trees', slide: 82 }
				}
			]
		},
		{
			id: 'trees-tradeoffs',
			letter: 'e',
			title: 'Strengths and weaknesses; nonlinear decision regions; trees vs. linear models',
			short: 'Strengths and weaknesses',
			facts: [
				{
					text: '**Easy to interpret**: trees are very easy to explain, can be displayed graphically and interpreted by a non-expert, and easily handle qualitative predictors with no dummy variables.',
					cite: { deck: 'decision-trees', slide: 96 }
				},
				{
					text: '**Cheap and fast**: inexpensive to construct, extremely fast at classifying unknown records, no loss of accuracy from redundant attributes, and nonparametric.',
					cite: { deck: 'decision-trees', slide: 97 }
				},
				{
					text: '**Disadvantage**: trees usually do not have the same level of predictive accuracy as other data mining algorithms. Aggregating trees (bagging, boosting, random forests) improves it.',
					cite: { deck: 'decision-trees', slide: 96 }
				},
				{
					text: '**Nonlinear decision regions**: a tree can separate nonlinear regions. Each test compares one attribute with a value, so the tree cuts the feature space into axis-parallel rectangles.',
					cite: { deck: 'decision-trees', slide: 95 }
				},
				{
					text: '**Trees vs. linear models**: with a linear true boundary, a linear model separates the two regions perfectly and a tree cannot. With a nonlinear, box-shaped true boundary, only the tree can.',
					cite: { deck: 'decision-trees', slide: [93, 94] }
				}
			],
			details: [
				{
					text: '**Explaining a tree**: easier than explaining linear regression. Trees may also more closely mirror human decision-making.',
					cite: { deck: 'decision-trees', slide: 96 }
				},
				{
					text: '**Redundant attributes**: once one of two redundant attributes is chosen, the other is not used for splitting.',
					cite: { deck: 'decision-trees', slide: 97 }
				},
				{
					text: '**Nonparametric**: no prior assumptions about probability distributions, means, variances, etc.',
					cite: { deck: 'decision-trees', slide: 97 }
				},
				{
					text: '**Figure 4.20**: the tree tests `x < 0.43`, then `y < 0.47` on the left or `y < 0.33` on the right. It separates the 15 points of two classes exactly, with leaves 4/0, 0/4, 0/3, 4/0.',
					cite: { deck: 'decision-trees', slide: 95 }
				},
				{
					text: '**Linear true boundary**: a decision tree’s axis-parallel splits only approximate the diagonal with a staircase.',
					cite: { deck: 'decision-trees', slide: 93 }
				},
				{
					text: '**Box-shaped true boundary**: a decision tree separates the two regions with one split on X_{1} at −1 and one on X_{2} at 1.',
					cite: { deck: 'decision-trees', slide: 94 }
				},
				{
					text: '**Linear classifier**: `f(x) = sgn(w · x + b)` separates two classes with a line (hyperplane). It has a low-dimensional parametric representation and is very fast at test time.',
					cite: { deck: 'ml-intro', slide: [20, 22] }
				},
				{
					text: '**Linear classifier cons**: as listed, it works for two classes and data may not be linearly separable. Then no line separates the classes perfectly.',
					cite: { deck: 'ml-intro', slide: [20, 22] }
				}
			],
			table: {
				caption: 'Decision trees vs. linear models',
				columns: ['', 'Decision tree', 'Linear model'],
				rows: [
					{
						cells: [
							'Decision boundary',
							'Axis-parallel splits (rectangular regions); can be nonlinear',
							'A line (hyperplane): `sgn(w · x + b)`'
						]
					},
					{
						cells: [
							'Linear true boundary',
							'Approximates it with a staircase; cannot separate perfectly',
							'Separates perfectly'
						],
						cite: { deck: 'decision-trees', slide: 93 }
					},
					{
						cells: ['Box-shaped true boundary', 'Separates perfectly', 'Cannot separate perfectly'],
						cite: { deck: 'decision-trees', slide: 94 }
					},
					{
						cells: [
							'Explaining predictions',
							'Very easy; displayed graphically, read by a non-expert',
							'Harder: trees are easier to explain than linear regression'
						],
						cite: { deck: 'decision-trees', slide: 96 }
					},
					{
						cells: [
							'Qualitative predictors',
							'Handled directly, no dummy variables',
							'Need dummy (numeric) variables'
						],
						cite: { deck: 'decision-trees', slide: 96 }
					},
					{ cells: ['Model form', 'Nonparametric', 'Low-dimensional parametric representation'] },
					{ cells: ['Prediction speed', 'O(d) for depth d', 'Very fast at test time'] }
				]
			},
			code: {
				label: 'A tree with nonlinear decision regions',
				text: 'x < 0.43\n├─ Yes → y < 0.47\n│        ├─ Yes → ▽:4  ○:0\n│        └─ No  → ▽:0  ○:4\n└─ No  → y < 0.33\n         ├─ Yes → ▽:0  ○:3\n         └─ No  → ▽:4  ○:0',
				note: 'The tree of slide 95.'
			},
			extra: 'content',
			examples: [
				{
					slug: 'decision-tree',
					state: { preset: 'figure-4-20' },
					label: 'Figure 4.20: nonlinear regions',
					note: 'axis-parallel boxes from the tree’s tests'
				},
				{
					slug: 'decision-tree',
					state: { preset: 'linear-boundary' },
					label: 'A straight boundary',
					note: 'a tree approximates a diagonal boundary with steps; a line fits it'
				},
				{
					slug: 'decision-tree',
					state: { preset: 'box-boundary' },
					label: 'A box-shaped boundary',
					note: 'a tree fits it; a line cannot'
				}
			],
			questions: [
				{
					question: 'Linear true boundary: can a decision tree separate the regions?',
					answer:
						'No. A linear model separates them perfectly; a decision tree’s axis-parallel splits only approximate the diagonal with a staircase.',
					cite: { deck: 'decision-trees', slide: 93 }
				},
				{
					question:
						'Nonlinear (box-shaped) true boundary: can a decision tree separate the regions?',
					answer:
						'Yes. `X_{1} < −1` gives one class; otherwise `X_{2} ≥ 1` gives that class and `X_{2} < 1` the other. A linear model cannot separate these regions perfectly.',
					cite: { deck: 'decision-trees', slide: 94 }
				},
				{
					question: 'True or false: a decision tree can only produce linear decision boundaries.',
					answer:
						'False. Its axis-parallel splits combine into nonlinear (rectangular) regions, as in the tree `x < 0.43`, `y < 0.47`, `y < 0.33`.',
					cite: { deck: 'decision-trees', slide: 95 }
				},
				{
					question: 'True or false: redundant attributes reduce the accuracy of a decision tree.',
					answer:
						'False. Once one of two redundant attributes is chosen, the other is not used for splitting.',
					cite: { deck: 'decision-trees', slide: 97 }
				},
				{
					question: 'How long does classifying one record take with a tree of depth d?',
					answer: 'O(d): one attribute test per level from the root to a leaf.',
					cite: { deck: 'decision-trees', slide: 97 }
				},
				{
					question: 'Why are decision trees called a nonparametric approach?',
					answer:
						'They require no prior assumptions about probability distributions, means, variances, etc.',
					cite: { deck: 'decision-trees', slide: 97 }
				},
				{
					question: 'How can the predictive accuracy of decision trees be improved?',
					answer: 'By aggregating trees: bagging, boosting, random forests.',
					cite: { deck: 'decision-trees', slide: 96 }
				},
				{
					question:
						'Why are decision tree models relatively more descriptive than other types of classifier models?',
					answer:
						'Easier interpretation and easier to explain predicted values: each prediction follows a path of attribute tests.',
					cite: { deck: 'decision-trees', slide: 7 }
				}
			]
		}
	]
};
