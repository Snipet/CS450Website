import { describe, expect, it } from 'vitest';
import { runAll, runSliced } from './jobs';

function* count(n: number): Generator<number, string> {
	for (let i = 1; i <= n; i++) yield i / n;
	return 'done';
}

describe('sliced jobs', () => {
	it('runs in slices, reports progress, and finishes', () => {
		const queue: (() => void)[] = [];
		let clock = 0;
		const progress: number[] = [];
		let result = '';
		runSliced(count(10), {
			budget: 3,
			schedule: (fn) => queue.push(fn),
			now: () => clock++,
			onProgress: (p) => progress.push(p),
			onDone: (r) => (result = r)
		});
		while (queue.length) queue.shift()!();
		expect(result).toBe('done');
		expect(progress.length).toBeGreaterThan(1);
		expect(progress.every((p, i) => i === 0 || p > progress[i - 1])).toBe(true);
	});

	it('stops when cancelled', () => {
		const queue: (() => void)[] = [];
		let finished = false;
		const cancel = runSliced(count(5), {
			schedule: (fn) => queue.push(fn),
			onDone: () => (finished = true)
		});
		cancel();
		while (queue.length) queue.shift()!();
		expect(finished).toBe(false);
		expect(runAll(count(3))).toBe('done');
	});
});
