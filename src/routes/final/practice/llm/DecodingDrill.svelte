<!--
@component
Decoding practice on a random next-token distribution: the token greedy
decoding picks, the tokens top-k and top-p keep with their renormalized
probabilities, and the probabilities of a second set of scores at a
temperature T. "Show answer" works out every part with its numbers and links
to the decoding tool.
-->
<script lang="ts">
	import Button from '$lib/components/ui/Button.svelte';
	import Callout from '$lib/components/ui/Callout.svelte';
	import CitationTag from '$lib/components/ui/CitationTag.svelte';
	import Icon from '$lib/components/ui/Icon.svelte';
	import SegmentedControl from '$lib/components/ui/SegmentedControl.svelte';
	import Select from '$lib/components/ui/Select.svelte';
	import TextField from '$lib/components/ui/TextField.svelte';
	import DecisionTable from '$lib/tools/decoding/DecisionTable.svelte';
	import ProbBars from '$lib/tools/decoding/ProbBars.svelte';
	import { decisionRows, listWords } from '$lib/tools/decoding/view';
	import { toolLink } from '$lib/tools/links';
	import { MAX_ANSWER_LENGTH } from './answers';
	import { fixed, trim, type Decision } from '$lib/theory/llm';
	import {
		blankDecodingAnswer,
		cutSolution,
		decodingDrill,
		decodingFeedback,
		distributionText,
		gradeDecoding,
		scoresText,
		type DecodingAnswer,
		type DecodingGrade,
		type Shape
	} from './decoding-drill';

	type Fields = Omit<DecodingAnswer, 'greedy' | 'shape'> & {
		topKKept: boolean[];
		topKProbs: string[];
		topPKept: boolean[];
		topPProbs: string[];
		tempProbs: string[];
	};

	const FIRST_SEED = 1;

	function blankFields(seed: number): Fields {
		const { topKKept, topKProbs, topPKept, topPProbs, tempProbs } = blankDecodingAnswer(
			decodingDrill(seed)
		);
		return {
			topKKept: [...topKKept],
			topKProbs: [...topKProbs],
			topPKept: [...topPKept],
			topPProbs: [...topPProbs],
			tempProbs: [...tempProbs]
		};
	}

	let seed = $state(FIRST_SEED);
	let greedy = $state('');
	let shape = $state<Shape | ''>('');
	let fields = $state<Fields>(blankFields(FIRST_SEED));
	let grade = $state<DecodingGrade | null>(null);
	let revealed = $state(false);

	const drill = $derived(decodingDrill(seed));
	const temp = $derived(drill.temperature);
	const items = $derived(drill.tokens.map((token, i) => ({ token, p: drill.probs[i] })));
	const greedyOptions = $derived([
		{ value: '', label: '—' },
		...drill.tokens.map((t, i) => ({ value: String(i), label: t }))
	]);
	const shapeOptions = [
		{ value: 'sharper' as const, label: 'Sharper' },
		{ value: 'flatter' as const, label: 'Flatter' }
	];

	interface Cut {
		id: 'topK' | 'topP';
		kept: 'topKKept' | 'topPKept';
		probs: 'topKProbs' | 'topPProbs';
		name: string;
		setting: string;
		decision: Decision;
	}
	const cuts = $derived<Cut[]>([
		{
			id: 'topK',
			kept: 'topKKept',
			probs: 'topKProbs',
			name: 'Top-k',
			setting: `k = ${drill.k}`,
			decision: drill.topK
		},
		{
			id: 'topP',
			kept: 'topPKept',
			probs: 'topPProbs',
			name: 'Top-p',
			setting: `p = ${drill.p}`,
			decision: drill.topP
		}
	]);

	const probsHref = $derived(
		toolLink('decoding', {
			dist: distributionText(drill),
			kind: 'probabilities',
			method: 'top-p',
			k: drill.k,
			p: drill.p
		})
	);
	const scoresHref = $derived(
		toolLink('decoding', {
			dist: scoresText(temp),
			kind: 'scores',
			method: 'sampling',
			temperature: temp.T
		})
	);

	const lines = $derived(grade ? decodingFeedback(drill, grade) : null);
	const tone = $derived(
		!lines
			? 'info'
			: lines.every((l) => l.status === 'right')
				? 'success'
				: lines.some((l) => l.status === 'wrong')
					? 'error'
					: 'info'
	);

	function answer(): DecodingAnswer {
		return {
			...fields,
			greedy: greedy === '' ? null : Number(greedy),
			shape: shape === '' ? null : shape
		};
	}

	function changed() {
		grade = null;
	}

	function next() {
		seed++;
		greedy = '';
		shape = '';
		fields = blankFields(seed);
		grade = null;
		revealed = false;
	}

	function wrongField(id: 'topK' | 'topP' | 'temp', i: number): boolean {
		if (!grade) return false;
		const g = id === 'topK' ? grade.topKProbs : id === 'topP' ? grade.topPProbs : grade.tempProbs;
		return g.wrong.includes(i);
	}

	const p2 = (x: number) => fixed(x, 2);
	const p3 = (x: number) => fixed(x, 3);
