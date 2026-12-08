<!--
@component
The Prune view: reduced-error pruning (Decision Trees, slide 85) step by
step on the validation records, with the error rates before and after.
-->
<script lang="ts">
	import {
		Badge,
		Callout,
		CitationTag,
		Panel,
		StepControls,
		type Stepper
	} from '$lib/components/ui';
	import type { Diagnostic } from '$lib/theory/diagnostics';
	import {
		type Dataset,
		type DecisionTree,
		type PruneResult,
		countsText,
		errorRate,
		pruneNodes,
		removedBelow,
		treeFacts
	} from '$lib/theory/trees';
	import { nodeName } from './build';
	import { describePruneStep } from './describe';
	import type { PruneViewStep } from './prune-view';
	import type { TreeSource } from './state';
	import TreeDiagram from './TreeDiagram.svelte';
	import TreeSourcePanel from './TreeSourcePanel.svelte';

	interface Props {
		data: Dataset;
		source: TreeSource;
		onsource: (s: TreeSource) => void;
		treeText: string;
		treeDiagnostics: readonly Diagnostic[];
		ontree: (text: string) => void;
		oncopy: () => void;
		learnedNote: string;
		tree: DecisionTree | null;
		result: PruneResult | null;
		steps: readonly PruneViewStep[];
		stepper: Stepper;
	}

	let {
		data,
		source,
		onsource,
		treeText,
		treeDiagnostics,
		ontree,
		oncopy,
		learnedNote,
		tree,
		result,
		steps,
		stepper
	}: Props = $props();

	const v = $derived(steps[stepper.index] ?? steps[0]);
	const original = $derived(result?.original ?? null);
	const prunedMap = $derived(
		new Map(
			(v?.pruned ?? []).map(
				(id) =>
					[id, result?.steps.find((s) => s.node === id)?.label ?? null] as [number, string | null]
			)
		)
	);
	const removed = $derived(original ? removedBelow(original, v?.pruned ?? []) : new Set<number>());
	const current = $derived(v?.kind === 'consider' ? v.step!.node : null);
	const currentTree = $derived(original ? pruneNodes(original, v?.pruned ?? []) : null);
	const rows = $derived(
		currentTree && original
			? [
					['Training', data.training],
					['Validation', data.validation],
					['Test', data.test]
				]
					.map(([name, xs]) => {
						const examples = xs as Dataset['training'];
						return {
							name: name as string,
							before: errorRate(original, data.attributes, examples),
							after: errorRate(currentTree, data.attributes, examples)
						};
					})
					.filter((r) => r.before.total > 0)
			: []
	);
	const pct = (x: number) => `${Math.round(x * 1000) / 10}%`;
</script>

