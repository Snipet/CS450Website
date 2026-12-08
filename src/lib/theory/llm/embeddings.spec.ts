import { describe, expect, it } from 'vitest';
import {
	GPT2_VOCABULARY,
	GPT2_WIDTH,
	POSITION_SENTENCES,
	SLIDE_12_EMBEDDINGS,
	SLIDE_13_POINTS,
	addVectors,
	distance,
	embeddingWeights,
	modelInputs,
	nearest,
	sameVectors
} from './embeddings';
import { feedForwardWidths, GPT2_SMALL, GPT_FAMILY, parameterCounts } from './transformer';

describe('embeddings', () => {
	it('slide 12: 50,257 × 768 ≈ 38.6 million, about a third of 124 million', () => {
		const w = embeddingWeights(GPT2_VOCABULARY, GPT2_WIDTH);
		expect(w).toBe(38_597_376);
		expect((w / 124e6).toFixed(2)).toBe('0.31');
		expect(SLIDE_12_EMBEDDINGS.map((e) => e.token)).toEqual(['the', 'cat', 'sat']);
		expect(SLIDE_12_EMBEDDINGS[0].first).toEqual([0.12, -0.4, 0.07, 0.91, -0.33]);
	});

	it('slide 13: nearest neighbours stay in each cluster', () => {
		expect(SLIDE_13_POINTS).toHaveLength(9);
		for (const p of SLIDE_13_POINTS) {
			const near = nearest(p.word);
			expect(near).toHaveLength(8);
			expect(near.slice(0, 2).every((n) => n.point.cluster === p.cluster)).toBe(true);
			for (let i = 1; i < near.length; i++)
				expect(near[i].distance).toBeGreaterThanOrEqual(near[i - 1].distance);
		}
		expect(nearest('cat')[0].point.word).toBe('horse');
		expect(nearest('nope')).toEqual([]);
		expect(distance({ x: 0, y: 0 }, { x: 3, y: 4 })).toBe(5);
	});

	it('slide 14: model input = token embedding + position vector', () => {
		const a = modelInputs(POSITION_SENTENCES[0].split(' '));
		const b = modelInputs(POSITION_SENTENCES[1].split(' '));
		expect(a.map((r) => `${r.token}@${r.position}`)).toEqual(['dog@1', 'bites@2', 'man@3']);
		expect(a[0].input).toEqual([2.5, 1]);
		expect(b[2]).toMatchObject({ token: 'dog', position: 3, input: [1.5, 1] });
		// Without positions the two sentences are the same bag of vectors; with them they differ.
		expect(
			sameVectors(
				a.map((r) => r.embedding),
				b.map((r) => r.embedding)
			)
		).toBe(true);
		expect(
			sameVectors(
				a.map((r) => r.input),
				b.map((r) => r.input)
			)
		).toBe(false);
		expect(modelInputs(['cat', 'dog'])).toHaveLength(1);
		expect(sameVectors([[1]], [[1], [1]])).toBe(false);
	});

	it('addVectors checks lengths', () => {
		expect(addVectors([1, 2], [3, 4])).toEqual([4, 6]);
		expect(() => addVectors([1], [1, 2])).toThrow(RangeError);
	});
});

describe('transformer sizes', () => {
	it('reproduces slide 66 for GPT-2 small', () => {
		const c = parameterCounts(GPT2_SMALL);
		expect(c.tokenEmbeddings).toBe(38_597_376);
		expect(c.positionEmbeddings).toBe(786_432);
		expect(c.attentionPerBlock).toBe(2_359_296);
		expect(c.feedForwardPerBlock).toBe(4_718_592);
		expect((c.attention / 1e6).toFixed(1)).toBe('28.3');
		expect((c.feedForward / 1e6).toFixed(1)).toBe('56.6');
		expect((c.positionEmbeddings / 1e6).toFixed(1)).toBe('0.8');
		expect(c.total).toBe(124_318_464);
		expect(c.feedForwardShare).toBeCloseTo(2 / 3, 12);
	});

	it('feed-forward widths and the GPT family table (slides 26, 28)', () => {
		expect(feedForwardWidths(768)).toEqual([768, 3072, 768]);
		expect(GPT_FAMILY.map((m) => m.model)).toEqual([
			'GPT-1',
			'GPT-2 small',
			'GPT-2 (largest)',
			'GPT-3'
		]);
		expect(GPT_FAMILY[3]).toMatchObject({ layers: 96, width: 12_288, context: 2_048 });
	});
});
