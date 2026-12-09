/** Final review sheet, part 6: Neural networks. The text format is described in ../sheet.ts. */
import type { FinalSection } from '../sheet-types';

export const section: FinalSection = {
	id: 'neural',
	number: 6,
	title: 'Neural networks',
	items: [
		{
			id: 'neural-neuron',
			letter: 'a',
			title: 'A neuron as weighted inputs plus activation; computing a single neuron’s output',
			short: 'A single neuron',
			facts: [
				{
					text: '**Weighted sum**: each input is multiplied by a weight. The products are added up, plus a bias b. The total is `w·x + b`, where `w·x = w_{1}x_{1} + w_{2}x_{2} + w_{3}x_{3}`.',
					cite: { deck: 'neural-nets', slide: 3 }
				},
				{
					text: '**Activation function**: applied to the total `w·x + b` to give the output. Real networks replace the hard step (sgn) with a smooth curve: sigmoid or ReLU.',
					cite: { deck: 'neural-nets', slide: [8, 9] }
				},
				{
					text: '**Perceptron**: the single neuron that outputs `sgn(w·x + b)`. It fires (+1) if the total is above 0, else it outputs −1. A total of exactly 0 gives −1.',
					cite: { deck: 'neural-nets', slide: 3 }
				},
				{
					text: '**Sigmoid**: `sigmoid(x) = 1 / (1 + e^{−x})` squashes any number into 0 to 1.',
					cite: { deck: 'neural-nets', slide: [8, 9] }
				},
				{
					text: '**ReLU**: `max(0, x)`, zero for negative inputs and unchanged for positive ones.',
					cite: { deck: 'neural-nets', slide: 8 }
				}
			],
			details: [
				{
					text: '**Learning**: finding good weights. The weights are what the network knows.',
					cite: { deck: 'neural-nets', slide: 3 }
				},
				{
					text: '**Bias as a weight**: a bias can be drawn as one more weight, on a constant input 1. Slide 9: “1 = constant input that carries each neuron’s bias”.',
					cite: { deck: 'neural-nets', slide: 9 }
				},
				{
					text: '**Output above 0.5**: means “yes” for the output neuron of the slide 9 network.',
					cite: { deck: 'neural-nets', slide: 9 }
				},
				{
					text: '**Biological neurons**: a loose inspiration only. Signals combine, and if the total is strong enough the neuron fires. Real neurons are far more complex.',
					cite: { deck: 'neural-nets', slide: 4 }
				}
			],
			terms: [
				{
					term: 'Weight',
					meaning:
						'How much an input matters: each input is multiplied by its weight. The weights are what the network knows.',
					cite: { deck: 'neural-nets', slide: 3 }
				},
				{
					term: 'Bias b',
					meaning:
						'Added to the weighted sum; sets how easily the neuron fires. Slide 9 draws it as a weight on a constant input 1.',
					cite: { deck: 'neural-nets', slide: 3 }
				},
				{
					term: 'Activation function',
					meaning: 'The function applied to the total `w·x + b`: the step (sgn), sigmoid, or ReLU.',
					cite: { deck: 'neural-nets', slide: 8 }
				},
				{
					term: 'Perceptron',
					meaning: 'The single neuron `sgn(w·x + b)`, with outputs +1 and −1.',
					cite: { deck: 'neural-nets', slide: 3 }
				}
			],
			table: {
				caption: 'Biological and artificial neurons',
				columns: ['Biological', 'Artificial'],
				rows: [
					{ cells: ['Dendrites', 'Inputs x'], cite: { deck: 'neural-nets', slide: 4 } },
					{ cells: ['Synapse strength', 'Weights w'], cite: { deck: 'neural-nets', slide: 4 } },
					{
						cells: ['Cell body adds up signals', 'Weighted sum'],
						cite: { deck: 'neural-nets', slide: 4 }
					},
					{
						cells: ['Fires past a threshold', 'Output / activation'],
						cite: { deck: 'neural-nets', slide: 4 }
					}
				]
			},
			code: {
				label: 'One neuron, three activations',
				text: 'total = w·x + b = 1.0×3.7 + 0.0×3.7 + 1×(−1.5) = 2.2\nsigmoid(2.2) = 1 / (1 + e^{−2.2}) = 0.90\nsgn(2.2)     = +1            (total above 0)\nReLU(2.2)    = max(0, 2.2) = 2.2',
				note: 'Hidden 1 of the slide 9 network: inputs 1.0 and 0.0, weights 3.7 and 3.7, bias −1.5 on the constant input 1. The slide computes the sigmoid line. The sgn and ReLU lines apply the other two activations to the same total.'
			},
			extra: 'content',
			examples: [
				{
					slug: 'neuron',
					state: { preset: 'hidden-1' },
					label: 'Hidden 1 of the XOR network',
					note: 'w·x + b, then the sigmoid'
				},
				{
					slug: 'neuron',
					state: { preset: 'umbrella' },
					label: 'Carry an umbrella?',
					note: 'weighted inputs and a sgn activation'
				},
				{
					slug: 'neuron',
					state: { preset: 'relu' },
					label: 'Hidden 2 with ReLU',
					note: 'the same total through ReLU'
				}
			],
			practice: { drills: ['neural-neuron'] },
			questions: [
				{
					question:
						'A neuron has inputs (1.0, 0.0), weights 2.9 and 2.9, and bias −4.5. What does it output with sigmoid? With sgn? With ReLU?',
					answer:
						'0.17, −1 and 0. The total is `1.0×2.9 + 0.0×2.9 + 1×(−4.5) = −1.6`. Sigmoid: `sigmoid(−1.6) = 0.17` (Hidden 2 of the slide 9 network). sgn: −1, because the total is not above 0. ReLU: `max(0, −1.6) = 0`.',
					cite: { deck: 'neural-nets', slide: [8, 9] }
				},
				{
					question:
						'Carry an umbrella? x_{1} = cloudy, x_{2} = forecast says rain, x_{3} = walking far (each 1 or 0). Weights w_{1} = 1, w_{2} = 3, w_{3} = 0.5. Bias b = −2. What does `sgn(w·x + b)` output for x = (1, 0, 1)? For (0, 1, 0)?',
					answer:
						'−1 (no umbrella) for (1, 0, 1): `1 + 0.5 − 2 = −0.5`. +1 (umbrella) for (0, 1, 0): `3 − 2 = 1`. The weights are the slide notes’ example. The notes give no bias value, so b = −2 is chosen here.',
					cite: { deck: 'neural-nets', slide: 3 }
				},
				{
					question: 'True or false: a sgn neuron whose total `w·x + b` is exactly 0 outputs +1.',
					answer: 'False. It fires (+1) only if the total is above 0, else it outputs −1.',
					cite: { deck: 'neural-nets', slide: 3 }
				},
				{
					question: 'Fill in the blank: the bias b sets ______.',
					answer: 'How easily the neuron fires (a built-in lean toward yes or no).',
					cite: { deck: 'neural-nets', slide: 3 }
				},
				{
					question:
						'Fill in the blank: a sigmoid output neuron’s answer means “yes” when its output is above ______.',
					answer: '0.5. The slide 9 output 0.76 means yes.',
					cite: { deck: 'neural-nets', slide: 9 }
				}
			]
		},
		{
			id: 'neural-separability',
			letter: 'b',
			title: 'What a single neuron can and can’t do (linear separability; AND/OR vs. XOR)',
			short: 'Linear separability',
			facts: [
				{
					text: '**Linear separator**: a single neuron draws one straight line and calls one side yes and the other no.',
					cite: { deck: 'neural-nets', slide: 5 }
				},
				{
					text: '**AND and OR**: both work. For AND, one line separates (1, 1) from the other three points. For OR, one line separates (0, 0) from the other three.',
					cite: { deck: 'neural-nets', slide: 5 }
				},
				{
					text: '**XOR**: doesn’t work. XOR is “one or the other but not both”: its two 1s sit on opposite corners from its two 0s, and no single straight line splits them.',
					cite: { deck: 'neural-nets', slide: 5 }
				},
				{
					text: '**Fix for XOR**: combine neurons into layers. The network of slide 9 computes XOR.',
					cite: { deck: 'neural-nets', slide: 5 }
				},
				{
					text: '**Dividing line**: a two-input neuron `sgn(w_{1}x_{1} + w_{2}x_{2} + b)` draws the line `w_{1}x_{1} + w_{2}x_{2} + b = 0`.'
				}
			],
			details: [
				{
					text: '**Classic limitation**: a single neuron cannot compute XOR. This limitation (1969) stalled neural network research for years.',
					cite: { deck: 'neural-nets', slide: 5 }
				},
				{
					text: '**Slide 9 network**: the two-layer network gives about 0.22 for (0, 0), 0.76 for (0, 1) and (1, 0), and about 0.17 for (1, 1). Above 0.5 means yes, so it computes XOR.',
					cite: { deck: 'neural-nets', slide: 9 }
				},
				{
					text: '**Hidden 1 of slide 9**: outputs 0.18, 0.90, 0.90, 1.00 for (0, 0), (0, 1), (1, 0), (1, 1): roughly OR. Computed from the slide’s weights.',
					cite: { deck: 'neural-nets', slide: 9 }
				},
				{
					text: '**Hidden 2 of slide 9**: outputs 0.01, 0.17, 0.17, 0.79 for (0, 0), (0, 1), (1, 0), (1, 1): roughly AND. Computed from the slide’s weights.',
					cite: { deck: 'neural-nets', slide: 9 }
				},
				{
					text: '**AND and OR weights**: w = (1, 1) computes AND with b = −1.5 and OR with b = −0.5.'
				},
				{
					text: '**Perceptron learning rule**: on linearly separable data (AND, OR) it stops making mistakes after finitely many updates. On XOR it never stops.'
				}
			],
			table: {
				caption: 'Outputs of AND, OR and XOR for (x₁, x₂)',
				columns: ['Function', '(0, 0)', '(0, 1)', '(1, 0)', '(1, 1)', 'One straight line?'],
				rows: [
					{
						cells: ['x_{1} and x_{2}', '0', '0', '0', '1', 'Yes'],
						cite: { deck: 'neural-nets', slide: 5 }
					},
					{
						cells: ['x_{1} or x_{2}', '0', '1', '1', '1', 'Yes'],
						cite: { deck: 'neural-nets', slide: 5 }
					},
					{
						cells: ['x_{1} xor x_{2}', '0', '1', '1', '0', 'No'],
						cite: { deck: 'neural-nets', slide: 5 }
					}
				],
				note: '1 is a filled dot on the slide 5 figure, 0 an open dot. The figure puts x_{1} on the vertical axis and x_{2} on the horizontal axis.'
			},
			extra: 'content',
			examples: [
				{
					slug: 'neuron',
					state: { preset: 'and' },
					label: 'x_{1} and x_{2}',
					note: 'one straight line separates the inputs'
				},
				{
					slug: 'neuron',
					state: { preset: 'xor' },
					label: 'x_{1} xor x_{2}',
					note: 'no straight line gets all four points right'
				},
				{
					slug: 'neuron',
					state: { preset: 'learn-xor' },
					label: 'Try to learn XOR',
					note: 'the perceptron rule never settles'
				},
				{
					slug: 'neural-network',
					state: { preset: 'truth-table' },
					label: 'All four inputs: XOR',
					note: 'a hidden layer of two neurons computes XOR'
				}
			],
			questions: [
				{
					question: 'The XOR panel shows a “?”. Which straight line separates x_{1} xor x_{2}?',
					answer:
						'None. XOR’s two 1s sit on opposite corners from its two 0s, and a single neuron draws only one straight line. Combining neurons into layers fixes it: the slide 9 network computes XOR.',
					cite: { deck: 'neural-nets', slide: 5 }
				},
				{
					question:
						'Give weights and a bias for one sgn neuron that outputs +1 for x_{1} AND x_{2} and −1 otherwise.',
					answer:
						'For example w_{1} = w_{2} = 1, b = −1.5. The total is 0.5 for (1, 1), so +1. It is −0.5 for (1, 0) and (0, 1) and −1.5 for (0, 0), so −1. The line `x_{1} + x_{2} = 1.5` is like the AND line of the figure.',
					cite: { deck: 'neural-nets', slide: 5 }
				},
				{
					question: 'Change one number in that neuron so it computes x_{1} OR x_{2}.',
					answer:
						'The bias: b = −0.5. The total is −0.5 for (0, 0), so −1. It is at least 0.5 for every other input, so +1.',
					cite: { deck: 'neural-nets', slide: 5 }
				},
				{
					question: 'True or false: with the right weights, a single neuron can compute XOR.',
					answer: 'False. No single straight line separates XOR’s 1s from its 0s.',
					cite: { deck: 'neural-nets', slide: 5 }
				},
				{
					question:
						'True or false: a network with one hidden layer of two sigmoid neurons can compute XOR.',
					answer:
						'True. The slide 9 network has two hidden sigmoid neurons and one sigmoid output. It gives 0.22, 0.76, 0.76, 0.17 for (0, 0), (0, 1), (1, 0), (1, 1).',
					cite: { deck: 'neural-nets', slide: 9 }
				},
				{
					question: 'In the slide 9 network, what do the two hidden neurons compute?',
					answer:
						'Roughly OR and AND (computed from the slide’s weights). Hidden 1 is above 0.5 whenever an input is 1, and Hidden 2 only for (1, 1). The output weighs them 4.5 and −5.2: roughly OR and not AND, which is XOR.',
					cite: { deck: 'neural-nets', slide: 9 }
				},
				{
					question:
						'TensorFlow Playground demo: circle data with 0 hidden layers, then 1. What happens?',
					answer:
						'It fails with 0 hidden layers and succeeds with one hidden layer of 3–4 neurons. As slide 5 predicts, one straight line cannot separate the inner circle from the ring around it.',
					cite: { deck: 'neural-nets', slide: 18 }
				},
				{
					question: 'Fill in the blank: a single neuron is a linear ______.',
					answer: 'Separator: it draws one straight line and calls one side yes and the other no.',
					cite: { deck: 'neural-nets', slide: 5 }
				}
			]
		},
		{
			id: 'neural-multilayer',
			letter: 'c',
			title:
				'Multilayer networks: input, hidden, output layers; why a nonlinear activation function is needed',
			short: 'Multilayer networks',
			facts: [
				{
					text: '**Input, hidden, output layers**: the input layer is the raw features. Each hidden neuron weighs all the outputs of the previous layer. The output layer is the answer.',
					cite: { deck: 'neural-nets', slide: 7 }
				},
				{
					text: '**Hidden neurons**: they learn what to detect. Nobody hand-designs them.',
					cite: { deck: 'neural-nets', slide: 7 }
				},
				{
					text: '**Nonlinear activation**: without it, stacked layers collapse into one weighted sum, so ten layers are no better than one. It bends the output, so extra layers can build more complex shapes.',
					cite: { deck: 'neural-nets', slide: 8 }
				},
				{
					text: '**Step, sigmoid, ReLU**: each new activation fixed a problem with the one before it. Step: slope 0 everywhere. Sigmoid: the slope fades in deep nets. ReLU: slope 1 for positive inputs.',
					cite: { deck: 'neural-nets', slide: 8 }
				},
				{
					text: '**Forward pass**: runs the network from inputs to outputs, layer by layer.',
					cite: { deck: 'neural-nets', slide: 9 }
				}
			],
			details: [
				{
					text: '**“Deep” learning**: many hidden layers.',
					cite: { deck: 'neural-nets', slide: 7 }
				},
				{
					text: '**Weight count**: every line in the slide 7 picture is a weight. Its layers of 3, 4, 4, and 1 neurons give `3×4 + 4×4 + 4×1 = 32`.',
					cite: { deck: 'neural-nets', slide: 7 }
				},
				{
					text: '**Representations**: training finds useful features. These learned internal descriptions are called representations.',
					cite: { deck: 'neural-nets', slide: 7 }
				},
				{
					text: '**Stacked weighted sums**: a weighted sum of weighted sums is another weighted sum. That is why layers without an activation function collapse into one.',
					cite: { deck: 'neural-nets', slide: 8 }
				},
				{
					text: '**Vanishing gradient**: backprop multiplies slopes layer by layer. Sigmoid’s steepest slope is only 0.25, so across ten layers the signal shrinks by about 0.25^{10}, one in a million.',
					cite: { deck: 'neural-nets', slide: 8 }
				},
				{
					text: '**Dead ReLU**: a neuron stuck on negative inputs has slope 0.',
					cite: { deck: 'neural-nets', slide: 8 }
				},
				{
					text: '**Capacity**: set by width and depth. More hidden neurons give a more flexible decision boundary and a bigger risk of fitting noise. The slide shows one hidden layer with 3, 6, and 20 neurons.',
					cite: { deck: 'neural-nets', slide: 10 }
				}
			],
			table: {
				caption: 'Activation functions',
				columns: ['Activation', 'Output', 'Slope', 'Effect on learning'],
				rows: [
					{
						cells: [
							'Step (sgn)',
							'+1 if the total is above 0, else −1',
							'0 everywhere',
							'Nothing to learn from: a small change to a weight changes nothing'
						],
						cite: { deck: 'neural-nets', slide: 8 }
					},
					{
						cells: [
							'Sigmoid',
							'`1 / (1 + e^{−x})`, between 0 and 1',
							'At most 0.25 (at x = 0); flat at both ends',
							'Smooth, but the slope fades in deep nets (vanishing gradient)'
						],
						cite: { deck: 'neural-nets', slide: 8 }
					},
					{
						cells: [
							'ReLU',
							'`max(0, x)`',
							'1 for positive inputs, 0 for negative',
							'The signal survives through many layers; cheap; today’s default'
						],
						cite: { deck: 'neural-nets', slide: 8 }
					}
				]
			},
			code: {
				label: 'Forward pass',
				text: 'Hidden 1: sigmoid(1.0×3.7 + 0.0×3.7 + 1×(−1.5)) = sigmoid(2.2) = 0.90\nHidden 2: sigmoid(1.0×2.9 + 0.0×2.9 + 1×(−4.5)) = sigmoid(−1.6) = 0.17\nOutput:   sigmoid(0.90×4.5 + 0.17×(−5.2) + 1×(−2.0)) = sigmoid(1.17) = 0.76\n\nInput (1, 0) → 0.76 ≈ yes. This tiny net computes XOR!',
				note: 'The 2-2-1 sigmoid network of slide 9 turns input (1, 0) into 0.76. The 1 in each sum is the constant input that carries the neuron’s bias.'
			},
			extra: 'content',
			examples: [
				{
					slug: 'neural-network',
					state: { preset: 'slide-9' },
					label: 'Input (1, 0)',
					note: 'the forward pass, neuron by neuron'
				},
				{
					slug: 'neural-network',
					state: { preset: 'weight-count' },
					label: 'Weights in a 3-4-4-1 network',
					note: 'input, hidden and output layers and their weights'
				},
				{
					slug: 'neural-network',
					state: { preset: 'no-activation' },
					label: 'The same weights without activations',
					note: 'the layers collapse into one weighted sum'
				},
				{
					slug: 'neural-network',
					state: { preset: 'circle-no-hidden' },
					label: 'Circle with no hidden layer',
					note: 'one neuron draws one straight line'
				}
			],
			questions: [
				{
					question: 'Why add a nonlinearity?',
					answer:
						'Without an activation function, stacked layers collapse into one weighted sum. A weighted sum of weighted sums is another weighted sum, so extra layers add nothing.',
					cite: { deck: 'neural-nets', slide: 8 }
				},
				{
					question:
						'Layer 1 computes `h = 2x + 1` and layer 2 computes `y = 3h − 1`, with no activation function. Which single layer gives the same y?',
					answer: 'One neuron with weight 6 and bias 2: `y = 3(2x + 1) − 1 = 6x + 2`.',
					cite: { deck: 'neural-nets', slide: 8 }
				},
				{
					question:
						'How many weights does a fully connected network with layers of 3, 4, 4, and 1 neurons have?',
					answer:
						'32. Every line in the picture is a weight: `3×4 + 4×4 + 4×1 = 32`. With one bias for each hidden and output neuron (`4 + 4 + 1 = 9`), there are 41 parameters.',
					cite: { deck: 'neural-nets', slide: 7 }
				},
				{
					question:
						'The slide 9 network gives 0.76 for input (1, 0). What does it give for the other inputs?',
					answer:
						'About 0.22 for (0, 0) and about 0.17 for (1, 1): both no. (0, 1) gives the same as (1, 0), 0.76: yes. The network computes XOR.',
					cite: { deck: 'neural-nets', slide: 9 }
				},
				{
					question: 'Why did ReLU replace sigmoid as the default activation?',
					answer:
						'ReLU has slope 1 for positive inputs, so the signal passes through many layers, and it is cheap to compute. Sigmoid’s slope fades in deep nets: the vanishing gradient.',
					cite: { deck: 'neural-nets', slide: 8 }
				},
				{
					question: 'True or false: the features that hidden neurons detect are designed by hand.',
					answer:
						'False. Hidden neurons learn what to detect during training. Nobody tells them what to look for.',
					cite: { deck: 'neural-nets', slide: 7 }
				},
				{
					question: 'Fill in the blank: “deep” learning means many ______ layers.',
					answer: 'Hidden.',
					cite: { deck: 'neural-nets', slide: 7 }
				},
				{
					question:
						'Fill in the blank: the slope of the step function is ______ everywhere, so gradient descent gets no signal from it.',
					answer:
						'0. A small change to a weight changes nothing. Sigmoid fixed that by being smooth.',
					cite: { deck: 'neural-nets', slide: 8 }
				}
			]
		},
		{
			id: 'neural-softmax',
			letter: 'd',
			title: 'Multi-class output: softmax',
			short: 'Softmax',
			facts: [
				{
					text: '**Multi-class output**: the output layer has one neuron per class. Each gives a raw score, a “logit”. Raw scores can be negative and don’t sum to anything.',
					cite: { deck: 'neural-nets', slide: 11 }
				},
				{
					text: '**Softmax**: turns the scores into probabilities. `softmax(z_{i}) = e^{z_{i}} / Σ_{j} e^{z_{j}}`.',
					cite: { deck: 'neural-nets', slide: 12 }
				},
				{
					text: '**Softmax steps**: step 1 exponentiates, so every value is positive and the gaps widen. Step 2 divides by the total, so the results sum to 1.',
					cite: { deck: 'neural-nets', slide: 12 }
				},
				{
					text: '**Class order**: never changes. The biggest score always gets the biggest probability.',
					cite: { deck: 'neural-nets', slide: 12 }
				},
				{
					text: '**Smooth argmax**: softmax is “soft” because it is a smooth version of argmax. Argmax gives the top score all the weight. Softmax gives it most of the weight.',
					cite: { deck: 'neural-nets', slide: 12 }
				}
			],
			details: [
				{
					text: '**Temperature**: divides the scores by a number T before softmax. T below 1 makes the winner even more dominant, and T above 1 flattens the probabilities.',
					cite: { deck: 'neural-nets', slide: 12 }
				},
				{
					text: '**Language models**: a language model ends in a softmax over its whole vocabulary (~50,000 tokens). It gives a probability for every possible next token.',
					cite: { deck: 'neural-nets', slide: 12 }
				},
				{
					text: '**Confidently wrong**: a softmax always outputs probabilities that sum to 1, even for inputs the model knows nothing about. So networks can be confidently wrong.',
					cite: { deck: 'neural-nets', slide: 20 }
				}
			],
			terms: [
				{
					term: 'Logit',
					meaning: 'The raw score one output neuron gives for its class; it can be negative.',
					cite: { deck: 'neural-nets', slide: 11 }
				},
				{
					term: 'Softmax',
					meaning:
						'Turns scores into probabilities: exponentiate each score, then divide by the total.',
					cite: { deck: 'neural-nets', slide: 12 }
				},
				{
					term: 'Argmax',
					meaning: 'Pick the class with the largest score.',
					cite: { deck: 'neural-nets', slide: [11, 12] }
				},
				{
					term: 'Temperature T',
					meaning: 'Divides the scores before softmax: T below 1 sharpens, T above 1 flattens.',
					cite: { deck: 'neural-nets', slide: 12 }
				}
			],
			table: {
				caption: 'Softmax of the Cat, Dog and Truck scores',
				columns: ['Class', 'Score z', 'e^{z}', 'Softmax'],
				rows: [
					{ cells: ['Cat', '2.0', '7.39', '0.705'], cite: { deck: 'neural-nets', slide: 12 } },
					{ cells: ['Dog', '1.0', '2.72', '0.259'], cite: { deck: 'neural-nets', slide: 12 } },
					{ cells: ['Truck', '−1.0', '0.37', '0.035'], cite: { deck: 'neural-nets', slide: 12 } },
					{ cells: ['Total', '', '10.48', '1.000'], cite: { deck: 'neural-nets', slide: 12 } }
				],
				note: 'The scores of slide 11, turned into probabilities on slide 12. Cat gets 0.705: about 70 percent sure it is a cat. The rounded values add to 0.999. The exact probabilities sum to 1.'
			},
			extra: 'content',
			examples: [
				{
					slug: 'neural-network',
					state: { preset: 'cat-dog-truck' },
					label: 'Cat, Dog, Truck',
					note: 'softmax of the scores step by step: e^{z}, the total, divide'
				},
				{
					slug: 'neural-network',
					state: { preset: 'cold' },
					label: 'Temperature T = 0.5',
					note: 'the same scores divided by T before softmax'
				},
				{
					slug: 'neural-network',
					state: { preset: 'three-classes' },
					label: 'Three classes with a softmax output',
					note: 'a network with one output per class'
				}
			],
			practice: { drills: ['neural-softmax'] },
			questions: [
				{
					question: 'How confident is a score of 2.0?',
					answer:
						'A raw score alone doesn’t say: scores can be negative and don’t sum to anything. Softmax turns the scores 2.0, 1.0, −1.0 into probabilities. The 2.0 becomes 0.705: about 70 percent sure it is a cat.',
					cite: { deck: 'neural-nets', slide: [11, 12] }
				},
				{
					question: 'Compute the softmax of the scores 1.0 and 0.0.',
					answer:
						'0.731 and 0.269. `e^{1.0} = 2.72` and `e^{0.0} = 1`, so the total is 3.72. The probabilities are `2.72 / 3.72 = 0.731` and `1 / 3.72 = 0.269`.',
					cite: { deck: 'neural-nets', slide: 12 }
				},
				{
					question: 'Three classes all have the score 1.0. What does softmax give?',
					answer: '1/3 each: equal scores get equal probabilities.',
					cite: { deck: 'neural-nets', slide: 12 }
				},
				{
					question:
						'Divide the scores 2.0, 1.0, −1.0 by T = 2 before softmax. What are the probabilities?',
					answer:
						'0.547, 0.331, 0.122. `z/T` = 1.0, 0.5, −0.5 and `e^{z/T}` = 2.718, 1.649, 0.607, total 4.974. Flatter than 0.705, 0.259, 0.035: T above 1 flattens the probabilities.',
					cite: { deck: 'neural-nets', slide: 12 }
				},
				{
					question: 'True or false: softmax can change which class has the largest score.',
					answer: 'False. The biggest score always gets the biggest probability.',
					cite: { deck: 'neural-nets', slide: 12 }
				},
				{
					question:
						'True or false: adding the same number c to every score leaves the softmax unchanged.',
					answer:
						'True. Every e^{z_{i}} is multiplied by the same factor e^{c}, which cancels when dividing by the total.',
					cite: { deck: 'neural-nets', slide: 12 }
				},
				{
					question: 'What is the difference between argmax and softmax?',
					answer:
						'Argmax picks the largest score, giving it all the weight. Softmax gives the largest score most of the weight and every class a probability, all summing to 1.',
					cite: { deck: 'neural-nets', slide: 12 }
				},
				{
					question:
						'Fill in the blank: the raw score an output neuron gives for its class is called a ______.',
					answer: 'Logit.',
					cite: { deck: 'neural-nets', slide: 11 }
				}
			]
		},
		{
			id: 'neural-gradient-descent',
			letter: 'e',
			title: 'Loss and gradient descent (conceptual); the role of the learning rate',
			short: 'Loss and gradient descent',
			facts: [
				{
					text: '**Loss**: one number scoring how bad the predictions are. Training makes it small.',
					cite: { deck: 'neural-nets', slide: 13 }
				},
				{
					text: '**Cross-entropy**: `loss = −ln(probability given to the correct class)`. Confident and right gives a loss near 0, confident and wrong a huge one.',
					cite: { deck: 'neural-nets', slide: 13 }
				},
				{
					text: '**Loss landscape**: the loss depends on all the weights. It can be pictured as a landscape whose height is the loss.',
					cite: { deck: 'neural-nets', slide: 14 }
				},
				{
					text: '**Gradient descent**: the gradient points uphill, so step the other way and repeat: `w ← w − α · gradient`.',
					cite: { deck: 'neural-nets', slide: 14 }
				},
				{
					text: '**Learning rate α**: the step size. Too big overshoots and bounces, too small crawls. It is chosen by us, not learned (a hyperparameter).',
					cite: { deck: 'neural-nets', slide: [14, 16] }
				}
			],
			details: [
				{
					text: '**Loss values**: probability 0.99 gives a loss of 0.01, 0.70 gives 0.36, and 0.01 gives 4.6. For the slide 12 cat, `−ln(0.705) = 0.35`.',
					cite: { deck: 'neural-nets', slide: 13 }
				},
				{
					text: '**Cross-entropy with softmax**: used together because the gradients behave much better.',
					cite: { deck: 'neural-nets', slide: 13 }
				},
				{
					text: '**LLM training**: LLMs train on the same loss, with the actual next word as the correct class.',
					cite: { deck: 'neural-nets', slide: 13 }
				},
				{
					text: '**Real networks**: millions to billions of weights. Their landscape cannot be drawn, but the same idea works.',
					cite: { deck: 'neural-nets', slide: 14 }
				},
				{
					text: '**Perceptron learning rule**: predict `y′ = sgn(w·x + b)`, compare y′ with the true label y, then nudge `w ← w + α(y − y′)x`. α is the learning rate: the size of each nudge.',
					cite: { deck: 'neural-nets', slide: 6 }
				},
				{
					text: '**Training pattern**: predict, measure the error, adjust the weights. Every neural network uses it. Gradient descent is the same pattern with a smoother error signal.',
					cite: { deck: 'neural-nets', slide: 6 }
				}
			],
			terms: [
				{
					term: 'Loss',
					meaning: 'One number scoring how bad the predictions are; training makes it small.',
					cite: { deck: 'neural-nets', slide: 13 }
				},
				{
					term: 'Cross-entropy',
					meaning: '`loss = −ln(probability given to the correct class)`.',
					cite: { deck: 'neural-nets', slide: 13 }
				},
				{
					term: 'Gradient',
					meaning: 'The direction in which the loss goes uphill, with one entry per weight.',
					cite: { deck: 'neural-nets', slide: 14 }
				},
				{
					term: 'Learning rate α',
					meaning:
						'The step size of each update (on slide 6, the size of each nudge in the perceptron rule).',
					cite: { deck: 'neural-nets', slide: 14 }
				}
			],
			table: {
				caption: 'Gradient descent on loss = w² for six learning rates',
				columns: ['α', 'One step', 'What happens'],
				rows: [
					{ cells: ['0.01', '`w ← 0.98w`', 'Crawls: 2 percent closer to the minimum per step'] },
					{
						cells: [
							'0.15 (slide 14)',
							'`w ← 0.7w`',
							'Steady descent; each step smaller as the slope flattens'
						],
						cite: { deck: 'neural-nets', slide: 14 }
					},
					{ cells: ['0.5', '`w ← 0`', 'Reaches the minimum in one step'] },
					{
						cells: ['0.9', '`w ← −0.8w`', 'Overshoots: w changes sign every step but still shrinks']
					},
					{ cells: ['1.0', '`w ← −w`', 'Bounces between −2.5 and 2.5 forever'] },
					{ cells: ['1.1', '`w ← −1.2w`', 'Overshoots further every step: diverges'] }
				],
				note: 'Every row starts at w = −2.5. The gradient of w² is 2w, so one step is `w ← w − α·2w = (1 − 2α)w`.'
			},
			code: {
				label: 'Gradient descent on loss = w² with α = 0.15',
				text: 'gradient of w² = 2w\nw ← w − α · gradient = w − 0.15 × 2w = 0.7w\n\nstep   w           loss = w²\n0      −2.5        6.25\n1      −1.75       3.0625\n2      −1.225      1.5006\n3      −0.8575     0.7353\n4      −0.60025    0.3603\n5      −0.420175   0.1765',
				note: 'The slide 14 chart: loss = w² with α = 0.15 (from the notes), starting at w = −2.5. Each step is smaller as the slope flattens.'
			},
			extra: 'content',
			examples: [
				{
					slug: 'gradient-descent',
					state: { preset: 'slide-14' },
					label: 'The slide’s six dots: α = 0.15',
					note: 'gradient descent on loss = w²'
				},
				{
					slug: 'gradient-descent',
					state: { preset: 'too-small' },
					label: 'Too small: α = 0.01',
					note: 'slow progress'
				},
				{
					slug: 'gradient-descent',
					state: { preset: 'diverge' },
					label: 'Too big: α = 1.1',
					note: 'the steps grow and w diverges'
				},
				{
					slug: 'neural-network',
					state: { preset: 'wrong-class' },
					label: 'Confident and wrong',
					note: 'the cross-entropy loss −ln p'
				}
			],
			questions: [
				{
					question:
						'Take one gradient-descent step on loss = w² from w = −2.5 with α = 0.15. What is the new w?',
					answer:
						'−1.75. The gradient is `2w = −5`, so `w ← −2.5 − 0.15 × (−5) = −1.75`. The loss drops from 6.25 to 3.0625 (the second dot on the slide 14 chart).',
					cite: { deck: 'neural-nets', slide: 14 }
				},
				{
					question: 'What happens if the learning rate is too big? Too small?',
					answer:
						'Too big overshoots the valley and bounces (and can diverge). Too small crawls and takes forever.',
					cite: { deck: 'neural-nets', slide: 14 }
				},
				{
					question:
						'True or false: the gradient points in the direction in which the loss goes down.',
					answer:
						'False. The gradient points uphill. Gradient descent steps the other way: `w ← w − α · gradient`.',
					cite: { deck: 'neural-nets', slide: 14 }
				},
				{
					question:
						'The network gives the correct class probability 0.5. What is the cross-entropy loss?',
					answer: '`−ln(0.5) = 0.69`.',
					cite: { deck: 'neural-nets', slide: 13 }
				},
				{
					question:
						'The slide 12 network gives Dog 0.259. If the image is a dog, what is the loss? And if it is a cat?',
					answer:
						'Dog: `−ln(0.259) = 1.35`. Cat: `−ln(0.705) = 0.35`. The less probability the correct class gets, the bigger the loss.',
					cite: { deck: 'neural-nets', slide: [12, 13] }
				},
				{
					question: 'Why is cross-entropy used with softmax rather than squared error?',
					answer: 'Its gradients behave much better.',
					cite: { deck: 'neural-nets', slide: 13 }
				},
				{
					question:
						'Perceptron rule with α = 0.5, w = (0, 0), x = (1, 0), true label y = +1, prediction y′ = −1. What is the new w?',
					answer:
						'(1, 0): `w ← w + α(y − y′)x = (0, 0) + 0.5 × 2 × (1, 0) = (1, 0)`. w moves toward x, so `w·x` is larger next time. A correct prediction (y = y′) leaves w unchanged.',
					cite: { deck: 'neural-nets', slide: 6 }
				},
				{
					question: 'Fill in the blank: in `w ← w − α · gradient`, α is the ______.',
					answer: 'Learning rate: the step size.',
					cite: { deck: 'neural-nets', slide: 14 }
				}
			]
		},
		{
			id: 'neural-sgd-backprop',
			letter: 'f',
			title: 'Stochastic gradient descent and backpropagation (conceptual)',
			short: 'SGD and backprop',
			facts: [
				{
					text: '**Backpropagation**: gradient descent needs the gradient for every weight. Backprop gets them all with the chain rule.',
					cite: { deck: 'neural-nets', slide: 15 }
				},
				{
					text: '**Forward and backward passes**: forward computes the prediction and the loss. Backward sends the blame back, layer by layer, getting every weight’s gradient.',
					cite: { deck: 'neural-nets', slide: 15 }
				},
				{
					text: '**Cost of backprop**: roughly two passes through the network, no matter how many weights there are. That efficiency made training deep networks practical.',
					cite: { deck: 'neural-nets', slide: 15 }
				},
				{
					text: '**Stochastic gradient descent**: updates on small random batches instead of all the data. Noisy, but cheap and fast.',
					cite: { deck: 'neural-nets', slide: 16 }
				},
				{
					text: '**Batch and epoch**: a batch is a small random chunk of the training data used for one weight update. An epoch is one full pass through the training set.',
					cite: { deck: 'neural-nets', slide: 16 }
				},
				{
					text: '**Hyperparameters**: batch size, learning rate, and number of epochs. They are chosen by us, not learned.',
					cite: { deck: 'neural-nets', slide: 16 }
				}
			],
			details: [
				{
					text: '**Gradient of a weight**: how much the loss changes if that weight is nudged. With millions to billions of weights, testing them one at a time is hopeless.',
					cite: { deck: 'neural-nets', slide: 15 }
				},
				{
					text: '**Frameworks**: PyTorch and TensorFlow do backprop automatically.',
					cite: { deck: 'neural-nets', slide: 15 }
				},
				{
					text: '**“Stochastic”**: means random.',
					cite: { deck: 'neural-nets', slide: 16 }
				},
				{
					text: '**Gradient of a batch**: it points roughly the right way. Each step is cheap, so many more steps can be taken.',
					cite: { deck: 'neural-nets', slide: 16 }
				},
				{
					text: '**LLM training**: the same recipe is used to train LLMs, at enormous scale.',
					cite: { deck: 'neural-nets', slide: 16 }
				},
				{
					text: '**LLM ingredients**: an LLM is built from the same ingredients: weights, softmax, cross-entropy, backprop + SGD. New: embeddings and attention.',
					cite: { deck: 'neural-nets', slide: 21 }
				}
			],
			terms: [
				{
					term: 'Forward pass',
					meaning: 'Running the network from inputs to outputs: the prediction and the loss.',
					cite: { deck: 'neural-nets', slide: 15 }
				},
				{
					term: 'Backpropagation',
					meaning:
						'A backward pass that sends the blame back with the chain rule, getting every weight’s gradient.',
					cite: { deck: 'neural-nets', slide: 15 }
				},
				{
					term: 'Stochastic gradient descent (SGD)',
					meaning:
						'Gradient descent with one update per small random batch instead of all the data.',
					cite: { deck: 'neural-nets', slide: 16 }
				},
				{
					term: 'Batch',
					meaning:
						'A small random chunk of the training data used for one weight update (e.g., 32–256 examples).',
					cite: { deck: 'neural-nets', slide: 16 }
				},
				{
					term: 'Epoch',
					meaning: 'One full pass through the training set; training repeats for many epochs.',
					cite: { deck: 'neural-nets', slide: 16 }
				},
				{
					term: 'Hyperparameter',
					meaning:
						'A setting chosen by us, not learned: batch size, learning rate, number of epochs.',
					cite: { deck: 'neural-nets', slide: 16 }
				}
			],
			table: {
				caption: 'Gradient descent on all the data vs. on batches',
				columns: ['', 'Gradient descent on all the data', 'Stochastic gradient descent'],
				rows: [
					{
						cells: [
							'Data for one update',
							'The whole training set',
							'One small random batch (e.g., 32–256 examples)'
						],
						cite: { deck: 'neural-nets', slide: 16 }
					},
					{
						cells: ['Cost of one update', 'Too slow, and unnecessary', 'Cheap'],
						cite: { deck: 'neural-nets', slide: 16 }
					},
					{
						cells: [
							'Gradient',
							'The exact gradient of the training loss',
							'Noisy, but points roughly the right way'
						],
						cite: { deck: 'neural-nets', slide: 16 }
					},
					{ cells: ['Updates per epoch', '1', 'Training-set size ÷ batch size (rounded up)'] }
				]
			},
			code: {
				kind: 'pseudocode',
				label: 'Training a network with backprop and SGD',
				text: 'start with random weights\nrepeat for many epochs:                (one epoch = one full pass)\n    cut the training set into small random batches\n    for each batch:\n        forward:  compute the predictions and the loss\n        backward: send the blame back, getting every weight’s gradient\n        for every weight: w ← w − α · gradient',
				note: 'Put together from slides 6 (predict, measure the error, adjust), 14 (the gradient-descent update), 15 (backprop) and 16 (batches and epochs).'
			},
			extra: 'content',
			examples: [
				{
					slug: 'gradient-descent',
					state: { preset: 'batches-32' },
					label: '1,000 examples, batches of 32',
					note: 'mini-batches, updates per epoch and epochs'
				},
				{
					slug: 'neural-network',
					state: { preset: 'train-xor' },
					label: 'Learn XOR with a 2-2-1 network',
					note: 'forward and backward passes'
				},
				{
					slug: 'neural-network',
					state: { preset: 'circle-full-batch' },
					label: 'Circle, one batch of all 100 points',
					note: 'one update per epoch against ten'
				}
			],
			questions: [
				{
					question: 'Why is backpropagation needed?',
					answer:
						'Gradient descent needs the gradient for every weight, millions to billions of them. Backprop gets them all in one forward and one backward pass: about two passes, no matter how many weights there are.',
					cite: { deck: 'neural-nets', slide: 15 }
				},
				{
					question:
						'A training set has 10,000 examples and the batch size is 100. How many weight updates are in one epoch? In 5 epochs?',
					answer: '100 updates per epoch (`10,000 / 100`, one per batch) and 500 in 5 epochs.',
					cite: { deck: 'neural-nets', slide: 16 }
				},
				{
					question: 'True or false: the learning rate is learned by backpropagation.',
					answer: 'False. The learning rate is a hyperparameter, chosen by us, not learned.',
					cite: { deck: 'neural-nets', slide: 16 }
				},
				{
					question:
						'True or false: stochastic gradient descent computes the gradient on all the training data before each update.',
					answer: 'False. It updates on small random batches: noisy, but cheap and fast.',
					cite: { deck: 'neural-nets', slide: 16 }
				},
				{
					question: 'True or false: backpropagation computes the gradient of one weight at a time.',
					answer: 'False. One backward pass gives every weight’s gradient.',
					cite: { deck: 'neural-nets', slide: 15 }
				},
				{
					question: 'Do brains learn by backprop?',
					answer:
						'Nobody has shown that. Backprop is an engineering method, not a model of the brain.',
					cite: { deck: 'neural-nets', slide: 4 }
				},
				{
					question:
						'Fill in the blank: one full pass through the training set is called an ______.',
					answer: 'Epoch.',
					cite: { deck: 'neural-nets', slide: 16 }
				},
				{
					question:
						'Fill in the blank: backprop passes the blame backward layer by layer using the ______ rule from calculus.',
					answer: 'Chain.',
					cite: { deck: 'neural-nets', slide: 15 }
				}
			]
		}
	]
};
