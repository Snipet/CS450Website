import { describe, expect, it } from 'vitest';
import {
	MAX_TOKENS,
	formatDistribution,
	highlightDistribution,
	parseDistribution
} from './distribution-text';

const SLIDE_33 = `# Slide 33
mat 0.40
floor 0.25
sofa 0.15
roof 0.10
other 0.10`;

const errors = (text: string, kind: 'probabilities' | 'scores' = 'probabilities') =>
	parseDistribution(text, kind)
		.diagnostics.filter((d) => d.severity === 'error')
		.map((d) => d.message);

describe('parseDistribution', () => {
	it('reads the slide 33 probabilities', () => {
		const r = parseDistribution(SLIDE_33, 'probabilities');
		expect(r.diagnostics).toEqual([]);
		expect(r.entries?.map((e) => e.token)).toEqual(['mat', 'floor', 'sofa', 'roof', 'other']);
		expect(r.probs).toEqual([0.4, 0.25, 0.15, 0.1, 0.1]);
	});

	it('reads scores with Unicode or ASCII minus and turns them into probabilities', () => {
		const r = parseDistribution('mat 2\nfloor: 1\nsofa = 0\nroof −1', 'scores');
		expect(r.entries?.map((e) => e.value)).toEqual([2, 1, 0, -1]);
		expect(r.probs?.map((p) => p.toFixed(3))).toEqual(['0.644', '0.237', '0.087', '0.032']);
		expect(parseDistribution('a -1\nb 1', 'scores').entries?.[0].value).toBe(-1);
	});

	it('takes the last field as the number, so tokens may have spaces', () => {
		const r = parseDistribution('a + b 0.9\n"x y" 0.1', 'probabilities');
		expect(r.entries?.map((e) => e.token)).toEqual(['a + b', 'x y']);
		expect(parseDistribution('19 0.9\n20 0.1', 'probabilities').entries?.[0].token).toBe('19');
	});

	it('normalizes probabilities that do not sum to 1, with a warning', () => {
		const r = parseDistribution('a 0.2\nb 0.2', 'probabilities');
		expect(r.probs).toEqual([0.5, 0.5]);
		expect(r.diagnostics).toHaveLength(1);
		expect(r.diagnostics[0]).toMatchObject({ severity: 'warning' });
		expect(r.diagnostics[0].message).toContain('0.4');
	});

	it('reports errors with spans', () => {
		expect(errors('mat')).toEqual(['Write a token and a probability, e.g. "mat 0.40".']);
		expect(errors('floor abc', 'scores')).toEqual(['Write a token and a score, e.g. "mat 2".']);
		expect(errors('mat 0.4x')).toEqual(['"0.4x" is not a number.']);
		expect(errors('mat 1.5')).toEqual(['A probability is between 0 and 1.']);
		expect(errors('mat 99', 'scores')).toEqual(['Scores are between −50 and 50.']);
		expect(errors('mat 0.5\nmat 0.5')).toEqual(['"mat" is listed twice.']);
		expect(errors('a 0\nb 0')).toEqual(['The probabilities are all 0.']);
		expect(errors('# nothing')).toHaveLength(1);
		expect(errors('"" 0.5')).toEqual(['The token is empty.']);
		expect(errors(`${'x'.repeat(30)} 0.5`)).toEqual(['Tokens are at most 24 characters.']);
		expect(errors('x'.repeat(3000))).toHaveLength(1);
		const many = Array.from({ length: MAX_TOKENS + 1 }, (_, i) => `t${i} 0.01`).join('\n');
		expect(errors(many)).toEqual([`At most ${MAX_TOKENS} tokens.`]);
		const r = parseDistribution('mat 0.4\nfloor 2', 'probabilities');
		expect(r.entries).toBeNull();
		expect(r.diagnostics[0].span).toEqual({ start: 14, end: 15, source: null });
	});
});

describe('formatDistribution', () => {
	it('round-trips, quoting tokens with spaces', () => {
		const r = parseDistribution(SLIDE_33, 'probabilities');
		const text = formatDistribution(r.entries!);
		expect(text).toBe('mat 0.40\nfloor 0.25\nsofa 0.15\nroof 0.10\nother 0.10');
		expect(formatDistribution([{ token: 'a b', value: 0.125 }])).toBe('"a b" 0.125');
		expect(formatDistribution([{ token: 'roof', value: -1 }], 1)).toBe('roof -1.0');
		const back = parseDistribution(formatDistribution([{ token: 'a b', value: 0.125 }]), 'scores');
		expect(back.entries).toEqual([{ token: 'a b', value: 0.125 }]);
	});
});

describe('highlightDistribution', () => {
	it('colors tokens, numbers and comments', () => {
		const h = highlightDistribution('mat 0.40 # top\n"a b" 1');
		expect(h.map((t) => t.className)).toEqual([
			'hl-name',
			'hl-number',
			'hl-comment',
			'hl-string',
			'hl-number'
		]);
		expect(h[0]).toEqual({ from: 0, to: 3, className: 'hl-name' });
		expect(highlightDistribution('# only')).toEqual([{ from: 0, to: 6, className: 'hl-comment' }]);
	});
});
