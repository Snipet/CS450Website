<!--
@component
The chart of slide 30: ln((1 − ε)/ε) (that is 2α) against ε, large and
positive near ε = 0, 0 at 0.5, large and negative near 1, with the rounds'
ε values marked.
-->
<script lang="ts">
	import { polyline, scale } from '$lib/tools/decision-tree/plots';
	import { num } from './format';

	interface Props {
		/** ε of each round (marked). */
		errors: readonly number[];
		current?: number | null;
	}

	let { errors, current = null }: Props = $props();

	const W = 420;
	const H = 240;
	const M = { left: 40, right: 12, top: 10, bottom: 34 };
	const f = (e: number) => Math.log((1 - e) / e);
	/** ±5 as on slide 30, widened (up to ±12) to show the rounds' values. */
	const top = $derived(
		Math.min(
			12,
			Math.max(
				5,
				...errors.filter((e) => e > 0 && e < 1).map((e) => Math.ceil(Math.abs(f(e))))
			)
		)
	);
	const sx = scale(0, 1, M.left, W - M.right);
	const sy = $derived(scale(-top, top, H - M.bottom, M.top));
	const clampY = (v: number) => Math.max(-top, Math.min(top, v));
	const curve = $derived(
		Array.from({ length: 401 }, (_, i) => {
			const lo = 1 / (1 + Math.exp(top));
			const e = lo + (i * (1 - 2 * lo)) / 400;
			return { x: e, y: f(e) };
		})
	);
	const yTicks = $derived(top === 5 ? [-5, -2.5, 0, 2.5, 5] : [-top, -top / 2, 0, top / 2, top]);
	const xTicks = [0, 0.2, 0.4, 0.6, 0.8, 1];
</script>

<figure class="alpha">
	<svg
		viewBox="0 0 {W} {H}"
		role="img"
		aria-label="ln((1 − ε)/ε) against ε: decreasing, 0 at ε = 0.5{errors.length
			? `; rounds marked at ε = ${errors.map((e) => num(e)).join(', ')}`
			: ''}."
	>
		{#each yTicks as t (t)}
			<line class="grid" x1={M.left} x2={W - M.right} y1={sy(t)} y2={sy(t)} />
			<text class="tick" x={M.left - 5} y={sy(t)} text-anchor="end" dominant-baseline="central"
				>{t}</text
			>
		{/each}
		{#each xTicks as t (t)}
			<text class="tick" x={sx(t)} y={H - M.bottom + 14} text-anchor="middle">{t}</text>
		{/each}
		<line class="axis" x1={M.left} x2={W - M.right} y1={sy(0)} y2={sy(0)} />
		<text class="label" x={(M.left + W - M.right) / 2} y={H - 4} text-anchor="middle">ε</text>
		<polyline class="curve" points={polyline(curve, sx, sy)} />
		{#each errors as e, i (i)}
			{@const y = e > 0 && e < 1 ? clampY(f(e)) : e <= 0 ? top : -top}
			<circle
				class={['mark', { now: current === i }]}
				cx={sx(e)}
				cy={sy(y)}
				r={current === i ? 6 : 4}
			/>
			<text class="round" x={sx(e) + 8} y={sy(y) - 6}>{i + 1}</text>
		{/each}
	</svg>
	<figcaption>
		ln((1 − ε)/ε) = 2α. Marks: each round’s ε (numbered){top > 5
			? `; the axis runs to ±${top} to show them (the slide’s runs to ±5)`
			: ''}{errors.some((e) => e <= 0) ? '; ε = 0 (α infinite) is drawn at the top' : ''}.
	</figcaption>
</figure>

<style>
	.alpha {
		display: flex;
		flex-direction: column;
		gap: var(--space-1);
		margin: 0;
	}
	svg {
		display: block;
		width: 100%;
		max-width: 480px;
		height: auto;
	}
	.grid {
		stroke: var(--border);
	}
	.axis {
		stroke: var(--border-strong);
	}
	.tick,
	.label,
	.round {
		fill: var(--text-2);
		font-family: var(--font-sans);
		font-size: 11px;
	}
	.round {
		fill: var(--text);
		font-weight: 600;
	}
	.curve {
		fill: none;
		stroke: var(--tok-0);
		stroke-width: 2;
	}
	.mark {
		fill: var(--heuristic);
		stroke: var(--surface);
		stroke-width: 1.5;
	}
	.mark.now {
		fill: var(--active);
	}
	figcaption {
		color: var(--text-2);
		font-size: var(--text-xs);
	}
</style>
