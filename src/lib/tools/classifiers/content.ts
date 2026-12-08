/**
 * Statements, examples, and questions from the Machine Learning deck shown by
 * the classifiers tool, each with the slide it comes from.
 */
import type { Citation } from '$lib/lectures';

export type ProblemKind =
	| 'Classification'
	| 'Regression'
	| 'Structured prediction'
	| 'Unsupervised'
	| 'Self-supervised'
	| 'Active learning'
	| 'Lifelong learning';

export type Supervision = 'Supervised' | 'Unsupervised' | 'Other supervision';

export interface LearningExample {
	id: string;
	name: string;
	/** What x is. */
	input: string;
	/** What y is. */
	output: string;
	kind: ProblemKind;
	supervision: Supervision;
	cite: Citation;
}

export const EXAMPLES: readonly LearningExample[] = [
	{
		id: 'image',
		name: 'Image classification',
		input: 'a photo',
		output: 'apple, pear, tomato, cow, dog, or horse',
		kind: 'Classification',
		supervision: 'Supervised',
		cite: { deck: 'ml-intro', slide: [4, 5] }
	},
	{
		id: 'seismic',
		name: 'Seismic data classification',
		input: 'body wave and surface wave magnitudes',
		output: 'earthquake or nuclear explosion',
		kind: 'Classification',
		supervision: 'Supervised',
		cite: { deck: 'ml-intro', slide: 6 }
	},
	{
		id: 'spam',
		name: 'Spam filter',
		input: 'an email',
		output: 'spam or not spam',
		kind: 'Classification',
		supervision: 'Supervised',
		cite: { deck: 'ml-intro', slide: 7 }
	},
	{
		id: 'sentiment',
		name: 'Sentiment analysis',
		input: 'a sentence',
		output: 'positive, negative, or neutral (for every phrase of its parse tree)',
		kind: 'Classification',
		supervision: 'Supervised',
		cite: { deck: 'ml-intro', slide: 8 }
	},
	{
		id: 'grasping',
		name: 'Robot grasping',
		input: 'an image patch',
		output: 'a positive or negative grasp',
		kind: 'Classification',
		supervision: 'Supervised',
		cite: { deck: 'ml-intro', slide: 9 }
	},
	{
		id: 'age',
		name: 'Age estimation',
		input: 'a face in a photo',
		output: 'an age (66, 44, 15, 7, 39, 73)',
		kind: 'Regression',
		supervision: 'Supervised',
		cite: { deck: 'ml-intro', slide: 28 }
	},
	{
		id: 'when',
		name: 'When was that made?',
		input: 'a photo',
		output: 'a date',
		kind: 'Regression',
		supervision: 'Supervised',
		cite: { deck: 'ml-intro', slide: 28 }
	},
	{
		id: 'gps',
		name: 'Where was the photo taken?',
		input: 'a photo',
		output: 'a location on the map',
		kind: 'Regression',
		supervision: 'Supervised',
		cite: { deck: 'ml-intro', slide: 28 }
	},
	{
		id: 'word',
		name: 'Handwriting to a word',
		input: 'an image of handwritten letters',
		output: 'the word “brace”',
		kind: 'Structured prediction',
		supervision: 'Supervised',
		cite: { deck: 'ml-intro', slide: 29 }
	},
	{
		id: 'parse',
		name: 'Parsing',
		input: 'a sentence',
		output: 'a parse tree',
		kind: 'Structured prediction',
		supervision: 'Supervised',
		cite: { deck: 'ml-intro', slide: 30 }
	},
	{
		id: 'alignment',
		name: 'Word alignment',
		input: 'a sentence in two languages',
		output: 'which words correspond',
		kind: 'Structured prediction',
		supervision: 'Supervised',
		cite: { deck: 'ml-intro', slide: 31 }
	},
	{
		id: 'bonds',
		name: 'Bond structure',
		input: 'an amino-acid sequence',
		output: 'which cysteines bond',
		kind: 'Structured prediction',
		supervision: 'Supervised',
		cite: { deck: 'ml-intro', slide: 32 }
	},
	{
		id: 'clustering',
		name: 'Clustering',
		input: 'unlabeled points or images',
		output: 'groups of “similar” data points',
		kind: 'Unsupervised',
		supervision: 'Unsupervised',
		cite: { deck: 'ml-intro', slide: [35, 36] }
	},
	{
		id: 'quantization',
		name: 'Quantization',
		input: 'a continuous input',
		output: 'a discrete (more compact) output',
		kind: 'Unsupervised',
		supervision: 'Unsupervised',
		cite: { deck: 'ml-intro', slide: 37 }
	},
	{
		id: 'manifold',
		name: 'Dimensionality reduction, manifold learning',
		input: 'unlabeled points',
		output: 'a lower-dimensional surface on which the data lives',
		kind: 'Unsupervised',
		supervision: 'Unsupervised',
		cite: { deck: 'ml-intro', slide: 38 }
	},
	{
		id: 'density',
		name: 'Density estimation',
		input: 'unlabeled samples',
		output:
			'a function high for typical points and low for atypical ones (anomaly detection), or new samples like the training set',
		kind: 'Unsupervised',
		supervision: 'Unsupervised',
		cite: { deck: 'ml-intro', slide: [39, 40] }
	},
	{
		id: 'colorization',
		name: 'Image colorization, future prediction',
		input: 'part of the data (a grayscale image, a still frame)',
		output: 'another part of the data (the colors, what happens next)',
		kind: 'Self-supervised',
		supervision: 'Other supervision',
		cite: { deck: 'ml-intro', slide: [42, 43] }
	},
	{
		id: 'active',
		name: 'Active learning',
		input: 'inputs the learner chooses',
		output: 'answers from a “teacher” on those inputs',
		kind: 'Active learning',
		supervision: 'Other supervision',
		cite: { deck: 'ml-intro', slide: 44 }
	},
	{
		id: 'lifelong',
		name: 'Lifelong learning',
		input: 'web pages and images, read continuously',
		output: 'facts, with a confidence for each',
		kind: 'Lifelong learning',
		supervision: 'Other supervision',
		cite: { deck: 'ml-intro', slide: [45, 47] }
	}
];