<div class="prune">
	<div class="setup">
		<TreeSourcePanel
			{source}
			{onsource}
			text={treeText}
			diagnostics={treeDiagnostics}
			classes={data.classes}
			attributes={data.attributes}
			ontext={ontree}
			{oncopy}
			{tree}
			{learnedNote}
		/>
		<Panel title="Validation set" subtitle="{data.validation.length} records">
			{#if data.validation.length}
				<p class="hint">
					The data’s validation section: {data.validation.map((e) => e.id).join(', ')}. Pruning is
					measured on these records, set aside from training.
				</p>
			{:else}
				<Callout tone="info">
					This data has no validation records. Add them in the data text after a line
					<code>validation:</code> (Build view, Edit data).
				</Callout>
			{/if}
			<p class="hint">
				Most popular class: the majority of the training examples at the node (ties: the class
				listed first). A change is kept when validation accuracy does not go down.
				<CitationTag cite={{ deck: 'decision-trees', slide: 85 }} />
			</p>
		</Panel>
	</div>

	{#if !tree || !result || !original}
		<Callout tone="warn"
			>The tree text has errors (listed under the editor); fix them to prune the tree.</Callout
		>
	{:else}
		<section class="run" aria-label="Reduced-error pruning">
			<div class="step-bar">
				<StepControls {stepper} ariaLabel="Pruning steps">
					{#snippet label(i)}{describePruneStep(result, steps, i, data)}{/snippet}
				</StepControls>
			</div>
			{#each result.diagnostics as d, i (i)}
				<Callout tone="warn">{d.message}</Callout>
			{/each}
			<div class="views">
				<Panel title="Tree" subtitle="dashed leaves: pruned; faded: removed" padding="none">
					<div class="figure">
						<TreeDiagram
							tree={original}
							attributes={data.attributes}
							counts
							{current}
							pruned={prunedMap}
							{removed}
							ariaLabel="The grown tree with {v?.pruned.length ?? 0} subtrees replaced by leaves."
						/>
					</div>
				</Panel>
				<Panel title="Nodes considered" subtitle="from the leaves up">
					<div class="scroll">
						<table>
							<thead>
								<tr>
									<th scope="col">Node</th>
									<th scope="col">Most popular class</th>
									<th scope="col" class="num">Correct before → after</th>
									<th scope="col">Change</th>
								</tr>
							</thead>
							<tbody>
								{#each result.steps as s, i (s.node)}
									{@const n = original.nodes[s.node]}
									{@const reached = stepper.index >= i + 1}
									<tr class={{ current: current === s.node, pending: !reached }}>
										<th scope="row">
											{n.attribute}?
											<span class="where"
												>{s.node === 0 ? 'root' : nodeName(original, s.node, data.attributes)}</span
											>
										</th>
										<td
											>{s.label ?? '?'}
											{#if n.counts}<span class="where">({countsText(data.classes, n.counts)})</span
												>{/if}</td
										>
										<td class="num"
											>{reached ? `${s.before} → ${s.after} of ${result.total}` : '–'}</td
										>
										<td>
											{#if reached}
												{#if s.kept}<Badge tone="accept">kept</Badge>{:else}<Badge tone="reject"
														>undone</Badge
													>{/if}
											{/if}
										</td>
									</tr>
								{/each}
							</tbody>
						</table>
					</div>
					{#if rows.length}
						<h3 class="sub">Error rates</h3>
						<table class="errors">
							<thead>
								<tr>
									<th scope="col">Set</th>
									<th scope="col" class="num">Grown tree</th>
									<th scope="col" class="num">This step</th>
								</tr>
							</thead>
							<tbody>
								{#each rows as r (r.name)}
									<tr>
										<th scope="row">{r.name}</th>
										<td class="num">{pct(r.before.rate)}</td>
										<td class="num">{pct(r.after.rate)}</td>
									</tr>
								{/each}
							</tbody>
						</table>
						<p class="hint">
							{treeFacts(original).nodes} nodes grown; {currentTree?.nodes.length} after this step. Pruned
							trees are no longer consistent with the training set.
							<CitationTag cite={{ deck: 'decision-trees', slide: 80 }} />
						</p>
					{/if}
				</Panel>
			</div>
		</section>
	{/if}
</div>

<style>
	.prune {
		display: flex;
		flex-direction: column;
		gap: var(--space-5);
		min-width: 0;
	}
	.setup {
		display: grid;
		grid-template-columns: minmax(0, 1fr);
		gap: var(--space-5);
		align-items: start;
	}
	@media (min-width: 1040px) {
		.setup {
			grid-template-columns: minmax(0, 1fr) minmax(0, 1fr);
		}
	}
	.hint {
		margin: var(--space-2) 0 0;
		color: var(--text-2);
		font-size: var(--text-sm);
		line-height: 1.5;
	}
	.run {
		display: flex;
		flex-direction: column;
		gap: var(--space-4);
		min-width: 0;
	}
	.step-bar {
		padding: var(--space-3);
		border: 1px solid var(--border);
		border-radius: var(--radius-lg);
		background: var(--surface);
		box-shadow: var(--shadow-sm);
	}
	@media (min-width: 720px) {
		.step-bar {
			position: sticky;
			top: calc(56px + var(--space-2));
			z-index: 20;
			box-shadow: var(--shadow);
		}
	}
	.views {
		display: grid;
		grid-template-columns: minmax(0, 1fr);
		gap: var(--space-4);
		align-items: start;
	}
	@media (min-width: 1100px) {
		.views {
			grid-template-columns: minmax(0, 6fr) minmax(0, 5fr);
		}
	}
	.figure {
		padding: 0 var(--space-3) var(--space-3);
	}
	.scroll {
		overflow-x: auto;
	}
	table {
		width: 100%;
		border-collapse: collapse;
		font-size: var(--text-sm);
	}
	th,
	td {
		padding: var(--space-1) var(--space-2);
		border-bottom: 1px solid var(--border);
		text-align: left;
		vertical-align: top;
	}
	thead th {
		color: var(--text-3);
		font-size: var(--text-xs);
	}
	.num {
		text-align: right;
		font-variant-numeric: tabular-nums;
		white-space: nowrap;
	}
	.where {
		display: block;
		color: var(--text-3);
		font-size: var(--text-xs);
		font-weight: 400;
	}
	tr.current > * {
		background: var(--active-soft);
	}
	tr.pending > * {
		color: var(--text-3);
	}
	.sub {
		margin: var(--space-4) 0 var(--space-2);
		font-size: var(--text-base);
	}
	table.errors {
		width: auto;
	}
</style>
