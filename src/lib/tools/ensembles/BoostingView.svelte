<!--
@component
AdaBoost with decision stumps (Ensemble Methods, slides 25–38): one step
per round (weights, the sample drawn by weight, the stump, ε, α, and the
weight update of slide 35), then the weighted vote of slide 37.
-->
<script lang="ts">
	import {
		Callout,
		CitationTag,
		Panel,
		RichText,
		SegmentedControl,
		StepControls,
		type Stepper
	} from '$lib/components/ui';
	import type { Diagnostic } from '$lib/theory/diagnostics';
	import { type Data1D, type ErrorConvention, numberText, votePieces } from '$lib/theory/trees';
	import AlphaChart from './AlphaChart.svelte';
	import Data1DEditor from './Data1DEditor.svelte';
	import { describeBoostingStep } from './describe';
	import { labelText, num, pct, sub } from './format';
	import SampleTable from './SampleTable.svelte';
	import SamplingControls from './SamplingControls.svelte';
	import type { SampleSource } from './state';
	import StripPlot from './StripPlot.svelte';
	import StumpDetails from './StumpDetails.svelte';
	import VoteTable from './VoteTable.svelte';
	import { type BoostRun, multiplicities, plotRange } from './view';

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
		convention: ErrorConvention;
		onsampling: (patch: { source?: SampleSource; rounds?: number; seed?: number }) => void;
		onconvention: (c: ErrorConvention) => void;
		run: BoostRun;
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
		convention,
		onsampling,
		onconvention,
		run,
		stepper
	}: Props = $props();

	const result = $derived(run.result);
	const n = $derived(data.x.length);
	const step = $derived(stepper.index);
	const round = $derived(result.rounds[step] ?? null);
	const final = $derived(round === null);
	const range = $derived(plotRange(data));
	const shown = $derived(result.rounds.slice(0, final ? result.rounds.length : step + 1));
	const wrongIdx = $derived(
		round ? round.wrong.map((w, j) => (w ? j : -1)).filter((j) => j >= 0) : []
	);
	const tone = (y: number) => (y === 1 ? 1 : 2);
	const slideNote = $derived.by(() => {
		if (!run.slide || !round || convention !== 'deck') return null;
		if (round.round === 1)
			return 'Slide 35 rounds these: 0.568 and 0.018, “Σ = .568 x 3 + .018 × 7 = 1.83”, and ω₂ = 0.311 and 0.01 (slide 33). The tool keeps full precision; with the rounded 0.311 and 0.01, α₂ would be 2.7587, not 2.7784.';
		if (round.round === 2)
			return 'Slide 33 prints 0.029, 0.228, and 0.009 after round 2. The exact weights are 0.0285, 0.2280, and 0.00088; with 0.009, α₃ would be 2.956, not slide 37’s 4.1195.';
		return null;
	});
</script>

