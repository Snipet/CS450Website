/**
 * Statements and questions from Neural Networks shown under the
 * neural-network tool, each with the slide it comes from. Points, questions
 * and answers may use the inline markup of `rich-text.ts` (`e^{z_{i}}`); the
 * page renders them with `RichText`.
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
		id: 'layers',
		title: 'Stacking neurons into layers',
		cite: { deck: 'neural-nets', slide: 7 },
		points: [
			'Input layer: the raw features. Hidden layers: each neuron weighs the outputs of the previous layer. Output layer: the answer.',
			'Hidden neurons learn what to detect: we don’t hand-design them.',
			'“Deep” learning = many hidden layers. Every line in the picture is a weight: 3×4 + 4×4 + 4×1 = 32.'
		],
		preset: { id: 'weight-count', label: 'Weights in a 3-4-4-1 network' }
	},
	{
		id: 'nonlinearity',
		title: 'Why add a nonlinearity?',
		cite: { deck: 'neural-nets', slide: 8 },
		points: [
			'Without an activation function, stacked layers collapse into one weighted sum.',
			'Step: slope is 0 everywhere, so nothing to learn from. Sigmoid: smooth, but the slope fades in deep nets. ReLU: slope is 1 for positive inputs, so signal survives.',
			'Sigmoid squashes to 0–1; ReLU, max(0, x), is today’s default.'
		],
		preset: { id: 'vanishing', label: 'Ten sigmoid layers' }
	},
	{
		id: 'forward',
		title: 'A forward pass',
		cite: { deck: 'neural-nets', slide: 9 },
		points: [
			'“Forward pass” = running the network from inputs to outputs, neuron by neuron.',
			'1 = constant input that carries each neuron’s bias.',
			'Input (1, 0) → 0.76 ≈ yes. This tiny net computes XOR.'
		],
		preset: { id: 'slide-9', label: 'Input (1, 0)' }
	},
	{
		id: 'capacity',
		title: 'Width and depth set the capacity',
		cite: { deck: 'neural-nets', slide: 10 },
		points: [
			'More hidden neurons → a more flexible decision boundary, and a bigger risk of fitting noise.',
			'More neurons or layers = more capacity; the risk is overfitting.'
		],
		preset: { id: 'spiral', label: 'Spiral, two hidden layers of 8' }
	},
	{
		id: 'softmax',
		title: 'Multi-class output and softmax',
		cite: { deck: 'neural-nets', slide: [11, 12] },
		points: [
			'The output layer has one neuron per class; each gives a raw score (a “logit”).',
			'softmax(z_{i}) = e^{z_{i}} / Σ_{j} e^{z_{j}}. Step 1: exponentiate (positive, widens gaps). Step 2: divide by the total (sums to 1).',
			'Temperature divides the scores by T before softmax. LLMs: a softmax over about 50,000 tokens.'
		],
		preset: { id: 'cat-dog-truck', label: 'Cat, Dog, Truck' }
	},
	{
		id: 'loss',
		title: 'Loss: how wrong was the network?',
		cite: { deck: 'neural-nets', slide: 13 },
		points: [
			'The loss is one number scoring how bad the predictions are; training makes it small.',
			'Cross-entropy: loss = −ln(probability given to the correct class).',
			'Confident and right → near 0; confident and wrong → huge. LLMs train on this same loss.'
		],
		preset: { id: 'wrong-class', label: 'Confident and wrong' }
	},
	{
		id: 'gradient',
		title: 'Training = minimizing the loss',
		cite: { deck: 'neural-nets', slide: 14 },
		points: [
			'Loss depends on all the weights: picture it as a landscape.',
			'The gradient points uphill; step the other way: w ← w − α · gradient.',
			'α (learning rate) is the step size: too big overshoots, too small crawls.'
		],
		preset: { id: 'circle-big-alpha', label: 'Circle with a learning rate too big' }
	},
	{
		id: 'backprop',
		title: 'Backpropagation',
		cite: { deck: 'neural-nets', slide: 15 },
		points: [
			'Gradient descent needs the gradient for every weight (millions to billions).',
			'Backprop gets them all in one forward pass plus one backward pass (chain rule).',
			'Forward: compute the prediction and the loss. Backward: send the blame back, getting every weight’s gradient.'
		],
		preset: { id: 'train-xor', label: 'Learn XOR with a 2-2-1 network' }
	},
	{
		id: 'sgd',
		title: 'Stochastic gradient descent',
		cite: { deck: 'neural-nets', slide: 16 },
		points: [
			'Batch: a small random chunk of the training data used for one weight update (e.g. 32–256 examples).',
			'Epoch: one full pass through the training set; training repeats for many epochs.',
			'Learning rate: how big each step is; chosen by us, not learned (a “hyperparameter”).',
			'Update on small random batches instead of all the data: noisy, but cheap and fast.'
		],
		preset: { id: 'circle-full-batch', label: 'Circle, one batch of all 100 points' }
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
		id: 'other-inputs',
		question: 'What does the slide 9 network output for the inputs other than (1, 0)?',
		answer:
			'(0, 0) gives about 0.22 and (1, 1) about 0.17, both “no”; (0, 1) is the same as (1, 0), 0.76. So the network computes XOR.',
		cite: { deck: 'neural-nets', slide: 9 },
		preset: { id: 'truth-table', label: 'All four inputs: XOR' }
	},
	{
		id: 'nonlinearity',
		question: 'Why add a nonlinearity?',
		answer:
			'Without an activation function, stacked layers collapse into one weighted sum, which draws one straight line. The slide 9 weights without activations compute 1.57·x1 + 1.57·x2 + 14.65 and can no longer give XOR.',
		cite: { deck: 'neural-nets', slide: 8 },
		preset: { id: 'no-activation', label: 'The same weights without activations' }
	},
	{
		id: 'confidence',
		question: 'How confident is a score of 2.0?',
		answer:
			'A raw score alone does not say. Softmax turns the scores 2.0, 1.0, −1.0 into 0.705, 0.259, 0.035: about 70 % sure it is a cat.',
		cite: { deck: 'neural-nets', slide: [11, 12] },
		preset: { id: 'cat-dog-truck', label: 'Cat, Dog, Truck' }
	},
	{
		id: 'step',
		question: 'Why replace the step function?',
		answer: 'Its slope is zero everywhere, so gradient descent has no signal to follow.',
		cite: { deck: 'neural-nets', slide: 8 },
		preset: { id: 'saturated', label: 'A large total: z = 4' }
	},
	{
		id: 'cross-entropy',
		question: 'Why use cross-entropy with softmax?',
		answer:
			'Cross-entropy is used with softmax because the gradients behave much better than with squared error (slide notes).',
		cite: { deck: 'neural-nets', slide: 13 },
		preset: { id: 'wrong-class', label: 'Confident and wrong' }
	},
	{
		id: 'circle',
		question: 'Circle data with 0 hidden layers, then 1: what happens?',
		answer:
			'With no hidden layer the network draws one straight line and fails, as slide 5 predicts; one hidden layer with 3–4 neurons succeeds.',
		cite: { deck: 'neural-nets', slide: 18 },
		preset: { id: 'circle-no-hidden', label: 'Circle with no hidden layer' }
	},
	{
		id: 'spiral',
		question: 'Spiral data: how many neurons?',
		answer:
			'More than the circle needs: the slide notes say it needs more layers or neurons. Here two hidden layers of 8 get 98 of 100 points right.',
		cite: { deck: 'neural-nets', slide: 18 },
		preset: { id: 'spiral', label: 'Spiral, two hidden layers of 8' }
	}
];
