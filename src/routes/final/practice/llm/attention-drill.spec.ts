import { describe, expect, it } from 'vitest';
import { attend, parseAttention, seededRandom, softmax } from '$lib/theory/llm';
import {
	MASK_SENTENCES,
	THEMES,
	attentionDrill,
	attentionFeedback,
	attentionText,
	blankAttentionAnswer,
	dotText,
	gradeAttention,
	maskProblem,
	randomVectors,
	roundHalfUp,
	roundedOutput,
	type AttentionAnswer,
	type AttentionDrill
} from './attention-drill';

const SEEDS = Array.from({ length: 300 }, (_, i) => i + 1);

/** The right answer, scores and output to 2 decimals and weights to `dp`. */
function solved(d: AttentionDrill, dp = 3): AttentionAnswer {
	return {
		scores: d.result.scores.map((x) => x.toFixed(2)),
		weights: d.result.weights.map((x) => x.toFixed(dp)),
		output: d.result.output.map((x) => x.toFixed(2)),
		allowed: d.mask.allowed
	};
}

describe('randomVectors', () => {
	it('gives distinct keys with whole scores from −2 to 4, 1 to 4 apart, and distinct values', () => {
		const rand = seededRandom(8);
		for (let t = 0; t < 300; t++) {
			const q = [
				[1, 1],
				[2, 1],
				[1, -1],
				[0, 2]
			][t % 4];
			const n = 3 + (t % 2);
			const v = randomVectors(rand, q, n)!;
			expect(v.keys).toHaveLength(n);
			expect(v.values).toHaveLength(n);
			expect(new Set(v.keys.map(String)).size).toBe(n);
			expect(new Set(v.values.map(String)).size).toBe(n);
			const scores = v.keys.map((k) => q[0] * k[0] + q[1] * k[1]);
			for (const s of scores) {
				expect(s).toBeGreaterThanOrEqual(-2);
				expect(s).toBeLessThanOrEqual(4);
			}
			const spread = Math.max(...scores) - Math.min(...scores);
			expect(spread).toBeGreaterThanOrEqual(1);
			expect(spread).toBeLessThanOrEqual(4);
			for (const value of v.values) expect(value.some((x) => x !== 0)).toBe(true);
		}
	});
});

describe('attentionDrill', () => {
	it('is reproducible, and the vectors do not depend on scaling', () => {
		expect(attentionDrill(21)).toEqual(attentionDrill(21));
		expect(attentionDrill(21, true).input).toEqual(attentionDrill(21).input);
		expect(attentionDrill(21, true).mask).toEqual(attentionDrill(21).mask);
		expect(attentionText(attentionDrill(3))).not.toBe(attentionText(attentionDrill(4)));
	});

	it('compares one 2-D query with 3–4 earlier words of a slide-like sentence', () => {
		for (const seed of SEEDS) {
			const d = attentionDrill(seed);
			const theme = THEMES.find((t) => t.sentence === d.sentence)!;
			expect(theme.query).toBe(d.query);
			const words = d.input.words.map((w) => w.word);
			expect(words.length).toBeGreaterThanOrEqual(3);
			expect(words.length).toBeLessThanOrEqual(4);
			// In sentence order, all before the query's token.
			const at = (w: string) => d.sentence.split(' ').indexOf(w);
			const queryAt = d.sentence.split(' ').indexOf(d.query);
			expect(words.map(at)).toEqual([...words.map(at)].sort((a, b) => a - b));
			for (const w of words) expect(at(w)).toBeLessThan(queryAt);
			expect(d.input.query).toHaveLength(2);
			expect(d.input.query.some((x) => x !== 0)).toBe(true);
		}
	});

	it('computes the slide 17 steps with the engine', () => {
		for (const seed of SEEDS) {
			for (const scale of [false, true]) {
				const d = attentionDrill(seed, scale);
				expect(d.result).toEqual(attend(d.input, { scale }));
				expect(d.result.divisor).toBeCloseTo(scale ? Math.SQRT2 : 1, 12);
				expect(d.result.weights).toEqual(softmax(d.result.scores));
				expect(d.result.dots.every(Number.isInteger)).toBe(true);
			}
		}
	});

	it('writes text the attention tool reads back', () => {
		for (const seed of SEEDS.slice(0, 60)) {
			const d = attentionDrill(seed);
			const parsed = parseAttention(attentionText(d));
			expect(parsed.diagnostics).toEqual([]);
			expect(parsed.input).toEqual(d.input);
		}
	});
});

