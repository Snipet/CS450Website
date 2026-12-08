import { describe, expect, it } from 'vitest';
import { argmax, decide, parseDistribution, seededRandom, softmax } from '$lib/theory/llm';
import {
	CONTEXTS,
	P_VALUES,
	TEMPERATURES,
	blankDecodingAnswer,
	cutSolution,
	decodingDrill,
	decodingFeedback,
	distributionText,
	gradeDecoding,
	randomPercents,
	scoresText,
	type DecodingAnswer,
	type DecodingDrill
} from './decoding-drill';

const SEEDS = Array.from({ length: 300 }, (_, i) => i + 1);

/** The right answer, every number written with `dp` decimals. */
function solved(d: DecodingDrill, dp = 3): DecodingAnswer {
	const f = (x: number) => x.toFixed(dp);
	return {
		greedy: d.greedy,
		topKKept: d.topK.kept,
		topKProbs: d.topK.final.map((x, i) => (d.topK.kept[i] ? f(x) : '')),
		topPKept: d.topP.kept,
		topPProbs: d.topP.final.map((x, i) => (d.topP.kept[i] ? f(x) : '')),
		tempProbs: d.temperature.detail.probs.map(f),
		shape: d.temperature.shape
	};
}

describe('randomPercents', () => {
	it('gives n different whole percentages from 3 to 55 adding up to 100, largest first', () => {
		const rand = seededRandom(3);
		for (let t = 0; t < 300; t++) {
			const n = 4 + (t % 3);
			const parts = randomPercents(rand, n);
			expect(parts).toHaveLength(n);
			expect(parts.reduce((a, b) => a + b, 0)).toBe(100);
			expect(new Set(parts).size).toBe(n);
			expect(Math.min(...parts)).toBeGreaterThanOrEqual(3);
			expect(Math.max(...parts)).toBeLessThanOrEqual(55);
			expect([...parts].sort((a, b) => b - a)).toEqual(parts);
			expect(parts.every(Number.isInteger)).toBe(true);
		}
	});
});

describe('decodingDrill', () => {
	it('is reproducible', () => {
		expect(decodingDrill(17)).toEqual(decodingDrill(17));
		expect(distributionText(decodingDrill(5))).not.toBe(distributionText(decodingDrill(6)));
	});

	it('gives a distribution of 4–6 tokens with different probabilities in hundredths', () => {
		for (const seed of SEEDS) {
			const d = decodingDrill(seed);
			const n = d.tokens.length;
			expect(n).toBeGreaterThanOrEqual(4);
			expect(n).toBeLessThanOrEqual(6);
			expect(new Set(d.tokens).size).toBe(n);
			expect(new Set(d.probs).size).toBe(n);
			expect(d.probs.reduce((a, b) => a + b, 0)).toBeCloseTo(1, 9);
			for (const p of d.probs) expect(Math.round(p * 100) / 100).toBe(p);
			expect(CONTEXTS.some((c) => c.text === d.context)).toBe(true);
		}
	});

	it('asks for k from 1 to n − 1 and a p whose set keeps 2 to n − 1 tokens', () => {
		for (const seed of SEEDS) {
			const d = decodingDrill(seed);
			const n = d.tokens.length;
			expect(d.k).toBeGreaterThanOrEqual(1);
			expect(d.k).toBeLessThan(n);
			expect(d.topK.keptCount).toBe(d.k);
			expect(P_VALUES).toContain(d.p);
			expect(d.topP.keptCount).toBeGreaterThanOrEqual(2);
			expect(d.topP.keptCount).toBeLessThan(n);
			expect(d.greedy).toBe(argmax(d.probs));
			// The kept probabilities are renormalized.
			expect(d.topK.final.reduce((a, b) => a + b, 0)).toBeCloseTo(1, 9);
			expect(d.topP.final.reduce((a, b) => a + b, 0)).toBeCloseTo(1, 9);
		}
	});

	it('varies the order, k, p and T across seeds', () => {
		const drills = SEEDS.map(decodingDrill);
		const sorted = (d: DecodingDrill) => d.probs.every((p, i) => i === 0 || p < d.probs[i - 1]);
		expect(drills.some(sorted)).toBe(true);
		expect(drills.some((d) => !sorted(d))).toBe(true);
		expect(drills.some((d) => d.k === 1)).toBe(true);
		expect(drills.filter((d) => d.topK.keptCount !== d.topP.keptCount).length).toBeGreaterThan(
			drills.length * 0.7
		);
		expect(new Set(drills.map((d) => d.temperature.T))).toEqual(new Set(TEMPERATURES));
		expect(new Set(drills.map((d) => d.p)).size).toBeGreaterThan(5);
		// Some top-p sets reach p exactly (as slide 33 does at p = 0.9).
		expect(drills.some((d) => Math.abs(d.topP.cumulative[d.topP.keptCount - 1] - d.p) < 1e-9)).toBe(
			true
		);
	});

	it('asks for the probabilities of 3–4 whole scores at T', () => {
		for (const seed of SEEDS) {
			const t = decodingDrill(seed).temperature;
			expect(t.tokens.length).toBeGreaterThanOrEqual(3);
			expect(t.tokens.length).toBeLessThanOrEqual(4);
			expect(t.scores).toHaveLength(t.tokens.length);
			expect(t.scores.every(Number.isInteger)).toBe(true);
			expect([...t.scores].sort((a, b) => b - a)).toEqual(t.scores);
			expect(new Set(t.scores).size).toBe(t.scores.length);
			expect(t.detail.probs).toEqual(softmax(t.scores.map((z) => z / t.T)));
			expect(t.plain).toEqual(softmax(t.scores));
			expect(t.shape).toBe(t.T < 1 ? 'sharper' : 'flatter');
			// Sharper puts more on the top token than T = 1 does; flatter less.
			if (t.shape === 'sharper') expect(t.detail.probs[0]).toBeGreaterThan(t.plain[0]);
			else expect(t.detail.probs[0]).toBeLessThan(t.plain[0]);
		}
	});

	it('writes text the decoding tool reads back', () => {
		for (const seed of SEEDS.slice(0, 50)) {
			const d = decodingDrill(seed);
			const parsed = parseDistribution(distributionText(d), 'probabilities');
			expect(parsed.diagnostics).toEqual([]);
			expect(parsed.entries!.map((e) => e.token)).toEqual(d.tokens);
			expect(parsed.entries!.map((e) => e.value)).toEqual(d.probs);
			const scores = parseDistribution(scoresText(d.temperature), 'scores');
			expect(scores.diagnostics).toEqual([]);
			expect(scores.entries!.map((e) => e.value)).toEqual(d.temperature.scores);
		}
	});
});

