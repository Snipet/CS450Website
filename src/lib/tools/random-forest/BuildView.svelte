<!--
@component
Growing a random forest (Ensemble Methods, slides 39–42), tree by tree: each
tree's bootstrap sample, then each node with the m features drawn for it,
their gains, and the split made; every tree grown to full size.
-->
<script lang="ts">
	import {
		Callout,
		CitationTag,
		Disclosure,
		Panel,
		Select,
		StepControls,
		type Stepper
	} from '$lib/components/ui';
	import type { Diagnostic } from '$lib/theory/diagnostics';
	import {
		type Dataset,
		type Forest,
		LEAF_REASON_TEXT,
		conditionText,
		countsText,
		formatMeasure,
		numberText,
		treeFacts
	} from '$lib/theory/trees';
	import DataEditor from '$lib/tools/decision-tree/DataEditor.svelte';
	import TreeDiagram from '$lib/tools/decision-tree/TreeDiagram.svelte';
	import { describeForestStep } from './describe';
	import ForestSettings from './ForestSettings.svelte';
	import {
		type ForestSettingsValue,
		type TraceStep,
		recordName,
		treeAtStep,
		treeStart
	} from './view';

	interface Props {
		data: Dataset;
		dataText: string;
		dataDiagnostics: readonly Diagnostic[];
		ondata: (text: string) => void;
		settings: ForestSettingsValue;
		onsettings: (patch: Partial<ForestSettingsValue>) => void;
		forest: Forest;
		trace: readonly TraceStep[];
		stepper: Stepper;
	}

	let {
		data,
		dataText,
		dataDiagnostics,
		ondata,
		settings,
		onsettings,
		forest,
		trace,
		stepper
	}: Props = $props();

	const step = $derived(trace[stepper.index]);
	const t = $derived(forest.trees[step?.tree ?? 0]);
	const shown = $derived(treeAtStep(forest, step));
	const node = $derived(step?.kind === 'node' ? t.result.steps[step.node] : null);
	const treeOptions = $derived(
		forest.trees.map((x) => ({ value: x.index, label: `Tree ${x.index + 1}` }))
	);
	const facts = $derived(treeFacts(t.result.tree));
	const splitText = (c: (typeof t.result.steps)[number]['candidates'][number]) => {
		const s = c.best;
		if (!s) return c.reason === 'one-value' ? 'one value: cannot split' : 'no split allowed';
		if (s.kind === 'threshold')
			return `≤ ${numberText(s.threshold!)}${data.attributes[c.attribute].unit} / >`;
		if (s.kind === 'group') return `{${s.left!.join(', ')}} / rest`;
		const names = s.parts.map((p) => conditionText(p.condition));
		return names.length <= 4 ? names.join(' / ') : `${names.length} branches`;
	};
</script>

