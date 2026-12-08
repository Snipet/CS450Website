import { describe, expect, it } from 'vitest';
import { SLIDE_MESSAGES, SPAM_PARAMETERS } from './builtins';
import {
	MAX_CLASSES,
	MAX_CORPUS_TEXT,
	MAX_DOCUMENTS,
	MAX_LABEL,
	MAX_TEST_TEXT,
	classNames,
	classify,
	countWords,
	documentDiagnostics,
	highlightCorpus,
	isKnown,
	likelihood,
	parseCorpus,
	tokenize,
	topWords,
	trainNaiveBayes,
	wordWeights
} from './naive-bayes';
import { formatLog, formatSignificant } from './numbers';

const s6 = (x: number) => formatSignificant(x, 6);

describe('tokenize and countWords', () => {
	it('lower-cases words, keeps inner apostrophes, drops punctuation', () => {
		expect(tokenize("Ok, Iknow this is OT but I'm going $99!")).toEqual([
			'ok',
			'iknow',
			'this',
			'is',
			'ot',
			'but',
			"i'm",
			'going',
			'99'
		]);
		expect(tokenize('won’t  stop-now')).toEqual(["won't", 'stop', 'now']);
		expect(tokenize('...')).toEqual([]);
		expect([...countWords(['a', 'b', 'a'])]).toEqual([
			['a', 2],
			['b', 1]
		]);
	});
});

describe('the slide 26 parameters', () => {
	const m = SPAM_PARAMETERS;

	it('reproduces the derived scores for documents of listed words', () => {
		const golden: [string, string, string, string, string, string][] = [
			['the to and', '9.05791e-7', '1.96488e-6', '¬spam', '−13.914', '−13.140'],
			['the of with from', '2.93436e-9', '1.93486e-8', '¬spam', '−19.647', '−17.761'],
			['to a with', '3.47371e-7', '9.62388e-7', '¬spam', '−14.873', '−13.854'],
			['the and a to of with from', '4.44019e-15', '2.70203e-14', '¬spam', '−33.048', '−31.242']
		];
		for (const [doc, spam, ham, best, lSpam, lHam] of golden) {
			const c = classify(m, tokenize(doc));
			expect(c.scores[0].product.toExponential(5).replace('e-', 'e-')).toBe(
				Number(spam).toExponential(5)
			);
			expect(c.scores[1].product.toExponential(5)).toBe(Number(ham).toExponential(5));
			expect(classNames(m)[c.best]).toBe(best);
			expect([formatLog(c.scores[0].logScore), formatLog(c.scores[1].logScore)]).toEqual([
				lSpam,
				lHam
			]);
			expect(c.tied).toEqual([c.best]);
		}
		const first = classify(m, tokenize('the to and'));
		expect(first.scores[0].posterior).toBeCloseTo(0.3155, 4);
	});

	it('leaves out words a class has no value for ("you", "2002")', () => {
		expect(likelihood(m, 0, 'you')).toEqual({ value: 0.0093 });
		expect(likelihood(m, 1, 'you')).toBeNull();
		expect(isKnown(m, 'you')).toBe(false);
		expect(isKnown(m, 'the')).toBe(true);
		const c = classify(m, tokenize('you the 2002 you'));
		expect(c.known).toEqual(['the']);
		expect(c.unknown).toEqual([
			{ word: 'you', count: 2 },
			{ word: '2002', count: 1 }
		]);
		const d = documentDiagnostics(m, 'you the 2002 you', c);
		expect(d[0].message).toMatch(/Not listed for every class.*“you”, “2002”/);
		expect(topWords(m, 1, 3)).toEqual([
			{ word: 'the', value: 0.021 },
			{ word: 'to', value: 0.0133 },
			{ word: 'of', value: 0.0119 }
		]);
	});

	it('ranks words by how much they separate the classes', () => {
		const w = wordWeights(m, tokenize('the to and the'));
		expect(w.map((x) => [x.word, x.count, classNames(m)[x.favors]])).toEqual([
			['the', 2, '¬spam'],
			['to', 1, 'spam'],
			['and', 1, 'spam']
		]);
		expect(w[0].weight).toBeCloseTo(2 * Math.log(0.021 / 0.0156), 12);
		expect(w[0].contributions[0]).toBeCloseTo(2 * Math.log(0.0156), 12);
	});

	it('with no words the priors decide; ties go to the larger prior', () => {
		const c = classify(m, []);
		expect(classNames(m)[c.best]).toBe('¬spam');
		expect(documentDiagnostics(m, '  ', c)[0].message).toMatch(/only the priors/);
		const even = trainNaiveBayes([
			{ label: 'a', words: ['x'] },
			{ label: 'b', words: ['x'] }
		]);
		const t = classify(even, ['x']);
		expect(t.tied).toEqual([0, 1]);
		expect(t.best).toBe(0);
		const skew = trainNaiveBayes([
			{ label: 'a', words: ['x'] },
			{ label: 'b', words: ['y'] },
			{ label: 'b', words: ['x', 'y'] }
		]);
		expect(classify(skew, []).best).toBe(1);
	});
});