/** The continuum of supervision, left to right (slide 41). */
export const SUPERVISION_CONTINUUM: readonly { name: string; detail: string }[] = [
	{ name: 'Unsupervised', detail: 'no labels' },
	{ name: 'Semi-supervised', detail: 'labels for a small portion of training data' },
	{
		name: 'Weakly supervised',
		detail: 'noisy labels, labels not exactly for the task of interest'
	},
	{ name: 'Supervised', detail: 'clean, complete training labels for the task of interest' }
];

export interface NoteSection {
	id: string;
	title: string;
	cite: Citation;
	points: readonly string[];
	preset?: { id: string; label: string };
}

export const SUPERVISED_NOTES: readonly NoteSection[] = [
	{
		id: 'definition',
		title: 'Machine learning',
		cite: { deck: 'ml-intro', slide: [2, 3] },
		points: [
			'Getting a computer to do well on a task without explicitly programming it; improving performance on a task based on experience.',
			'Episodic tasks: the agent gets a series of unrelated problem instances and makes a decision or inference about each; the experience comes as training data.'
		]
	},
	{
		id: 'unsupervised',
		title: 'Unsupervised learning',
		cite: { deck: 'ml-intro', slide: 34 },
		points: [
			'Given only unlabeled data as input, learn some sort of structure.',
			'The objective is often more vague or subjective than in supervised learning: more of an exploratory or descriptive data analysis.'
		]
	},
	{
		id: 'regression',
		title: 'Classification and regression',
		cite: { deck: 'ml-intro', slide: [27, 28] },
		points: [
			'Classification: y is a class label (apple, spam, earthquake).',
			'Regression: y is a number (an age, a date, a location).',
			'Structured prediction: y is a structure (a word, a parse tree, an alignment).'
		]
	}
];