</script>

<div class="drill">
	<div class="controls">
		<Button size="sm" onclick={next}>
			{#snippet icon()}<Icon name="dice" size={15} />{/snippet}
			New problem
		</Button>
	</div>

	<p class="prompt">
		Next-token probabilities after “{drill.context} ___”. Which token does greedy decoding pick? Which
		tokens do top-k with k = {drill.k} and top-p with p = {drill.p} keep, and what are their probabilities
		after renormalizing?
	</p>
	<p class="rules">
		Top-k keeps the k likeliest tokens; top-p keeps the smallest set, likeliest first, whose
		probabilities add up to at least p. The kept probabilities are divided by their sum. Mark the
		kept tokens, then write their probabilities: decimals, fractions such as 8/13, or percentages;
		within 0.005 counts.
	</p>

	<div class="bars">
		<ProbBars {items} label="Next-token probabilities after “{drill.context}”" />
	</div>

	<form
		class="answers"
		onsubmit={(e) => {
			e.preventDefault();
			grade = gradeDecoding(drill, answer());
		}}
	>
		<div class="greedy">
			<Select
				label="Greedy pick"
				options={greedyOptions}
				bind:value={greedy}
				size="sm"
				inline
				onchange={changed}
			/>
		</div>

		<div class="cuts">
			{#each cuts as cut (cut.id)}
				<fieldset class="cut">
					<legend>{cut.name}, {cut.setting}</legend>
					<div class="cut-head" aria-hidden="true">
						<span>Kept</span><span>Renormalized</span>
					</div>
					{#each drill.tokens as token, i (token)}
						<div class="cut-row">
							<label class="keep">
								<input
									type="checkbox"
									bind:checked={fields[cut.kept][i]}
									onchange={changed}
									aria-label="{cut.name}: keeps {token}"
								/>
								<span class="tok">{token}</span>
								<span class="given">{p2(drill.probs[i])}</span>
							</label>
							<div class="num">
								<TextField
									label="{cut.name}: renormalized probability of {token}"
									hideLabel
									size="sm"
									mono
									inputmode="decimal"
									maxlength={MAX_ANSWER_LENGTH}
									bind:value={fields[cut.probs][i]}
									disabled={!fields[cut.kept][i]}
									aria-invalid={wrongField(cut.id, i) ? 'true' : undefined}
									oninput={changed}
								/>
							</div>
						</div>
					{/each}
				</fieldset>
			{/each}
		</div>

		<fieldset class="temp">
			<legend>Temperature, T = {temp.T}</legend>
			<p class="prompt">
				Another model’s scores for the next token after “{temp.context} ___”. Divide the scores by T =
				{temp.T} before the softmax,
				<span class="formula"
					>p<sub>i</sub> = e<sup>z<sub>i</sub>/T</sup> / Σ<sub>j</sub> e<sup>z<sub>j</sub>/T</sup
					></span
				>: what is each probability? Compared with T = 1, is the distribution sharper or flatter?
			</p>
			<div class="temp-grid">
				<span class="th" aria-hidden="true">Token</span>
				<span class="th num-head" aria-hidden="true">Score z</span>
				<span class="th" aria-hidden="true">p at T = {temp.T}</span>
				{#each temp.tokens as token, i (token)}
					<span class="tok">{token}</span>
					<span class="score">{trim(temp.scores[i])}</span>
					<div class="num">
						<TextField
							label="Probability of {token} at T = {temp.T} (score {trim(temp.scores[i])})"
							hideLabel
							size="sm"
							mono
							inputmode="decimal"
							maxlength={MAX_ANSWER_LENGTH}
							bind:value={fields.tempProbs[i]}
							aria-invalid={wrongField('temp', i) ? 'true' : undefined}
							oninput={changed}
						/>
					</div>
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
				{#each lines as line, i (i)}<span class="line">{line.text}</span>{/each}
			</Callout>
		{/if}
	</div>

	{#if revealed}
		{@const ranked = drill.topK.order}
		<div class="reveal">
			<p>
				<strong>Greedy</strong> picks <span class="tok">{drill.tokens[drill.greedy]}</span>, the
				token with the largest probability ({p2(drill.probs[drill.greedy])}).
				<CitationTag cite={{ deck: 'llm', slide: 33 }} />
			</p>
			<p>
				Ranked by probability:
				<span class="mono"
					>{ranked.map((i) => `${drill.tokens[i]} ${p2(drill.probs[i])}`).join(', ')}</span
				>.
			</p>
			{#each cuts as cut (cut.id)}
				{@const s = cutSolution(drill.tokens, cut.decision)}
				{@const names = s.kept.map((x) => x.token)}
				<p>
					<strong>{cut.name}, {cut.setting}:</strong>
					{#if cut.id === 'topK'}
						keep the {drill.k === 1 ? 'likeliest token' : `${drill.k} likeliest`}, {listWords(
							names
						)}.
					{:else}
						running sums in rank order are {s.running.map((r) => p2(r.sum)).join(', ')}; the sum
						first reaches at least {drill.p} at {names[names.length - 1]}, so keep {listWords(
							names
						)}.
					{/if}
					{#if s.kept.length > 1}
						They add up to <span class="mono"
							>{s.kept.map((x) => p2(x.p)).join(' + ')} = {p2(s.mass)}</span
						>; renormalized:
					{:else}
						Renormalized:
					{/if}
					<span class="mono"
						>{s.kept
							.map((x) => `${x.token} ${p2(x.p)} / ${p2(s.mass)} = ${p3(x.final)}`)
							.join(', ')}</span
					>.
					{#if cut.id === 'topK' && drill.k === 1}
						Top-k with k = 1 is greedy decoding.
						<CitationTag cite={{ deck: 'llm', slide: 35 }} />
					{/if}
				</p>
				<DecisionTable
					rows={decisionRows(drill.tokens, cut.decision)}
					temperature={1}
					caption="{cut.name} with {cut.setting}: kept tokens and renormalized probabilities"
				/>
			{/each}

			<p>
				<strong>Temperature, T = {temp.T}:</strong> divide each score by T, take e to that power,
				and divide by the total.
				<CitationTag cite={{ deck: 'llm', slide: 34 }} />
				<CitationTag cite={{ deck: 'llm', slide: 65 }} />
			</p>
			<!-- svelte-ignore a11y_no_noninteractive_tabindex -->
			<div class="table-wrap" role="region" aria-label="Softmax at T = {temp.T}" tabindex="0">
				<table>
					<caption class="visually-hidden">Softmax of the scores at T = {temp.T}</caption>
					<thead>
						<tr>
							<th scope="col">Token (score)</th>
							<th scope="col" class="n">z / T</th>
							<th scope="col" class="n">e<sup>z/T</sup></th>
							<th scope="col" class="n">p at T = {temp.T}</th>
							<th scope="col" class="n">p at T = 1</th>
						</tr>
					</thead>
					<tbody>
						{#each temp.tokens as token, i (token)}
							<tr>
								<th scope="row"><span class="tok">{token}</span> ({trim(temp.scores[i])})</th>
								<td class="n">{trim(temp.detail.scaled[i], 2)}</td>
								<td class="n">{fixed(temp.detail.exps[i], 2)}</td>
								<td class="n strong">{p3(temp.detail.probs[i])}</td>
								<td class="n muted">{p3(temp.plain[i])}</td>
							</tr>
						{/each}
					</tbody>
					<tfoot>
						<tr>
							<th scope="row">Total</th>
							<td></td>
							<td class="n">{fixed(temp.detail.total, 2)}</td>
							<td class="n">1.000</td>
							<td class="n muted">1.000</td>
						</tr>
					</tfoot>
				</table>
			</div>
			<p>
				For example, <span class="mono"
					>{temp.tokens[0]}: e<sup>{trim(temp.detail.scaled[0], 2)}</sup> / {fixed(
						temp.detail.total,
						2
					)} = {fixed(temp.detail.exps[0], 2)} / {fixed(temp.detail.total, 2)} = {p3(
						temp.detail.probs[0]
					)}</span
				>. {temp.shape === 'sharper'
					? `T = ${temp.T} < 1 spreads the scores apart, so the distribution is sharper: the top token rises from ${p3(temp.plain[0])} at T = 1 to ${p3(temp.detail.probs[0])}.`
					: `T = ${temp.T} > 1 squeezes the scores together, so the distribution is flatter: the top token falls from ${p3(temp.plain[0])} at T = 1 to ${p3(temp.detail.probs[0])}.`}
			</p>
			<div class="links">
				{#if probsHref}
					<!-- eslint-disable-next-line svelte/no-navigation-without-resolve -- toolLink resolves the path -->
					<a class="tool-link" href={probsHref}>
						Open the probabilities in the decoding <span class="last"
							>tool <Icon name="arrow-right" size={15} /></span
						>
					</a>
				{/if}
				{#if scoresHref}
					<!-- eslint-disable-next-line svelte/no-navigation-without-resolve -- toolLink resolves the path -->
					<a class="tool-link" href={scoresHref}>
						Open the scores in the decoding <span class="last"
							>tool <Icon name="arrow-right" size={15} /></span
						>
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
	.bars {
		max-width: 28rem;
	}
	.answers {
		display: flex;
		flex-direction: column;
		gap: var(--space-3);
		min-width: 0;
	}
	.greedy {
		align-self: flex-start;
	}
	.cuts {
		display: flex;
		flex-wrap: wrap;
		gap: var(--space-3);
	}
	fieldset {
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
	.cut {
		flex: 1 1 15rem;
		display: grid;
		gap: 4px;
	}
	.cut-head,
	.cut-row {
		display: grid;
		grid-template-columns: minmax(0, 1fr) 5.5rem;
		align-items: center;
		gap: var(--space-2);
	}
	.cut-head {
		color: var(--text-3);
		font-size: var(--text-xs);
		font-weight: 600;
	}
	.keep {
		display: flex;
		align-items: center;
		gap: var(--space-2);
		min-width: 0;
		cursor: pointer;
	}
	.keep input {
		width: 16px;
		height: 16px;
		margin: 0;
		accent-color: var(--accent);
		flex: none;
	}
	.tok {
		overflow: hidden;
		font-family: var(--font-mono);
		font-variant-ligatures: none;
		text-overflow: ellipsis;
		white-space: nowrap;
	}
	.given {
		margin-left: auto;
		color: var(--text-3);
		font-size: var(--text-sm);
		font-variant-numeric: tabular-nums;
	}
	.temp {
		display: flex;
		flex-direction: column;
		align-items: flex-start;
		gap: var(--space-2);
	}
	.formula {
		white-space: nowrap;
	}
	.temp-grid {
		display: grid;
		grid-template-columns: auto auto 6rem;
		align-items: center;
		gap: 4px var(--space-3);
	}
	.th {
		color: var(--text-3);
		font-size: var(--text-xs);
		font-weight: 600;
	}
	.num-head,
	.score {
		text-align: right;
		font-variant-numeric: tabular-nums;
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
	.mono {
		font-family: var(--font-mono);
		font-size: var(--text-sm);
		font-variant-ligatures: none;
		overflow-wrap: anywhere;
	}
	.table-wrap {
		position: relative;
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
	tbody th,
	tfoot th {
		font-weight: 500;
	}
	.n {
		text-align: right;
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
		align-self: flex-start;
		font-weight: 500;
	}
	.tool-link .last {
		white-space: nowrap;
	}
	.tool-link :global(svg) {
		vertical-align: -2px;
	}
</style>