describe('training (slides 27–28)', () => {
	const docs = [
		{ label: 'spam', words: tokenize('win money now') },
		{ label: 'spam', words: tokenize('win a prize now') },
		{ label: '¬spam', words: tokenize('lunch at noon') },
		{ label: '¬spam', words: tokenize('money for lunch') }
	];

	it('counts words per class and estimates priors and likelihoods', () => {
		const m = trainNaiveBayes(docs);
		expect(m.vocabulary).toEqual([
			'win',
			'money',
			'now',
			'a',
			'prize',
			'lunch',
			'at',
			'noon',
			'for'
		]);
		expect(m.classes.map((c) => [c.name, c.documents, c.words, c.prior])).toEqual([
			['spam', 2, 7, 0.5],
			['¬spam', 2, 6, 0.5]
		]);
		expect(m.classes[0].counts.get('win')).toBe(2);
		// Laplacian smoothing: (count + 1) / (total + V) = (2 + 1) / (7 + 9).
		expect(likelihood(m, 0, 'win')).toEqual({ value: 3 / 16, count: 2, denominator: 16 });
		expect(likelihood(m, 1, 'win')).toEqual({ value: 1 / 15, count: 0, denominator: 15 });
		expect(likelihood(m, 0, 'pizza')).toBeNull();
		expect(topWords(m, 0, 2)).toEqual([
			{ word: 'win', value: 3 / 16 },
			{ word: 'now', value: 3 / 16 }
		]);
	});

	it('classifies with products and logs; unknown words are left out', () => {
		const m = trainNaiveBayes(docs);
		const c = classify(m, tokenize('win money for pizza'));
		expect(c.known).toEqual(['win', 'money', 'for']);
		expect(c.unknown).toEqual([{ word: 'pizza', count: 1 }]);
		const spam = 0.5 * (3 / 16) * (2 / 16) * (1 / 16);
		const ham = 0.5 * (1 / 15) * (2 / 15) * (2 / 15);
		expect(c.scores[0].product).toBeCloseTo(spam, 15);
		expect(c.scores[1].product).toBeCloseTo(ham, 15);
		expect(c.scores[0].logScore).toBeCloseTo(Math.log(spam), 12);
		expect(c.scores[0].posterior).toBeCloseTo(spam / (spam + ham), 12);
		expect(c.best).toBe(0);
		expect(documentDiagnostics(m, 'win money for pizza', c)[0].message).toMatch(
			/training vocabulary.*“pizza”/
		);
	});

	it('without smoothing (k = 0) an unseen word zeroes a class', () => {
		const m = trainNaiveBayes(docs, { k: 0 });
		expect(likelihood(m, 1, 'win')).toEqual({ value: 0, count: 0, denominator: 6 });
		const c = classify(m, tokenize('win lunch'));
		expect(c.scores.map((s) => s.product)).toEqual([0, 0]);
		expect(c.scores.map((s) => s.logScore)).toEqual([-Infinity, -Infinity]);
		expect(c.scores.every((s) => Number.isNaN(s.posterior))).toBe(true);
		expect(c.tied).toEqual([0, 1]);
		const one = classify(m, tokenize('win'));
		expect(one.best).toBe(0);
		expect(one.scores[1].posterior).toBe(0);
		expect(wordWeights(m, ['win'])[0].weight).toBe(Infinity);
	});

	it('works in logs when the product underflows (slide 30)', () => {
		const m = trainNaiveBayes(docs);
		const words = Array.from({ length: 400 }, () => 'prize');
		const c = classify(m, words);
		expect(c.scores[0].product).toBe(0);
		expect(c.scores[0].underflow).toBe(true);
		expect(Number.isFinite(c.scores[0].logScore)).toBe(true);
		expect(c.best).toBe(0);
		expect(c.scores[0].posterior).toBeCloseTo(1, 9);
	});

	it('trains on the three slide messages', () => {
		const { documents, diagnostics } = parseCorpus(SLIDE_MESSAGES);
		expect(diagnostics).toEqual([]);
		expect(documents.map((d) => [d.label, d.words.length])).toEqual([
			['spam', 25],
			['spam', 24],
			['¬spam', 51]
		]);
		const m = trainNaiveBayes(documents);
		expect(m.classes.map((c) => s6(c.prior))).toEqual(['0.666667', '0.333333']);
		expect(m.vocabulary.length).toBe(74);
	});
});

