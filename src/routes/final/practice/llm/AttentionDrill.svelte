<!--
@component
Attention practice: one query against the keys of 3–4 earlier words, as in
the worked example of Large Language Models slide 18. The questions are the
scores (optionally divided by √d_k), the softmax weights and the output
vector, and which tokens of another sentence the causal mask lets one token
attend to. "Show answer" fills in the slide 18 table with every number, draws
the mask, and links to the attention tool.
-->
<script lang="ts">
	import Button from '$lib/components/ui/Button.svelte';
	import Callout from '$lib/components/ui/Callout.svelte';
	import CitationTag from '$lib/components/ui/CitationTag.svelte';
	import Icon from '$lib/components/ui/Icon.svelte';
	import SegmentedControl from '$lib/components/ui/SegmentedControl.svelte';
	import TextField from '$lib/components/ui/TextField.svelte';
	import AttentionTable from '$lib/tools/attention/AttentionTable.svelte';
	import MaskGrid from '$lib/tools/attention/MaskGrid.svelte';
	import { matrixFor } from '$lib/tools/attention/view';
	import { listWords } from '$lib/tools/decoding/view';
	import { toolLink } from '$lib/tools/links';
	import { MAX_ANSWER_LENGTH } from './answers';
	import { attentionSteps, fixed, progressAt, trim, vector } from '$lib/theory/llm';
	import {
		attentionDrill,
		attentionFeedback,
		attentionText,
		blankAttentionAnswer,
		dotText,
		gradeAttention,
		roundedOutput,
		type AttentionAnswer,
		type AttentionGrade
	} from './attention-drill';

	interface Props {
		/** Start with the scores divided by √d_k (the control can change it). */
		scale?: boolean;
	}

	let { scale: initialScale = false }: Props = $props();

	interface Fields {
		scores: string[];
		weights: string[];
		output: string[];
		allowed: boolean[];
	}

	const FIRST_SEED = 1;
	const uid = $props.id();

	function blankFields(seed: number): Fields {
		const a = blankAttentionAnswer(attentionDrill(seed));
		return {
			scores: [...a.scores],
			weights: [...a.weights],
			output: [...a.output],
			allowed: [...a.allowed]
		};
	}

	let seed = $state(FIRST_SEED);
	// The prop is only the starting point; the control can change it.
	// svelte-ignore state_referenced_locally
	let scale = $state(initialScale);
	let fields = $state<Fields>(blankFields(FIRST_SEED));
	let grade = $state<AttentionGrade | null>(null);
	let revealed = $state(false);
	let maskRow = $state<number | null>(null);

	const drill = $derived(attentionDrill(seed, scale));
	const words = $derived(drill.input.words);
	const result = $derived(drill.result);
	const steps = $derived(attentionSteps(drill.input, result));
	const progress = $derived(progressAt(drill.input, result, steps, steps.length - 1));
	const mask = $derived(drill.mask);
	const matrix = $derived(matrixFor(mask.tokens, 'toy', false));
	const rounded = $derived(roundedOutput(drill.input, result));
	/** The words with the largest weight (more than one when their scores tie). */
	const top = $derived.by(() => {
		const max = Math.max(...result.weights);
		return words.filter((_, i) => max - result.weights[i] < 1e-12).map((w) => `“${w.word}”`);
	});
	const scoreLabel = $derived(scale ? 'Score ÷ √d_k' : 'Score = q·key');

	const scaleOptions = [
		{ value: false, label: 'q·key' },
		{ value: true, label: 'q·key ÷ √d_k' }
	];

	const inputHref = $derived(toolLink('attention', { input: attentionText(drill), scale }));
	const maskHref = $derived(
		toolLink('attention', { sentence: mask.tokens.join(' '), row: mask.row, view: 'mask' })
	);

	const lines = $derived(grade ? attentionFeedback(drill, grade) : null);
	const tone = $derived(
		!lines
			? 'info'
			: lines.every((l) => l.status === 'right')
				? 'success'
				: lines.some((l) => l.status === 'wrong')
					? 'error'
					: 'info'
	);

	function changed() {
		grade = null;
	}

	function reset() {
		fields = blankFields(seed);
		grade = null;
		revealed = false;
		maskRow = null;
	}

	function next() {
		seed++;
		reset();
	}

	function toggleToken(i: number) {
		fields.allowed[i] = !fields.allowed[i];
		changed();
	}

	const wrong = (part: 'scores' | 'weights' | 'output', i: number) =>
		grade ? grade[part].wrong.includes(i) : false;
	const answer = (): AttentionAnswer => fields;
	const later = $derived(mask.tokens.slice(mask.row + 1));
	const earlier = $derived(mask.tokens.slice(0, mask.row + 1));
</script>

