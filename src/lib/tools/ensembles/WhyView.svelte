<!--
@component
Why ensembles work (Ensemble Methods, slides 4–7): the error rate of a
majority vote of n identical or independent base classifiers with error ε,
the sum of slide 5 term by term, and the curve of Figure 5.30.
-->
<script lang="ts">
	import { Disclosure, NumberField, Panel } from '$lib/components/ui';
	import CitationTag from '$lib/components/ui/CitationTag.svelte';
	import {
		MAX_BASE_CLASSIFIERS,
		ensembleCurve,
		ensembleError,
		ensembleTerms,
		wrongVotesNeeded
	} from '$lib/theory/trees';
	import ErrorChart from './ErrorChart.svelte';
	import { num, pct } from './format';

	interface Props {
		n: number;
		eps: number;
		onn: (n: number) => void;
		oneps: (eps: number) => void;
	}

	let { n, eps, onn, oneps }: Props = $props();

	const need = $derived(wrongVotesNeeded(n));
	const terms = $derived(ensembleTerms(n, eps));
	const error = $derived(ensembleError(n, eps));
	const curve = $derived(ensembleCurve(n));
	// Compared by the numbers: with n = 1, ε = 0 or ε = 1 the vote errs exactly as often as one classifier.
	const verdict = $derived(error < eps - 1e-12 ? 'better' : error > eps + 1e-12 ? 'worse' : 'same');
	const classifiers = $derived(n === 1 ? 'classifier' : 'classifiers');
	const sci = (x: number) =>
		x === 0 ? '0' : x < 1e-4 ? x.toExponential(3).replace('e-', 'e−') : num(x, 6);
</script>