<div class="boosting">
	<div class="setup">
		<Data1DEditor
			text={dataText}
			diagnostics={dataDiagnostics}
			slide={slideData}
			oninput={ondata}
			onreset={onresetdata}
		/>
		<div class="options">
			<SamplingControls
				{source}
				{rounds}
				{seed}
				slideLabel="slide 33"
				slideOk={slideData}
				onchange={onsampling}
			/>
			<SegmentedControl
				label="Error rate εᵢ"
				showLabel
				size="sm"
				options={[
					{ value: 'deck', label: '(1/N) Σ ωⱼ I(…): slides' },
					{ value: 'standard', label: 'Σ ωⱼ I(…)' }
				]}
				value={convention}
				onchange={(v) => onconvention(v as ErrorConvention)}
			/>
			{#if convention === 'standard'}
				<p class="note">
					Without the 1/N factor: the usual AdaBoost definition, not what the slides compute.
					Weights sum to 1, so ε can exceed 0.5, and then the weights are reset (Algorithm 5.7,
					lines 8–10).
				</p>
			{/if}
		</div>
	</div>

	<div class="step-bar">
		<StepControls {stepper} ariaLabel="AdaBoost steps" noun="Step">
			{#snippet label(i)}<RichText text={describeBoostingStep(result, data, i)} />{/snippet}
		</StepControls>
	</div>

	{#each result.diagnostics as d, i (i)}
		<Callout tone={d.severity === 'warning' ? 'warn' : 'info'}>{d.message}</Callout>
	{/each}

	<div class="views">
		<div class="column">
			{#if round}
				{@const i = sub(round.round)}
				<Panel title="Round {round.round}" subtitle="weights, sample, stump" level={3}>
					<div class="stack">
						{#if round.resets.length}
							<p class="facts">
								ε was {round.resets.map((r) => num(r.error)).join(', then ')} &gt; 0.5: the weights were
								reset to 1/{n} and the sample drawn again.
							</p>
						{/if}
						<h4>Weights ω before round {round.round}</h4>
						<StripPlot
							{data}
							{range}
							weights={round.weights}
							stump={round.stump}
							ringed={round.wrong}
							ariaLabel="Weights before round {round.round} as bars over each x; misclassified instances ringed."
						/>
						<!-- svelte-ignore a11y_no_noninteractive_tabindex -->
						<div
							class="table-scroll"
							tabindex="0"
							role="region"
							aria-label="Weights before the round"
						>
							<table class="data-table">
								<tbody>
									<tr>
										<th scope="row">x</th>
										{#each data.x as x, j (j)}<td class="num">{numberText(x)}</td>{/each}
									</tr>
									<tr>
										<th scope="row">ω</th>
										{#each round.weights as w, j (j)}<td class="num">{num(w)}</td>{/each}
									</tr>
									<tr>
										<th scope="row">In D{i}</th>
										{#each multiplicities(n, round.draws) as c, j (j)}<td class="num">{c}</td
											>{/each}
									</tr>
								</tbody>
							</table>
						</div>
						<h4>D{i}, drawn with replacement by weight</h4>
						<SampleTable {data} sample={round.sample} caption="Sample D{round.round}" />
						<h4>Stump C{i} learned from D{i}, applied to every instance</h4>
						<StumpDetails stump={round.stump} />
						<!-- svelte-ignore a11y_no_noninteractive_tabindex -->
						<div class="table-scroll" tabindex="0" role="region" aria-label="True and predicted y">
							<table class="data-table">
								<tbody>
									<tr>
										<th scope="row">X</th>
										{#each data.x as x, j (j)}<td class="num">{numberText(x)}</td>{/each}
									</tr>
									<tr>
										<th scope="row">True Y</th>
										{#each data.y as y, j (j)}
											<td class="num cls" style="--c: var(--tok-{tone(y)})">{labelText(y)}</td>
										{/each}
									</tr>
									<tr>
										<th scope="row">Pred. Y</th>
										{#each round.predictions as p, j (j)}
											<td
												class={['num', 'cls', { wrong: round.wrong[j] }]}
												style="--c: var(--tok-{tone(p)})">{labelText(p)}</td
											>
										{/each}
									</tr>
								</tbody>
							</table>
						</div>
						<div class="formulas">
							<p>
								ε{i} = {convention === 'deck' ? `(1/${n})` : ''} [Σ ωⱼ I(C{i}(xⱼ) ≠ yⱼ)] =
								{convention === 'deck' ? `(1/${n})` : ''} [{wrongIdx.length
									? wrongIdx.length <= 6
										? wrongIdx.map((j) => num(round.weights[j])).join(' + ')
										: num(round.wrongWeight)
									: '0'}] = <strong>{num(round.error)}</strong>
							</p>
							<p>
								α{i} = ½ ln((1 − ε{i}) / ε{i}) = ½ ln((1 − {num(round.error)}) / {num(round.error)})
								=
								<strong>{num(round.alpha)}</strong>
							</p>
						</div>
						{#if run.slide}
							<CitationTag cite={{ deck: 'ensembles', slide: round.round === 1 ? [33, 34] : 33 }} />
						{/if}
					</div>
				</Panel>
				{#if round.factors && round.unnormalized && round.next && round.z !== null}
					<Panel title="Updating weights" subtitle="× eᵅ if wrong, × e⁻ᵅ if right; ÷ Z" level={3}>
						<!-- svelte-ignore a11y_no_noninteractive_tabindex -->
						<div class="table-scroll" tabindex="0" role="region" aria-label="Weight update">
							<table class="data-table">
								<tbody>
									<tr>
										<th scope="row">X</th>
										{#each data.x as x, j (j)}<td class="num">{numberText(x)}</td>{/each}
									</tr>
									<tr>
										<th scope="row">ω{i}</th>
										{#each round.weights as w, j (j)}<td class="num">{num(w)}</td>{/each}
									</tr>
									<tr>
										<th scope="row">Update</th>
										{#each round.wrong as isWrong, j (j)}
											<td class={['num', 'expr', { wrong: isWrong }]}
												><RichText text={`× e^{${isWrong ? '' : '-'}${num(round.alpha)}}`} /></td
											>
										{/each}
									</tr>
									<tr>
										<th scope="row">= </th>
										{#each round.unnormalized as u, j (j)}<td class="num">{num(u)}</td>{/each}
									</tr>
									<tr class="on">
										<th scope="row">ω{sub(round.round + 1)}</th>
										{#each round.next as w, j (j)}<td class="num">{num(w)}</td>{/each}
									</tr>
								</tbody>
							</table>
						</div>
						<p class="facts">
							Σ = Z{i} = {num(round.z)}; normalizing (dividing each by the sum) makes the new
							weights sum to 1. Misclassified instances go up, correctly classified ones go down.
						</p>
						{#if slideNote}<p class="slide-note">{slideNote}</p>{/if}
						{#if run.slide && round.round === 1}
							<CitationTag cite={{ deck: 'ensembles', slide: 35 }} />
						{/if}
					</Panel>
				{/if}
			{:else}
				<Panel title="Final prediction" subtitle="sign of Σ αᵢ Cᵢ(x)" level={3}>
					<div class="stack">
						<p class="facts">
							Each base classifier’s prediction is weighted by its α instead of a majority vote:
							{result.votes.correct.filter(Boolean).length} of {n} correct,
							<strong>{pct(result.votes.accuracy)}</strong>.
						</p>
						<StripPlot
							{data}
							{range}
							pieces={votePieces(
								result.rounds.map((r) => r.stump),
								result.alphas,
								range.from,
								range.to
							)}
							ringed={result.votes.correct.map((c) => !c)}
							ariaLabel="The sign of the weighted sum along x."
						/>
						{#if result.rounds.length}
							{@const first = result.votes.sums[0]}
							<p class="formulas">
								At x = {numberText(data.x[0])}: {result.rounds
									.map((r) => `${labelText(r.predictions[0])} × ${num(r.alpha)}`)
									.join(' + ')} = {num(first, 3)}
							</p>
						{/if}
						{#if run.slide && convention === 'deck'}
							<p class="slide-note">
								Slide 37 prints Sign −1 at x = 0.3, a typo: its Sum is 5.16, so the sign is 1, and
								all 10 instances are classified correctly.
							</p>
							<CitationTag cite={{ deck: 'ensembles', slide: [36, 37] }} />
						{/if}
					</div>
				</Panel>
			{/if}
		</div>
		<div class="column">
			<Panel title="Base classifiers" subtitle="as on slide 37" level={3}>
				<!-- svelte-ignore a11y_no_noninteractive_tabindex -->
				<div class="table-scroll" tabindex="0" role="region" aria-label="Stumps and their α">
					<table class="data-table">
						<thead>
							<tr>
								<th scope="col">Round</th>
								<th scope="col" class="num">Split Point</th>
								<th scope="col" class="num">Left Class</th>
								<th scope="col" class="num">Right Class</th>
								<th scope="col" class="num">ε</th>
								<th scope="col" class="num">α</th>
							</tr>
						</thead>
						<tbody>
							{#each shown as r (r.round)}
								<tr class={{ on: r.round === round?.round }}>
									<th scope="row">{r.round}</th>
									<td class="num">{numberText(r.stump.threshold)}</td>
									<td class="num">{labelText(r.stump.left)}</td>
									<td class="num">{labelText(r.stump.right)}</td>
									<td class="num">{num(r.error)}</td>
									<td class="num">{num(r.alpha)}</td>
								</tr>
							{/each}
						</tbody>
					</table>
				</div>
				<p class="facts small">Left: x ≤ split point; Right: x &gt; split point.</p>
			</Panel>
			<Panel title="Weighted votes" level={3}>
				<VoteTable
					{data}
					rows={shown}
					alphas={shown.map((r) => r.alpha)}
					totals={final ? result.votes : null}
					current={round?.round ?? null}
					prefix=""
					caption="Each round’s prediction for every x, weighted by α"
				/>
			</Panel>
			<Panel title="Importance α against ε" subtitle="slide 30" level={3}>
				<AlphaChart errors={result.rounds.map((r) => r.error)} current={round ? step : null} />
			</Panel>
		</div>
	</div>
</div>

<style>
	.boosting {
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
	.options {
		display: flex;
		flex-direction: column;
		align-items: flex-start;
		gap: var(--space-3);
		min-width: 0;
	}
	.note {
		margin: 0;
		color: var(--text-2);
		font-size: var(--text-xs);
		line-height: 1.5;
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
		gap: var(--space-3);
		min-width: 0;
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
	.facts.small {
		margin-top: var(--space-2);
		color: var(--text-2);
		font-size: var(--text-xs);
	}
	.formulas {
		display: flex;
		flex-direction: column;
		gap: var(--space-1);
		margin: 0;
		font-family: var(--font-serif);
		font-size: var(--text-base);
		overflow-wrap: anywhere;
	}
	.formulas p {
		margin: 0;
	}
	.cls {
		color: var(--c);
		font-weight: 600;
	}
	.wrong {
		background: var(--reject-soft);
	}
	.expr {
		font-size: 11px;
	}
	.slide-note {
		margin: var(--space-2) 0 0;
		padding: var(--space-1) var(--space-2);
		border-left: 3px solid var(--active);
		background: var(--active-soft);
		font-size: var(--text-xs);
		line-height: 1.5;
	}
</style>
