<!--
@component
The candidate splits at a node: for each attribute, its branches with the
class counts, the weighted impurity of the branches, the gain (and, with
gain ratio, Split_Info and the ratio). The best is marked, ties too. Each
row opens to the calculation as the slides write it; numeric attributes show
every split position (slide 41), binary groupings every grouping (slide 22).
A split can be chosen by hand.
-->
<script lang="ts">
	import Badge from '$lib/components/ui/Badge.svelte';
	import RichText from '$lib/components/ui/RichText.svelte';
	import {
		type BuildStep,
		type Criterion,
		type Dataset,
		type ImpurityMeasure,
		MEASURE_NAMES,
		classTone,
		conditionText,
		formatMeasure,
		numberText
	} from '$lib/theory/trees';
	import { type GainRow, splitKey, thresholdTable } from './build';
	import {
		SPLIT_INFO,
		gainFormula,
		gainName,
		gainRatioFormula,
		impurityFormula,
		splitInfoFormula,
		weightedFormula
	} from './formulas';
	import ThresholdTable from './ThresholdTable.svelte';

	interface Props {
		rows: readonly GainRow[];
		step: BuildStep;
		data: Dataset;
		measure: ImpurityMeasure;
		criterion: Criterion;
		decimals: number;
		/** Attribute names whose details are open. */
		open: readonly string[];
		ontoggle: (name: string) => void;
		/** Choose a split by hand (its key), or null to go back to the automatic choice. */
		onchoose: (key: string | null) => void;
	}

	let { rows, step, data, measure, criterion, decimals, open, ontoggle, onchoose }: Props =
		$props();

	const f = (x: number | null) => (x === null ? '–' : formatMeasure(x, decimals));
	const ratio = $derived(criterion === 'gain-ratio');
	const chosenKey = $derived(step.split ? splitKey(step.split, data.attributes) : null);
	const uid = $props.id();
</script>

