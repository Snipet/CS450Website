<!--
@component
The perceptron's current epoch so far, one row per example visited (inputs,
label, total, prediction, and the weights after the nudge), and the number of
mistakes in each epoch up to the current step.
-->
<script lang="ts">
	import { formatNumber, formatSign, formatVector } from '$lib/theory/neural';
	import type { PerceptronView } from './view';

	interface Props {
		view: PerceptronView;
	}

	let { view }: Props = $props();

	const num = (v: number) => formatNumber(v, 4);
</script>

<div class="wrap">
	{#if view.epoch === 0}
		<p class="empty">Step forward to visit the first example.</p>
	{:else}
		<div class="scroll">
			<table>
				<caption>Epoch {view.epoch}</caption>
				<thead>
					<tr>
						<th scope="col">x</th>
						<th scope="col">y</th>
						<th scope="col">w·x + b</th>
						<th scope="col">y′</th>
						<th scope="col">w, b after</th>
					</tr>
				</thead>
				<tbody>
					{#each view.epochSteps as s, i (i)}
						<tr
							class={{ current: i === view.epochSteps.length - 1, wrong: s.error !== 0 }}
							aria-current={i === view.epochSteps.length - 1 ? 'step' : undefined}
						>
							<td class="mono">{formatVector(s.x)}</td>
							<td class="mono">{formatSign(s.y)}</td>
							<td class="mono">{num(s.total)}</td>
							<td class="mono">
								{formatSign(s.prediction)}
								<span class="verdict">{s.error === 0 ? 'right' : 'wrong'}</span>
							</td>
							<td class="mono">
								{#if s.error === 0}
									<span class="same">unchanged</span>
								{:else}
									{formatVector(s.wAfter, 4)}, {num(s.bAfter)}
								{/if}
							</td>
						</tr>
					{/each}
				</tbody>
			</table>
		</div>
	{/if}
	{#if view.mistakes.length}
		<div class="mistakes">
			<span class="label">Mistakes per epoch</span>
			<ol>
				{#each view.mistakes as m (m.epoch)}
					<li class={{ zero: m.complete && m.mistakes === 0, partial: !m.complete }}>
						<span class="ep">{m.epoch}</span>
						<span class="n">{m.mistakes}{m.complete ? '' : '…'}</span>
					</li>
				{/each}
			</ol>
		</div>
	{/if}
</div>

<style>
	.wrap {
		display: flex;
		flex-direction: column;
		gap: var(--space-3);
		min-width: 0;
	}
	.empty {
		margin: 0;
		color: var(--text-3);
		font-size: var(--text-sm);
	}
	.scroll {
		overflow-x: auto;
	}
	table {
		width: 100%;
		font-size: var(--text-sm);
	}
	caption {
		text-align: left;
		font-weight: 600;
		padding-bottom: var(--space-1);
	}
	th,
	td {
		padding: 4px 8px;
		border-bottom: 1px solid var(--border);
		text-align: left;
		white-space: nowrap;
	}
	th {
		color: var(--text-3);
		font-size: var(--text-xs);
		font-weight: 600;
	}
	tr.current td {
		background: var(--active-soft);
	}
	tr.wrong td:nth-child(4) {
		color: var(--reject);
	}
	.verdict {
		margin-left: 4px;
		font-family: var(--font-sans);
		font-size: var(--text-xs);
	}
	tr:not(.wrong) .verdict {
		color: var(--accept);
	}
	.same {
		color: var(--text-3);
		font-family: var(--font-sans);
	}
	.mistakes {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		gap: var(--space-2);
	}
	.label {
		color: var(--text-3);
		font-size: var(--text-xs);
		font-weight: 600;
	}
	ol {
		display: flex;
		flex-wrap: wrap;
		gap: 4px;
		margin: 0;
		padding: 0;
		list-style: none;
	}
	li {
		display: inline-flex;
		align-items: baseline;
		gap: 4px;
		padding: 1px 8px;
		border: 1px solid var(--border);
		border-radius: 999px;
		background: var(--surface-2);
		font-size: var(--text-xs);
		font-variant-numeric: tabular-nums;
	}
	li.zero {
		border-color: var(--accept);
		background: var(--accept-soft);
	}
	li.partial {
		border-style: dashed;
	}
	.ep {
		color: var(--text-3);
	}
	.ep::before {
		content: 'epoch ';
	}
	.n {
		font-weight: 700;
	}
</style>
