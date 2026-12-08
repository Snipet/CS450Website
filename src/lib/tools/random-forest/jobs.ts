/**
 * Long computations in slices: a generator does a unit of work per `next()`
 * and yields its progress (0–1); `runSliced` runs it for about `budget` ms at
 * a time, then yields to the browser, so growing many trees never freezes the
 * page. Starting a new job cancels nothing by itself: call the returned
 * cancel function first.
 */
export interface SliceOptions<R> {
	/** Milliseconds of work per slice (default 12). */
	budget?: number;
	onProgress?: (progress: number) => void;
	onDone: (result: R) => void;
	/** Schedules the next slice (default setTimeout 0). */
	schedule?: (fn: () => void) => void;
	now?: () => number;
}

export function runSliced<R>(job: Generator<number, R>, options: SliceOptions<R>): () => void {
	const budget = options.budget ?? 12;
	const schedule = options.schedule ?? ((fn) => setTimeout(fn, 0));
	const now = options.now ?? (() => performance.now());
	let cancelled = false;
	const slice = () => {
		if (cancelled) return;
		const start = now();
		for (;;) {
			const r = job.next();
			if (cancelled) return;
			if (r.done) {
				options.onDone(r.value);
				return;
			}
			if (now() - start >= budget) {
				options.onProgress?.(r.value);
				schedule(slice);
				return;
			}
		}
	};
	schedule(slice);
	return () => {
		cancelled = true;
	};
}

/** Runs a job to the end at once (tests, small inputs). */
export function runAll<R>(job: Generator<number, R>): R {
	for (;;) {
		const r = job.next();
		if (r.done) return r.value;
	}
}