describe('parseCorpus', () => {
	it('reads class: text lines, skipping blanks and comments', () => {
		const r = parseCorpus('# docs\n\nspam: Win money\n  ham :lunch at noon\r\n');
		expect(r.diagnostics).toEqual([]);
		expect(r.documents.map((d) => [d.label, d.words, d.text])).toEqual([
			['spam', ['win', 'money'], 'Win money'],
			['ham', ['lunch', 'at', 'noon'], 'lunch at noon']
		]);
		expect(r.documents[1].start).toBe(26);
	});

	it('reports problems', () => {
		const msg = (t: string) => parseCorpus(t).diagnostics.map((d) => d.message);
		expect(msg('win money')[0]).toMatch(/class and a colon/);
		expect(msg(': win')[0]).toMatch(/empty/);
		expect(msg(`${'x'.repeat(MAX_LABEL + 1)}: win`)[0]).toMatch(/at most 24/);
		expect(msg('spam: win')[0]).toMatch(/another class/);
		expect(msg('spam: ...\nham: x')[0]).toMatch(/no words/);
		expect(msg('')[0]).toMatch(/one training document per line/);
		expect(msg('x'.repeat(MAX_CORPUS_TEXT + 1))[0]).toMatch(/too long/);
		const many = Array.from({ length: MAX_DOCUMENTS + 1 }, (_, i) => `c${i % 2}: w`).join('\n');
		expect(msg(many)[0]).toMatch(`At most ${MAX_DOCUMENTS}`);
		const classes = Array.from({ length: MAX_CLASSES + 1 }, (_, i) => `c${i}: w`).join('\n');
		expect(msg(classes)[0]).toMatch(`At most ${MAX_CLASSES} classes`);
		const m = trainNaiveBayes([]);
		expect(
			documentDiagnostics(m, 'x'.repeat(MAX_TEST_TEXT + 1), classify(m, []))[0].message
		).toMatch(/too long/);
	});
});

describe('highlightCorpus', () => {
	it('colors comments, class names and colons', () => {
		const text = '# docs\n  spam: win\nno colon';
		expect(highlightCorpus(text).map((t) => [text.slice(t.from, t.to), t.className])).toEqual([
			['# docs', 'hl-comment'],
			['spam', 'hl-keyword'],
			[':', 'hl-operator']
		]);
	});
});