describe('cutSolution', () => {
	// Slide 33's distribution (computed sets: the slide gives none).
	const tokens = ['mat', 'floor', 'sofa', 'roof', 'other'];
	const probs = [0.4, 0.25, 0.15, 0.1, 0.1];

	it('keeps the k likeliest and divides by their sum', () => {
		const s = cutSolution(tokens, decide(probs, { method: 'top-k', k: 2, p: 1, temperature: 1 }));
		expect(s.kept.map((x) => x.token)).toEqual(['mat', 'floor']);
		expect(s.mass).toBeCloseTo(0.65, 12);
		expect(s.kept.map((x) => x.final.toFixed(3))).toEqual(['0.615', '0.385']);
	});

	it('keeps the smallest set reaching p, with the running sums', () => {
		const s = cutSolution(tokens, decide(probs, { method: 'top-p', k: 1, p: 0.9, temperature: 1 }));
		expect(s.kept.map((x) => x.token)).toEqual(['mat', 'floor', 'sofa', 'roof']);
		expect(s.running.map((x) => x.sum.toFixed(2))).toEqual(['0.40', '0.65', '0.80', '0.90']);
		expect(s.kept.map((x) => x.final.toFixed(3))).toEqual(['0.444', '0.278', '0.167', '0.111']);
	});
});

describe('gradeDecoding', () => {
	it('marks the right answer right, to 3 or 2 decimals', () => {
		for (const seed of SEEDS.slice(0, 80)) {
			const d = decodingDrill(seed);
			for (const dp of [3, 2]) {
				const g = gradeDecoding(d, solved(d, dp));
				expect(decodingFeedback(d, g).every((l) => l.status === 'right')).toBe(true);
			}
		}
	});

	it('marks a blank answer not answered', () => {
		const d = decodingDrill(4);
		const lines = decodingFeedback(d, gradeDecoding(d, blankDecodingAnswer(d)));
		expect(lines).toHaveLength(7);
		expect(lines.every((l) => l.status === 'blank')).toBe(true);
		expect(lines[0].text).toBe('Greedy pick: not answered.');
	});

	it('finds wrong parts without naming the answer', () => {
		const d = decodingDrill(9);
		const n = d.tokens.length;
		const right = solved(d);
		// Keep one token too many for top-k; give the top token's renormalized value wrongly.
		const extra = d.topK.order[d.k];
		const top = d.topP.order[0];
		const answer: DecodingAnswer = {
			...right,
			greedy: (d.greedy + 1) % n,
			topKKept: d.topK.kept.map((k, i) => k || i === extra),
			topPProbs: right.topPProbs.map((x, i) => (i === top ? '0.999' : x)),
			tempProbs: right.tempProbs.map((x, i) => (i === 0 ? 'one' : x)),
			shape: d.temperature.shape === 'sharper' ? 'flatter' : 'sharper'
		};
		const g = gradeDecoding(d, answer);
		expect(g.greedy).toBe('wrong');
		expect(g.topKKept).toMatchObject({ status: 'wrong', wrong: [extra] });
		// The extra token's field is blank, so its renormalized value is not graded as extra.
		expect(g.topKProbs.status).toBe('right');
		expect(g.topPKept.status).toBe('right');
		expect(g.topPProbs).toMatchObject({ status: 'wrong', wrong: [top] });
		expect(g.tempProbs).toMatchObject({ status: 'wrong', wrong: [0], unreadable: [0] });
		expect(g.shape).toBe('wrong');
		const lines = decodingFeedback(d, g).map((l) => l.text);
		expect(lines[1]).toBe(
			`Top-k (k = ${d.k}) kept tokens: wrong. Top-k keeps exactly k = ${d.k} token${d.k === 1 ? '' : 's'}.`
		);
		expect(lines[4]).toMatch(
			/^Top-p renormalized probabilities: 1 of \d wrong \(outlined in red\)\./
		);
		expect(lines[5]).toContain('not a number');
		for (const line of lines) for (const t of d.tokens) expect(line).not.toContain(` ${t} `);
	});

	it('ignores renormalized values typed for tokens not marked kept', () => {
		const d = decodingDrill(12);
		const right = solved(d);
		const g = gradeDecoding(d, {
			...right,
			topKProbs: right.topKProbs.map((x) => x || '0.5')
		});
		expect(g.topKProbs.status).toBe('right');
	});
});
