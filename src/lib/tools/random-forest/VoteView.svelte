<!--
@component
Using a random forest (Ensemble Methods, slides 41–44): every tree's vote on
a record and the majority; the out-of-bag prediction of each training record
from the trees that never saw it; test error against a single tree; and
feature importance.
-->
<script lang="ts">
	import { CitationTag, Disclosure, Panel } from '$lib/components/ui';
	import type { Diagnostic } from '$lib/theory/diagnostics';
	import {
		type Dataset,
		type Forest,
		classTone,
		classify,
		conditionText,
		errorRate,
		forestError,
		forestImportance,
		forestVote,
		learnTree,
		outOfBagError,
		treeImportance
	} from '$lib/theory/trees';
	import { recordValues } from '$lib/tools/decision-tree/classify';
	import DataEditor from '$lib/tools/decision-tree/DataEditor.svelte';
	import RecordForm from '$lib/tools/decision-tree/RecordForm.svelte';
	import { pct } from '$lib/tools/ensembles/format';
	import ForestSettings from './ForestSettings.svelte';
	import ImportanceBars from './ImportanceBars.svelte';
	import { type ForestSettingsValue, recordName } from './view';

	interface Props {
		data: Dataset;
		dataText: string;
		dataDiagnostics: readonly Diagnostic[];
		ondata: (text: string) => void;
		settings: ForestSettingsValue;
		onsettings: (patch: Partial<ForestSettingsValue>) => void;
		forest: Forest;
		record: readonly string[];
		onrecord: (r: string[]) => void;
	}

	let {
		data,
		dataText,
		dataDiagnostics,
		ondata,
		settings,
		onsettings,
		forest,
		record,
		onrecord
	}: Props = $props();

	const values = $derived(recordValues(record, data.attributes));
	const vote = $derived(forestVote(forest, data, { values }));
	const trainingRow = $derived(
		data.training.findIndex((e) => e.values.every((v, j) => v === values[j]))
	);
	const total = $derived(vote.votes.reduce((s, v) => s + v, 0));
	const oob = $derived(outOfBagError(forest, data));
	const single = $derived(
		learnTree(data, { measure: settings.measure, algorithm: settings.algorithm, lean: true }).tree
	);
	const test = $derived(data.test.filter((e) => e.label !== null));
	const forestTest = $derived(forestError(forest, data, data.test));
	const singleTest = $derived(errorRate(single, data.attributes, data.test));
	const importance = $derived(forestImportance(forest, data));
	const singleImportance = $derived(treeImportance(single, data, settings.measure));
	const tone = (label: string | null) => {
		const k = label === null ? -1 : data.classes.indexOf(label);
		return k < 0 ? 0 : classTone(k);
	};
	function pathText(t: number): string {
		const tree = forest.trees[t].result.tree;
		const { path } = classify(tree, data.attributes, { values });
		return (
			path
				.slice(1)
				.map((id) => {
					const n = tree.nodes[id];
					const parent = tree.nodes[n.parent!];
					const attr = data.attributes.find((a) => a.name === parent.attribute);
					return `${parent.attribute} ${n.condition!.op === 'in' ? '= ' : ''}${conditionText(n.condition!, attr)}`;
				})
				.join(', ') || 'the root is a leaf'
		);
	}
</script>