<div class="gain-table">
	<!-- svelte-ignore a11y_no_noninteractive_tabindex -->
	<div class="scroll" role="region" tabindex="0" aria-label="Candidate splits (scrolls)">
		<table>
			<thead>
				<tr>
					<th scope="col">Attribute</th>
					<th scope="col" class="num">{gainName(measure)}</th>
					{#if ratio}
						<th scope="col" class="num">Gain ratio</th>
						<th scope="col" class="num"><RichText text={SPLIT_INFO} /></th>
					{/if}
					<th scope="col" class="num" title="Σ (N(vⱼ)/N) I(vⱼ)"
						>Weighted {MEASURE_NAMES[measure]}</th
					>
					<th scope="col">Branches ({data.classes.join(' / ')})</th>
				</tr>
			</thead>
			<tbody>
				{#each rows as row (row.attribute)}
					{@const isOpen = open.includes(row.name)}
					{@const split = row.split}
					<tr class={{ best: row.best, chosen: row.chosen, muted: !split || !!row.note }}>
						<th scope="row">
							<span class="name">{row.name}</span>
							{#if row.chosen}
								<Badge tone="active" variant="solid">{step.manual ? 'chosen' : 'split'}</Badge>
							{:else if row.best}
								<Badge tone="accept">best</Badge>
							{/if}
							{#if row.tie}<Badge tone="muted" variant="outline">tie</Badge>{/if}
							<div class="actions">
								{#if split}
									<button
										type="button"
										class="toggle"
										aria-expanded={isOpen}
										aria-controls="{uid}-{row.attribute}"
										onclick={() => ontoggle(row.name)}
									>
										{isOpen ? 'Hide' : 'Details'}
									</button>
								{/if}
								{#if row.key && !row.chosen}
									<button type="button" class="choose" onclick={() => onchoose(row.key)}>
										Split here
									</button>
								{/if}
							</div>
						</th>

						<td class="num gain">{split ? f(split.gain) : '–'}</td>
						{#if ratio}
							<td class="num gain">{split ? f(split.gainRatio) : '–'}</td>
							<td class="num">{split ? f(split.splitInfo) : '–'}</td>
						{/if}
						<td class="num">{split ? f(split.weighted) : '–'}</td>
						<td>
							{#if row.note}
								<span class="note">{row.note}</span>
							{/if}
							{#if split}
								<span class="parts">
									{#each row.parts as p, i (i)}
										<span class={['part', { empty: p.size === 0 }]}>
											<span class="plabel">{p.label}</span>
											<span class="pcounts">
												{#each p.counts as c, k (k)}
													<span class="pc" style="--c: var(--tok-{classTone(k)})"
														>{numberText(c, 2)}</span
													>{#if k < p.counts.length - 1}<span class="sep">/</span>{/if}
												{/each}
											</span>
										</span>
									{/each}
								</span>
							{/if}
						</td>
					</tr>
				{/each}
			</tbody>
		</table>
	</div>
	{#each rows as row (row.attribute)}
		{@const isOpen = open.includes(row.name)}
		{@const split = row.split}
		{#if split && isOpen}
			<section class="details" id="{uid}-{row.attribute}" aria-label="{row.name}: calculation">
				<h4 class="details-title">{row.name}</h4>
				<div class="calc">
					<ul class="formulas">
						{#each split.parts as p, i (i)}
							<li>
								<span class="lhs"
									>{MEASURE_NAMES[measure]}({row.name}{p.condition.op === 'in' ? ' =' : ''}
									{row.parts[i].label})</span
								>
								= {impurityFormula(measure, p.counts, decimals)}
							</li>
						{/each}
						<li>
							<span class="lhs">Weighted average</span> = {weightedFormula(
								split.parts.map((p) => ({ size: p.weight, impurity: p.impurity })),
								split.weighted,
								decimals
							)}
						</li>
						<li>
							<span class="lhs">{gainName(measure)}</span> = {gainFormula(
								step.impurity,
								split.weighted,
								split.gain,
								decimals
							)}
						</li>
						{#if ratio}
							<li>
								<span class="lhs"><RichText text={SPLIT_INFO} /></span> = {splitInfoFormula(
									split.parts.map((p) => p.weight),
									split.splitInfo,
									decimals
								)}
							</li>
							<li>
								<span class="lhs">GainRatio</span> =
								<RichText
									text={gainRatioFormula(split.gain, split.splitInfo, split.gainRatio, decimals)}
								/>
							</li>
						{/if}
					</ul>
					{#if row.kind === 'numeric'}
						{@const candidate = step.candidates.find((c) => c.attribute === row.attribute)}
						{@const table = candidate ? thresholdTable(candidate, step.impurity) : null}
						{#if table}
							<ThresholdTable
								{table}
								classes={data.classes}
								measure={`Weighted ${MEASURE_NAMES[measure]}`}
								unit={data.attributes[row.attribute].unit}
								{decimals}
								chosen={step.split?.attribute === row.attribute
									? (step.split.threshold ?? null)
									: null}
								onchoose={(v) => onchoose(`${row.name} <= ${numberText(v, 6)}`)}
							/>
						{/if}
					{:else}
						{@const candidate = step.candidates.find((c) => c.attribute === row.attribute)}
						{#if candidate?.groupings && candidate.groupings.length > 1}
							<div class="groupings">
								<h4>Groupings of {row.name} (binary splits)</h4>
								<ul>
									{#each candidate.groupings as g, i (i)}
										{@const key = splitKey(g, data.attributes)}
										<li class={{ best: g === candidate.best, chosen: key === chosenKey }}>
											<span class="grp">
												{g.parts.map((p) => `{${conditionText(p.condition)}}`).join(' | ')}
											</span>
											<span class="num">{f(g.gain)}</span>
											{#if key !== chosenKey}
												<button type="button" class="choose" onclick={() => onchoose(key)}>
													Split here
												</button>
											{/if}
										</li>
									{/each}
								</ul>
							</div>
						{/if}
					{/if}
				</div>
			</section>
		{/if}
	{/each}
	<div class="below">
		{#if step.manual}
			<button type="button" class="choose" onclick={() => onchoose(null)}>
				Use the {ratio ? 'highest gain ratio' : 'highest gain'} again
			</button>
		{:else if step.kind === 'split'}
			<button type="button" class="choose" onclick={() => onchoose('leaf')}>Make a leaf here</button
			>
		{/if}
	</div>
</div>

<style>
	.gain-table {
		display: flex;
		flex-direction: column;
		gap: var(--space-2);
		min-width: 0;
	}
	.scroll:focus-visible {
		outline: 2px solid var(--focus);
		outline-offset: 2px;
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
		padding: var(--space-2);
		border-bottom: 1px solid var(--border);
		text-align: left;
		vertical-align: top;
	}
	thead th {
		color: var(--text-3);
		font-size: var(--text-xs);
		font-weight: 600;
		white-space: nowrap;
	}
	tbody th {
		min-width: 10rem;
		font-weight: 600;
		white-space: nowrap;
	}
	tbody th :global(.badge) {
		margin-left: 4px;
	}
	.name {
		margin-right: 2px;
	}
	.num {
		text-align: right;
		font-variant-numeric: tabular-nums;
		white-space: nowrap;
	}
	td.gain {
		font-weight: 600;
	}
	tr.best td.gain {
		color: var(--accept);
	}
	tr.chosen > th,
	tr.chosen > td {
		background: var(--active-soft);
	}
	tr.muted > th .name,
	tr.muted > td {
		color: var(--text-3);
	}
	.note {
		display: block;
		font-size: var(--text-xs);
		font-style: italic;
	}
	.parts {
		display: flex;
		flex-wrap: wrap;
		gap: 4px;
	}
	.part {
		display: inline-flex;
		align-items: baseline;
		gap: 4px;
		padding: 1px 6px;
		border: 1px solid var(--border);
		border-radius: 999px;
		background: var(--surface);
		font-size: var(--text-xs);
		white-space: nowrap;
	}
	.part.empty {
		border-style: dashed;
		opacity: 0.75;
	}
	.plabel {
		color: var(--text);
	}
	.pc {
		color: var(--c);
		font-weight: 700;
		font-variant-numeric: tabular-nums;
	}
	.sep {
		color: var(--text-3);
	}
	.actions {
		display: flex;
		flex-wrap: wrap;
		gap: 4px;
		margin-top: 4px;
		font-weight: 400;
	}
	.toggle,
	.choose {
		padding: 2px 8px;
		border: 1px solid var(--border-strong);
		border-radius: var(--radius-sm);
		background: var(--surface);
		color: var(--text);
		font: inherit;
		font-size: var(--text-xs);
		cursor: pointer;
	}
	.choose {
		border-color: var(--accent);
		color: var(--accent);
	}
	.toggle:hover,
	.choose:hover {
		background: var(--surface-2);
	}
	.toggle:focus-visible,
	.choose:focus-visible {
		outline: 2px solid var(--focus);
		outline-offset: 1px;
	}
	.details {
		min-width: 0;
		padding: var(--space-3);
		border: 1px solid var(--border);
		border-radius: var(--radius);
		background: var(--surface-2);
	}
	.details-title {
		margin: 0 0 var(--space-2);
		font-size: var(--text-sm);
	}
	.calc {
		display: flex;
		flex-direction: column;
		gap: var(--space-3);
		min-width: 0;
	}
	.formulas {
		font-variant-ligatures: none;
		margin: 0;
		padding: 0;
		list-style: none;
		font-family: var(--font-mono);
		font-size: var(--text-xs);
		line-height: 1.7;
		overflow-wrap: anywhere;
	}
	.lhs {
		color: var(--text-2);
		font-weight: 600;
	}
	.groupings h4 {
		margin: 0 0 var(--space-1);
		font-size: var(--text-xs);
		color: var(--text-2);
	}
	.groupings ul {
		margin: 0;
		padding: 0;
		list-style: none;
		font-size: var(--text-xs);
	}
	.groupings li {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		gap: var(--space-2);
		padding: 2px 4px;
		border-radius: var(--radius-sm);
	}
	.groupings li.best .num {
		color: var(--accept);
		font-weight: 700;
	}
	.groupings li.chosen {
		background: var(--active-soft);
	}
	.grp {
		font-family: var(--font-mono);
	}
	.below {
		display: flex;
		flex-wrap: wrap;
		gap: var(--space-2);
	}
</style>
