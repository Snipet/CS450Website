<!--
@component
Bagging with decision stumps (Ensemble Methods, slides 17–24): one step per
round (the bootstrap sample D_i and the stump learned from it), then the
vote of all rounds, with the vote table of slide 23.
-->
<script lang="ts">
	import {
		Callout,
		CitationTag,
		Disclosure,
		Panel,
		StepControls,
		type Stepper
	} from '$lib/components/ui';
	import type { Diagnostic } from '$lib/theory/diagnostics';
	import { type Data1D, numberText, stumpText, votePieces } from '$lib/theory/trees';
	import Data1DEditor from './Data1DEditor.svelte';
	import { describeBaggingStep } from './describe';
	import { labelText, listText, pct, sub } from './format';
	import SampleTable from './SampleTable.svelte';
	import SamplingControls from './SamplingControls.svelte';
	import type { SampleSource } from './state';
	import StripPlot from './StripPlot.svelte';
	import StumpDetails from './StumpDetails.svelte';
	import VoteTable from './VoteTable.svelte';
	import { type BaggingRun, multiplicities, plotRange } from './view';

	interface Props {
		data: Data1D;
		dataText: string;
		dataDiagnostics: readonly Diagnostic[];
		slideData: boolean;
		ondata: (text: string) => void;
		onresetdata: () => void;
		source: SampleSource;
		rounds: number;
		seed: number;
		onsampling: (patch: { source?: SampleSource; rounds?: number; seed?: number }) => void;
		run: BaggingRun;
		stepper: Stepper;
	}

	let {
		data,
		dataText,
		dataDiagnostics,
		slideData,
		ondata,
		onresetdata,
		source,
		rounds,
		seed,
		onsampling,
		run,
		stepper
	}: Props = $props();

	const result = $derived(run.result);
	const step = $derived(stepper.index);
	const round = $derived(result.rounds[step] ?? null);
	const final = $derived(round === null);
	const range = $derived(plotRange(data));
	const shown = $derived(result.rounds.slice(0, final ? result.rounds.length : step + 1));
	const pieces = $derived(
		votePieces(
			result.rounds.map((r) => r.stump),
			null,
			range.from,
			range.to
		)
	);
	const xs = (idx: readonly number[]) => idx.map((j) => numberText(data.x[j]));
	const pieceText = $derived(
		pieces
			.map((p, i) => {
				const lo = i === 0 ? null : numberText(p.from);
				const hi = i === pieces.length - 1 ? null : numberText(p.to);
				const where =
					lo === null && hi === null
						? 'every x'
						: lo === null
							? `x ≤ ${hi}`
							: hi === null
								? `x > ${lo}`
								: `${lo} < x ≤ ${hi}`;
				return `${labelText(p.sign)} for ${where}`;
			})
			.join(', ')
	);
	const oobWrong = $derived(
		result.outOfBag.filter((o, j) => o.sign !== null && o.sum !== 0 && o.sign !== data.y[j]).length
	);
	const oobTies = $derived(result.outOfBag.filter((o) => o.rounds.length && o.sum === 0).length);
</script>

