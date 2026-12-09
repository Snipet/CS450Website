<!--
@component
Softmax practice: raw scores for three or four classes. The answers are e^z
for each class, the total and the softmax probabilities (slide 12), the
cross-entropy loss −ln p of the correct class (slide 13), and the
probabilities at a temperature T with whether they are sharper or flatter.
"Show answer" works out every part and links to the neural-network tool.
-->
<script lang="ts">
	import Button from '$lib/components/ui/Button.svelte';
	import Callout from '$lib/components/ui/Callout.svelte';
	import CitationTag from '$lib/components/ui/CitationTag.svelte';
	import Icon from '$lib/components/ui/Icon.svelte';
	import SegmentedControl from '$lib/components/ui/SegmentedControl.svelte';
	import TextField from '$lib/components/ui/TextField.svelte';
	import BarChart from '$lib/tools/neural-network/BarChart.svelte';
	import { lossText, softmaxView } from '$lib/tools/neural-network/softmax-view';
	import { toolLink } from '$lib/tools/links';
	import { formatFixed, formatNumber, formatSlide } from '$lib/theory/neural';
	import { feedbackTone } from './answers';
	import {
		blankSoftmaxAnswer,
		gradeSoftmax,
		softmaxDrill,
		softmaxFeedback,
		topProbability,
		type Shape,
		type SoftmaxGrade
	} from './softmax-drill';

	interface Fields {
		exps: string[];
		probs: string[];
		tempProbs: string[];
	}

	const FIRST_SEED = 1;

	function blankFields(seed: number): Fields {
		const a = blankSoftmaxAnswer(softmaxDrill(seed));
		return { exps: [...a.exps], probs: [...a.probs], tempProbs: [...a.tempProbs] };
	}

	let seed = $state(FIRST_SEED);
	let fields = $state<Fields>(blankFields(FIRST_SEED));
	let total = $state('');
	let loss = $state('');
	let shape = $state<Shape | ''>('');
	let grade = $state<SoftmaxGrade | null>(null);
	let revealed = $state(false);

	const drill = $derived(softmaxDrill(seed));
	const correctName = $derived(drill.names[drill.correct]);
	const plainView = $derived(softmaxView(drill.names, drill.scores, 1));
	const tempView = $derived(softmaxView(drill.names, drill.scores, drill.T));
	const scoreLabels = $derived(drill.scores.map((z) => formatSlide(z)));
	const lines = $derived(grade ? softmaxFeedback(drill, grade) : null);
	const tone = $derived(lines ? feedbackTone(lines) : 'info');
	const pCorrect = $derived(drill.plain.rows[drill.correct].probability);
	const winner = $derived(drill.names[drill.plain.argmax]);

	const shapeOptions = [
		{ value: 'sharper' as const, label: 'Sharper' },
		{ value: 'flatter' as const, label: 'Flatter' }
	];

	const link = (temperature: number) =>
		toolLink('neural-network', {
			tab: 'softmax',
			names: drill.names,
			scores: drill.scores,
			temperature,
			correct: drill.correct
		});
	const plainHref = $derived(link(1));
	const tempHref = $derived(link(drill.T));

	function changed() {
		grade = null;
	}

	function next() {
		seed++;
		fields = blankFields(seed);
		total = '';
		loss = '';
		shape = '';
		grade = null;
		revealed = false;
	}

	function wrong(id: 'exps' | 'probs' | 'tempProbs', i: number): 'true' | undefined {
		return grade?.[id].wrong.includes(i) ? 'true' : undefined;
	}

	const p3 = (v: number) => formatFixed(v, 3);
	const t = (v: number) => formatNumber(v);
</script>