<div class="why">
	<div class="inputs">
		<NumberField
			label="Base classifiers n (odd)"
			value={n}
			min={1}
			max={MAX_BASE_CLASSIFIERS}
			step={2}
			onchange={onn}
		/>
		<NumberField
			label="Error rate ε of each"
			value={eps}
			min={0}
			max={1}
			step={0.01}
			onchange={oneps}
		/>
		<label class="slider">
			<span>ε</span>
			<input
				type="range"
				min="0"
				max="1"
				step="0.01"
				value={eps}
				aria-label="Error rate ε"
				oninput={(e) => oneps(Number(e.currentTarget.value))}
			/>
		</label>
	</div>

	<div class="grid">
		<Panel title="Ensemble error" level={3}>
			<dl class="results">
				<div>
					<dt>{n} identical {classifiers}</dt>
					<dd>
						They vote the same way on every test instance: the ensemble error is ε =
						<strong>{num(eps)}</strong>.
					</dd>
					<dd><CitationTag cite={{ deck: 'ensembles', slide: 4 }} /></dd>
				</div>
				<div>
					<dt>{n} independent {classifiers} (uncorrelated errors)</dt>
					<dd>
						The vote is wrong only when more than half are wrong, {need} or more of {n}:
					</dd>
					<dd class="formula">
						e<sub>ensemble</sub> = Σ<sub>i={need}</sub><sup>{n}</sup> C({n}, i) ε<sup>i</sup> (1 −
						ε)<sup>{n}−i</sup> = <strong>{num(error)}</strong> ({pct(error, 2)})
					</dd>
					{#if n === 25 && Math.abs(eps - 0.35) < 1e-9}
						<dd class="aside">The slide rounds this to 0.06: “6% much less than 35%”.</dd>
					{/if}
					<dd><CitationTag cite={{ deck: 'ensembles', slide: 5 }} /></dd>
				</div>
				<div>
					<dt>Conditions for success</dt>
					<dd>
						Base classifiers should be independent of each other, and should do no worse than random
						guessing: ε &lt; .5 for two classes.
					</dd>
					<dd class={['verdict', verdict]}>
						{#if verdict === 'better'}
							ε = {num(eps)} &lt; 0.5: the vote of independent classifiers ({num(error)}) is better
							than one classifier ({num(eps)}).
						{:else if verdict === 'worse'}
							ε = {num(eps)} &gt; 0.5: the ensemble ({num(error)}) performs worse than a single base
							classifier ({num(eps)}).
						{:else}
							The vote of independent classifiers errs as often as one classifier ({num(error)}).
						{/if}
					</dd>
					<dd><CitationTag cite={{ deck: 'ensembles', slide: [6, 7] }} /></dd>
				</div>
			</dl>
		</Panel>

		<Panel title="Ensemble error against ε" subtitle="Figure 5.30" level={3}>
			<ErrorChart {n} {eps} />
			<CitationTag cite={{ deck: 'ensembles', slide: 7 }} />
		</Panel>
	</div>

	<div class="tables">
		<Disclosure summary="Show the sum term by term" openSummary="Hide the sum">
			<!-- svelte-ignore a11y_no_noninteractive_tabindex -->
			<div class="table-scroll" tabindex="0" role="region" aria-label="Terms of the sum">
				<table class="data-table">
					<thead>
						<tr>
							<th scope="col">i wrong</th>
							<th scope="col" class="num">C({n}, i)</th>
							<th scope="col" class="num">ε<sup>i</sup>(1 − ε)<sup>{n}−i</sup></th>
							<th scope="col" class="num">term</th>
						</tr>
					</thead>
					<tbody>
						{#each terms as t (t.wrong)}
							<tr>
								<th scope="row">{t.wrong}</th>
								<td class="num">{t.ways.toLocaleString('en-US')}</td>
								<td class="num">{sci(t.each)}</td>
								<td class="num">{sci(t.term)}</td>
							</tr>
						{/each}
					</tbody>
					<tfoot>
						<tr>
							<th scope="row" colspan="3">e<sub>ensemble</sub> (sum)</th>
							<td class="num"><strong>{num(error, 6)}</strong></td>
						</tr>
					</tfoot>
				</table>
			</div>
		</Disclosure>
		<Disclosure summary="Show the curve’s values" openSummary="Hide the values">
			<!-- svelte-ignore a11y_no_noninteractive_tabindex -->
			<div class="table-scroll" tabindex="0" role="region" aria-label="Curve values">
				<table class="data-table">
					<thead>
						<tr>
							<th scope="col">ε</th>
							<th scope="col" class="num">identical</th>
							<th scope="col" class="num">independent</th>
						</tr>
					</thead>
					<tbody>
						{#each curve as p (p.eps)}
							<tr class={{ on: Math.abs(p.eps - eps) < 1e-9 }}>
								<th scope="row">{num(p.eps, 2)}</th>
								<td class="num">{num(p.identical, 2)}</td>
								<td class="num">{p.independent.toFixed(6)}</td>
							</tr>
						{/each}
					</tbody>
				</table>
			</div>
		</Disclosure>
	</div>
</div>

<style>
	.why {
		display: flex;
		flex-direction: column;
		gap: var(--space-4);
		min-width: 0;
	}
	.inputs {
		display: flex;
		flex-wrap: wrap;
		align-items: flex-end;
		gap: var(--space-3) var(--space-4);
	}
	.slider {
		display: flex;
		align-items: center;
		gap: var(--space-2);
		min-height: 36px;
		color: var(--text-2);
		font-size: var(--text-sm);
	}
	.slider input {
		width: min(220px, 60vw);
		accent-color: var(--accent);
	}
	.grid {
		display: grid;
		grid-template-columns: minmax(0, 1fr);
		gap: var(--space-4);
		align-items: start;
	}
	@media (min-width: 1000px) {
		.grid {
			grid-template-columns: minmax(0, 1fr) minmax(0, 1fr);
		}
	}
	.results {
		display: flex;
		flex-direction: column;
		gap: var(--space-4);
		margin: 0;
	}
	.results div {
		display: flex;
		flex-direction: column;
		align-items: flex-start;
		gap: var(--space-1);
	}
	dt {
		font-weight: 600;
	}
	dd {
		margin: 0;
		font-size: var(--text-sm);
		line-height: 1.5;
	}
	.formula {
		font-family: var(--font-serif);
		font-size: var(--text-base);
	}
	.aside {
		color: var(--text-2);
	}
	.verdict {
		padding: var(--space-1) var(--space-2);
		border-radius: var(--radius-sm);
	}
	.verdict.better {
		background: var(--accept-soft);
	}
	.verdict.worse {
		background: var(--reject-soft);
	}
	.verdict.same {
		background: var(--active-soft);
	}
	.tables {
		display: flex;
		flex-direction: column;
		gap: var(--space-2);
	}
</style>