<div class="bagging">
	<div class="setup">
		<Data1DEditor
			text={dataText}
			diagnostics={dataDiagnostics}
			slide={slideData}
			oninput={ondata}
			onreset={onresetdata}
		/>
		<SamplingControls
			{source}
			{rounds}
			{seed}
			slideLabel="slide 22"
			slideOk={slideData}
			onchange={onsampling}
		/>
	</div>

	<div class="step-bar">
		<StepControls {stepper} ariaLabel="Bagging steps" noun="Step">
			{#snippet label(i)}{describeBaggingStep(result, data, i)}{/snippet}
		</StepControls>
	</div>

	{#each result.diagnostics as d, i (i)}
		<Callout tone="info">{d.message}</Callout>
	{/each}

	<div class="views">
		<div class="column">
			{#if round}
				<Panel
					title="Round {round.round}: D{sub(round.round)}"
					subtitle="drawn with replacement"
					level={3}
				>
					<div class="stack">
						<SampleTable {data} sample={round.sample} caption="Bootstrap sample D{round.round}" />
						<p class="facts">
							{round.distinct} of {data.x.length} instances are in D{sub(round.round)};
							{#if round.outOfBag.length}
								out of bag: {listText(xs(round.outOfBag))}.
							{:else}
								none is left out.
							{/if}
						</p>
						<StripPlot
							{data}
							{range}
							counts={multiplicities(data.x.length, round.draws)}
							stump={round.stump}
							ariaLabel="The data on the x axis; bars show how often each instance is in D{round.round}; the stump splits at {numberText(
								round.stump.threshold
							)}."
						/>
						<h4>Stump learned from D{sub(round.round)}</h4>
						<StumpDetails stump={round.stump} />
						{#if run.slide && round.round === 10}
							<p class="slide-note">
								Slide 22 prints “If x &gt; 0.05 then y = -1” for round 10, a typo: D₁₀ has only y =
								1, and slide 23 votes 1 for every x in round 10.
							</p>
						{/if}
						{#if run.slide}
							<CitationTag cite={{ deck: 'ensembles', slide: round.round === 1 ? [21, 22] : 22 }} />
						{/if}
					</div>
				</Panel>
			{:else}
				<Panel title="The vote of {result.rounds.length} stumps" level={3}>
					<div class="stack">
						<StripPlot
							{data}
							{range}
							{pieces}
							ringed={result.votes.correct.map((c) => !c)}
							ariaLabel="The ensemble’s prediction along x: {pieceText}."
						/>
						<p class="facts">
							The ensemble predicts {pieceText}: {result.votes.correct.filter(Boolean).length} of
							{data.x.length} correct, <strong>{pct(result.votes.accuracy)}</strong>.
						</p>
						<p class="facts">
							Best single stump on the whole data:
							{listText(
								result.best.stumps.map((s) =>
									stumpText(s)[0].replace('If ', '').replace(' then y = ', ' → ')
								)
							)},
							<strong>{pct(result.best.accuracy)}</strong>.
						</p>
						{#if run.slide}
							<p class="facts">
								Even though each base classifier is a decision stump (depth 1), the vote acts like a
								decision tree of depth 2.
							</p>
							<CitationTag cite={{ deck: 'ensembles', slide: [23, 24] }} />
						{/if}
					</div>
				</Panel>
			{/if}
		</div>
		<div class="column">
			<Panel
				title="Votes"
				subtitle={final ? 'Sum, Sign, True' : `rounds 1–${shown.length}`}
				level={3}
			>
				<VoteTable
					{data}
					rows={shown}
					totals={final ? result.votes : null}
					current={round?.round ?? null}
					caption="Each round’s prediction for every x"
				/>
			</Panel>
			{#if final}
				<Disclosure summary="Show the out-of-bag votes" openSummary="Hide the out-of-bag votes">
					<p class="facts">
						Each instance voted on only by the rounds whose sample left it out (not on the slides;
						random forests report this as the out-of-bag error, slide 43): {oobWrong} wrong{oobTies
							? ` and ${oobTies} tied`
							: ''} of {data.x.length}.
					</p>
					<!-- svelte-ignore a11y_no_noninteractive_tabindex -->
					<div class="table-scroll" tabindex="0" role="region" aria-label="Out-of-bag votes">
						<table class="data-table">
							<thead>
								<tr>
									<th scope="col">x</th>
									<th scope="col">Rounds without it</th>
									<th scope="col" class="num">Sum</th>
									<th scope="col" class="num">Sign</th>
									<th scope="col" class="num">True</th>
								</tr>
							</thead>
							<tbody>
								{#each result.outOfBag as o, j (j)}
									<tr class={{ wrong: o.sign !== null && o.sum !== 0 && o.sign !== data.y[j] }}>
										<th scope="row">{numberText(data.x[j])}</th>
										<td>{o.rounds.length ? o.rounds.join(', ') : 'none'}</td>
										<td class="num">{o.rounds.length ? o.sum : '–'}</td>
										<td class="num"
											>{o.sign === null ? '–' : o.sum === 0 ? 'tie' : labelText(o.sign)}</td
										>
										<td class="num">{labelText(data.y[j])}</td>
									</tr>
								{/each}
							</tbody>
						</table>
					</div>
				</Disclosure>
			{/if}
		</div>
	</div>
</div>

<style>
	.bagging {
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
	@media (min-width: 900px) {
		.setup {
			grid-template-columns: minmax(0, 3fr) minmax(0, 2fr);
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
			grid-template-columns: minmax(0, 1fr) minmax(0, 1fr);
		}
	}
	.column,
	.stack {
		display: flex;
		flex-direction: column;
		align-items: flex-start;
		gap: var(--space-3);
		min-width: 0;
	}
	.stack > :global(*) {
		max-width: 100%;
	}
	.stack > :global(.table-scroll),
	.stack > :global(svg) {
		align-self: stretch;
	}
	h4 {
		margin: 0;
		font-size: var(--text-sm);
	}
	.facts {
		margin: 0;
		font-size: var(--text-sm);
		line-height: 1.5;
	}
	.slide-note {
		margin: var(--space-2) 0 0;
		padding: var(--space-1) var(--space-2);
		border-left: 3px solid var(--active);
		background: var(--active-soft);
		font-size: var(--text-xs);
		line-height: 1.5;
	}
	tr.wrong > * {
		background: var(--reject-soft);
	}
</style>
