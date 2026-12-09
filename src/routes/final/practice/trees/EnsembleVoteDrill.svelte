<!--
@component
Ensemble classification by voting: the predictions (1 or −1) of three to seven
base classifiers on four or five test points, with each one's AdaBoost
importance α. The answers are the majority-vote class at each point (slide
23), the weighted sum Σ α_i C_i(x) and its sign (slides 36–37), and, for n
independent classifiers with error rate ε, the error of their majority vote
(slides 4–7). "Show answer" lays the votes out as slides 23 and 37 do, writes
the binomial sum out, and links to the ensemble methods tool.
-->
<script lang="ts">
	import Button from '$lib/components/ui/Button.svelte';
	import Callout from '$lib/components/ui/Callout.svelte';
	import CitationTag from '$lib/components/ui/CitationTag.svelte';
	import Icon from '$lib/components/ui/Icon.svelte';
	import SegmentedControl from '$lib/components/ui/SegmentedControl.svelte';
	import TextField from '$lib/components/ui/TextField.svelte';
	import { toolLink } from '$lib/tools/links';
	import { type Label, numberText } from '$lib/theory/trees';
	import { feedbackTone } from './answers';
	import {
		ERROR_TOLERANCE,
		SUM_TOLERANCE,
		blankVoteAnswer,
		ensembleVoteDrill,
		fixed,
		gradeVotes,
		prob,
		termWork,
		voteFeedback,
		voteText,
		weightedWork,
		type Comparison,
		type VoteGrade
	} from './ensemble-vote-drill';

	/** A vote chosen in a segmented control ('' = not answered). */
	type Vote = '' | '1' | '-1';

	interface Fields {
		majority: Vote[];
		sums: string[];
		weighted: Vote[];
	}

	const FIRST_SEED = 1;

	function blankFields(seed: number): Fields {
		const a = blankVoteAnswer(ensembleVoteDrill(seed));
		return {
			majority: a.majority.map(() => '' as Vote),
			sums: [...a.sums],
			weighted: a.weighted.map(() => '' as Vote)
		};
	}

	let seed = $state(FIRST_SEED);
	let fields = $state<Fields>(blankFields(FIRST_SEED));
	let needed = $state('');
	let error = $state('');
	let identical = $state('');
	let comparison = $state<Comparison | ''>('');
	let grade = $state<VoteGrade | null>(null);
	let revealed = $state(false);

	const drill = $derived(ensembleVoteDrill(seed));
	const t = $derived(drill.alphas.length);
	const lines = $derived(grade ? voteFeedback(drill, grade) : null);
	const tone = $derived(lines ? feedbackTone(lines) : 'info');
	const eps = $derived(numberText(drill.eps));
	const href = $derived(toolLink('ensembles', { view: 'why', n: drill.n, eps: drill.eps }));
	const differ = $derived(new Set(drill.differ));

	const voteOptions = [
		{ value: '1' as const, label: '1' },
		{ value: '-1' as const, label: '−1' }
	];
	const comparisonOptions = [
		{ value: 'lower' as const, label: 'Less often' },
		{ value: 'higher' as const, label: 'More often' }
	];

	const toLabel = (v: Vote): Label | null => (v === '' ? null : v === '1' ? 1 : -1);
	const xLabel = (x: number) => `x = ${numberText(x)}`;

	function next() {
		seed++;
		fields = blankFields(seed);
		needed = '';
		error = '';
		identical = '';
		comparison = '';
		grade = null;
		revealed = false;
	}

	function changed() {
		grade = null;
	}

	function submit() {
		grade = gradeVotes(drill, {
			majority: fields.majority.map(toLabel),
			sums: fields.sums,
			weighted: fields.weighted.map(toLabel),
			needed,
			error,
			identical,
			comparison: comparison === '' ? null : comparison
		});
	}

	const bad = (part: 'majority' | 'weighted' | 'sums', j: number) =>
		grade?.[part].wrong.includes(j) ?? false;
	const invalid = (wrong: boolean) => (wrong ? 'true' : undefined);
</script>

