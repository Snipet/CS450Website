<!--
@component
Grid search scores (Decision Trees, slide 92): a row per value of the first
hyperparameter, a column per value of the second (one row for a single
hyperparameter). Cells are revealed in the order tried; the best combination
is marked at the end.
-->
<script lang="ts">
	import { RichText } from '$lib/components/ui';
	import { formatNumber } from '$lib/theory/learning';
	import { hyperMark, type GridRun } from './run';

	interface Props {
		run: GridRun;
		/** Cells tried so far: step i shows cells 0 … i; the last step marks the best. */
		step: number;
		caption: string;
		/** Decimals shown (the slide's numbers have two). */
		digits?: number;
	}

	let { run, step, caption, digits = 2 }: Props = $props();

	const twoAxes = $derived(run.axes.length === 2);
	const rows = $derived(twoAxes ? run.axes[0].values : [0]);
	const cols = $derived(twoAxes ? run.axes[1].values : run.axes[0].values);
	const done = $derived(step >= run.cells.length);
	const scores = $derived(run.cells.map((c) => c.score));
	const lo = $derived(Math.min(...scores));
	const hi = $derived(Math.max(...scores));

	function cellIndex(r: number, c: number): number {
		return twoAxes ? r * cols.length + c : c;
	}
	/** Shade from 8% to 45% of the accent by score. */
	function shade(score: number): string {
		const t = hi > lo ? (score - lo) / (hi - lo) : 1;
		return `color-mix(in srgb, var(--accent) ${Math.round(8 + 37 * t)}%, var(--surface))`;
	}
</script>

<div class="heat">
	<!-- svelte-ignore a11y_no_noninteractive_tabindex -->
	<div class="scroll" tabindex="0" role="region" aria-label="Grid search scores">
		<table>
			<caption>{caption}</caption>
			<thead>
				<tr>
					<td class="corner">
						{#if twoAxes}<span class="row-name"
								><RichText text={hyperMark(run.axes[0].name)} /></span
							>
							<span class="slash">\</span>{/if}
						<span class="col-name"
							><RichText text={hyperMark(twoAxes ? run.axes[1].name : run.axes[0].name)} /></span
						>
					</td>
					{#each cols as v (v)}<th scope="col">{v}</th>{/each}
				</tr>
			</thead>
			<tbody>
				{#each rows as rv, r (r)}
					<tr>
						<th scope="row">{twoAxes ? rv : ''}</th>
						{#each cols as cv, c (cv)}
							{@const i = cellIndex(r, c)}
							{@const cell = run.cells[i]}
							{@const shown = i <= step}
							<td
								class:best={done && i === run.best}
								class:current={!done && i === step}
								style={shown && !(done && i === run.best) ? `background: ${shade(cell.score)}` : ''}
							>
								{shown ? formatNumber(cell.score, digits) : '…'}
							</td>
						{/each}
					</tr>
				{/each}
			</tbody>
		</table>
	</div>
</div>

<style>
	.heat {
		min-width: 0;
	}
	.scroll {
		overflow-x: auto;
	}
	table {
		border-collapse: separate;
		border-spacing: 4px;
		font-size: var(--text-sm);
		font-variant-numeric: tabular-nums;
	}
	caption {
		caption-side: bottom;
		padding-top: var(--space-2);
		color: var(--text-3);
		font-size: var(--text-xs);
		text-align: left;
	}
	.corner {
		color: var(--text-2);
		font-size: var(--text-xs);
		white-space: nowrap;
	}
	.slash {
		color: var(--text-3);
		margin: 0 2px;
	}
	th {
		color: var(--text-2);
		font-weight: 600;
		text-align: center;
		padding: 0 var(--space-2);
	}
	td:not(.corner) {
		min-width: 3.4rem;
		height: 2.4rem;
		border-radius: var(--radius-sm);
		background: var(--surface-2);
		text-align: center;
	}
	td.current {
		outline: 2px solid var(--active);
		outline-offset: 1px;
	}
	td.best {
		background: var(--tok-2);
		color: var(--surface);
		font-weight: 700;
	}
</style>
