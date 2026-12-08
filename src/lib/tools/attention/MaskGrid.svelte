<!--
@component
The causal mask as slide 20 draws it (row = token looking, column = token
looked at; ✓ allowed, blank blocked), or the masked score or weight matrix.
Row headers are buttons that select a row.
-->
<script lang="ts">
	import { fixed, trim } from '$lib/theory/llm';
	import type { MatrixView } from './state';
	import type { MatrixRun } from './view';

	interface Props {
		matrix: MatrixRun;
		view: MatrixView;
		selected: number;
		onselect: (row: number) => void;
	}

	let { matrix, view, selected, onselect }: Props = $props();

	const caption = $derived(
		view === 'mask'
			? 'Causal mask: ✓ where the row token may attend to the column token'
			: view === 'scores'
				? 'Masked scores: −∞ above the diagonal'
				: 'Attention weights: softmax of each row'
	);
	function cell(i: number, j: number): string {
		if (view === 'mask') return matrix.mask[i][j] ? '✓' : '';
		if (view === 'scores') return trim(matrix.result.scores[i][j], 2);
		return fixed(matrix.result.weights[i][j], 2);
	}
</script>

<!-- svelte-ignore a11y_no_noninteractive_tabindex -->
<div class="wrap" role="region" aria-label={caption} tabindex="0">
	<table>
		<caption class="visually-hidden">{caption}</caption>
		<thead>
			<tr>
				<th scope="col" class="corner"><span>looking</span> \ <span>looked at</span></th>
				{#each matrix.tokens as t, j (j)}
					<th scope="col" class="col">{t}</th>
				{/each}
			</tr>
		</thead>
		<tbody>
			{#each matrix.tokens as t, i (i)}
				<tr class={{ selected: i === selected }}>
					<th scope="row">
						<button
							type="button"
							class="row-button"
							aria-pressed={i === selected}
							aria-label="Row {i + 1}: {t}"
							onclick={() => onselect(i)}>{t}</button
						>
					</th>
					{#each matrix.tokens as col, j (j)}
						{@const allowed = matrix.mask[i][j]}
						<td
							class={['cell', view, { allowed, blocked: !allowed, diag: i === j }]}
							title="{t} → {col}: {allowed ? 'allowed' : 'blocked'}"
						>
							{cell(i, j)}{#if view === 'mask' && !allowed}<span class="visually-hidden"
									>blocked</span
								>{/if}
						</td>
					{/each}
				</tr>
			{/each}
		</tbody>
	</table>
</div>
<ul class="legend">
	<li><span class="swatch allowed" aria-hidden="true"></span>allowed: itself and earlier tokens</li>
	<li><span class="swatch blocked" aria-hidden="true"></span>blocked: score −∞, weight 0</li>
	<li><span class="swatch picked" aria-hidden="true"></span>selected row</li>
</ul>

<style>
	.wrap {
		position: relative;
		max-width: 100%;
		overflow-x: auto;
	}
	table {
		border-collapse: separate;
		border-spacing: 2px;
		font-size: var(--text-sm);
		font-variant-numeric: tabular-nums;
	}
	th {
		padding: 2px 6px;
		font-weight: 600;
		white-space: nowrap;
	}
	.corner {
		color: var(--text-3);
		font-size: var(--text-xs);
		font-weight: 500;
		text-align: left;
	}
	.col {
		min-width: 2.6rem;
		color: var(--text-2);
		font-family: var(--font-mono);
		font-size: var(--text-xs);
		text-align: center;
	}
	.row-button {
		width: 100%;
		padding: 2px 8px;
		border: 1px solid var(--border);
		border-radius: var(--radius-sm);
		background: var(--surface);
		color: var(--text);
		font-family: var(--font-mono);
		font-size: var(--text-xs);
		text-align: right;
		cursor: pointer;
	}
	.row-button[aria-pressed='true'] {
		border-color: var(--accent);
		background: var(--accent-soft);
		font-weight: 700;
	}
	.cell {
		min-width: 2.6rem;
		height: 1.9rem;
		padding: 0 4px;
		border-radius: var(--radius-sm);
		text-align: center;
	}
	.cell.allowed {
		background: var(--accept-soft);
		color: var(--text);
	}
	.cell.mask.allowed {
		color: var(--accept);
		font-weight: 700;
	}
	.cell.blocked {
		background: repeating-linear-gradient(
			135deg,
			var(--surface-2),
			var(--surface-2) 4px,
			var(--surface-3) 4px,
			var(--surface-3) 8px
		);
		color: var(--text-3);
	}
	tr.selected .cell.allowed {
		background: var(--active-soft);
		box-shadow: inset 0 0 0 1px var(--active);
	}
	tr.selected .cell.blocked {
		box-shadow: inset 0 0 0 1px var(--reject);
	}
	.legend {
		display: flex;
		flex-wrap: wrap;
		gap: var(--space-1) var(--space-3);
		margin: var(--space-1) 0 0;
		padding: 0;
		list-style: none;
		color: var(--text-2);
		font-size: var(--text-xs);
	}
	.legend li {
		display: inline-flex;
		align-items: center;
		gap: 6px;
	}
	.swatch {
		width: 14px;
		height: 14px;
		border-radius: var(--radius-sm);
	}
	.swatch.allowed {
		background: var(--accept-soft);
		box-shadow: inset 0 0 0 1px var(--accept);
	}
	.swatch.blocked {
		background: repeating-linear-gradient(
			135deg,
			var(--surface-2),
			var(--surface-2) 3px,
			var(--surface-3) 3px,
			var(--surface-3) 6px
		);
		box-shadow: inset 0 0 0 1px var(--border-strong);
	}
	.swatch.picked {
		background: var(--active-soft);
		box-shadow: inset 0 0 0 1px var(--active);
	}
</style>