{#snippet predictionRows()}
	{#each drill.predictions as row, i (i)}
		<tr>
			<th scope="row">C<sub>{i + 1}</sub></th>
			<td class="n">{fixed(drill.alphas[i])}</td>
			{#each row as v, j (j)}<td class={['n', { neg: v < 0 }]}>{voteText(v)}</td>{/each}
		</tr>
	{/each}
{/snippet}

{#snippet header(sumCol: boolean)}
	<thead>
		<tr>
			<th scope="col">Classifier</th>
			<th scope="col" class="n">α<sub>i</sub></th>
			{#each drill.points as x, j (j)}
				<th scope="col" class={['n', { differ: sumCol && differ.has(j) }]}>{xLabel(x)}</th>
			{/each}
		</tr>
	</thead>
{/snippet}

<div class="drill">
	<div class="controls">
		<Button size="sm" onclick={next}>
			{#snippet icon()}<Icon name="dice" size={15} />{/snippet}
			New problem
		</Button>
	</div>

	<p class="prompt">
		{t} base classifiers C<sub>1</sub> … C<sub>{t}</sub>, decision stumps from {t} boosting rounds, predict
		the class (1 or −1) of {drill.points.length} test points. AdaBoost gave each one the importance α<sub
			>i</sub
		> shown.
	</p>

	<!-- svelte-ignore a11y_no_noninteractive_tabindex -->
	<div class="table-wrap" role="region" tabindex="0" aria-label="The predictions (scrolls)">
		<table>
			<caption class="visually-hidden">
				Predictions of each base classifier at each test point, with its importance α
			</caption>
			{@render header(false)}
			<tbody>{@render predictionRows()}</tbody>
		</table>
	</div>

	<p class="rules">
		Majority vote: every classifier’s vote counts once and the class with more votes wins (t is odd,
		so there is no tie). Weighted vote: the class is the sign of Σ α<sub>i</sub> C<sub>i</sub>(x).
		Sums within {numberText(SUM_TOLERANCE)} and error rates within {numberText(ERROR_TOLERANCE)} count
		(decimals, fractions or percentages).
	</p>

	<form
		class="answers"
		onsubmit={(e) => {
			e.preventDefault();
			submit();
		}}
	>
		<fieldset>
			<legend>1. Majority vote (bagging)</legend>
			<div class="points">
				{#each drill.points as x, j (j)}
					<div class={['point', { bad: bad('majority', j) }]}>
						<span class="label" aria-hidden="true">{xLabel(x)}</span>
						<SegmentedControl
							label="Majority vote at {xLabel(x)}"
							options={voteOptions}
							bind:value={fields.majority[j]}
							size="sm"
							onchange={changed}
						/>
					</div>
				{/each}
			</div>
		</fieldset>

		<fieldset>
			<legend>2. Weighted vote (AdaBoost)</legend>
			<div class="points">
				{#each drill.points as x, j (j)}
					<div class={['point', 'boxed', { bad: bad('weighted', j) }]}>
						<span class="label" aria-hidden="true">{xLabel(x)}</span>
						<TextField
							label="Weighted sum Σ αᵢCᵢ(x) at {xLabel(x)}"
							hideLabel
							placeholder="Σ αᵢCᵢ(x)"
							size="sm"
							mono
							inputmode="decimal"
							bind:value={fields.sums[j]}
							aria-invalid={invalid(bad('sums', j))}
							oninput={changed}
						/>
						<SegmentedControl
							label="Weighted vote at {xLabel(x)}"
							options={voteOptions}
							bind:value={fields.weighted[j]}
							size="sm"
							onchange={changed}
						/>
					</div>
				{/each}
			</div>
		</fieldset>

		<fieldset>
			<legend>3. Independent base classifiers</legend>
			<p class="sub">
				Separately: an ensemble of n = {drill.n} base classifiers, each with error rate ε = {eps},
				takes a majority vote. Their errors are independent, so the vote is wrong only when more
				than half of them are wrong.
			</p>
			<div class="pairs">
				<span class="label">Fewest wrong classifiers that make the vote wrong</span>
				<TextField
					label="Fewest wrong classifiers that make the vote wrong"
					hideLabel
					size="sm"
					mono
					inputmode="numeric"
					bind:value={needed}
					aria-invalid={invalid(grade?.needed.status === 'wrong')}
					oninput={changed}
				/>
				<span class="label">e<sub>ensemble</sub>, the error rate of the vote</span>
				<TextField
					label="Error rate of the vote"
					hideLabel
					size="sm"
					mono
					inputmode="decimal"
					bind:value={error}
					aria-invalid={invalid(grade?.error.status === 'wrong')}
					oninput={changed}
				/>
				<span class="label">The error rate if the {drill.n} classifiers were identical</span>
				<TextField
					label="Ensemble error rate if the {drill.n} classifiers were identical"
					hideLabel
					size="sm"
					mono
					inputmode="decimal"
					bind:value={identical}
					aria-invalid={invalid(grade?.identical.status === 'wrong')}
					oninput={changed}
				/>
			</div>
			<SegmentedControl
				label="Compared with one classifier, the vote of the {drill.n} is wrong"
				showLabel
				options={comparisonOptions}
				bind:value={comparison}
				size="sm"
				onchange={changed}
			/>
		</fieldset>

		<div class="buttons">
			<Button type="submit" variant="primary" size="sm">Check</Button>
			<Button size="sm" onclick={() => (revealed = !revealed)}>
				{revealed ? 'Hide answer' : 'Show answer'}
			</Button>
		</div>
	</form>

	<div aria-live="polite">
		{#if lines}
			<Callout {tone}>
				{#each lines as l, i (i)}<span class="line">{l.text}</span>{/each}
			</Callout>
		{/if}
	</div>

	{#if revealed}
		<div class="reveal">
			<h4>1 and 2. The votes</h4>
			<!-- svelte-ignore a11y_no_noninteractive_tabindex -->
			<div class="table-wrap" role="region" tabindex="0" aria-label="The votes (scrolls)">
				<table>
					<caption class="visually-hidden">
						The predictions with the majority vote (Sum and Sign) and the weighted vote (Σ α C(x)
						and Sign)
					</caption>
					{@render header(true)}
					<tbody>{@render predictionRows()}</tbody>
					<tbody class="totals">
						<tr>
							<th scope="row" colspan="2">Sum of votes</th>
							{#each drill.majority.sums as s, j (j)}<td class="n">{numberText(s)}</td>{/each}
						</tr>
						<tr>
							<th scope="row" colspan="2">Majority vote (sign)</th>
							{#each drill.majority.signs as s, j (j)}
								<td class={['n', 'strong', { differ: differ.has(j) }]}>{voteText(s)}</td>
							{/each}
						</tr>
						<tr>
							<th scope="row" colspan="2">Σ α<sub>i</sub> C<sub>i</sub>(x)</th>
							{#each drill.weighted.sums as s, j (j)}<td class="n">{fixed(s)}</td>{/each}
						</tr>
						<tr>
							<th scope="row" colspan="2">Weighted vote (sign)</th>
							{#each drill.weighted.signs as s, j (j)}
								<td class={['n', 'strong', { differ: differ.has(j) }]}>{voteText(s)}</td>
							{/each}
						</tr>
					</tbody>
				</table>
			</div>
			<p>
				Majority vote: each column’s votes add up to the Sum, and its sign is the class (bagging
				returns the class predicted most often).
				<CitationTag cite={{ deck: 'ensembles', slide: 18 }} />
				<CitationTag cite={{ deck: 'ensembles', slide: 23 }} />
			</p>
			<p>
				Weighted vote: each prediction is multiplied by its classifier’s α and the products add up:
			</p>
			<ul class="work">
				{#each drill.points as x, j (j)}
					<li>
						<span class="at">{xLabel(x)}:</span>
						<span class="mono">{weightedWork(drill, j)}</span>, sign {voteText(
							drill.weighted.signs[j]
						)}
					</li>
				{/each}
			</ul>
			<p>
				The two votes disagree at {drill.differ.map((j) => xLabel(drill.points[j])).join(', ')} (outlined):
				there the classifiers in the minority have the larger total α, and AdaBoost weights each prediction
				by α instead of counting votes.
				<CitationTag cite={{ deck: 'ensembles', slide: [36, 37] }} />
			</p>

			<h4>3. Independent base classifiers</h4>
			<p>
				More than half of {drill.n} is {drill.needed}: the vote is wrong when {drill.needed} or more of
				the {drill.n} classifiers are wrong. Each count i of wrong classifiers happens in C({drill.n},
				i) ways, each with probability ε<sup>i</sup>(1 − ε)<sup>{drill.n}−i</sup>:
			</p>
			<p class="mono">
				e<sub>ensemble</sub> = Σ<sub>i = {drill.needed} … {drill.n}</sub> C({drill.n}, i) ε<sup
					>i</sup
				>(1 − ε)<sup>{drill.n}−i</sup>
			</p>
			<ul class="work">
				{#each drill.terms as term (term.wrong)}
					<li class="mono">i = {term.wrong}: {termWork(drill, term)}</li>
				{/each}
			</ul>
			<p class="mono">
				e<sub>ensemble</sub> = {drill.terms.map((term) => prob(term.term)).join(' + ')} = {prob(
					drill.error
				)}
			</p>
			<p>
				Identical classifiers vote the same way on every point, so the ensemble is wrong exactly
				when one of them is: its error rate is ε = {eps}.
				<CitationTag cite={{ deck: 'ensembles', slide: [4, 5] }} />
			</p>
			<p>
				{#if drill.comparison === 'lower'}
					ε = {eps} &lt; 0.5, so the vote of independent classifiers is wrong less often than one classifier
					({prob(drill.error)} against {eps}).
				{:else}
					ε = {eps} &gt; 0.5, so the vote of independent classifiers is wrong more often than one classifier
					({prob(drill.error)} against {eps}): an ensemble only helps when its base classifiers do
					better than random guessing.
				{/if}
				<CitationTag cite={{ deck: 'ensembles', slide: [6, 7] }} />
			</p>
			{#if href}
				<!-- eslint-disable-next-line svelte/no-navigation-without-resolve -- toolLink resolves the path -->
				<a class="tool-link" {href}>
					See every term and the error curve for n = {drill.n}, ε = {eps} in the ensemble methods
					<span class="last">tool <Icon name="arrow-right" size={15} /></span>
				</a>
			{/if}
		</div>
	{/if}
</div>

<style>
	.drill {
		display: flex;
		flex-direction: column;
		gap: var(--space-3);
		min-width: 0;
	}
	.controls {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		gap: var(--space-2) var(--space-3);
	}
	.prompt,
	.rules,
	.sub {
		margin: 0;
	}
	.rules {
		color: var(--text-3);
		font-size: var(--text-sm);
	}
	.sub {
		font-size: var(--text-sm);
	}
	.answers {
		display: flex;
		flex-direction: column;
		gap: var(--space-3);
		min-width: 0;
	}
	fieldset {
		display: flex;
		flex-direction: column;
		align-items: flex-start;
		gap: var(--space-3);
		min-width: 0;
		margin: 0;
		padding: var(--space-2) var(--space-3) var(--space-3);
		border: 1px solid var(--border);
		border-radius: var(--radius);
	}
	legend {
		padding: 0 var(--space-1);
		color: var(--text-2);
		font-size: var(--text-sm);
		font-weight: 600;
	}
	.points {
		display: grid;
		grid-template-columns: repeat(auto-fill, minmax(6.5rem, 1fr));
		gap: var(--space-2);
		width: 100%;
		max-width: 44rem;
	}
	.point {
		display: flex;
		flex-direction: column;
		align-items: flex-start;
		gap: 4px;
		min-width: 0;
		padding: 4px 8px;
		border: 1px solid transparent;
		border-radius: var(--radius-sm);
	}
	.point.boxed {
		border-color: var(--border);
	}
	.point :global(.field) {
		width: 100%;
	}
	.point.bad {
		border-color: var(--reject);
		background: var(--reject-soft);
	}
	.pairs {
		display: grid;
		grid-template-columns: minmax(0, auto) 7rem;
		align-items: center;
		gap: 4px var(--space-3);
		max-width: 100%;
	}
	.label {
		font-size: var(--text-sm);
		overflow-wrap: anywhere;
	}
	.buttons {
		display: flex;
		gap: var(--space-2);
	}
	.line {
		display: block;
	}
	.reveal {
		display: flex;
		flex-direction: column;
		align-items: flex-start;
		gap: var(--space-2);
		min-width: 0;
		padding: var(--space-3) var(--space-4);
		border: 1px solid var(--border);
		border-radius: var(--radius);
		background: var(--surface-2);
	}
	.reveal > :global(*) {
		max-width: 100%;
	}
	.reveal p {
		margin: 0;
	}
	.reveal h4 {
		margin: var(--space-2) 0 0;
		font-size: var(--text-sm);
		font-weight: 600;
	}
	.work {
		display: flex;
		flex-direction: column;
		gap: 4px;
		margin: 0;
		padding-left: var(--space-5);
	}
	.at {
		font-weight: 500;
		white-space: nowrap;
	}
	.mono {
		font-family: var(--font-mono);
		font-size: var(--text-sm);
		font-variant-ligatures: none;
		overflow-wrap: anywhere;
	}
	.table-wrap {
		max-width: 100%;
		overflow-x: auto;
	}
	.table-wrap:focus-visible {
		outline: 2px solid var(--focus);
		outline-offset: 2px;
	}
	table {
		border-collapse: collapse;
		font-size: var(--text-sm);
		font-variant-numeric: tabular-nums;
	}
	th,
	td {
		padding: 4px 10px;
		border-bottom: 1px solid var(--border);
		text-align: left;
		white-space: nowrap;
	}
	thead th {
		color: var(--text-3);
		font-size: var(--text-xs);
		font-weight: 600;
	}
	tbody th {
		font-weight: 500;
	}
	th.n,
	td.n {
		text-align: right;
	}
	tbody td.n {
		font-family: var(--font-mono);
	}
	td.neg {
		color: var(--text-2);
	}
	.totals tr:first-child > * {
		border-top: 2px solid var(--border-strong);
	}
	td.strong {
		font-weight: 700;
	}
	.differ {
		outline: 2px solid var(--active);
		outline-offset: -2px;
		background: var(--active-soft);
	}
	@media (max-width: 480px) {
		th,
		td {
			padding: 4px 6px;
		}
	}
	.tool-link {
		display: inline;
		font-weight: 500;
	}
	.tool-link .last {
		white-space: nowrap;
	}
	.tool-link :global(svg) {
		vertical-align: -2px;
	}
</style>
