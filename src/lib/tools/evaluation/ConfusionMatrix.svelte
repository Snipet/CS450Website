<!--
@component
A confusion matrix in the layout of Decision Trees slide 63: "Predicted
Class" across, "Actual Class" down. Two classes are labeled Class = 1 and
Class = 0 with the cells f₁₁, f₁₀, f₀₁, f₀₀; more classes use their names.
Correct predictions are on the diagonal. In counts mode every cell is an
editable number.
-->
<script lang="ts">
	import { cellName } from './describe';
	import { MAX_COUNT } from './state';

	interface Props {
		classes: readonly string[];
		matrix: readonly (readonly number[])[];
		/** The cell that changed at this step. */
		changed?: [number, number] | null;
		editable?: boolean;
		onedit?: (a: number, p: number, value: number) => void;
	}

	let { classes, matrix, changed = null, editable = false, onedit }: Props = $props();

	const binary = $derived(classes.length === 2);
	const label = (i: number) => (binary ? `Class = ${i === 0 ? 1 : 0}` : classes[i]);

	function input(a: number, p: number, event: Event & { currentTarget: HTMLInputElement }) {
		const v = event.currentTarget.valueAsNumber;
		if (Number.isInteger(v) && v >= 0 && v <= MAX_COUNT) onedit?.(a, p, v);
	}
	function blur(a: number, p: number, event: Event & { currentTarget: HTMLInputElement }) {
		if (event.currentTarget.valueAsNumber !== matrix[a][p])
			event.currentTarget.value = String(matrix[a][p]);
	}
</script>

<!-- svelte-ignore a11y_no_noninteractive_tabindex -->
<div class="scroll" tabindex="0" role="region" aria-label="Confusion matrix">
	<table class:binary>
		<caption class="visually-hidden">
			Confusion matrix: actual class by row, predicted class by column
		</caption>
		<thead>
			<tr>
				<td colspan="2" class="blank"></td>
				<th colspan={classes.length} scope="colgroup" class="group">Predicted Class</th>
			</tr>
			<tr>
				<td colspan="2" class="blank"></td>
				{#each classes as c, p (c)}
					<th scope="col" class="head">
						{label(p)}
						{#if binary}<span class="name">{c}</span>{/if}
					</th>
				{/each}
			</tr>
		</thead>
		<tbody>
			{#each classes as c, a (c)}
				<tr>
					{#if a === 0}
						<th rowspan={classes.length} scope="rowgroup" class="group side"
							><span>Actual Class</span></th
						>
					{/if}
					<th scope="row" class="head">
						{label(a)}
						{#if binary}<span class="name">{c}</span>{/if}
					</th>
					{#each classes as d, p (d)}
						<td
							class:diag={a === p}
							class:off={a !== p}
							class:changed={changed !== null && changed[0] === a && changed[1] === p}
						>
							{#if binary}<span class="f">{cellName(classes, a, p)}</span>{/if}
							{#if editable}
								<input
									type="number"
									min="0"
									max={MAX_COUNT}
									step="1"
									value={matrix[a][p]}
									aria-label="{binary
										? cellName(classes, a, p).normalize('NFKC')
										: ''} actual {c}, predicted {d}"
									oninput={(e) => input(a, p, e)}
									onblur={(e) => blur(a, p, e)}
								/>
							{:else}
								<span class="count">{matrix[a][p]}</span>
							{/if}
						</td>
					{/each}
				</tr>
			{/each}
		</tbody>
	</table>
</div>

<style>
	.scroll {
		overflow-x: auto;
		container-type: inline-size;
	}
	table {
		border-collapse: separate;
		border-spacing: 3px;
		font-size: var(--text-sm);
	}
	.blank {
		border: none;
	}
	.group {
		padding: var(--space-1) var(--space-2);
		background: var(--info);
		color: var(--surface);
		font-weight: 600;
		border-radius: var(--radius-sm);
	}
	.group.side {
		width: 4.5rem;
		white-space: normal;
	}
	.head {
		padding: var(--space-1) var(--space-2);
		background: var(--info-soft);
		font-weight: 500;
		font-style: italic;
		border-radius: var(--radius-sm);
		white-space: nowrap;
	}
	.name {
		display: block;
		color: var(--text-3);
		font-size: var(--text-xs);
		font-style: normal;
	}
	td:not(.blank) {
		min-width: 4.4rem;
		height: 3rem;
		padding: var(--space-1);
		border-radius: var(--radius-sm);
		text-align: center;
		vertical-align: middle;
		font-variant-numeric: tabular-nums;
	}
	td.diag {
		background: var(--accept-soft);
	}
	td.off {
		background: var(--reject-soft);
	}
	td.changed {
		outline: 2px solid var(--active);
		outline-offset: 1px;
	}
	.f {
		display: block;
		color: var(--text-2);
		font-family: var(--font-serif);
		font-size: var(--text-xs);
		font-style: italic;
	}
	.count {
		font-size: var(--text-lg);
		font-weight: 700;
	}
	input {
		box-sizing: border-box;
		width: 4.2rem;
		height: 1.9rem;
		border: 1px solid var(--border-strong);
		border-radius: var(--radius-sm);
		background: var(--surface);
		color: var(--text);
		font: inherit;
		font-weight: 700;
		text-align: center;
	}
	input:focus-visible {
		outline: 2px solid var(--focus);
		outline-offset: 1px;
	}
	/* Narrow screens: "Actual Class" turned upright, smaller cells, so three classes fit. */
	@container (max-width: 26rem) {
		.group.side {
			width: auto;
			padding: var(--space-2) var(--space-1);
		}
		.group.side span {
			display: inline-block;
			writing-mode: vertical-rl;
			transform: rotate(180deg);
			white-space: nowrap;
		}
		.head {
			padding: var(--space-1);
		}
		td:not(.blank) {
			min-width: 2.8rem;
			height: 2.6rem;
		}
		.count {
			font-size: var(--text-base);
		}
		input {
			width: 2.8rem;
		}
	}
</style>
