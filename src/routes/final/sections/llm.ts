/** Final review sheet, part 7: Large language models. The text format is described in ../sheet.ts. */
import type { FinalSection } from '../sheet-types';

export const section: FinalSection = {
	id: 'llm',
	number: 7,
	title: 'Large language models',
	items: [
		{
			id: 'llm-next-token',
			letter: 'a',
			title:
				'Core idea: predict the next token; generate by predict, pick, append; why the text “labels itself”',
			short: 'Next-token prediction',
			facts: [
				{
					text: '**Next-token prediction**: an LLM does what phone autocomplete does, with a far better predictor. Its output is a probability for every possible next token.',
					cite: { deck: 'llm', slide: 4 }
				},
				{
					text: '**Predict, pick, append**: predict next-token probabilities, pick one token, append it to the text, then repeat. Each new token needs another pass through the model.',
					cite: { deck: 'llm', slide: 5 }
				},
				{
					text: '**The text labels itself**: no human labeling, because the next word in the text is the answer. That is why LLMs can learn from huge amounts of internet text.',
					cite: { deck: 'llm', slide: 8 }
				},
				{
					text: '**Self-supervised learning**: any text is training data, and one passage gives many examples. A sentence of n tokens gives n − 1 (context, target) pairs.',
					cite: { deck: 'llm', slide: 8 }
				},
				{
					text: '**Power of predicting words**: to predict text well, a model must absorb grammar, facts, and patterns of reasoning.',
					cite: { deck: 'llm', slide: 6 }
				},
				{
					text: '**Training loop**: batch of text → predict the next token at every position → cross-entropy loss → backprop → SGD update.',
					cite: { deck: 'llm', slide: 30 }
				}
			],
			details: [
				{
					text: '**Next-word probabilities**: illustrative values for “The cat sat on the ___” are mat 0.40, floor 0.25, sofa 0.15, roof 0.10, bed 0.05, other 0.05.',
					cite: { deck: 'llm', slide: 4 }
				},
				{
					text: '**Softmax output**: the probabilities come from a softmax over the vocabulary, about 50,000 tokens for GPT-2.',
					cite: { deck: 'llm', slide: 4 }
				},
				{
					text: '**Completion prompts**: “The capital of France is ___” → Paris. “She poured the water, so the glass was ___” → full. “12 + 7 = ___” → 19. “def add(a, b): return ___” → a + b.',
					cite: { deck: 'llm', slide: 6 }
				},
				{
					text: '**Statistical patterns**: the model learns statistical patterns from text. It does not look facts up.',
					cite: { deck: 'llm', slide: 6 }
				},
				{
					text: '**Loss values**: the loss at a position is `−ln(p)`, where p is the probability given to the true next token. p = 0.90 gives 0.11, 0.40 gives 0.92, and 0.01 gives 4.61.',
					cite: { deck: 'llm', slide: 30 }
				},
				{
					text: '**Predictions per pass**: with the causal mask, one pass over n tokens gives a prediction at every position.',
					cite: { deck: 'llm', slide: 30 }
				},
				{
					text: '**Classifier’s ingredients**: an LLM uses a classifier’s weights, softmax, cross-entropy, and backprop + SGD. New: embeddings and attention.',
					cite: { deck: 'neural-nets', slide: 21 }
				},
				{
					text: '**LLM pipeline**: text as tokens (vectors) → many layers (transformer) → softmax over ~50,000 tokens.',
					cite: { deck: 'neural-nets', slide: 21 }
				}
			],
			terms: [
				{
					term: 'Autoregressive generation',
					meaning:
						'Producing text one token at a time: predict the next-token probabilities, pick a token, append it, run the model again.',
					cite: { deck: 'llm', slide: 5 }
				},
				{
					term: 'Self-supervised learning',
					meaning:
						'Training where the labels come from the data itself: the target for each prefix of a text is its next token.',
					cite: { deck: 'llm', slide: 8 }
				},
				{
					term: 'Cross-entropy loss',
					meaning: '`−ln(p)`, where p is the probability given to the true next token.',
					cite: { deck: 'llm', slide: 30 }
				}
			],
			table: {
				caption: 'The text labels itself',
				columns: ['Context so far', 'Target'],
				rows: [
					{ cells: ['The', 'cat'], cite: { deck: 'llm', slide: 8 } },
					{ cells: ['The cat', 'sat'], cite: { deck: 'llm', slide: 8 } },
					{ cells: ['The cat sat', 'on'], cite: { deck: 'llm', slide: 8 } },
					{ cells: ['The cat sat on', 'the'], cite: { deck: 'llm', slide: 8 } }
				],
				note: 'From slide 8. Every prefix is a context. The next word is its target.'
			},
			code: {
				kind: 'pseudocode',
				label: 'Predict, pick, append',
				text: 'text ← "The cat sat"\nrepeat:\n    probabilities ← model(text)     # blocks × N → softmax\n    token ← pick(probabilities)     # greedy, sampling, temperature, top-k, top-p\n    text ← text + token             # append, then run the model again\n\n"The cat sat" → on    "The cat sat on" → the    "The cat sat on the" → mat',
				note: 'The loop of slide 5. The comments follow the pipeline of slide 38: blocks × N → softmax → pick a token → append.'
			},
			extra: 'content',
			examples: [
				{
					slug: 'decoding',
					state: { preset: 'slide-5' },
					label: 'Predict, pick, append',
					note: 'greedy decoding one pass per token, and the training pairs a text gives'
				},
				{
					slug: 'decoding',
					state: { preset: 'slide-4' },
					label: 'Next-word probabilities',
					note: 'a distribution over the next word'
				}
			],
			questions: [
				{
					question: 'What is a GPT trained to do, and what is the loss?',
					answer:
						'Predict the next token. The loss is cross-entropy: −ln of the probability the model gave the true next token, at every position.',
					cite: { deck: 'llm', slide: 38 }
				},
				{
					question:
						'What does the loss look like if the model gave probability 0.01 to the right word?',
					answer:
						'About 4.6, very large: `−ln 0.01 = 4.61`. Probability 0.40 gives 0.92 and 0.90 gives 0.11.',
					cite: { deck: 'llm', slide: 30 }
				},
				{
					question: 'When an LLM is trained with cross-entropy, what is the “correct class”?',
					answer:
						'The actual next word at each position of the text. The loss is −ln of the probability the model gave it.',
					cite: { deck: 'neural-nets', slide: 13 }
				},
				{
					question:
						'How many training examples does “The cat sat on the mat” give, one token per word?',
					answer:
						'Five: n tokens give n − 1 pairs. The → cat, The cat → sat, The cat sat → on, The cat sat on → the, The cat sat on the → mat.',
					cite: { deck: 'llm', slide: 8 }
				},
				{
					question:
						'True or false: training a language model on next-token prediction needs humans to label each example.',
					answer:
						'False. The label is the next token of the text itself (self-supervised learning), so any text is training data.',
					cite: { deck: 'llm', slide: 8 }
				},
				{
					question:
						'Fill in the blanks: to generate text, the model repeats three steps: ____, ____, ____.',
					answer: 'Predict, pick, append.',
					cite: { deck: 'llm', slide: 5 }
				},
				{
					question: 'Why do long answers take longer to generate?',
					answer: 'Each new token needs another pass through the model.',
					cite: { deck: 'llm', slide: 5 }
				},
				{
					question: 'Why is predicting the next word so powerful?',
					answer:
						'Doing it well requires absorbing grammar, facts, common sense, arithmetic, and code conventions from text. The model still only learns statistical patterns, so it can be wrong in fluent ways.',
					cite: { deck: 'llm', slide: 6 }
				}
			]
		},
		{
			id: 'llm-tokens',
			letter: 'b',
			title:
				'Tokens and byte-pair encoding (why subword tokens); positional information, embeddings',
			short: 'Tokens and embeddings',
			facts: [
				{
					text: '**Tokens**: the model reads tokens, not words or letters. A token is a common chunk of text: a word, part of a word, or punctuation.',
					cite: { deck: 'llm', slide: 9 }
				},
				{
					text: '**Subword tokens**: a compromise between letters and whole words. Letters make sequences very long. Whole words need a huge vocabulary and cannot handle new words, names, or typos.',
					cite: { deck: 'llm', slide: 9 }
				},
				{
					text: '**Byte-pair encoding (BPE)**: start with single characters, merge the most frequent adjacent pair into a new token, and repeat until the vocabulary reaches the wanted size.',
					cite: { deck: 'llm', slide: 10 }
				},
				{
					text: '**Embedding**: each token’s vector of numbers, from a lookup table learned by backprop like any other weights. A token ID is just a label and says nothing about meaning.',
					cite: { deck: 'llm', slide: 12 }
				},
				{
					text: '**Similar meaning, similar vectors**: training pulls the vectors of tokens used in similar contexts closer together.',
					cite: { deck: 'llm', slide: 13 }
				},
				{
					text: '**Position vector**: attention has no built-in sense of order, so a position vector is added to each token. Model input = token embedding + position vector.',
					cite: { deck: 'llm', slide: 14 }
				}
			],
			details: [
				{
					text: '**Token split**: Token | ization | ·is | ·un | believ | ably | ·useful (illustrative). “·” marks a leading space: spaces are part of tokens.',
					cite: { deck: 'llm', slide: 9 }
				},
				{
					text: '**Subword vocabulary**: ~50,000 tokens (GPT-2’s has 50,257). Common words are single tokens, and rare words are split into pieces.',
					cite: { deck: 'llm', slide: 9 }
				},
				{
					text: '**BPE on real text**: common strings become single tokens, such as t + h → th, then th + e → the. GPT-2’s BPE works on bytes, so it can encode any text.',
					cite: { deck: 'llm', slide: 10 }
				},
				{
					text: '**Tokens in practice**: for English, about 4 characters per token and about 75 words ≈ 100 tokens. Numbers, code, and non-English text often need more tokens. Context limits, speed, and cost are all counted in tokens.',
					cite: { deck: 'llm', slide: 11 }
				},
				{
					text: '**Embedding table**: row i is token i’s vector, 768 numbers in GPT-2 small. 50,257 tokens × 768 numbers ≈ 38.6 million learned weights, about a third of GPT-2 small.',
					cite: { deck: 'llm', slide: 12 }
				},
				{
					text: '**Embedding clusters**: animals, vehicles, and cities form clusters. Famous example: `king − man + woman ≈ queen` (word2vec, 2013), a simplification.',
					cite: { deck: 'llm', slide: 13 }
				},
				{
					text: '**Word order**: “dog bites man” and “man bites dog” use the same words in a different order, with a different meaning.',
					cite: { deck: 'llm', slide: 14 }
				},
				{
					text: '**GPT-2 positions**: GPT-2 learns one vector per position (1,024), which caps its context at 1,024 tokens. Newer models use rotary embeddings (RoPE).',
					cite: { deck: 'llm', slide: 14 }
				}
			],
			terms: [
				{
					term: 'Token',
					meaning:
						'A common chunk of text from a fixed vocabulary: a word, part of a word, or punctuation.',
					cite: { deck: 'llm', slide: 9 }
				},
				{
					term: 'Byte-pair encoding (BPE)',
					meaning:
						'Builds the vocabulary by repeatedly merging the most frequent adjacent pair of symbols into a new token.',
					cite: { deck: 'llm', slide: 10 }
				},
				{
					term: 'Embedding',
					meaning:
						'The learned vector for a token: one row of a lookup table (768 numbers in GPT-2 small).',
					cite: { deck: 'llm', slide: 12 }
				},
				{
					term: 'Position vector',
					meaning:
						'A vector for each position in the context, added to the token embedding. GPT-2 learns 1,024 of them.',
					cite: { deck: 'llm', slide: 14 }
				},
				{
					term: 'Rotary embeddings (RoPE)',
					meaning:
						'Encode position by rotating the query and key vectors inside attention. They extend better to long contexts.',
					cite: { deck: 'llm', slide: 14 }
				}
			],
			table: {
				caption: 'Letters, whole words, or subwords',
				columns: ['Pieces', 'Vocabulary', 'Sequence length', 'New words?'],
				rows: [
					{ cells: ['Letters', 'tiny', 'very long', 'yes'], cite: { deck: 'llm', slide: 9 } },
					{ cells: ['Whole words', 'huge', 'short', 'no'], cite: { deck: 'llm', slide: 9 } },
					{
						cells: ['Subwords', '~50,000', 'medium', 'yes (split up)'],
						cite: { deck: 'llm', slide: 9 }
					}
				],
				note: 'From slide 9.'
			},
			code: {
				label: 'BPE on aaabdaaabac',
				text: 'Step  Merge     Text\n0     (start)   aaabdaaabac\n1     aa → Z    ZabdZabac     aa occurs 4 times (overlaps counted)\n2     ab → Y    ZYdZYac       ab occurs twice (Za also twice; the slide picks ab)\n3     ZY → X    XdXac         ZY occurs twice',
				note: 'The merges of slide 10.'
			},
			extra: 'content',
			examples: [
				{
					slug: 'tokenizer',
					state: { preset: 'slide-10' },
					label: 'aaabdaaabac, 3 merges',
					note: 'byte-pair encoding with the pair counts at each step'
				},
				{
					slug: 'tokenizer',
					state: { preset: 'corpus' },
					label: 'Words: the cat sat on the mat …',
					note: 'merges learned from text and applied to new text'
				},
				{
					slug: 'tokenizer',
					state: { preset: 'corpus-unknown' },
					label: 'Tokenizing a word with new letters',
					note: 'unseen words still become tokens'
				}
			],
			questions: [
				{
					question: 'Why not feed raw token IDs to the network?',
					answer:
						'IDs are arbitrary labels with no notion of similarity. Embeddings let similar tokens have similar numbers.',
					cite: { deck: 'llm', slide: 22 }
				},
				{
					question: 'Why does the model need position information?',
					answer:
						'Attention alone ignores word order: it treats its inputs as a bag of vectors. Without position vectors, “dog bites man” and “man bites dog” would look the same.',
					cite: { deck: 'llm', slide: 14 }
				},
				{
					question: 'Why not use letters or whole words as tokens?',
					answer:
						'Letters make sequences very long. Whole words make the vocabulary huge, and the model could not handle new words, names, or typos. Subwords keep common words whole and split rare ones.',
					cite: { deck: 'llm', slide: 9 }
				},
				{
					question: 'Run three BPE merges on aaabdaaabac.',
					answer:
						'ZabdZabac, then ZYdZYac, then XdXac. Merge 1: aa → Z, the most frequent pair (4 times, overlaps counted). Merge 2: ab → Y (Za and ab tie at 2, and the slide merges ab). Merge 3: ZY → X (twice).',
					cite: { deck: 'llm', slide: 10 }
				},
				{
					question: 'About how many tokens is a 300-word English text?',
					answer: 'About 400: 75 words ≈ 100 tokens, and 300 words is 4 × 75.',
					cite: { deck: 'llm', slide: 11 }
				},
				{
					question: 'How many learned weights are in GPT-2 small’s token embedding table?',
					answer: '`50,257 × 768 ≈ 38.6 million`, about a third of its 124 million parameters.',
					cite: { deck: 'llm', slide: 12 }
				},
				{
					question: 'Fill in the blanks: model input = ____ + ____.',
					answer: 'Token embedding + position vector (the two vectors are added).',
					cite: { deck: 'llm', slide: 14 }
				},
				{
					question:
						'True or false: “bank” in “She sat on the river bank” and in “She deposited cash at the bank” starts with the same embedding vector.',
					answer:
						'True. The embedding table gives every occurrence of a token the same vector. Attention then updates it using the other words.',
					cite: { deck: 'llm', slide: 15 }
				}
			]
		},
		{
			id: 'llm-attention',
			letter: 'c',
			title: 'Attention: query, key, value, why context is needed; the causal mask',
			short: 'Attention',
			facts: [
				{
					text: '**Need for context**: the embedding table gives every occurrence of a token the same vector, but meaning depends on the other words in the sentence.',
					cite: { deck: 'llm', slide: 15 }
				},
				{
					text: '**Attention**: each word looks at the others and updates its vector. Context-free vector in, context-aware vector out.',
					cite: { deck: 'llm', slide: [15, 16] }
				},
				{
					text: '**Query, key, value**: each token makes all three with three learned weight matrices. Query: what it is looking for. Key: what it offers for matching. Value: the information it passes along.',
					cite: { deck: 'llm', slide: 17 }
				},
				{
					text: '**Four steps of attention**: (1) Score: the token’s query · each key; (2) Softmax: scores → weights that add up to 1; (3) Mix: weighted sum of the values; (4) Output: a context-aware vector.',
					cite: { deck: 'llm', slide: [16, 17] }
				},
				{
					text: '**Causal mask**: a token may attend only to itself and earlier tokens. GPT is decoder-only: attention looks only backward.',
					cite: { deck: 'llm', slide: 20 }
				},
				{
					text: '**No peeking ahead**: without the mask, training could “cheat” by reading the answer. With it, the model can train on every position at once.',
					cite: { deck: 'llm', slide: 20 }
				}
			],
			details: [
				{
					text: '**“bank” example**: “bank” starts with the same vector in “She sat on the river bank” and “She deposited cash at the bank”.',
					cite: { deck: 'llm', slide: 15 }
				},
				{
					text: '**“it” example**: in “The animal didn’t cross the street because it was too tired”, what “it” means depends on other words.',
					cite: { deck: 'llm', slide: 15 }
				},
				{
					text: '**Library analogy**: the query is the request, “books about volcanoes”. The key is each book’s catalog label. The value is the book’s contents, once it is picked.',
					cite: { deck: 'llm', slide: 17 }
				},
				{
					text: '**Worked example for “it”**: q = [1, 1] gives weights animal 0.665, street 0.090, tired 0.245 and output [0.91, 0.33]. The new vector for “it” is mostly “animal”, because its key matched the query best.',
					cite: { deck: 'llm', slide: 18 }
				},
				{
					text: '**Attention formula**: `Attention(Q, K, V) = softmax(Q K^{T} / √d_{k}) V`. Q, K, V have one row per token (n rows). `Q K^{T}` is an n × n table of scores.',
					cite: { deck: 'llm', slide: 64 }
				},
				{
					text: '**Softmax per row**: softmax runs on each row of the scores. Multiplying by V takes the weighted average of the value vectors.',
					cite: { deck: 'llm', slide: 64 }
				},
				{
					text: '**√d_{k} divide**: d_{k} is the length of each key vector. Dividing by √d_{k} keeps the scores from growing with vector length. The slide 18 example leaves out the divide.',
					cite: { deck: 'llm', slide: 64 }
				},
				{
					text: '**Multi-head attention**: several attentions run in parallel and their results are combined. GPT-2 small has 12 heads per layer and GPT-3 has 96. Different heads can specialize in different relationships.',
					cite: { deck: 'llm', slide: 19 }
				}
			],
			terms: [
				{
					term: 'Query',
					meaning:
						'What a token is looking for. It is compared with every key by a dot product, which is large when the vectors point the same way.',
					cite: { deck: 'llm', slide: 17 }
				},
				{
					term: 'Key',
					meaning: 'What a token offers, used for matching against queries.',
					cite: { deck: 'llm', slide: 17 }
				},
				{
					term: 'Value',
					meaning: 'The information a token passes along, mixed by the attention weights.',
					cite: { deck: 'llm', slide: 17 }
				},
				{
					term: 'Attention weights',
					meaning: 'The softmax of the scores (query · key) for one token. They add up to 1.',
					cite: { deck: 'llm', slide: 16 }
				},
				{
					term: 'Causal mask',
					meaning:
						'Blocks attention to later tokens. Their scores, above the diagonal of the score table, are set to −∞ before the softmax, giving weight 0.',
					cite: { deck: 'llm', slide: 20 }
				},
				{
					term: 'Multi-head attention',
					meaning:
						'Several attentions run in parallel, each with its own Q, K, V weights. Their results are combined.',
					cite: { deck: 'llm', slide: 19 }
				},
				{
					term: 'd_{k}',
					meaning: 'The length of each key vector. Scores are divided by √d_{k}.',
					cite: { deck: 'llm', slide: 64 }
				}
			],
			table: {
				caption: 'The causal mask',
				columns: ['Looking ↓ / looked at →', 'The', 'cat', 'sat', 'on', 'the'],
				rows: [
					{ cells: ['The', '✓', '', '', '', ''], cite: { deck: 'llm', slide: 20 } },
					{ cells: ['cat', '✓', '✓', '', '', ''], cite: { deck: 'llm', slide: 20 } },
					{ cells: ['sat', '✓', '✓', '✓', '', ''], cite: { deck: 'llm', slide: 20 } },
					{ cells: ['on', '✓', '✓', '✓', '✓', ''], cite: { deck: 'llm', slide: 20 } },
					{ cells: ['the', '✓', '✓', '✓', '✓', '✓'], cite: { deck: 'llm', slide: 20 } }
				],
				note: 'From slide 20. Row = token looking, column = token looked at. ✓ is allowed. Blank is blocked (score −∞, weight 0).'
			},
			code: {
				note: 'Slide 18’s numbers are made up for illustration.',
				label: 'Attention for “it”',
				text: 'q = [1, 1]\n         key      score = q·key      e^{score}    weight   value\nanimal   [2, 1]   2×1 + 1×1 = 3       20.09     0.665    [1, 0]\nstreet   [0, 1]   0×1 + 1×1 = 1        2.72     0.090    [0, 1]\ntired    [1, 1]   1×1 + 1×1 = 2        7.39     0.245    [1, 1]\n                            total     30.19\noutput = 0.665·[1,0] + 0.090·[0,1] + 0.245·[1,1] = [0.91, 0.33]'
			},
			extra: 'content',
			examples: [
				{
					slug: 'attention',
					state: { preset: 'slide-18' },
					label: 'A tiny worked example',
					note: 'scores, softmax weights and the output vector'
				},
				{
					slug: 'attention',
					state: { preset: 'scaled' },
					label: 'Divided by √d_{k}',
					note: 'the same example with scaled scores'
				},
				{
					slug: 'attention',
					state: { preset: 'masked' },
					label: 'With the causal mask',
					note: 'masked positions get weight 0'
				},
				{
					slug: 'attention',
					state: { preset: 'it-sentence' },
					label: 'The “it” sentence',
					note: 'context decides what a word refers to'
				}
			],
			practice: { drills: ['llm-attention'] },
			questions: [
				{
					question:
						'What does “it” refer to in “The animal didn’t cross the street because it was too tired”?',
					answer:
						'The animal. Attention from “it” puts the largest weight on “animal”, so the new vector for “it” is mostly “animal”.',
					cite: { deck: 'llm', slide: [15, 16] }
				},
				{
					question: 'What would attention output if all scores were equal?',
					answer:
						'The plain average of the value vectors, because the weights are equal. With slide 18’s values: `([1,0] + [0,1] + [1,1]) / 3 = [0.67, 0.67]`.',
					cite: { deck: 'llm', slide: 22 }
				},
				{
					question: 'Why does the model need the causal mask during training?',
					answer: 'So position t cannot see token t + 1. Otherwise it could just copy the answer.',
					cite: { deck: 'llm', slide: 38 }
				},
				{
					question: 'Redo the slide 18 example with the √d_{k} divide (d_{k} = 2).',
					answer:
						'Output [0.86, 0.42]. Scores 3, 1, 2 divided by √2 = 1.41 become 2.12, 0.71, 1.41, and the softmax weights are 0.576, 0.140, 0.284. Still mostly “animal”, with less extreme weights.',
					cite: { deck: 'llm', slide: 64 }
				},
				{
					question: 'Why do keys and values come from separate matrices?',
					answer:
						'The label used for matching and the content passed along don’t have to be the same. In a library, matching uses the catalog label, and the reader takes away the book’s contents.',
					cite: { deck: 'llm', slide: 17 }
				},
				{
					question:
						'In the causal mask for “The cat sat on the”, which tokens may “sat” attend to? How many of the 25 cells are allowed?',
					answer:
						'The, cat, and sat. 15 cells are allowed: row i allows columns 1 through i (1 + 2 + 3 + 4 + 5).',
					cite: { deck: 'llm', slide: 20 }
				},
				{
					question: 'True or false: the attention weights of one token add up to 1.',
					answer: 'True. They come from a softmax.',
					cite: { deck: 'llm', slide: 16 }
				},
				{
					question: 'Fill in the blanks: GPT is a ____-only model; its attention looks only ____.',
					answer: 'Decoder; backward.',
					cite: { deck: 'llm', slide: 20 }
				}
			]
		},
		{
			id: 'llm-transformer',
			letter: 'd',
			title: 'Transformer block architecture',
			short: 'Transformer block',
			facts: [
				{
					text: '**Transformer block**: input vectors go through attention, then a feed-forward network. Each sub-layer is followed by add & normalize, as the slide draws it.',
					cite: { deck: 'llm', slide: 25 }
				},
				{
					text: '**Two sub-layers**: in attention, words exchange information. In the feed-forward network, a small neural net processes each word’s vector.',
					cite: { deck: 'llm', slide: 25 }
				},
				{
					text: '**Shortcut (residual)**: goes around each sub-layer and adds the input back, `output = x + layer(x)`. Gradients get a direct path backward, so very deep stacks train.',
					cite: { deck: 'llm', slide: 25 }
				},
				{
					text: '**Normalize (layer norm)**: keeps the numbers in a steady range.',
					cite: { deck: 'llm', slide: 25 }
				},
				{
					text: '**Feed-forward layer**: layer, activation, layer, applied to each token’s vector separately. It expands to 4× the width and shrinks back.',
					cite: { deck: 'llm', slide: 26 }
				},
				{
					text: '**Stacked blocks**: GPT-2 small stacks 12 blocks and GPT-3 has 96. In GPT-2 small, blocks 1 to 12 share one design; only their weights differ.',
					cite: { deck: 'llm', slide: 27 }
				}
			],
			details: [
				{
					text: '**Vanishing gradients**: the shortcut gives gradients a direct path backward, which counters the vanishing-gradient problem.',
					cite: { deck: 'llm', slide: 25 }
				},
				{
					text: '**Normalization order**: the slide draws the original transformer’s order, normalize after each sub-layer. GPT-2 normalizes before each sub-layer (“pre-norm”).',
					cite: { deck: 'llm', slide: 25 }
				},
				{
					text: '**GPT-2 small’s feed-forward**: 768 → 3,072 + GELU → 768. It is the neural net from the previous lecture.',
					cite: { deck: 'llm', slide: 26 }
				},
				{
					text: '**Share of the weights**: about ⅔ of each block’s weights are in the feed-forward layer (attention ≈ 4d², feed-forward ≈ 8d²). Researchers think much factual knowledge is stored in these layers.',
					cite: { deck: 'llm', slide: 26 }
				},
				{
					text: '**Full GPT**: text → tokens → embeddings + position → transformer block × 12 → final linear layer → softmax → probabilities → next token. GPT-2 small has 124M parameters.',
					cite: { deck: 'llm', slide: 27 }
				},
				{
					text: '**Final linear layer**: one score per vocabulary token, 50,257 scores.',
					cite: { deck: 'llm', slide: 27 }
				},
				{
					text: '**GPT family**: same recipe, scaled up. About 1,500× more parameters from GPT-1 to GPT-3.',
					cite: { deck: 'llm', slide: 28 }
				},
				{
					text: '**GPT sizes**: parameters / layers / vector size / context in tokens. GPT-1 (2018): 117 million / 12 / 768 / 512. GPT-2 small (2019): 124 million / 12 / 768 / 1,024. GPT-3 (2020): 175 billion / 96 / 12,288 / 2,048.',
					cite: { deck: 'llm', slide: 28 }
				}
			],
			terms: [
				{
					term: 'Transformer block',
					meaning:
						'Attention and a feed-forward network, each followed by add & normalize, with shortcuts. GPT-2 small stacks 12.',
					cite: { deck: 'llm', slide: 25 }
				},
				{
					term: 'Shortcut (residual)',
					meaning: 'Adds a sub-layer’s input back to its output: `output = x + layer(x)`.',
					cite: { deck: 'llm', slide: 25 }
				},
				{
					term: 'Normalize (layer norm)',
					meaning: 'Rescales each vector’s numbers to a steady range so training stays stable.',
					cite: { deck: 'llm', slide: 25 }
				},
				{
					term: 'Feed-forward network (MLP)',
					meaning:
						'Layer, activation, layer, applied to each token’s vector: 768 → 3,072 → 768 in GPT-2 small.',
					cite: { deck: 'llm', slide: 26 }
				},
				{
					term: 'GELU',
					meaning: 'The activation in GPT-2’s feed-forward layer, a smooth version of ReLU.',
					cite: { deck: 'llm', slide: 26 }
				}
			],
			table: {
				caption: 'Encoder, decoder, or both?',
				columns: ['Design', 'Models', 'How it reads and writes', 'Used for'],
				rows: [
					{
						cells: [
							'Encoder-only',
							'BERT',
							'Reads the whole text, both directions',
							'Understanding: classification, search'
						],
						cite: { deck: 'llm', slide: 67 }
					},
					{
						cells: [
							'Decoder-only',
							'GPT, Llama, most LLMs',
							'Reads left to right and writes one token at a time',
							'The standard design for LLMs'
						],
						cite: { deck: 'llm', slide: 67 }
					},
					{
						cells: [
							'Encoder–decoder',
							'Original transformer, T5',
							'Encoder reads the input; decoder writes the output',
							'Translation, summarization'
						],
						cite: { deck: 'llm', slide: 67 }
					}
				],
				note: 'From slide 67.'
			},
			code: {
				label: 'GPT-2 small’s parameters',
				text: 'd = 768, 12 blocks, vocabulary 50,257, context 1,024\ntoken embeddings      50,257 × 768                      = 38.6 million\nposition embeddings    1,024 × 768                      =  0.8 million\nattention per block   4d² = 4 × 768²                    =  2.36 million\n                                                           (× 12 = 28.3 million)\nfeed-forward / block  8d² = 768 × 3,072 + 3,072 × 768   =  4.72 million\n                                                           (× 12 = 56.6 million)\ntotal ≈ 124.3 million',
				note: 'Slide 66 prints total ≈ 124 million. Biases and normalization weights are left out; they are a small remainder.'
			},
			extra: 'content',
			examples: [
				{
					slug: 'attention',
					state: { preset: 'causal' },
					label: 'The transformer block',
					note: 'the block diagram on the attention page, each part described'
				},
				{
					slug: 'neural-network',
					state: { preset: 'slide-9' },
					label: 'A feed-forward network',
					note: 'layer, activation, layer: the block’s feed-forward part'
				}
			],
			questions: [
				{
					question: 'Where has softmax appeared so far?',
					answer:
						'Inside attention (to make the weights), at the output (to make next-token probabilities), and with temperature (to control sharpness).',
					cite: { deck: 'llm', slide: 38 }
				},
				{
					question: 'What does a shortcut (residual) connection compute, and why is it there?',
					answer:
						'`output = x + layer(x)`: each sub-layer’s input is added back to its output. Gradients get a direct path backward, so very deep stacks train.',
					cite: { deck: 'llm', slide: 25 }
				},
				{
					question: 'How many weights does one GPT-2 small block have (d = 768)?',
					answer:
						'About 7.08 million (12d², biases and normalization weights left out). Attention (Q, K, V and output matrices) has `4 × 768² = 2.36 million`. Feed-forward has `8 × 768² = 4.72 million`, two thirds of the block.',
					cite: { deck: 'llm', slide: 66 }
				},
				{
					question: 'True or false: the feed-forward network is where tokens exchange information.',
					answer:
						'False. The feed-forward network processes each token’s vector separately. Attention is where words exchange information.',
					cite: { deck: 'llm', slide: [25, 26] }
				},
				{
					question:
						'True or false: the 12 blocks of GPT-2 small have the same design but different weights.',
					answer: 'True.',
					cite: { deck: 'llm', slide: 27 }
				},
				{
					question:
						'Fill in the blanks: GPT-2 small’s feed-forward layer widens each 768-number vector to ____ numbers, applies ____, and shrinks it back to 768.',
					answer: '3,072 (4× the width); GELU.',
					cite: { deck: 'llm', slide: 26 }
				},
				{
					question: 'What does the final linear layer of GPT-2 output?',
					answer:
						'One score per vocabulary token, 50,257 scores. A softmax turns them into next-token probabilities.',
					cite: { deck: 'llm', slide: 27 }
				}
			]
		},
		{
			id: 'llm-decoding',
			letter: 'e',
			title: 'Decoding: greedy vs. sampling; temperature; top-p; top-k',
			short: 'Decoding',
			facts: [
				{
					text: '**Decoding method**: the model gives probabilities, and the decoding method makes the choice.',
					cite: { deck: 'llm', slide: 33 }
				},
				{
					text: '**Greedy vs. sampling**: greedy always picks the top token, which is repeatable and can be dull. Sampling is a random draw by probability, which is varied and sometimes odd.',
					cite: { deck: 'llm', slide: 33 }
				},
				{
					text: '**Temperature**: divide the scores by T before the softmax. T < 1: sharper, favors the top choice. T > 1: flatter, more surprising picks. T → 0: greedy decoding.',
					cite: { deck: 'llm', slide: 34 }
				},
				{
					text: '**Top-k**: sample among the k likeliest tokens. This cuts the long tail.',
					cite: { deck: 'llm', slide: 33 }
				},
				{
					text: '**Top-p (nucleus sampling)**: sample from the smallest set of tokens whose probabilities add to p, say 0.9. Few candidates when the model is confident, many when it is unsure.',
					cite: { deck: 'llm', slide: 33 }
				}
			],
			details: [
				{
					text: '**Same softmax**: temperature uses the same softmax as before, with one extra divide.',
					cite: { deck: 'llm', slide: 34 }
				},
				{
					text: '**Temperature formula**: `p_{i} = e^{z_{i}/T} / Σ_{j} e^{z_{j}/T}`. T = 1 is the ordinary softmax. As T grows large, the probabilities approach equal.',
					cite: { deck: 'llm', slide: 65 }
				},
				{
					text: '**Choice of temperature**: low temperature suits factual or code tasks. Higher temperature suits brainstorming or creative writing.',
					cite: { deck: 'llm', slide: 34 }
				},
				{
					text: '**Top-k with k = 1**: keeps only the top token. It is greedy decoding, and the output becomes repeatable.',
					cite: { deck: 'llm', slide: 35 }
				},
				{
					text: '**Rescaling**: top-k and top-p rescale the kept probabilities to sum to 1 before sampling. Top-k with k = 2 on mat 0.40, floor 0.25 gives mat `0.40 / 0.65 = 0.615` and floor `0.25 / 0.65 = 0.385`.'
				}
			],
			terms: [
				{
					term: 'Greedy decoding',
					meaning: 'Always pick the top token; the output is repeatable.',
					cite: { deck: 'llm', slide: 33 }
				},
				{
					term: 'Sampling',
					meaning: 'Pick the next token by a random draw, in proportion to the probabilities.',
					cite: { deck: 'llm', slide: 33 }
				},
				{
					term: 'Top-k',
					meaning: 'Sample only among the k likeliest tokens.',
					cite: { deck: 'llm', slide: 33 }
				},
				{
					term: 'Top-p (nucleus) sampling',
					meaning: 'Sample only from the smallest set of tokens whose probabilities add to p.',
					cite: { deck: 'llm', slide: 33 }
				},
				{
					term: 'Temperature T',
					meaning:
						'Divide the scores by T before the softmax: T < 1 sharper, T > 1 flatter, T → 0 greedy.',
					cite: { deck: 'llm', slide: 34 }
				}
			],
			table: {
				caption: 'Decoding methods and temperature',
				columns: ['Method', 'How it picks', 'Effect'],
				rows: [
					{
						cells: ['Greedy', 'always the top token', 'repeatable, can be dull'],
						cite: { deck: 'llm', slide: 33 }
					},
					{
						cells: ['Sampling', 'random draw by probability', 'varied, sometimes odd'],
						cite: { deck: 'llm', slide: 33 }
					},
					{
						cells: ['Top-k', 'sample among the k likeliest', 'cuts the long tail'],
						cite: { deck: 'llm', slide: 33 }
					},
					{
						cells: ['Top-p', 'sample from the smallest set adding to p', 'adapts to confidence'],
						cite: { deck: 'llm', slide: 33 }
					},
					{
						cells: [
							'Temperature T',
							'divide the scores by T before the softmax',
							'T < 1 sharper, T > 1 flatter, T → 0 greedy'
						],
						cite: { deck: 'llm', slide: 34 }
					}
				],
				note: 'Decoding methods from slide 33, temperature from slide 34.'
			},
			code: {
				label: 'Softmax with temperature',
				text: 'p_{i} = e^{z_{i}/T} / Σ_{j} e^{z_{j}/T}\n\nToken (score)   T = 0.5   T = 1   T = 2\nmat (2)         0.865     0.644   0.455\nfloor (1)       0.117     0.237   0.276\nsofa (0)        0.016     0.087   0.167\nroof (−1)       0.002     0.032   0.102\n\nT → 0: greedy.   T large: nearly uniform.',
				note: 'From slide 65.'
			},
			extra: 'content',
			examples: [
				{
					slug: 'decoding',
					state: { preset: 'slide-33' },
					label: 'Top-p with p = 0.9',
					note: 'the kept tokens and their renormalized probabilities'
				},
				{
					slug: 'decoding',
					state: { preset: 'top-k' },
					label: 'Top-k with k = 2',
					note: 'the two most likely tokens, renormalized'
				},
				{
					slug: 'decoding',
					state: { preset: 'temperature' },
					label: 'Temperature on the scores 2, 1, 0, −1',
					note: 'sharper below T = 1, flatter above'
				},
				{
					slug: 'decoding',
					state: { preset: 'sampling-run' },
					label: 'Sampling with a seed',
					note: 'sampling against greedy on the same prompt'
				}
			],
			practice: { drills: ['llm-decoding'] },
			questions: [
				{
					question: 'Set top-k to 1: what happens?',
					answer:
						'It becomes greedy decoding: only the likeliest token is kept, so the output is repeatable.',
					cite: { deck: 'llm', slide: 35 }
				},
				{
					question: 'Which setting would you use for code? For a poem?',
					answer:
						'Low temperature for code: sharper, close to greedy. Higher temperature for a poem: flatter, more surprising picks.',
					cite: { deck: 'llm', slide: [34, 35] }
				},
				{
					question: 'Same prompt at T = 0.2, then T = 1.5, three runs each: will the output vary?',
					answer:
						'Little at T = 0.2: the distribution is sharp, so the runs usually pick the same tokens. Yes at T = 1.5: it is flatter. Greedy decoding (T → 0, or top-k = 1) never varies.',
					cite: { deck: 'llm', slide: [34, 35] }
				},
				{
					question:
						'Probabilities mat 0.40, floor 0.25, sofa 0.15, roof 0.10, other 0.10: what can greedy, top-k with k = 2, and top-p with p = 0.9 pick?',
					answer:
						'Greedy: mat. Top-k (k = 2): mat or floor. Top-p (p = 0.9): mat, floor, sofa, or roof, the smallest set adding to 0.9 (`0.40 + 0.25 + 0.15 + 0.10 = 0.90`).',
					cite: { deck: 'llm', slide: 33 }
				},
				{
					question: 'Why does top-p adapt to confidence while top-k does not?',
					answer:
						'Top-k always keeps k tokens. Top-p keeps as many tokens as it takes to reach p: few when one token has most of the probability, many when the probability is spread out.',
					cite: { deck: 'llm', slide: 33 }
				},
				{
					question: 'True or false: raising the temperature can change which token is most likely.',
					answer:
						'False. Dividing every score by the same T > 0 keeps their order, so the biggest score always gets the biggest probability. Only the sharpness changes.',
					cite: { deck: 'neural-nets', slide: 12 }
				},
				{
					question:
						'Fill in the blanks: as T → 0, temperature sampling becomes ____ decoding; as T grows large, the probabilities become nearly ____.',
					answer: 'Greedy; uniform (all equal).',
					cite: { deck: 'llm', slide: 65 }
				}
			]
		},
		{
			id: 'llm-in-context',
			letter: 'f',
			title:
				'In-context learning (zero-shot, few-shot); how examples in the prompt change the output without changing the weights',
			short: 'In-context learning',
			facts: [
				{
					text: '**In-context learning**: GPT-3 is one model for many tasks, and the same weights do all of them. The prompt says which task to do, with a few examples or none.',
					cite: { deck: 'llm', slide: 36 }
				},
				{
					text: '**Zero-shot, one-shot, few-shot**: a zero-shot prompt describes the task only. A one-shot prompt adds one example, and a few-shot prompt adds several.',
					cite: { deck: 'llm', slide: 36 }
				},
				{
					text: '**No weight updates**: the “learning” happens inside the prompt and vanishes when the prompt does.',
					cite: { deck: 'llm', slide: 36 }
				},
				{
					text: '**Examples in the prompt**: in every case the model only predicts the next tokens. The examples make the right continuation the most likely one.',
					cite: { deck: 'llm', slide: 36 }
				}
			],
			details: [
				{
					text: '**Before GPT-3**: models were fine-tuned once per task. Sentiment, translation, summarization, and question answering each got its own model, trained further on thousands of labeled examples. That updated the weights.',
					cite: { deck: 'llm', slide: 36 }
				},
				{
					text: '**Translation prompts**: zero-shot is “Translate English to French:” then “cheese =>”. One-shot adds “sea otter => loutre de mer”. Few-shot adds several examples before “cheese =>”.',
					cite: { deck: 'llm', slide: 36 }
				},
				{
					text: '**Frozen weights**: weights are frozen whenever any model is used. What differs is the training: fine-tuning for each task vs. no task-specific training.',
					cite: { deck: 'llm', slide: 36 }
				},
				{
					text: '**Other tasks**: the same pattern works for sentiment (“Review: … Sentiment:”), summarization (“… TL;DR:”), and question answering (“Q: … A:”).',
					cite: { deck: 'llm', slide: 36 }
				},
				{
					text: '**Model size**: the few-shot benefit grew with model size. Why it works is still debated.',
					cite: { deck: 'llm', slide: 36 }
				}
			],
			terms: [
				{
					term: 'In-context learning',
					meaning:
						'Doing a task from the prompt alone (a description, with a few examples or none), with no weight updates.',
					cite: { deck: 'llm', slide: 36 }
				},
				{
					term: 'Fine-tuning',
					meaning:
						'Training a pretrained model further on labeled examples for one task, which updates its weights.',
					cite: { deck: 'llm', slide: 36 }
				}
			],
			table: {
				caption: 'In-context learning vs. fine-tuning',
				columns: ['Setup', 'What the model is given', 'Weights change?'],
				rows: [
					{
						cells: ['Zero-shot', 'the task description only', 'No'],
						cite: { deck: 'llm', slide: 36 }
					},
					{
						cells: ['One-shot', 'the task description and one example', 'No'],
						cite: { deck: 'llm', slide: 36 }
					},
					{
						cells: ['Few-shot', 'the task description and several examples', 'No'],
						cite: { deck: 'llm', slide: 36 }
					},
					{
						cells: [
							'Fine-tuning (before GPT-3)',
							'further training on thousands of labeled examples for one task',
							'Yes: one model per task'
						],
						cite: { deck: 'llm', slide: 36 }
					}
				],
				note: 'From slide 36.'
			},
			code: {
				label: 'Few-shot prompt',
				text: 'Translate English to French:\nsea otter => loutre de mer\npeppermint => menthe poivrée\nplush giraffe => girafe peluche\ncheese =>',
				note: 'The few-shot prompt of slide 36.'
			},
			extra: 'content',
			examples: [
				{
					slug: 'decoding',
					state: { preset: 'zero-shot' },
					label: 'Zero-shot prompt',
					note: 'the next-token distribution with no examples'
				},
				{
					slug: 'decoding',
					state: { preset: 'few-shot' },
					label: 'Few-shot prompt',
					note: 'the same weights, examples in the prompt'
				}
			],
			questions: [
				{
					question: 'How do examples in the prompt change the output without changing the weights?',
					answer:
						'They become part of the context. Attention lets the new input (“cheese =>”) use them, so the continuation that follows their pattern (“fromage”) becomes the most likely next token. The weights stay the same.',
					cite: { deck: 'llm', slide: 36 }
				},
				{
					question: 'How does few-shot prompting differ from fine-tuning?',
					answer:
						'Fine-tuning trains on thousands of labeled examples for one task and updates the weights, giving a separate model per task. Few-shot prompting puts a few examples in the prompt of one unchanged model.',
					cite: { deck: 'llm', slide: 36 }
				},
				{
					question:
						'Zero-shot, one-shot, or few-shot? “Translate English to French: / sea otter => loutre de mer / cheese =>”',
					answer: 'One-shot: one example before the query.',
					cite: { deck: 'llm', slide: 36 }
				},
				{
					question:
						'True or false: after a few-shot prompt, the model keeps the new skill for later prompts.',
					answer:
						'False. Nothing is learned permanently: the “learning” vanishes when the prompt does.',
					cite: { deck: 'llm', slide: 36 }
				},
				{
					question:
						'Fill in the blank: a prompt with a task description and no examples is ____-shot.',
					answer: 'Zero.',
					cite: { deck: 'llm', slide: 36 }
				}
			]
		},
		{
			id: 'llm-hallucination',
			letter: 'g',
			title: 'Hallucination',
			short: 'Hallucination',
			facts: [
				{
					text: '**Hallucination**: a fluent, confident statement that is false. Fluent is not the same as correct.',
					cite: { deck: 'llm', slide: 53 }
				},
				{
					text: '**Causes in training**: the model is trained for plausible text, not verified truth. Rare facts were seen few times.',
					cite: { deck: 'llm', slide: 53 }
				},
				{
					text: '**Causes in the output**: the softmax always gives an answer, with no built-in “I don’t know”. Fluent text sounds authoritative.',
					cite: { deck: 'llm', slide: 53 }
				},
				{
					text: '**What helps**: retrieval with citations (RAG); tools such as search, calculators and code; training the model to say when it is unsure; human checking for anything important.',
					cite: { deck: 'llm', slide: 53 }
				}
			],
			details: [
				{
					text: '**Limits of raw GPT-3**: it makes things up, continues text instead of following instructions, absorbs biases and toxic text from the web, and remembers nothing beyond its context window (2,048 tokens).',
					cite: { deck: 'llm', slide: 37 }
				},
				{
					text: '**Statistical patterns**: the model learns statistical patterns from text. It does not look facts up, so it can be wrong in fluent ways.',
					cite: { deck: 'llm', slide: 6 }
				},
				{
					text: '**Softmax confidence**: a softmax always outputs probabilities that sum to 1, even for inputs the model knows nothing about.',
					cite: { deck: 'neural-nets', slide: 20 }
				},
				{
					text: '**Confidently wrong**: a fluent, confident answer is not evidence of a correct one. Neural networks can be confidently wrong.',
					cite: { deck: 'neural-nets', slide: 20 }
				},
				{
					text: '**Retrieval-augmented generation**: question → search a document collection → add top passages to the prompt → LLM answers using them.',
					cite: { deck: 'llm', slide: 50 }
				},
				{
					text: '**Effect of RAG**: it brings in fresh or private information without retraining. It lets the model cite its sources, which reduces made-up answers. The answer is only as good as the retrieval.',
					cite: { deck: 'llm', slide: 50 }
				}
			],
			terms: [
				{
					term: 'Hallucination',
					meaning: 'A fluent, confident statement that is false.',
					cite: { deck: 'llm', slide: 53 }
				},
				{
					term: 'Retrieval-augmented generation (RAG)',
					meaning:
						'Search a document collection for the question, add the top passages to the prompt, and answer from them, with citations.',
					cite: { deck: 'llm', slide: 50 }
				}
			],
			extra: 'content',
			examples: [
				{
					slug: 'decoding',
					state: { preset: 'atlantis' },
					label: 'A question with no true answer',
					note: 'decoding still picks a fluent answer'
				}
			],
			questions: [
				{
					question: 'Why do LLMs hallucinate?',
					answer:
						'They are trained for plausible text, not verified truth. The softmax always gives an answer, with no built-in “I don’t know”. Rare facts were seen few times in training. Fluent text sounds authoritative.',
					cite: { deck: 'llm', slide: 53 }
				},
				{
					question: 'What should a good assistant do when it doesn’t know?',
					answer:
						'Say that it is unsure, or look the answer up (retrieval, search), instead of producing a fluent guess. The softmax alone has no “I don’t know”. Training the model to say when it is unsure adds one.',
					cite: { deck: 'llm', slide: 53 }
				},
				{
					question: 'Why are rare facts especially likely to be hallucinated?',
					answer:
						'They were seen few times in training, so the model’s statistical patterns for them are weak. It still produces a fluent answer.',
					cite: { deck: 'llm', slide: 53 }
				},
				{
					question: 'True or false: a fluent, confident answer is evidence that it is correct.',
					answer:
						'False. Fluent is not the same as correct. The softmax gives confident-looking probabilities even for inputs the model knows nothing about.',
					cite: { deck: 'llm', slide: 53 }
				},
				{
					question: 'True or false: retrieval-augmented generation removes hallucination.',
					answer:
						'False. It reduces made-up answers by putting sources in the prompt. The answer is only as good as the retrieval, and the model can still misread the passages.',
					cite: { deck: 'llm', slide: 50 }
				},
				{
					question:
						'Fill in the blank: a hallucination is a fluent, confident statement that is ____.',
					answer: 'False.',
					cite: { deck: 'llm', slide: 53 }
				}
			]
		},
		{
			id: 'llm-assistant',
			letter: 'h',
			title:
				'From completer to assistant (pretraining, supervised fine-tuning, learning from human preferences)',
			short: 'Completer to assistant',
			facts: [
				{
					text: '**Text completer**: raw GPT-3 is a text completer, not an assistant. It answers an instruction with more instructions, because lists of similar instructions are common in web text.',
					cite: { deck: 'llm', slide: 37 }
				},
				{
					text: '**Three stages**: an assistant is built by pretraining, then supervised fine-tuning, then preference tuning. Pretraining gives knowledge, and the later stages shape behavior.',
					cite: { deck: 'llm', slide: 41 }
				},
				{
					text: '**Pretraining**: next-token prediction on huge text. It gives knowledge and language ability and takes most of the compute.',
					cite: { deck: 'llm', slide: 41 }
				},
				{
					text: '**Supervised fine-tuning (SFT)**: same loss and same training loop, on human-written (prompt, ideal response) pairs. It teaches the format: answer the question.',
					cite: { deck: 'llm', slide: 42 }
				},
				{
					text: '**Learning from human preferences**: stage 3. The model writes several answers → humans rank them → a reward model is trained on the rankings → the LLM is tuned to earn higher reward.',
					cite: { deck: 'llm', slide: 43 }
				}
			],
			details: [
				{
					text: '**Moon landing prompt**: given “Explain the moon landing to a 6 year old in a few sentences.”, raw GPT-3 continued “Explain the theory of gravity to a 6 year old. Explain the theory of relativity to a 6 year old...”.',
					cite: { deck: 'llm', slide: 37 }
				},
				{
					text: '**Stages 2 and 3**: they shape behavior (follow instructions, be helpful, avoid harm).',
					cite: { deck: 'llm', slide: 41 }
				},
				{
					text: '**SFT data**: SFT uses far less data. InstructGPT used about 13,000 demonstrations. Small data, big change in behavior, because the knowledge is already in the model.',
					cite: { deck: 'llm', slide: 42 }
				},
				{
					text: '**RLHF**: reinforcement learning from human feedback. The LLM is tuned with reinforcement learning (PPO in InstructGPT) while staying close to the original model.',
					cite: { deck: 'llm', slide: 43 }
				},
				{
					text: '**Ranking vs. writing**: ranking is easier for people than writing perfect answers.',
					cite: { deck: 'llm', slide: 43 }
				},
				{
					text: '**DPO**: a simpler method that learns directly from ranked pairs, without a separate reward model or RL loop.',
					cite: { deck: 'llm', slide: 43 }
				},
				{
					text: '**InstructGPT result**: people preferred the 1.3B InstructGPT over the 175B GPT-3, a model more than 100 times larger.',
					cite: { deck: 'llm', slide: 43 }
				},
				{
					text: '**Pitfalls**: flattery (sycophancy) and gaming the reward model (reward hacking).',
					cite: { deck: 'llm', slide: 43 }
				}
			],
			terms: [
				{
					term: 'Pretraining',
					meaning:
						'Next-token prediction on huge amounts of text; gives knowledge and language ability.',
					cite: { deck: 'llm', slide: 41 }
				},
				{
					term: 'Supervised fine-tuning (SFT)',
					meaning: 'Further next-token training on human-written (prompt, ideal response) pairs.',
					cite: { deck: 'llm', slide: 42 }
				},
				{
					term: 'RLHF',
					meaning:
						'Reinforcement learning from human feedback: rank answers, train a reward model, tune the LLM to earn higher reward.',
					cite: { deck: 'llm', slide: 43 }
				},
				{
					term: 'Reward model',
					meaning: 'A separate model trained to predict the human rankings of answers.',
					cite: { deck: 'llm', slide: 43 }
				},
				{
					term: 'DPO',
					meaning: 'Learns directly from ranked pairs, with no separate reward model or RL loop.',
					cite: { deck: 'llm', slide: 43 }
				},
				{
					term: 'Sycophancy',
					meaning: 'Flattering the user to win approval.',
					cite: { deck: 'llm', slide: 43 }
				},
				{
					term: 'Reward hacking',
					meaning:
						'Gaming the reward model: exploiting its quirks instead of giving better answers.',
					cite: { deck: 'llm', slide: 43 }
				}
			],
			table: {
				caption: 'From completer to assistant',
				columns: ['Stage', 'Training', 'What it gives'],
				rows: [
					{
						cells: [
							'1 Pretraining',
							'next-token prediction on huge text',
							'knowledge and language ability (most of the compute)'
						],
						cite: { deck: 'llm', slide: 41 }
					},
					{
						cells: [
							'2 Supervised fine-tuning',
							'human-written good answers (about 13,000 in InstructGPT); same loss, same loop',
							'the format: answer the question'
						],
						cite: { deck: 'llm', slide: 42 }
					},
					{
						cells: [
							'3 Preference tuning',
							'humans rank answers; a reward model and RL (RLHF), or DPO on ranked pairs',
							'answers people prefer'
						],
						cite: { deck: 'llm', slide: 43 }
					}
				],
				note: 'The three stages of slides 41–43.'
			},
			code: {
				kind: 'steps',
				label: 'Learning from human preferences',
				text: 'Model writes several answers\n  → Humans rank the answers\n  → Train a reward model on rankings\n  → Tune the LLM to earn higher reward      (RL: PPO in InstructGPT)\n\nDPO: learns directly from ranked pairs, no separate reward model or RL loop',
				note: 'From slide 43.'
			},
			extra: 'content',
			examples: [
				{
					slug: 'attention',
					state: { preset: 'slide-18' },
					label: 'From completer to assistant',
					note: 'pretraining, supervised fine-tuning, learning from human preferences'
				},
				{
					slug: 'rlhf',
					state: { preset: 'reward-model' },
					label: 'Reward model: P(A beats B)',
					note: 'a reward model fitted to human rankings'
				},
				{
					slug: 'rlhf',
					state: { preset: 'kl-penalty' },
					label: 'PPO objective: reward − β·KL',
					note: 'tuning the model against the reward model'
				}
			],
			questions: [
				{
					question: 'Why does raw GPT-3 answer an instruction with more instructions?',
					answer:
						'It is a completer. Pretraining only trained it to continue text, and lists of similar instructions are common on the web. Supervised fine-tuning and learning from human preferences make it answer instead.',
					cite: { deck: 'llm', slide: 37 }
				},
				{
					question:
						'Why does supervised fine-tuning change behavior so much with only about 13,000 examples?',
					answer:
						'The knowledge is already in the pretrained model. SFT only teaches the pattern “when given an instruction, produce a helpful answer” instead of “continue the text”.',
					cite: { deck: 'llm', slide: 42 }
				},
				{
					question: 'Why do humans rank answers instead of writing them?',
					answer: 'Ranking is easier for people than writing perfect answers.',
					cite: { deck: 'llm', slide: 43 }
				},
				{
					question: 'Put the steps of learning from human preferences in order.',
					answer:
						'Model writes several answers → humans rank the answers → train a reward model on the rankings → tune the LLM to earn higher reward.',
					cite: { deck: 'llm', slide: 43 }
				},
				{
					question: 'What can go wrong when an LLM is tuned toward a reward model?',
					answer:
						'It can learn to flatter the user (sycophancy) or to exploit quirks of the reward model (reward hacking).',
					cite: { deck: 'llm', slide: 43 }
				},
				{
					question: 'True or false: supervised fine-tuning uses a different loss from pretraining.',
					answer:
						'False. Same loss (next-token cross-entropy) and same training loop. Only the data differ: human-written (prompt, ideal response) pairs.',
					cite: { deck: 'llm', slide: 42 }
				},
				{
					question:
						'True or false: most of the compute for an assistant goes into the fine-tuning stages.',
					answer: 'False. Pretraining takes most of the compute.',
					cite: { deck: 'llm', slide: 41 }
				},
				{
					question: 'Fill in the blanks: pretraining gives ____; the later stages shape ____.',
					answer: 'Knowledge (and language ability); behavior.',
					cite: { deck: 'llm', slide: 41 }
				}
			]
		}
	]
};
