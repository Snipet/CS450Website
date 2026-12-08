<!--
@component
A next-token distribution as a table in rank order: the model's probability,
the probability after temperature, the cumulative sum, whether the decoding
method keeps the token, the renormalized probability, and a bar. The picked
token is highlighted; optional sample counts add a column.
-->
<script lang="ts">
	import { fixed } from '$lib/theory/llm';
	import type { DecisionRow } from './view';

	interface Props {
		rows: readonly DecisionRow[];
		/** Show the "after T" column (T ≠ 1). */
		temperature: number;
		/** Index (listed order) of the picked token, or null. */
		picked?: number | null;
		/** Counts of seeded draws per row (same order), or null. */
		counts?: readonly number[] | null;
		/** Accessible caption. */
		caption: string;
		/** Label of the model-probability column. */
		baseLabel?: string;
	}

	let {
		rows,
		temperature,
		picked = null,
		counts = null,
		caption,
		baseLabel = 'p'
	}: Props = $props();

	const hot = $derived(temperature !== 1);
	const total = $derived(counts ? counts.reduce((a, b) => a + b, 0) : 0);
	const max = $derived(Math.max(1e-9, ...rows.map((r) => Math.max(r.adjusted, r.final))));
</script>

<!-- svelte-ignore a11y_no_noninteractive_tabindex -->
<div class="wrap" role="region" aria-label={caption} tabindex="0">
	<table>
		<caption class="visually-hidden">{caption}</caption>
		<thead>
			<tr>
				<th scope="col" class="tok">Token</th>
				<th scope="col" class="num">{baseLabel}</th>
				{#if hot}<th scope="col" class="num">p at T = {temperature}</th>{/if}
				<th scope="col" class="num">Cumulative</th>
				<th scope="col" class="mid">Kept</th>
				<th scope="col" class="num">Renormalized</th>
				{#if counts}<th scope="col" class="num">Drawn</th>{/if}
				<th scope="col" class="bar-col"><span class="visually-hidden">Bar</span></th>
			</tr>
		</thead>
		<tbody>
			{#each rows as r (r.index)}
				{@const isPicked = picked === r.index}
				<tr class={{ picked: isPicked, dropped: !r.kept }}>
					<th scope="row" class="tok">
						<span class={['token', { bucket: r.bucket }]}>{r.token}</span>
						{#if isPicked}<span class="pick-mark">picked</span>{/if}
					</th>
					<td class="num">{fixed(r.base, 2)}</td>
					{#if hot}<td class="num">{fixed(r.adjusted, 3)}</td>{/if}
					<td class="num muted">{fixed(r.cumulative, hot ? 3 : 2)}</td>
					<td class="mid">
						{#if r.kept}<span class="yes" aria-hidden="true">✓</span><span class="visually-hidden"
								>kept</span
							>{:else}<span class="no" aria-hidden="true">—</span><span class="visually-hidden"
								>dropped</span
							>{/if}
					</td>
					<td class="num">{r.kept ? fixed(r.final, 3) : '0'}</td>
					{#if counts}
						<td class="num">
							{counts[rows.indexOf(r)]}
							<span class="muted"
								>({total ? Math.round((counts[rows.indexOf(r)] / total) * 100) : 0}%)</span
							>
						</td>
					{/if}
					<td class="bar-col" aria-hidden="true">
						<div class="track">
							<div class="bar adjusted" style="width: {(r.adjusted / max) * 100}%"></div>
							{#if r.kept}
								<div class="bar final" style="width: {(r.final / max) * 100}%"></div>
							{/if}
						</div>
					</td>
				</tr>
			{/each}
		</tbody>
	</table>
</div>

<style>
	.wrap {
		/* Positioned so the visually hidden caption stays inside the scroll box. */
		position: relative;
		max-width: 100%;
		overflow-x: auto;
	}
	table {
		width: 100%;
		font-size: var(--text-sm);
		font-variant-numeric: tabular-nums;
	}
	th,
	td {
		padding: 4px 8px;
		border-bottom: 1px solid var(--border);
		text-align: left;
		white-space: nowrap;
	}
	thead th {
		color: var(--text-3);
		font-size: var(--text-xs);
		font-weight: 600;
		vertical-align: bottom;
	}
	@media (max-width: 600px) {
		th,
		td {
			padding: 4px 5px;
		}
		.bar-col {
			display: none;
		}
	}
	.num {
		text-align: right;
	}
	.mid {
		text-align: center;
	}
	.muted {
		color: var(--text-3);
	}
	.tok {
		font-weight: 500;
	}
	.token {
		font-family: var(--font-mono);
		font-variant-ligatures: none;
	}
	.token.bucket {
		font-style: italic;
		color: var(--text-2);
	}
	.pick-mark {
		margin-left: 6px;
		padding: 0 6px;
		border-radius: 999px;
		background: var(--active-soft);
		color: var(--text);
		font-size: var(--text-xs);
		font-weight: 600;
	}
	tr.picked th,
	tr.picked td {
		background: var(--active-soft);
	}
	tr.dropped .token,
	tr.dropped td:not(.bar-col) {
		color: var(--text-3);
	}
	.yes {
		color: var(--accept);
		font-weight: 700;
	}
	.no {
		color: var(--text-3);
	}
	.bar-col {
		width: 40%;
		min-width: 6rem;
	}
	.track {
		position: relative;
		height: 14px;
		border-radius: var(--radius-sm);
		background: var(--surface-2);
	}
	.bar {
		position: absolute;
		left: 0;
		border-radius: var(--radius-sm);
	}
	.bar.adjusted {
		top: 0;
		height: 14px;
		background: var(--dead);
		opacity: 0.45;
	}
	.bar.final {
		top: 3px;
		height: 8px;
		background: var(--info);
	}
	tr.picked .bar.final {
		background: var(--active);
	}
</style>