export const KNN_NOTES: readonly NoteSection[] = [
	{
		id: 'nn',
		title: 'Nearest neighbor classifier',
		cite: { deck: 'ml-intro', slide: 16 },
		points: [
			'f(x) = label of the training example nearest to x.',
			'All we need is a distance function for our inputs. No training required!'
		],
		preset: { id: 'nearest-neighbor', label: 'Nearest neighbor classifier' }
	},
	{
		id: 'knn',
		title: 'K-nearest neighbor classifier',
		cite: { deck: 'ml-intro', slide: [17, 19] },
		points: [
			'For a new point, find the k closest points from the training data.',
			'Vote for the class label with the labels of the k points.',
			'For images, the distance can be the pixel-wise difference (slide 19).'
		],
		preset: { id: 'k5-figure', label: 'k = 5' }
	}
];

export const LINEAR_NOTES: readonly NoteSection[] = [
	{
		id: 'linear',
		title: 'Linear classifier',
		cite: { deck: 'ml-intro', slide: 20 },
		points: [
			'Find a linear function to separate the classes.',
			'f(x) = sgn(w1x1 + w2x2 + … + wDxD + b) = sgn(w · x + b).'
		],
		preset: { id: 'linear-toy', label: 'A linear function separates the classes' }
	},
	{
		id: 'scores',
		title: 'Visualizing linear classifiers',
		cite: { deck: 'ml-intro', slide: 21 },
		points: [
			'Stretch the image’s pixels into a single column x_i.',
			'f(x_i; W, b) = W x_i + b gives one score per class (one row of W per class).'
		],
		preset: { id: 'class-scores', label: 'Class scores W x + b' }
	}
];

/** NN vs. linear classifiers (slide 22), verbatim. */
export const NN_VS_LINEAR: readonly { title: string; items: readonly string[] }[] = [
	{
		title: 'NN pros',
		items: [
			'Simple to implement',
			'Decision boundaries not necessarily linear',
			'Works for any number of classes',
			'Nonparametric method'
		]
	},
	{ title: 'NN cons', items: ['Need good distance function', 'Slow at test time'] },
	{
		title: 'Linear pros',
		items: ['Low-dimensional parametric representation', 'Very fast at test time']
	},
	{
		title: 'Linear cons',
		items: [
			'Works for two classes',
			'How to train the linear function?',
			'What if data is not linearly separable?'
		]
	}
];

export interface Question {
	id: string;
	question: string;
	cite: Citation;
	answer: string;
	preset?: { id: string; label: string };
}

export const QUESTIONS: readonly Question[] = [
	{
		id: 'outliers',
		question: 'Which classifier is more robust to outliers?',
		cite: { deck: 'ml-intro', slide: 18 },
		answer:
			'The 5-NN classifier. With k = 1 every outlier claims a region (an island) around itself; with k = 5 an outlier is outvoted by the points around it, and the regions are smoother.',
		preset: { id: 'knn5-regions', label: '5-NN classifier regions' }
	},
	{
		id: 'separable',
		question: 'What if data is not linearly separable?',
		cite: { deck: 'ml-intro', slide: 22 },
		answer:
			'Then every line leaves some points on the wrong side. The seismic data of slide 6 is an example: earthquake (6.0, 5.5) lies inside the triangle of explosions (5.2, 3.4), (5.9, 5.5), (6.4, 5.8), so no line separates the classes; the dotted line misclassifies 3 of 64 points.',
		preset: { id: 'linear-seismic', label: 'Seismic data and the dotted line' }
	},
	{
		id: 'train',
		question: 'How to train the linear function?',
		cite: { deck: 'ml-intro', slide: 22 },
		answer:
			'The slide leaves it open: it is listed as a con of linear classifiers. Here the weights and bias are set by hand; the dotted and dashed lines of slides 6 and 20 are reproduced from the figures.'
	},
	{
		id: 'slow',
		question: 'Why is a nearest neighbor classifier slow at test time?',
		cite: { deck: 'ml-intro', slide: 22 },
		answer:
			'There is no training: every prediction computes the distance from the test example to every training example and sorts them. A linear classifier only computes w · x + b.'
	}
];