<div class="drill">
	<div class="controls">
		<Button size="sm" onclick={next}>
			{#snippet icon()}<Icon name="dice" size={15} />{/snippet}
			New problem
		</Button>
	</div>

	<p class="prompt">
		An output layer with one neuron per class gives these raw scores (logits) for one example. The
		correct class is <strong>{correctName}</strong>.
	</p>
	<p class="rules">
		Write e<sup>z</sup> and the total with two decimals and probabilities with three, as in the
		slide 12 table: e<sup>z</sup> within 0.01, the total within 0.02, probabilities within 0.005 and the
		loss within 0.01 count. Decimals, fractions such as 7.39/10.48, or percentages.
	</p>

	<div class="chart">
		<BarChart
			title="Raw scores"
			names={drill.names}
			values={drill.scores}
			labels={scoreLabels}
			ariaLabel="Raw scores: {drill.names.map((n, i) => `${n} ${scoreLabels[i]}`).join(', ')}"
		/>
	</div>

	<form
		class="answers"
		onsubmit={(e) => {
			e.preventDefault();
			grade = gradeSoftmax(drill, { ...fields, total, loss, shape: shape === '' ? null : shape });
		}}
	>
		<fieldset>
			<legend>1. Softmax</legend>
			<p class="prompt">
				Step 1: exponentiate each score. Step 2: divide by the total, <span class="formula"
					>softmax(z<sub>i</sub>) = e<sup>z<sub>i</sub></sup> / Σ<sub>j</sub> e<sup
						>z<sub>j</sub></sup
					></span
				>. Fill in e<sup>z</sup>, the total, and each class’s probability.
			</p>
			<div class="grid">
				<span class="th" aria-hidden="true">Class, score z</span>
				<span class="th" aria-hidden="true">e<sup>z</sup></span>
				<span class="th" aria-hidden="true">Softmax</span>
				{#each drill.names as name, i (name)}
					<span class="cls"><span>{name}</span> <span class="mono">{scoreLabels[i]}</span></span>
					<TextField
						label="e to the power z for {name} (score {scoreLabels[i]})"
						hideLabel
						size="sm"
						mono
						inputmode="decimal"
						bind:value={fields.exps[i]}
						aria-invalid={wrong('exps', i)}
						oninput={changed}
					/>
					<TextField
						label="Softmax probability of {name}"
						hideLabel
						size="sm"
						mono
						inputmode="decimal"
						bind:value={fields.probs[i]}
						aria-invalid={wrong('probs', i)}
						oninput={changed}
					/>
				{/each}
				<span class="cls total">Total</span>
				<TextField
					label="Total of the e to the power z values"
					hideLabel
					size="sm"
					mono
					inputmode="decimal"
					bind:value={total}
					aria-invalid={grade?.total.status === 'wrong' ? 'true' : undefined}
					oninput={changed}
				/>
				<span class="muted mono">1.000</span>
			</div>
		</fieldset>

		<fieldset>
			<legend>2. Loss</legend>
			<p class="prompt">
				The cross-entropy loss is −ln(probability given to the correct class), with the natural log.
				What is the loss for this example, whose correct class is {correctName}?
			</p>
			<div class="num">
				<TextField
					label="Loss"
					bind:value={loss}
					size="sm"
					mono
					inputmode="decimal"
					aria-invalid={grade?.loss.status === 'wrong' ? 'true' : undefined}
					oninput={changed}
				/>
			</div>
		</fieldset>

		<fieldset>
			<legend>3. Temperature, T = {drill.T}</legend>
			<p class="prompt">
				Divide the scores by T = {drill.T} before the softmax: what is each class’s probability? Compared
				with T = 1, is the distribution sharper or flatter?
			</p>
			<div class="grid temp">
				<span class="th" aria-hidden="true">Class, score z</span>
				<span class="th" aria-hidden="true">p at T = {drill.T}</span>
				{#each drill.names as name, i (name)}
					<span class="cls"><span>{name}</span> <span class="mono">{scoreLabels[i]}</span></span>
					<TextField
						label="Probability of {name} at T = {drill.T}"
						hideLabel
						size="sm"
						mono
						inputmode="decimal"
						bind:value={fields.tempProbs[i]}
						aria-invalid={wrong('tempProbs', i)}
						oninput={changed}
					/>
				{/each}
			</div>
			<SegmentedControl
				label="Compared with T = 1"
				showLabel
				options={shapeOptions}
				bind:value={shape}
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
			<h4>1. Softmax</h4>
			<p>
				Step 1: exponentiate (positive, widens gaps):
				{#each plainView.rows as r, i (i)}<span class="mono nowrap"
						>e<sup>{r.score}</sup> = {r.exp}</span
					>{i < plainView.rows.length - 1 ? ', ' : ''}{/each}; the total is
				<span class="mono">{plainView.total}</span>. Step 2: divide by the total (sums to 1):
				{#each plainView.rows as r, i (i)}<span class="mono nowrap"
						>{r.exp} / {plainView.total} = {r.probability}</span
					>{i < plainView.rows.length - 1 ? ', ' : ''}{/each}.
				<CitationTag cite={{ deck: 'neural-nets', slide: 12 }} />
			</p>
			<div class="pair">
				<div class="table-wrap">
					<table>
						<caption class="visually-hidden">Softmax of the scores</caption>
						<thead>
							<tr>
								<th scope="col">Class</th>
								<th scope="col" class="n">Score z</th>
								<th scope="col" class="n">e<sup>z</sup></th>
								<th scope="col" class="n">Softmax</th>
							</tr>
						</thead>
						<tbody>
							{#each plainView.rows as r, i (i)}
								<tr class={{ correct: i === drill.correct }}>
									<th scope="row">{r.name}</th>
									<td class="n">{r.score}</td>
									<td class="n">{r.exp}</td>
									<td class="n strong">{r.probability}</td>
								</tr>
							{/each}
						</tbody>
						<tfoot>
							<tr>
								<th scope="row">Total</th>
								<td></td>
								<td class="n">{plainView.total}</td>
								<td class="n">1.000</td>
							</tr>
						</tfoot>
					</table>
				</div>
				<div class="chart">
					<BarChart
						title="Probabilities"
						names={drill.names}
						values={drill.plain.rows.map((r) => r.probability)}
						labels={plainView.rows.map((r) => r.chart)}
						range={[0, 1]}
						highlight={drill.correct}
						ariaLabel="Probabilities: {plainView.rows
							.map((r) => `${r.name} ${r.probability}`)
							.join(', ')}; the correct class {correctName} is outlined."
					/>
				</div>
			</div>
			{#if plainView.roundedSum !== '1.000'}
				<p class="note">
					Rounded to three decimals the probabilities add up to {plainView.roundedSum}; the exact
					values add up to 1 (slide 12 prints the Total row as 1.000 in the same case).
				</p>
			{/if}

			<h4>2. Loss</h4>
			<p>
				<span class="mono">loss = −ln(p<sub>{correctName}</sub>) = {lossText(pCorrect)}</span>.
				{drill.correct === drill.plain.argmax
					? `${correctName} gets the largest probability, so this is the lowest loss these scores can give.`
					: `The network gives ${winner} more probability than ${correctName}; had ${winner} been the correct class, the loss would be −ln(${p3(topProbability(drill.plain))}) = ${formatFixed(-Math.log(topProbability(drill.plain)), 2)}.`}
				Confident and right gives a loss near 0; confident and wrong gives a huge loss.
				<CitationTag cite={{ deck: 'neural-nets', slide: 13 }} />
			</p>

			<h4>3. Temperature, T = {drill.T}</h4>
			<div class="table-wrap">
				<table>
					<caption class="visually-hidden">Softmax of the scores at T = {drill.T}</caption>
					<thead>
						<tr>
							<th scope="col">Class</th>
							<th scope="col" class="n">z / T</th>
							<th scope="col" class="n">e<sup>z/T</sup></th>
							<th scope="col" class="n">Softmax</th>
						</tr>
					</thead>
					<tbody>
						{#each tempView.rows as r, i (i)}
							<tr>
								<th scope="row">{r.name}</th>
								<td class="n">{r.scaled}</td>
								<td class="n">{r.exp}</td>
								<td class="n strong">{r.probability}</td>
							</tr>
						{/each}
					</tbody>
					<tfoot>
						<tr>
							<th scope="row">Total</th>
							<td></td>
							<td class="n">{tempView.total}</td>
							<td class="n">1.000</td>
						</tr>
					</tfoot>
				</table>
			</div>
			<p>
				{drill.shape === 'sharper'
					? `T = ${t(drill.T)} is below 1: dividing by T spreads the scores apart, so the winner becomes even more dominant (sharper). ${winner} rises from ${p3(topProbability(drill.plain))} at T = 1 to ${p3(topProbability(drill.tempered))}.`
					: `T = ${t(drill.T)} is above 1: dividing by T squeezes the scores together, so the probabilities flatten. ${winner} falls from ${p3(topProbability(drill.plain))} at T = 1 to ${p3(topProbability(drill.tempered))}.`}
				The order of the classes never changes.
				<CitationTag cite={{ deck: 'neural-nets', slide: 12 }} />
			</p>
			<div class="links">
				{#if plainHref}
					<!-- eslint-disable-next-line svelte/no-navigation-without-resolve -- toolLink resolves the path -->
					<a class="tool-link" href={plainHref}>
						Open at T = 1 in the neural-network <span class="last"
							>tool <Icon name="arrow-right" size={15} /></span
						>
					</a>
				{/if}
				{#if tempHref}
					<!-- eslint-disable-next-line svelte/no-navigation-without-resolve -- toolLink resolves the path -->
					<a class="tool-link" href={tempHref}>
						Open at T = {t(drill.T)} in the neural-network
						<span class="last">tool <Icon name="arrow-right" size={15} /></span>
					</a>
				{/if}
			</div>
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
	.rules {
		margin: 0;
	}
	.rules {
		color: var(--text-3);
		font-size: var(--text-sm);
	}
	.chart {
		width: 100%;
		max-width: 22rem;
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
		gap: var(--space-2);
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
	.formula {
		white-space: nowrap;
	}
	.grid {
		display: grid;
		grid-template-columns: minmax(4.5rem, max-content) minmax(3.5rem, 5.5rem) minmax(
				3.5rem,
				5.5rem
			);
		align-items: center;
		gap: 4px var(--space-2);
		max-width: 100%;
	}
	.grid.temp {
		grid-template-columns: minmax(4.5rem, max-content) minmax(3.5rem, 5.5rem);
	}
	.th {
		color: var(--text-3);
		font-size: var(--text-xs);
		font-weight: 600;
	}
	.cls {
		display: flex;
		flex-wrap: wrap;
		justify-content: space-between;
		gap: 0 var(--space-3);
		min-width: 0;
	}
	.cls.total {
		font-weight: 600;
	}
	.n {
		text-align: right;
		font-variant-numeric: tabular-nums;
	}
	.num {
		width: 9rem;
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
	.reveal p {
		margin: 0;
	}
	.reveal h4 {
		margin: var(--space-1) 0 0;
		font-size: var(--text-sm);
		font-weight: 600;
	}
	.note {
		color: var(--text-3);
		font-size: var(--text-sm);
	}
	.pair {
		display: flex;
		flex-wrap: wrap;
		align-items: flex-end;
		gap: var(--space-3) var(--space-5);
		width: 100%;
	}
	.mono {
		font-family: var(--font-mono);
		font-size: var(--text-sm);
		font-variant-ligatures: none;
		overflow-wrap: anywhere;
	}
	.nowrap {
		white-space: nowrap;
	}
	.table-wrap {
		max-width: 100%;
		overflow-x: auto;
	}
	table {
		border-collapse: collapse;
		font-size: var(--text-sm);
		font-variant-numeric: tabular-nums;
	}
	th,
	td {
		padding: 4px 8px;
		border-bottom: 1px solid var(--border);
		text-align: left;
		white-space: nowrap;
	}
	@media (max-width: 480px) {
		.reveal {
			padding: var(--space-3);
		}
		table {
			font-size: var(--text-xs);
		}
		th,
		td {
			padding: 3px 5px;
		}
	}
	thead th {
		color: var(--text-3);
		font-size: var(--text-xs);
		font-weight: 600;
	}
	tbody th,
	tfoot th {
		font-weight: 500;
	}
	th.n,
	td.n {
		text-align: right;
	}
	tr.correct th {
		font-weight: 700;
	}
	.strong {
		font-weight: 600;
	}
	.muted {
		color: var(--text-3);
	}
	.links {
		display: flex;
		flex-wrap: wrap;
		gap: var(--space-2) var(--space-4);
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