<div class="vote">
	<div class="setup">
		<ForestSettings value={settings} d={data.attributes.length} onchange={onsettings} />
		<div class="record">
			<RecordForm {data} {record} onchange={onrecord} />
			<p class="facts">
				{data.training.length} training records{data.test.length
					? `, ${data.test.length} test records`
					: ''}, d = {data.attributes.length} features.
			</p>
			<Disclosure summary="Edit the data" openSummary="Hide the data">
				<DataEditor text={dataText} diagnostics={dataDiagnostics} oninput={ondata} />
			</Disclosure>
		</div>
	</div>

	<div class="grid">
		<Panel
			title="The forest’s vote"
			subtitle="majority vote of {forest.trees.length} trees"
			level={3}
		>
			<div class="tally" aria-live="polite">
				{#each data.classes as c, k (c)}
					<div class="tally-row">
						<span class="cls" style="--c: var(--tok-{classTone(k)})">{c}</span>
						<span class="track"
							><span
								class="fill"
								style="--c: var(--tok-{classTone(k)})"
								style:width="{total ? (vote.votes[k] / total) * 100 : 0}%"
							></span></span
						>
						<span class="count">{vote.votes[k]}</span>
					</div>
				{/each}
				<p class="facts">
					Prediction: <strong class="cls" style="--c: var(--tok-{tone(vote.label)})"
						>{vote.label ?? 'none'}</strong
					>
					{#if vote.tied}(a tie; it goes to the class listed first){/if}
				</p>
			</div>
			<!-- svelte-ignore a11y_no_noninteractive_tabindex -->
			<div class="table-scroll" tabindex="0" role="region" aria-label="Each tree’s prediction">
				<table class="data-table">
					<thead>
						<tr>
							<th scope="col">Tree</th>
							<th scope="col">Prediction</th>
							{#if trainingRow >= 0}<th scope="col">Saw this record</th>{/if}
							<th scope="col">Path</th>
						</tr>
					</thead>
					<tbody>
						{#each forest.trees as t, i (t.index)}
							<tr>
								<th scope="row">{t.index + 1}</th>
								<td class="cls" style="--c: var(--tok-{tone(vote.predictions[i])})"
									>{vote.predictions[i] ?? '–'}</td
								>
								{#if trainingRow >= 0}
									<td
										>{t.times[trainingRow]
											? `yes (×${t.times[trainingRow]})`
											: 'no: out of bag'}</td
									>
								{/if}
								<td class="path">{pathText(i)}</td>
							</tr>
						{/each}
					</tbody>
				</table>
			</div>
			<CitationTag cite={{ deck: 'ensembles', slide: 41 }} />
		</Panel>

		<Panel
			title="Out-of-bag error"
			subtitle={oob.error === null
				? 'no record out of bag'
				: `${oob.wrong} of ${oob.counted} wrong: ${pct(oob.error)}`}
			level={3}
		>
			<p class="facts">
				Each training record is predicted only by the trees whose bootstrap sample left it out{forest.bootstrap
					? ''
					: ' (without bootstrap samples every tree saw every record, so there is no out-of-bag estimate)'}.
			</p>
			<!-- svelte-ignore a11y_no_noninteractive_tabindex -->
			<div class="table-scroll" tabindex="0" role="region" aria-label="Out-of-bag predictions">
				<table class="data-table">
					<thead>
						<tr>
							<th scope="col">{data.idName ?? 'Record'}</th>
							<th scope="col">{data.className}</th>
							<th scope="col">Trees without it</th>
							<th scope="col">Votes</th>
							<th scope="col">OOB prediction</th>
						</tr>
					</thead>
					<tbody>
						{#each oob.rows as r (r.example)}
							<tr class={{ wrong: r.correct === false }}>
								<th scope="row">{recordName(data, r.example)}</th>
								<td>{data.training[r.example].label ?? '?'}</td>
								<td>{r.trees.length ? r.trees.map((t) => t + 1).join(', ') : 'none'}</td>
								<td
									>{r.trees.length
										? data.classes.map((c, k) => `${r.votes[k]} ${c}`).join(', ')
										: '–'}</td
								>
								<td
									>{r.label ?? '–'}{r.tied ? ' (tie)' : ''}{r.correct === false
										? ' ✗'
										: r.correct
											? ' ✓'
											: ''}</td
								>
							</tr>
						{/each}
					</tbody>
				</table>
			</div>
			<CitationTag cite={{ deck: 'ensembles', slide: 43 }} />
		</Panel>

		{#if test.length}
			<Panel
				title="Test records"
				subtitle="forest {pct(forestTest.rate ?? 0)} error, one tree {pct(singleTest.rate)}"
				level={3}
			>
				<!-- svelte-ignore a11y_no_noninteractive_tabindex -->
				<div class="table-scroll" tabindex="0" role="region" aria-label="Test predictions">
					<table class="data-table">
						<thead>
							<tr>
								<th scope="col">{data.idName ?? 'Record'}</th>
								<th scope="col">{data.className}</th>
								<th scope="col">Forest (votes)</th>
								<th scope="col">One tree</th>
							</tr>
						</thead>
						<tbody>
							{#each test as e (e.id)}
								{@const v = forestVote(forest, data, e)}
								{@const s = classify(single, data.attributes, e).label}
								<tr>
									<th scope="row">{e.id}</th>
									<td>{e.label}</td>
									<td class={{ bad: v.label !== e.label }}>{v.label} ({v.votes.join('–')})</td>
									<td class={{ bad: s !== e.label }}>{s ?? '–'}</td>
								</tr>
							{/each}
						</tbody>
					</table>
				</div>
				<p class="facts small">
					One tree: grown with the same algorithm on all the training records with every feature.
				</p>
			</Panel>
		{/if}

		<Panel title="Feature importance" subtitle="feature_importances_" level={3}>
			<ImportanceBars forest={importance} single={singleImportance} />
			<p class="facts small">
				How much each feature’s splits reduce impurity, weighted by the records reaching them;
				computed from the training data, so read it with care: correlated features share the credit.
			</p>
			<CitationTag cite={{ deck: 'ensembles', slide: 44 }} />
		</Panel>
	</div>
</div>

<style>
	.vote {
		display: flex;
		flex-direction: column;
		gap: var(--space-4);
		min-width: 0;
	}
	.setup,
	.grid {
		display: grid;
		grid-template-columns: minmax(0, 1fr);
		gap: var(--space-4);
		align-items: start;
	}
	@media (min-width: 1000px) {
		.setup,
		.grid {
			grid-template-columns: minmax(0, 1fr) minmax(0, 1fr);
		}
	}
	.record {
		display: flex;
		flex-direction: column;
		gap: var(--space-3);
		min-width: 0;
	}
	.tally {
		display: flex;
		flex-direction: column;
		gap: var(--space-1);
		margin-bottom: var(--space-3);
	}
	.tally-row {
		display: grid;
		grid-template-columns: minmax(3rem, 8rem) minmax(0, 1fr) 2.5rem;
		gap: var(--space-2);
		align-items: center;
		font-size: var(--text-sm);
	}
	.track {
		height: 12px;
		border-radius: 3px;
		background: var(--surface-2);
	}
	.fill {
		display: block;
		height: 100%;
		border-radius: 3px;
		background: var(--c);
	}
	.count {
		text-align: right;
		font-variant-numeric: tabular-nums;
	}
	.cls {
		color: var(--c);
		font-weight: 700;
	}
	.facts {
		margin: 0 0 var(--space-2);
		font-size: var(--text-sm);
		line-height: 1.5;
	}
	.facts.small {
		margin-top: var(--space-2);
		color: var(--text-2);
		font-size: var(--text-xs);
	}
	.path {
		white-space: normal;
		min-width: 12rem;
	}
	tr.wrong > *,
	.bad {
		background: var(--reject-soft);
	}
</style>
