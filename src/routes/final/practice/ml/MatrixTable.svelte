<!--
@component
A confusion matrix laid out as Decision Trees slide 63 lays it out, sized for
a narrow column: "Predicted Class" across, "Actual Class" down. Two classes
are labeled Class = 1 and Class = 0 with the cells f₁₁, f₁₀, f₀₁, f₀₀; three
use their names. Shows counts (correct predictions on the diagonal shaded
when `shade` is set), or, given `values`, one field per cell to type the
counts in; cells listed in `wrong` (reading order) are outlined.
-->
<script lang="ts">
	import RichText from '$lib/components/ui/RichText.svelte';
	import { plainText } from '$lib/components/ui/rich-text';
	import { cellName, classLabel } from './confusion-matrix-drill';

	interface Props {
		classes: readonly string[];
		/** Counts to show. */
		matrix?: readonly (readonly number[])[];
		/** Typed counts (input mode), rows actual, columns predicted. */
		values?: string[][];
		/** Cells to outline as wrong, by index in reading order. */
		wrong?: readonly number[];
		/** Shade the diagonal (correct) and the other cells (wrong predictions). */
		shade?: boolean;
		label: string;
		oninput?: () => void;
	}

	let {
		classes,
		matrix,
		values = $bindable(),
		wrong = [],
		shade = false,
		label,
		oninput
	}: Props = $props();

	const k = $derived(classes.length);
	const binary = $derived(k === 2);
	const idx = $derived([...Array(k).keys()]);
	const bad = $derived(new Set(wrong));
	const title = (i: number) => (binary ? `${classLabel(classes, i)} (${classes[i]})` : classes[i]);
</script>

<!-- svelte-ignore a11y_no_noninteractive_tabindex -->
<div class="scroll" role="region" tabindex="0" aria-label="{label} (scrolls)">
	<table class={{ three: !binary }}>
		<caption class="visually-hidden"
			>{label}: actual class by row, predicted class by column</caption
		>
		<thead>
			<tr>
				<td colspan="2" class="blank"></td>
				<th colspan={k} scope="colgroup" class="group">Predicted Class</th>
			</tr>
			<tr>
				<td colspan="2" class="blank"></td>
				{#each idx as p (p)}
					<th scope="col" class="head">
						<span class="lab">{binary ? classLabel(classes, p) : classes[p]}</span>
						{#if binary}<span class="name">{classes[p]}</span>{/if}
					</th>
				{/each}
			</tr>
		</thead>
		<tbody>
			{#each idx as a (a)}
				<tr>
					{#if a === 0}
						<th rowspan={k} scope="rowgroup" class="group side"><span>Actual Class</span></th>
					{/if}
					<th scope="row" class="head">
						<span class="lab">{binary ? classLabel(classes, a) : classes[a]}</span>
						{#if binary}<span class="name">{classes[a]}</span>{/if}
					</th>
					{#each idx as p (p)}
						{@const i = a * k + p}
						<td class={{ diag: shade && a === p, off: shade && a !== p, bad: bad.has(i) }}>
							{#if binary}<span class="f"><RichText text={cellName(classes, a, p)} /></span>{/if}
							{#if values}
								<input
									type="text"
									inputmode="numeric"
									autocomplete="off"
									bind:value={values[a][p]}
									aria-label="{binary
										? `${plainText(cellName(classes, a, p))}: `
										: ''}actual {title(a)}, predicted {title(p)}"
									aria-invalid={bad.has(i) ? 'true' : undefined}
									{oninput}
								/>
							{:else if matrix}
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
		max-width: 100%;
		overflow-x: auto;
	}
	.scroll:focus-visible {
		outline: 2px solid var(--focus);
		outline-offset: 2px;
	}
	table {
		border-collapse: separate;
		border-spacing: 2px;
		font-size: var(--text-sm);
	}
	.three {
		font-size: var(--text-xs);
	}
	.blank {
		border: none;
	}
	.group {
		padding: 2px var(--space-2);
		background: var(--info);
		color: var(--surface);
		font-weight: 600;
		border-radius: var(--radius-sm);
		white-space: nowrap;
	}
	.group.side {
		width: 1rem;
		padding: var(--space-1) 1px;
		font-size: var(--text-xs);
	}
	.group.side span {
		display: inline-block;
		writing-mode: vertical-rl;
		transform: rotate(180deg);
	}
	.head {
		padding: 2px 4px;
		background: var(--info-soft);
		font-size: var(--text-xs);
		font-weight: 500;
		border-radius: var(--radius-sm);
		white-space: nowrap;
	}
	.lab {
		display: block;
		font-style: italic;
	}
	.name {
		display: block;
		color: var(--text-3);
		font-size: var(--text-xs);
	}
	td:not(.blank) {
		min-width: 2.75rem;
		padding: 2px;
		border: 1px solid var(--border);
		border-radius: var(--radius-sm);
		text-align: center;
		vertical-align: middle;
		font-variant-numeric: tabular-nums;
	}
	.three td:not(.blank) {
		min-width: 2.3rem;
	}
	td.diag {
		background: var(--accept-soft);
	}
	td.off {
		background: var(--reject-soft);
	}
	td.bad {
		border-color: var(--reject);
		box-shadow: inset 0 0 0 1px var(--reject);
	}
	.f {
		display: block;
		padding-bottom: 0.3em;
		color: var(--text-2);
		font-family: var(--font-serif);
		font-size: var(--text-xs);
		font-style: italic;
		line-height: 1.2;
	}
	.count {
		display: block;
		padding: 2px 0;
		font-size: var(--text-lg);
		font-weight: 700;
	}
	.three .count {
		font-size: var(--text-base);
	}
	input {
		box-sizing: border-box;
		width: 2.6rem;
		height: 1.9rem;
		padding: 0 2px;
		border: 1px solid var(--border-strong);
		border-radius: var(--radius-sm);
		background: var(--surface);
		color: var(--text);
		font: inherit;
		font-family: var(--font-mono);
		font-size: var(--text-sm);
		font-weight: 600;
		text-align: center;
	}
	.three input {
		width: 2.2rem;
	}
	input:focus-visible {
		outline: 2px solid var(--focus);
		outline-offset: 1px;
	}
	input[aria-invalid='true'] {
		border-color: var(--reject);
	}
</style>
