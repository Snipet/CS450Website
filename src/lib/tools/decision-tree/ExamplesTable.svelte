<!--
@component
Examples of a data set as a table: row names, attribute values, the class
(in its color), optionally the tree's prediction. Rows can be highlighted
(the examples at a node), marked wrong (misclassified), or dimmed; one
column can be highlighted (the attribute being read).
-->
<script lang="ts">
	import { type Dataset, type Example, classTone, valueText } from '$lib/theory/trees';

	interface Props {
		data: Dataset;
		examples: readonly Example[];
		/** Caption (accessible name of the table). */
		caption: string;
		/** Indices of highlighted rows. */
		highlight?: ReadonlySet<number> | null;
		/** Dim rows that are not highlighted (instead of hiding them). */
		dimOthers?: boolean;
		/** Predicted class per row (adds a column; wrong predictions are marked). */
		predicted?: readonly (string | null)[] | null;
		/** Attribute column to highlight. */
		column?: string | null;
		/** How many times each row appears (repeated rows of a sample). */
		times?: ReadonlyMap<number, number>;
		maxHeight?: number;
	}

	let {
		data,
		examples,
		caption,
		highlight = null,
		dimOthers = true,
		predicted = null,
		column = null,
		times,
		maxHeight = 360
	}: Props = $props();

	const tone = (label: string | null) => {
		const k = label === null ? -1 : data.classes.indexOf(label);
		return k < 0 ? null : classTone(k);
	};
</script>

<!-- svelte-ignore a11y_no_noninteractive_tabindex -->
<div
	class="scroll"
	style:max-height="{maxHeight}px"
	role="region"
	tabindex="0"
	aria-label="{caption} (scrolls)"
>
	<table>
		<caption class="visually-hidden">{caption}</caption>
		<thead>
			<tr>
				<th scope="col">{data.idName ?? '#'}</th>
				{#each data.attributes as a (a.name)}
					<th scope="col" class={{ col: column === a.name }}>{a.name}</th>
				{/each}
				<th scope="col">{data.className}</th>
				{#if predicted}<th scope="col">Predicted</th>{/if}
			</tr>
		</thead>
		<tbody>
			{#each examples as e, i (i)}
				{@const on = !highlight || highlight.has(i)}
				{@const wrong = predicted && e.label !== null && predicted[i] !== e.label}
				<tr class={{ on: !!highlight && on, off: !on && dimOthers, wrong }}>
					<th scope="row">
						{e.id}{#if times && (times.get(i) ?? 1) > 1}<span class="times">×{times.get(i)}</span
							>{/if}
					</th>
					{#each data.attributes as a, j (a.name)}
						<td class={{ col: column === a.name, num: a.kind === 'numeric' }}
							>{valueText(a, e.values[j])}</td
						>
					{/each}
					<td>
						{#if e.label === null}
							<span class="unknown">?</span>
						{:else}
							<span class="cls" style="--c: var(--tok-{tone(e.label)})">{e.label}</span>
						{/if}
					</td>
					{#if predicted}
						<td>
							{#if predicted[i] === null}
								<span class="unknown">none</span>
							{:else}
								<span class="cls" style="--c: var(--tok-{tone(predicted[i])})">{predicted[i]}</span>
							{/if}
							{#if wrong}<span class="mark" aria-label="misclassified">✗</span>{/if}
						</td>
					{/if}
				</tr>
			{/each}
		</tbody>
	</table>
</div>

<style>
	.scroll:focus-visible {
		outline: 2px solid var(--focus);
		outline-offset: 2px;
	}
	.scroll {
		overflow: auto;
		border: 1px solid var(--border);
		border-radius: var(--radius-sm);
	}
	table {
		width: 100%;
		border-collapse: collapse;
		font-size: var(--text-xs);
	}
	th,
	td {
		padding: 3px var(--space-2);
		border-bottom: 1px solid var(--border);
		text-align: left;
		white-space: nowrap;
	}
	thead th {
		position: sticky;
		top: 0;
		z-index: 1;
		background: var(--surface-2);
		color: var(--text-2);
		font-weight: 600;
	}
	tbody th {
		color: var(--text-2);
		font-weight: 500;
	}
	.num {
		text-align: right;
		font-variant-numeric: tabular-nums;
	}
	.col {
		background: var(--active-soft);
	}
	thead th.col {
		background: var(--active-soft);
		color: var(--text);
	}
	tr.on > * {
		background: var(--info-soft);
	}
	tr.on > .col {
		background: var(--active-soft);
	}
	tr.off {
		opacity: 0.45;
	}
	tr.wrong > * {
		background: var(--reject-soft);
	}
	.cls {
		color: var(--c);
		font-weight: 700;
	}
	.unknown {
		color: var(--text-3);
	}
	.times {
		margin-left: 2px;
		color: var(--text-3);
		font-size: 0.9em;
	}
	.mark {
		margin-left: 4px;
		color: var(--reject);
		font-weight: 700;
	}
</style>