<div class="drill">
	<div class="controls">
		<SegmentedControl
			label="Scores"
			showLabel
			options={scaleOptions}
			bind:value={scale}
			size="sm"
			onchange={reset}
		/>
		<Button size="sm" onclick={next}>
			{#snippet icon()}<Icon name="dice" size={15} />{/snippet}
			New problem
		</Button>
	</div>

	<p class="prompt">
		In “{drill.sentence}”, the query for “{drill.query}” is
		<span class="mono">q = {vector(drill.input.query)}</span> (the vectors are made up, as on slide
		18). Compare it with the keys of the earlier words below: what are the scores{scale
			? ' divided by √d_k'
			: ''}, the softmax weights, and the output (the weighted sum of the values)?
	</p>
	<p class="rules">
		Score = q·key{scale
			? `, divided by √d_k = √${result.dk} ≈ ${fixed(result.divisor, 3)} (d_k is the length of each key)`
			: ' (not divided by √d_k, as on slide 18)'}; weight = e<sup>score</sup> / Σ e<sup>score</sup>;
		output = Σ weight × value. Scores and the output within 0.01 count, weights within 0.005.
	</p>

	<!-- svelte-ignore a11y_no_noninteractive_tabindex -->
	<div class="table-wrap given" role="region" aria-label="Keys and values" tabindex="0">
		<table>
			<caption class="visually-hidden">Each word’s key and value</caption>
			<thead>
				<tr>
					<th scope="col">Word</th>
					<th scope="col">Key</th>
					<th scope="col">Value</th>
				</tr>
			</thead>
			<tbody>
				{#each words as w (w.word)}
					<tr>
						<th scope="row">{w.word}</th>
						<td class="mono">{vector(w.key)}</td>
						<td class="mono">{vector(w.value)}</td>
					</tr>
				{/each}
			</tbody>
		</table>
	</div>

	<form
		class="answers"
		onsubmit={(e) => {
			e.preventDefault();
			grade = gradeAttention(drill, answer());
		}}
	>
		<div class="grid">
			<span class="th" aria-hidden="true">Word</span>
			<span class="th" aria-hidden="true">{scoreLabel}</span>
			<span class="th" aria-hidden="true">Softmax weight</span>
			{#each words as w, i (w.word)}
				<span class="word">{w.word}</span>
				<TextField
					label="{scoreLabel} for {w.word}"
					hideLabel
					size="sm"
					mono
					inputmode="decimal"
					maxlength={MAX_ANSWER_LENGTH}
					bind:value={fields.scores[i]}
					aria-invalid={wrong('scores', i) ? 'true' : undefined}
					oninput={changed}
				/>
				<TextField
					label="Softmax weight of {w.word}"
					hideLabel
					size="sm"
					mono
					inputmode="decimal"
					maxlength={MAX_ANSWER_LENGTH}
					bind:value={fields.weights[i]}
					aria-invalid={wrong('weights', i) ? 'true' : undefined}
					oninput={changed}
				/>
			{/each}
		</div>

		<div class="output" role="group" aria-labelledby="{uid}-output">
			<span class="th" id="{uid}-output">Output</span>
			<span class="bracket" aria-hidden="true">[</span>
			{#each fields.output.map((_, j) => j) as j (j)}
				{#if j > 0}<span class="bracket" aria-hidden="true">,</span>{/if}
				<div class="out-field">
					<TextField
						label="Output, component {j + 1}"
						hideLabel
						size="sm"
						mono
						inputmode="decimal"
						maxlength={MAX_ANSWER_LENGTH}
						bind:value={fields.output[j]}
						aria-invalid={wrong('output', j) ? 'true' : undefined}
						oninput={changed}
					/>
				</div>
			{/each}
			<span class="bracket" aria-hidden="true">]</span>
		</div>

		<fieldset class="mask">
			<legend>Causal mask</legend>
			<p class="prompt">
				In a GPT, which tokens of “{mask.tokens.join(' ')}” may “{mask.tokens[mask.row]}” (token {mask.row +
					1}) attend to? Press each one it may attend to.
			</p>
			<div class="chips">
				{#each mask.tokens as t, i (i)}
					<button
						type="button"
						class={['chip', { on: fields.allowed[i], self: i === mask.row }]}
						aria-pressed={fields.allowed[i]}
						aria-label="Token {i + 1}, {t}"
						onclick={() => toggleToken(i)}
					>
						<span class="pos">{i + 1}</span>
						<span class="tok">{t}</span>
					</button>
				{/each}
			</div>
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
		<div class="reveal">
			<p>
				<strong>Scores</strong> (step 1, query · each key):
				<CitationTag cite={{ deck: 'llm', slide: [17, 18] }} />
				{#if scale}<CitationTag cite={{ deck: 'llm', slide: 64 }} />{/if}
			</p>
			<ul class="work">
				{#each words as w, i (w.word)}
					<li class="mono">
						{w.word}: {dotText(drill.input.query, w.key)} = {trim(result.dots[i])}{#if scale}
							; {trim(result.dots[i])} / {fixed(result.divisor, 3)} = {fixed(
								result.scores[i],
								2
							)}{/if}
					</li>
				{/each}
			</ul>
			<p>
				<strong>Softmax weights</strong> (step 2): e<sup>score</sup> for each word, then divide by
				the total
				<span class="mono">{fixed(result.total, 2)}</span>:
				<span class="mono"
					>{words
						.map(
							(w, i) =>
								`${w.word} ${fixed(result.exps[i], 2)} / ${fixed(result.total, 2)} = ${fixed(result.weights[i], 3)}`
						)
						.join(', ')}</span
				>.
			</p>
			<p>
				<strong>Output</strong> (steps 3–4): the weighted sum of the values. The new vector for “{drill.query}”
				draws most on {listWords(top)}{top.length > 1 ? ' (equally)' : ''}, whose {top.length > 1
					? 'keys match'
					: 'key matches'} the query best.
			</p>
			<AttentionTable input={drill.input} {result} {progress} current={undefined} />
			{#if rounded}
				<p class="note">
					Computed from the exact weights. Adding the products of the weights rounded to 3 decimals
					gives <span class="mono">{vector(rounded, 3)}</span>, which rounds to a different last
					digit; both count as right. (Slide 18 also uses the exact weights for [0.91, 0.33].)
				</p>
			{/if}

			<p>
				<strong>Causal mask:</strong> a token may attend only to itself and earlier tokens, so “{mask
					.tokens[mask.row]}” (row {mask.row + 1}) may attend to {listWords(
					earlier.map((t, i) => `${t} (${i + 1})`)
				)}. The later {later.length === 1 ? 'token' : 'tokens'}
				{listWords(later.map((t, i) => `${t} (${mask.row + i + 2})`))}
				{later.length === 1 ? 'is' : 'are'} blocked: {later.length === 1
					? 'its score is'
					: 'their scores are'}
				set to −∞ before the softmax, so {later.length === 1
					? 'its weight is'
					: 'their weights are'} 0. Row i has i allowed cells; the whole {mask.tokens.length} × {mask
					.tokens.length} mask allows {(mask.tokens.length * (mask.tokens.length + 1)) / 2} of {mask
					.tokens.length ** 2}.
				<CitationTag cite={{ deck: 'llm', slide: 20 }} />
			</p>
			<MaskGrid
				{matrix}
				view="mask"
				selected={maskRow ?? mask.row}
				onselect={(r) => (maskRow = r)}
			/>
			<div class="links">
				{#if inputHref}
					<!-- eslint-disable-next-line svelte/no-navigation-without-resolve -- toolLink resolves the path -->
					<a class="tool-link" href={inputHref}>
						Step through it in the attention <span class="last"
							>tool <Icon name="arrow-right" size={15} /></span
						>
					</a>
				{/if}
				{#if maskHref}
					<!-- eslint-disable-next-line svelte/no-navigation-without-resolve -- toolLink resolves the path -->
					<a class="tool-link" href={maskHref}>
						Open the mask in the attention <span class="last"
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
	.mono {
		font-family: var(--font-mono);
		font-variant-ligatures: none;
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
		padding: 4px 12px;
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
		font-weight: 600;
	}
	.answers {
		display: flex;
		flex-direction: column;
		gap: var(--space-3);
		min-width: 0;
	}
	.grid {
		display: grid;
		grid-template-columns: auto minmax(4rem, 6.5rem) minmax(4rem, 6.5rem);
		align-items: center;
		gap: 6px var(--space-3);
		justify-content: start;
	}
	.th {
		color: var(--text-3);
		font-size: var(--text-xs);
		font-weight: 600;
	}
	.word {
		overflow: hidden;
		font-size: var(--text-sm);
		font-weight: 600;
		text-overflow: ellipsis;
		white-space: nowrap;
	}
	.output {
		display: flex;
		flex-wrap: nowrap;
		align-items: center;
		gap: 6px;
	}
	.output .th {
		margin-right: var(--space-2);
	}
	.out-field {
		flex: 0 1 5.5rem;
		min-width: 3.5rem;
	}
	.bracket {
		font-family: var(--font-mono);
		font-size: var(--text-lg);
		color: var(--text-2);
	}
	fieldset {
		display: flex;
		flex-direction: column;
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
	.chips {
		display: flex;
		flex-wrap: wrap;
		gap: 6px;
	}
	.chip {
		display: inline-flex;
		flex-direction: column;
		align-items: center;
		min-width: 2.75rem;
		padding: 4px 8px;
		border: 1px solid var(--border-strong);
		border-radius: var(--radius);
		background: var(--surface);
		color: var(--text);
		font: inherit;
		line-height: 1.2;
		cursor: pointer;
	}
	.chip:hover {
		border-color: var(--text-3);
	}
	.chip.self {
		border-width: 2px;
		padding: 3px 7px;
	}
	.chip.on {
		border-color: var(--accept);
		background: var(--accept-soft);
	}
	.pos {
		color: var(--text-3);
		font-size: var(--text-xs);
	}
	.tok {
		font-family: var(--font-mono);
		font-size: var(--text-sm);
		font-variant-ligatures: none;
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
	.reveal .mono {
		font-size: var(--text-sm);
		overflow-wrap: anywhere;
	}
	.work {
		margin: 0;
		padding-left: var(--space-5);
	}
	.note {
		color: var(--text-2);
		font-size: var(--text-sm);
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
