<!--
@component
The draw u on a strip from 0 to 1 split into the kept tokens' intervals, in
rank order: the token whose interval holds u is picked. Greedy has one
interval covering the strip and no draw.
-->
<script lang="ts">
	import { fixed } from '$lib/theory/llm';
	import type { DecisionRow } from './view';

	interface Props {
		rows: readonly DecisionRow[];
		/** The draw, or null (greedy). */
		u: number | null;
		/** Index (listed order) of the picked token. */
		picked: number | null;
	}

	let { rows, u, picked }: Props = $props();

	const parts = $derived(rows.filter((r) => r.kept && r.interval));
	const summary = $derived(
		u === null
			? 'Greedy: no draw; the top token is picked.'
			: `The draw u = ${fixed(u, 3)} on a strip from 0 to 1 split among the kept tokens: ${parts
					.map(
						(r) => `${r.token} from ${fixed(r.interval!.from, 3)} to ${fixed(r.interval!.to, 3)}`
					)
					.join(', ')}.`
	);
</script>

<div class="strip-wrap">
	<div class="strip" role="img" aria-label={summary}>
		{#each parts as r, i (r.index)}
			<div
				class={['part', { picked: r.index === picked }]}
				style="left: {r.interval!.from * 100}%; width: {(r.interval!.to - r.interval!.from) *
					100}%; --c: var(--tok-{i % 6}); --cs: var(--tok-{i % 6}-soft);"
				title="{r.token}: [{fixed(r.interval!.from, 3)}, {fixed(r.interval!.to, 3)})"
			>
				<span class="label">{r.token}</span>
			</div>
		{/each}
		{#if u !== null}
			<div class={['marker', { start: u < 0.15, end: u > 0.85 }]} style="left: {u * 100}%">
				<span class="u">u = {fixed(u, 3)}</span>
			</div>
		{/if}
	</div>
	<div class="ticks" aria-hidden="true"><span>0</span><span>1</span></div>
</div>

<style>
	.strip-wrap {
		padding-top: 1.4rem;
	}
	.strip {
		position: relative;
		height: 28px;
		border: 1px solid var(--border-strong);
		border-radius: var(--radius-sm);
		background: var(--surface-2);
	}
	.part {
		position: absolute;
		top: 0;
		bottom: 0;
		display: flex;
		align-items: center;
		justify-content: center;
		overflow: hidden;
		border-right: 1px solid var(--surface);
		background: var(--cs);
		color: var(--text);
	}
	.part.picked {
		background: var(--active-soft);
		box-shadow: inset 0 0 0 2px var(--active);
	}
	.label {
		padding: 0 2px;
		overflow: hidden;
		font-family: var(--font-mono);
		font-size: var(--text-xs);
		text-overflow: clip;
		white-space: nowrap;
	}
	.marker {
		position: absolute;
		top: -6px;
		bottom: -6px;
		width: 2px;
		margin-left: -1px;
		background: var(--text);
	}
	.u {
		position: absolute;
		bottom: 100%;
		left: 50%;
		transform: translateX(-50%);
		padding-bottom: 2px;
		color: var(--text);
		font-size: var(--text-xs);
		font-weight: 600;
		font-variant-numeric: tabular-nums;
		white-space: nowrap;
	}
	.marker.start .u {
		left: 0;
		transform: none;
	}
	.marker.end .u {
		right: 0;
		left: auto;
		transform: none;
	}
	.ticks {
		display: flex;
		justify-content: space-between;
		color: var(--text-3);
		font-size: var(--text-xs);
	}
</style>