describe('maskProblem', () => {
	it('picks a token with earlier and later tokens; it may attend to itself and the earlier ones', () => {
		const rand = seededRandom(2);
		const rows = new Set<number>();
		for (let t = 0; t < 200; t++) {
			const m = maskProblem(rand);
			expect(MASK_SENTENCES.some((s) => s.join(' ') === m.tokens.join(' '))).toBe(true);
			expect(m.row).toBeGreaterThanOrEqual(1);
			expect(m.row).toBeLessThanOrEqual(m.tokens.length - 2);
			expect(m.allowed).toEqual(m.tokens.map((_, j) => j <= m.row));
			rows.add(m.row);
		}
		expect(rows.size).toBeGreaterThan(3);
	});
});

describe('worked-solution helpers', () => {
	it('rounds halves away from zero, as by hand', () => {
		expect(roundHalfUp(0.09 + 0.245, 2)).toBe(0.34);
		expect(roundHalfUp(-0.335, 2)).toBe(-0.34);
		expect(roundHalfUp(0.66524, 3)).toBe(0.665);
	});

	it('writes the products of a dot product', () => {
		expect(dotText([1, 1], [2, 1])).toBe('1×2 + 1×1');
		expect(dotText([1, -1], [-1, 2])).toBe('1×(−1) + (−1)×2');
	});

	it('finds where the rounded weights give another output (slide 18 does not)', () => {
		const slide18 = {
			query: [1, 1],
			words: [
				{ word: 'animal', key: [2, 1], value: [1, 0] },
				{ word: 'street', key: [0, 1], value: [0, 1] },
				{ word: 'tired', key: [1, 1], value: [1, 1] }
			]
		};
		const r = attend(slide18);
		expect(r.output.map((x) => x.toFixed(2))).toEqual(['0.91', '0.33']);
		// 0.090 + 0.245 = 0.335 → 0.34 (the map's caution for slide 18).
		const rounded = roundedOutput(slide18, r)!;
		expect(rounded.map((x) => roundHalfUp(x, 2))).toEqual([0.91, 0.34]);
		const same = attend({ ...slide18, query: [0, 0] });
		expect(roundedOutput(slide18, same)).toBeNull();
	});
});

describe('gradeAttention', () => {
	it('marks the right answer right, weights to 3 or 2 decimals where that stays within 0.005', () => {
		for (const seed of SEEDS.slice(0, 100)) {
			for (const scale of [false, true]) {
				const d = attentionDrill(seed, scale);
				const lines = attentionFeedback(d, gradeAttention(d, solved(d)));
				expect(lines.every((l) => l.status === 'right')).toBe(true);
			}
		}
	});

	it('accepts an output computed from the rounded weights', () => {
		for (const seed of SEEDS) {
			const d = attentionDrill(seed);
			const rounded = roundedOutput(d.input, d.result);
			if (!rounded) continue;
			const g = gradeAttention(d, { ...solved(d), output: rounded.map((x) => x.toFixed(2)) });
			expect(g.output.status).toBe('right');
		}
	});

	it('marks a blank answer not answered', () => {
		const d = attentionDrill(5);
		const lines = attentionFeedback(d, gradeAttention(d, blankAttentionAnswer(d)));
		expect(lines.map((l) => l.text)).toEqual([
			'Scores: not answered.',
			'Softmax weights: not answered.',
			'Output vector: not answered.',
			'Causal mask: not answered.'
		]);
		const scaled = attentionDrill(5, true);
		expect(
			attentionFeedback(scaled, gradeAttention(scaled, blankAttentionAnswer(scaled)))[0].text
		).toBe('Scores ÷ √d_k: not answered.');
	});

	it('finds wrong parts', () => {
		const d = attentionDrill(7, true);
		const right = solved(d);
		const g = gradeAttention(d, {
			// The unscaled dot products are wrong when scaling is on (unless the dot is 0).
			scores: d.result.dots.map(String),
			weights: right.weights.map((x, i) => (i === 0 ? '0.9' : x)),
			output: [right.output[0], '5'],
			allowed: d.mask.tokens.map(() => true)
		});
		const nonzero = d.result.dots.flatMap((x, i) => (x !== 0 ? [i] : []));
		expect(g.scores.wrong).toEqual(nonzero);
		expect(g.weights.wrong).toEqual([0]);
		expect(g.output.wrong).toEqual([1]);
		expect(g.mask.status).toBe('wrong');
		const lines = attentionFeedback(d, g).map((l) => l.text);
		expect(lines[1]).toMatch(
			/^Softmax weights: 1 of \d wrong \(outlined in red\)\. Your values add up to/
		);
		expect(lines[3]).toBe('Causal mask: wrong.');
	});
});