<div class="build">
	<div class="setup">
		<ForestSettings value={settings} d={data.attributes.length} onchange={onsettings} />
		<div class="data">
			<p class="facts">
				{data.training.length} training records, d = {data.attributes.length} features ({data.attributes
					.map((a) => a.name)
					.join(', ')}), class {data.className}.
			</p>
			<Disclosure summary="Edit the data" openSummary="Hide the data">
				<DataEditor text={dataText} diagnostics={dataDiagnostics} oninput={ondata} />
			</Disclosure>
		</div>
	</div>

	<div class="step-bar">
		<StepControls {stepper} ariaLabel="Forest steps" noun="Step">
			{#snippet label(i)}{describeForestStep(forest, data, trace[i])}{/snippet}
		</StepControls>
	</div>
	{#each forest.diagnostics as d, i (i)}
		<Callout tone="warn">{d.message}</Callout>
	{/each}

	<div class="views">
		<Panel
			title="Tree {t.index + 1} of {forest.trees.length}"
			subtitle="{facts.nodes} nodes, depth {facts.depth}; ? not decided yet"
			padding="none"
		>
			{#snippet actions()}
				<Select
					label="Tree"
					hideLabel
					size="sm"
					options={treeOptions}
					value={t.index}
					onchange={(v) => stepper.set(treeStart(trace, v))}
				/>
			{/snippet}
			<div class="figure">
				<TreeDiagram
					tree={t.result.tree}
					attributes={data.attributes}
					counts
					visible={shown.visible}
					pending={shown.pending}
					current={shown.current}
					onnodeclick={(id) => {
						const k = trace.findIndex(
							(s) => s.tree === t.index && s.kind === 'node' && s.node === id
						);
						if (k >= 0) stepper.set(k);
					}}
					ariaLabel="Tree {t.index + 1} of the forest, as far as it is grown at this step."
				/>
				<p class="hint">Select a node to go to its step.</p>
			</div>
		</Panel>

		<div class="column">
			{#if node}
				<Panel
					title="Node {node.node + 1}"
					subtitle="{node.rows.length} records: {countsText(data.classes, node.counts)}"
					level={3}
				>
					{#if node.considered.length}
						<p class="facts">
							{#if forest.topK}
								Every feature is considered; the node splits on one of the top {forest.topK} at random.
							{:else if forest.m >= forest.d}
								Every feature is considered (m = d: bagged trees).
							{:else}
								m = {forest.m} of the {node.available.length} features not yet used on this path are drawn
								at random{node.considered.length > forest.m
									? '; none of the first could split the records, so more were drawn'
									: ''}.
							{/if}
						</p>
						<!-- svelte-ignore a11y_no_noninteractive_tabindex -->
						<div
							class="table-scroll"
							tabindex="0"
							role="region"
							aria-label="Features drawn at this node"
						>
							<table class="data-table">
								<thead>
									<tr>
										<th scope="col">Feature drawn</th>
										<th scope="col">Best split</th>
										<th scope="col" class="num">Gain</th>
									</tr>
								</thead>
								<tbody>
									{#each node.candidates as c (c.attribute)}
										<tr
											class={{ on: node.kind === 'split' && node.split?.attribute === c.attribute }}
										>
											<th scope="row">{data.attributes[c.attribute].name}</th>
											<td>{splitText(c)}</td>
											<td class="num">{c.best ? formatMeasure(c.best.gain) : '–'}</td>
										</tr>
									{/each}
								</tbody>
							</table>
						</div>
						<p class="facts small">
							Not drawn: {node.available
								.filter((a) => !node.considered.includes(a))
								.map((a) => data.attributes[a].name)
								.join(', ') || 'none'}.
						</p>
					{/if}
					<p class="facts">
						{#if node.kind === 'split'}
							Split on <strong>{data.attributes[node.split!.attribute].name}</strong> (gain {formatMeasure(
								node.split!.gain
							)}).
						{:else}
							A leaf <strong>{t.result.tree.nodes[node.node].label}</strong>: {node.reason
								? LEAF_REASON_TEXT[node.reason]
								: ''}.
						{/if}
					</p>
				</Panel>
			{/if}
			<Panel
				title={forest.bootstrap ? 'Bootstrap sample' : 'Training records'}
				subtitle={forest.bootstrap
					? `${data.training.length - t.outOfBag.length} distinct, ${t.outOfBag.length} out of bag`
					: 'every record once'}
				level={3}
			>
				<!-- svelte-ignore a11y_no_noninteractive_tabindex -->
				<div
					class="table-scroll"
					tabindex="0"
					role="region"
					aria-label="Times each record is in the sample"
				>
					<table class="data-table">
						<thead>
							<tr>
								<th scope="col">{data.idName ?? 'Record'}</th>
								<th scope="col">{data.className}</th>
								<th scope="col" class="num">Times drawn</th>
								<th scope="col" class="num">At this node</th>
							</tr>
						</thead>
						<tbody>
							{#each data.training as e, i (i)}
								{@const here = node ? node.rows.filter((r) => r === i).length : 0}
								<tr class={{ oob: t.times[i] === 0, on: here > 0 }}>
									<th scope="row">{recordName(data, i)}</th>
									<td>{e.label ?? '?'}</td>
									<td class="num">{t.times[i] || 'out of bag'}</td>
									<td class="num">{here || ''}</td>
								</tr>
							{/each}
						</tbody>
					</table>
				</div>
				<p class="facts small">
					Each tree is grown to full size without pruning, from its own random vector: the sample
					and the features drawn at each split.
				</p>
				<CitationTag cite={{ deck: 'ensembles', slide: [40, 41] }} />
			</Panel>
		</div>
	</div>
</div>

<style>
	.build {
		display: flex;
		flex-direction: column;
		gap: var(--space-4);
		min-width: 0;
	}
	.setup {
		display: grid;
		grid-template-columns: minmax(0, 1fr);
		gap: var(--space-4);
		align-items: start;
	}
	@media (min-width: 1000px) {
		.setup {
			grid-template-columns: minmax(0, 1fr) minmax(0, 1fr);
		}
	}
	.data {
		display: flex;
		flex-direction: column;
		gap: var(--space-2);
		min-width: 0;
	}
	.views {
		display: grid;
		grid-template-columns: minmax(0, 1fr);
		gap: var(--space-4);
		align-items: start;
	}
	@media (min-width: 1100px) {
		.views {
			grid-template-columns: minmax(0, 3fr) minmax(0, 2fr);
		}
	}
	.column {
		display: flex;
		flex-direction: column;
		gap: var(--space-4);
		min-width: 0;
	}
	.figure {
		display: flex;
		flex-direction: column;
		gap: var(--space-2);
		padding: var(--space-3);
	}
	.hint,
	.facts {
		margin: 0;
		font-size: var(--text-sm);
		line-height: 1.5;
	}
	.hint,
	.facts.small {
		color: var(--text-2);
		font-size: var(--text-xs);
	}
	.facts + :global(.table-scroll),
	:global(.table-scroll) + .facts {
		margin-top: var(--space-2);
	}
	.facts.small {
		margin: var(--space-2) 0;
	}
	tr.oob > * {
		color: var(--text-3);
	}
</style>
