<script lang="ts">
	import { tick } from 'svelte';
	import {
		Button,
		Callout,
		CitationTag,
		Disclosure,
		Icon,
		Kbd,
		NumberField,
		Panel,
		PresetMenu,
		SegmentedControl,
		Select,
		StepControls,
		Stepper,
		TextField,
		ToolPage,
		stepperKeys,
		type Preset
	} from '$lib/components/ui';
	import {
		GPT2_VOCABULARY,
		GPT2_WIDTH,
		MAX_BPE_CHARS,
		MAX_MERGES,
		MAX_TOKENIZE_CHARS,
		POSITION_SENTENCES,
		SLIDE_12_EMBEDDINGS,
		SPACE_MARK,
		count as countText,
		embeddingWeights,
		estimateTokens,
		fixed,
		learnBpe,
		modelInputs,
		nearest,
		pairLabel,
		sameVectors,
		tokenizeBpe,
		vector,
		type Naming,
		type TieRule
	} from '$lib/theory/llm';
	import { tool } from '$lib/tools/catalog/tokenizer';
	import { toolLink } from '$lib/tools/links';
	import EmbeddingPlot from '$lib/tools/tokenizer/EmbeddingPlot.svelte';
	import SymbolTiles from '$lib/tools/tokenizer/SymbolTiles.svelte';
	import {
		PIECES_TABLE,
		QUESTIONS,
		RULES_OF_THUMB,
		SLIDE_9_SPLIT
	} from '$lib/tools/tokenizer/content';
	import { TIE_TEXT, describeResult, describeStep, traceText } from '$lib/tools/tokenizer/describe';
	import {
		TOKENIZER_PRESETS,
		completeTokenizerLink,
		isSavedTokenizerLink,
		matchPreset
	} from '$lib/tools/tokenizer/presets';
	import {
		MAX_COUNT_CHARS,
		SLIDE_9_TEXT,
		defaultTokenizerState,
		type SavedTokenizerState,
		type TokenizerScenario
	} from '$lib/tools/tokenizer/state';
	import {
		countRows,
		mergeRows,
		pieceCounts,
		tilesAt,
		vocabularyAt
	} from '$lib/tools/tokenizer/view';
	import { syncToHash } from '$lib/url-state';

	const initial = defaultTokenizerState();

	// ------------------------------------------------------------------
	// Editable state (mirrored in the URL hash)
	// ------------------------------------------------------------------

	let text = $state(initial.text);
	let merges = $state(initial.merges);
	let tie = $state<TieRule>(initial.tie);
	let naming = $state<Naming>(initial.naming);
	let input = $state(initial.input);
	let countSample = $state(initial.count);
	let word = $state(initial.word);

	// ------------------------------------------------------------------
	// The trace (recomputed when the text or a setting changes, not per step)
	// ------------------------------------------------------------------

	const result = $derived(learnBpe(text, { merges, tie, naming }));
	const stepper = new Stepper(() => result.steps.length + 1, { speed: 1 });
	const step = $derived(stepper.index);
	const atEnd = $derived(stepper.total > 0 && stepper.atEnd);

	syncToHash<SavedTokenizerState>(
		() => ({ text, merges, tie, naming, input, count: countSample, word, step }),
		{
			validate: isSavedTokenizerLink,
			onLoad(saved) {
				const s = completeTokenizerLink(saved);
				load(s, s.step);
				countSample = s.count;
				word = s.word;
			}
		}
	);

	const scenario = $derived<TokenizerScenario>({ text, merges, tie, naming, input });
	const presetId = $derived(matchPreset(scenario)?.id ?? null);
	const preset = $derived(TOKENIZER_PRESETS.find((p) => p.id === presetId) ?? null);

	function load(s: TokenizerScenario, at = 0) {
		stepper.pause();
		text = s.text;
		merges = s.merges;
		tie = s.tie;
		naming = s.naming;
		input = s.input;
		stepper.set(at);
	}

	function loadPreset(p: Preset<TokenizerScenario>) {
		load(p.value, 0);
	}

	async function openPreset(id: string) {
		const p = TOKENIZER_PRESETS.find((x) => x.id === id);
		if (!p) return;
		loadPreset(p);
		await tick();
		const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
		runArea?.scrollIntoView({ block: 'start', behavior: reduce ? 'auto' : 'smooth' });
	}

	/** Applies a change; a trace shown at its last step stays at its last step. */
	function change(apply: () => void) {
		const end = stepper.total > 1 && stepper.atEnd;
		apply();
		if (end) stepper.last();
	}

	// ------------------------------------------------------------------
	// Views at the current step
	// ------------------------------------------------------------------

	const tiles = $derived(tilesAt(result, step));
	const counts = $derived(countRows(result, step));
	const table = $derived(mergeRows(result, step));
	const vocabulary = $derived(vocabularyAt(result, step));
	const current = $derived(step > 0 ? result.steps[step - 1] : null);
	const tokenized = $derived(tokenizeBpe(input, result, step));
	const tokenWords = $derived(
		tokenized.words.map((w) =>
			w.map((t) => ({
				id: t.id,
				name: t.name,
				text: t.text,
				merged: t.id !== null && result.vocabulary[t.id].parts !== null,
				unknown: t.id === null
			}))
		)
	);
	const tieRows = $derived(counts.filter((r) => r.tied));

	const tieOptions = (Object.keys(TIE_TEXT) as TieRule[]).map((value) => ({
		value,
		label: TIE_TEXT[value].label
	}));
	const namingOptions: { value: Naming; label: string; title: string }[] = [
		{
			value: 'letters',
			label: 'Z, Y, X, …',
			title: 'Name new tokens with letters, as slide 10 does'
		},
		{ value: 'joined', label: 'Merged text', title: 'Write new tokens as the text they stand for' }
	];

	// ------------------------------------------------------------------
	// Subwords, embeddings, position
	// ------------------------------------------------------------------

	const slide9 = pieceCounts(SLIDE_9_TEXT);
	const estimate = $derived(estimateTokens(countSample));
	const tableWeights = embeddingWeights(GPT2_VOCABULARY, GPT2_WIDTH);
	const neighbours = $derived(nearest(word));
	const sentences = POSITION_SENTENCES.map((s) => ({ text: s, rows: modelInputs(s.split(' ')) }));
	const sameBag = sameVectors(
		sentences[0].rows.map((r) => r.embedding),
		sentences[1].rows.map((r) => r.embedding)
	);
	const sameInputs = sameVectors(
		sentences[0].rows.map((r) => r.input),
		sentences[1].rows.map((r) => r.input)
	);
	const attentionLink = toolLink('attention', { preset: 'slide-18' });
	const decodingLink = toolLink('decoding', { preset: 'slide-5' });

	let runArea = $state<HTMLElement>();
</script>

<ToolPage {tool}>
	{#snippet actions()}
		<PresetMenu presets={TOKENIZER_PRESETS} selected={presetId} onselect={loadPreset} align="end" />
	{/snippet}

	<div class="tool" tabindex="-1" {@attach stepperKeys(stepper)}>
		<Panel title="Byte-pair encoding" subtitle="learn merges from a text">
			<div class="setup">
				<div class="setup-text">
					<TextField
						label="Training text"
						description="Text without spaces is one word; with spaces, each word after a space starts with · and pairs are never counted across words."
						value={text}
						maxlength={MAX_BPE_CHARS}
						mono
						oninput={(e) => change(() => (text = e.currentTarget.value))}
					/>
					{#each result.diagnostics as d, i (i)}
						<p class="hint">{d.message}</p>
					{/each}
					{#if preset}
						<div class="preset-note">
							<p><strong>{preset.label}.</strong> {preset.description}</p>
							{#if preset.cite}<CitationTag cite={preset.cite} />{/if}
						</div>
					{/if}
				</div>
				<div class="setup-controls">
					<NumberField
						label="Merges"
						value={merges}
						min={0}
						max={MAX_MERGES}
						size="sm"
						onchange={(v) => change(() => (merges = v))}
					/>
					<Select
						label="Ties go to"
						size="sm"
						options={tieOptions}
						value={tie}
						onchange={(v) => change(() => (tie = v))}
					/>
					<SegmentedControl
						label="New tokens are written as"
						showLabel
						size="sm"
						options={namingOptions}
						value={naming}
						onchange={(v) => change(() => (naming = v))}
					/>
				</div>
			</div>
			<ol class="rules">
				<li>Start with single characters.</li>
				<li>Find the most frequent adjacent pair and merge it into a new token.</li>
				<li>Repeat until the vocabulary is the size you want.</li>
			</ol>
			<p class="hint">
				Pairs are counted with overlaps (aaa holds two aa); a merge replaces the pair left to right
				(aaab → Zab). Learning stops early when no pair occurs more than once. Ties: {TIE_TEXT[tie]
					.rule}. <CitationTag cite={{ deck: 'llm', slide: 10 }} />
			</p>
		</Panel>

		<section class="run" aria-label="Merge steps" bind:this={runArea}>
			<div class="step-bar">
				<StepControls {stepper} ariaLabel="Merge steps" speeds={[0.5, 1, 2, 4]}>
					{#snippet label(i)}{describeStep(result, i)}{/snippet}
				</StepControls>
			</div>

			<div class="views">
				<div class="main">
					<Panel
						title={current ? `Merge ${current.step}` : 'Single characters'}
						subtitle={current
							? `${pairLabel(result, current.best)} → ${current.token.name}`
							: `${tiles.flat().length} tokens`}
					>
						<SymbolTiles
							words={tiles}
							{naming}
							label="The training text as tokens: {traceText(
								result,
								result.steps[step - 1]?.after ?? result.initial
							)}"
						/>
						{#if current && current.replaced > 0}
							<p class="hint replaced">
								{current.replaced} occurrence{current.replaced === 1 ? '' : 's'} replaced;
								{tiles.flat().length} tokens now.
							</p>
						{/if}
						<!-- svelte-ignore a11y_no_noninteractive_tabindex -->
						<div class="merge-table" role="region" aria-label="Merges so far" tabindex="0">
							<table>
								<thead>
									<tr
										><th scope="col">Step</th><th scope="col">Merge</th><th scope="col">Text</th
										></tr
									>
								</thead>
								<tbody>
									{#each table as row (row.step)}
										<tr class={{ on: row.step === step }}>
											<td>{row.step}</td>
											<td class="mono">{row.merge}</td>
											<td class="mono">{row.text}</td>
										</tr>
									{/each}
								</tbody>
							</table>
						</div>
						{#if atEnd}
							<p class="result" role="status">{describeResult(result)}</p>
						{/if}
					</Panel>
				</div>
				<div class="side">
					<Panel
						title="Pair counts"
						subtitle={current ? `before merge ${current.step}` : 'of single characters'}
					>
						{#if counts.length === 0}
							<p class="hint">No adjacent pairs.</p>
						{:else}
							<!-- svelte-ignore a11y_no_noninteractive_tabindex -->
							<div
								class="counts"
								role="region"
								aria-label="Adjacent pairs and their counts"
								tabindex="0"
							>
								<table>
									<thead>
										<tr
											><th scope="col">Pair</th><th scope="col" class="num">Count</th><th
												scope="col"><span class="visually-hidden">Note</span></th
											></tr
										>
									</thead>
									<tbody>
										{#each counts as row (row.label)}
											<tr class={{ chosen: row.chosen, tied: row.tied && !row.chosen }}>
												<td class="mono">{row.label}</td>
												<td class="num">{row.count}</td>
												<td class="note"
													>{row.chosen
														? 'merged'
														: row.tied
															? current
																? 'tie'
																: 'most frequent'
															: ''}</td
												>
											</tr>
										{/each}
									</tbody>
								</table>
							</div>
						{/if}
						{#if tieRows.length > 1}
							<p class="tie-note">
								{tieRows.length} pairs share the highest count ({tieRows[0].count}): {TIE_TEXT[tie]
									.rule}.
							</p>
						{/if}
					</Panel>
				</div>
			</div>

			<p class="keys">
				With focus in the tool: <Kbd>←</Kbd>
				<Kbd>→</Kbd> previous and next step, <Kbd>Home</Kbd>
				<Kbd>End</Kbd> first and last step, <Kbd>Space</Kbd> play or pause.
			</p>
		</section>

		<Panel title="Tokenize new text" subtitle="with the merges learned so far">
			<div class="tokenize">
				<TextField
					label="Text to tokenize"
					value={input}
					maxlength={MAX_TOKENIZE_CHARS}
					mono
					oninput={(e) => (input = e.currentTarget.value)}
				/>
				<p class="hint">
					Single characters first, then the {step} merge{step === 1 ? '' : 's'} of the current step, in
					the order learned. The number under each token is its id: single characters in code-point order,
					then merged tokens in the order learned.
				</p>
				{#if tokenized.tokens.length}
					<SymbolTiles
						words={tokenWords}
						{naming}
						ids
						label="The text as {tokenized.tokens.length} tokens: {tokenized.tokens
							.map((t) => `${t.text} (id ${t.id ?? 'none'})`)
							.join(', ')}"
					/>
					<p class="count-line">
						{[...input].length} characters → {tokenized.tokens.length} tokens
					</p>
				{/if}
				{#each tokenized.diagnostics as d, i (i)}
					<Callout tone="warn">{d.message} GPT-2 works on bytes, so it can encode any text.</Callout
					>
				{/each}
				<Disclosure
					summary="Vocabulary ({vocabulary.length} tokens)"
					openSummary="Hide vocabulary"
					variant="boxed"
				>
					<!-- svelte-ignore a11y_no_noninteractive_tabindex -->
					<div class="vocab" role="region" aria-label="Vocabulary" tabindex="0">
						<table>
							<thead>
								<tr>
									<th scope="col" class="num">Id</th>
									<th scope="col">Token</th>
									<th scope="col">Text</th>
									<th scope="col">Made by</th>
								</tr>
							</thead>
							<tbody>
								{#each vocabulary as v (v.id)}
									<tr>
										<td class="num">{v.id}</td>
										<td class="mono">{v.name}</td>
										<td class="mono">{v.text}</td>
										<td
											>{v.parts
												? `merge ${v.step}: ${result.vocabulary[v.parts[0]].name} + ${result.vocabulary[v.parts[1]].name}`
												: v.text === SPACE_MARK
													? 'a space'
													: 'single character'}</td
										>
									</tr>
								{/each}
							</tbody>
						</table>
					</div>
				</Disclosure>
			</div>
		</Panel>

		<Panel title="Why subword tokens" subtitle="letters, words, subwords">
			<div class="two">
				<div class="col">
					<p>
						The model reads <strong>tokens</strong>: a common chunk of text, a word, part of a word,
						or punctuation. An illustrative split (“·” marks a leading space):
					</p>
					<ul class="split" aria-label="Illustrative split into {SLIDE_9_SPLIT.length} tokens">
						{#each SLIDE_9_SPLIT as piece, i (i)}<li class="piece">{piece}</li>{/each}
					</ul>
					<p class="hint">
						“{SLIDE_9_TEXT}”: {slide9.letters} characters (letters and spaces), {slide9.words} whole words,
						{SLIDE_9_SPLIT.length} subword tokens.
					</p>
					<!-- svelte-ignore a11y_no_noninteractive_tabindex -->
					<div
						class="pieces-table"
						role="region"
						aria-label="Letters, words and subwords"
						tabindex="0"
					>
						<table>
							<thead>
								<tr>
									<th scope="col">Pieces</th>
									<th scope="col">Vocabulary</th>
									<th scope="col">Sequence length</th>
									<th scope="col">New words?</th>
								</tr>
							</thead>
							<tbody>
								{#each PIECES_TABLE as row (row.key)}
									<tr class={{ on: row.key === 'subwords' }}>
										<th scope="row">{row.pieces}</th>
										<td>{row.vocabulary}</td>
										<td>{row.length}</td>
										<td>{row.newWords}</td>
									</tr>
								{/each}
							</tbody>
						</table>
					</div>
					<p class="banner">GPT-2 vocabulary: {countText(GPT2_VOCABULARY)} tokens</p>
					<CitationTag cite={{ deck: 'llm', slide: 9 }} />
				</div>
				<div class="col">
					<h3>Tokens in practice</h3>
					<ul class="stats">
						{#each RULES_OF_THUMB as r (r.text)}
							<li><strong>{r.value}</strong> {r.text}</li>
						{/each}
					</ul>
					<TextField
						label="Text to count"
						value={countSample}
						maxlength={MAX_COUNT_CHARS}
						oninput={(e) => (countSample = e.currentTarget.value)}
					/>
					<dl class="estimate">
						<div>
							<dt>Characters</dt>
							<dd>{countText(estimate.characters)}</dd>
						</div>
						<div>
							<dt>Words</dt>
							<dd>{countText(estimate.words)}</dd>
						</div>
						<div>
							<dt>Tokens ≈ characters / 4</dt>
							<dd>{countText(estimate.byCharacters)}</dd>
						</div>
						<div>
							<dt>Tokens ≈ words × 100 / 75</dt>
							<dd>{countText(estimate.byWords)}</dd>
						</div>
					</dl>
					<p class="hint">
						Rules of thumb for English. Numbers, code, and non-English text often need more tokens;
						context limits, speed, and cost are all counted in tokens.
					</p>
					<CitationTag cite={{ deck: 'llm', slide: 11 }} />
				</div>
			</div>
		</Panel>

		<Panel title="Token ids and embeddings">
			<div class="two">
				<div class="col">
					<p>
						A token ID is just a label: it says nothing about meaning. Each token gets a
						<strong>vector</strong>, a list of numbers ({GPT2_WIDTH} for GPT-2 small); the vectors form
						a lookup table, learned by backprop like any other weights.
					</p>
					<!-- svelte-ignore a11y_no_noninteractive_tabindex -->
					<div class="emb-table" role="region" aria-label="Embedding table rows" tabindex="0">
						<table>
							<thead>
								<tr>
									<th scope="col">Token</th>
									<th scope="col">Embedding (first 5 of {GPT2_WIDTH} numbers)</th>
								</tr>
							</thead>
							<tbody>
								{#each SLIDE_12_EMBEDDINGS as row (row.token)}
									<tr>
										<td class="mono">{row.token}</td>
										<td class="mono">{row.first.map((x) => fixed(x, 2)).join('  ')} …</td>
									</tr>
								{/each}
							</tbody>
						</table>
					</div>
					<p class="hint">Numbers made up for illustration, as on the slide.</p>
					<p class="banner">
						{countText(GPT2_VOCABULARY)} tokens × {GPT2_WIDTH} numbers = {countText(tableWeights)} ≈ 38.6
						million learned weights (about a third of GPT-2 small’s 124 million)
					</p>
					<CitationTag cite={{ deck: 'llm', slide: 12 }} />
				</div>
				<div class="col">
					<h3>Similar meaning, similar vectors</h3>
					<EmbeddingPlot selected={word} onselect={(w) => (word = w)} />
					<p class="near" aria-live="polite">
						Nearest to <strong>{word}</strong>: {neighbours
							.slice(0, 3)
							.map((n) => `${n.point.word} (${fixed(n.distance, 2)})`)
							.join(', ')}.
					</p>
					<p class="hint">
						A 2-D cartoon with invented coordinates; real embeddings have hundreds of dimensions.
						Training pulls tokens used in similar contexts closer together. Distances are
						straight-line distances in the plot.
					</p>
					<CitationTag cite={{ deck: 'llm', slide: 13 }} />
				</div>
			</div>
		</Panel>

		<Panel title="Position matters too" subtitle="model input = token embedding + position vector">
			<p>
				“dog bites man” and “man bites dog” use the same words. Attention has no built-in sense of
				order, so a <strong>position vector</strong> is added to each token. GPT-2 learns one vector per
				position (1,024); newer models use rotary embeddings (RoPE).
			</p>
			<div class="positions">
				{#each sentences as s (s.text)}
					<!-- svelte-ignore a11y_no_noninteractive_tabindex -->
					<div class="pos-table" role="region" aria-label="Model inputs for {s.text}" tabindex="0">
						<table>
							<caption>“{s.text}”</caption>
							<thead>
								<tr>
									<th scope="col">Token</th>
									<th scope="col">Pos</th>
									<th scope="col">Embedding</th>
									<th scope="col">+ Position</th>
									<th scope="col">= Input</th>
								</tr>
							</thead>
							<tbody>
								{#each s.rows as r (r.position)}
									<tr>
										<td class="mono">{r.token}</td>
										<td>{r.position}</td>
										<td class="mono">{vector(r.embedding)}</td>
										<td class="mono">{vector(r.positionVector)}</td>
										<td class="mono"><strong>{vector(r.input)}</strong></td>
									</tr>
								{/each}
							</tbody>
						</table>
					</div>
				{/each}
			</div>
			<p class="hint">
				Invented 2-D vectors. Without position vectors the two sentences give {sameBag
					? 'the same set of vectors'
					: 'different vectors'}; with them the inputs {sameInputs
					? 'are still the same'
					: 'differ'}: dog at position 1 is {vector(sentences[0].rows[0].input)}, dog at position 3
				is {vector(sentences[1].rows[2].input)}.
				{#if attentionLink}
					<!-- eslint-disable-next-line svelte/no-navigation-without-resolve -- toolLink resolves the path -->
					<a href={attentionLink}>Attention</a> then mixes these inputs.
				{/if}
				{#if decodingLink}
					<!-- eslint-disable-next-line svelte/no-navigation-without-resolve -- toolLink resolves the path -->
					<a href={decodingLink}>Next-token prediction</a> runs on top.
				{/if}
			</p>
			<CitationTag cite={{ deck: 'llm', slide: 14 }} />
		</Panel>

		<Panel title="Questions">
			<div class="questions">
				{#each QUESTIONS as q (q.id)}
					<div class="question">
						<p class="q">{q.question}</p>
						<CitationTag cite={q.cite} />
						<Disclosure openSummary="Hide answer">
							<p>{q.answer}</p>
							{#if q.preset}
								{@const x = q.preset}
								<Button size="sm" onclick={() => openPreset(x.id)}>
									{#snippet icon()}<Icon name="play" />{/snippet}
									Load “{x.label}”
								</Button>
							{/if}
						</Disclosure>
					</div>
				{/each}
			</div>
		</Panel>
	</div>
</ToolPage>

<style>
	.tool {
		display: flex;
		flex-direction: column;
		gap: var(--space-5);
		min-width: 0;
	}
	.tool:focus {
		outline: none;
	}
	.setup {
		display: grid;
		grid-template-columns: minmax(0, 1fr);
		gap: var(--space-4) var(--space-5);
		align-items: start;
	}
	@media (min-width: 900px) {
		.setup {
			grid-template-columns: minmax(0, 3fr) minmax(0, 2fr);
		}
	}
	.setup-text,
	.setup-controls,
	.tokenize,
	.col {
		display: flex;
		flex-direction: column;
		align-items: flex-start;
		gap: var(--space-3);
		min-width: 0;
	}
	.setup-text > :global(*),
	.tokenize > :global(*) {
		align-self: stretch;
	}
	.rules {
		margin: var(--space-3) 0 var(--space-2);
		padding-left: 1.4rem;
		font-size: var(--text-sm);
		line-height: 1.55;
	}
	.hint {
		margin: 0;
		color: var(--text-2);
		font-size: var(--text-sm);
		line-height: 1.5;
	}
	.preset-note {
		display: flex;
		flex-direction: column;
		align-items: flex-start;
		gap: var(--space-1);
		padding: var(--space-2) var(--space-3);
		border-left: 3px solid var(--accent);
		border-radius: 0 var(--radius-sm) var(--radius-sm) 0;
		background: var(--accent-soft);
		font-size: var(--text-sm);
		line-height: 1.5;
	}
	.preset-note p {
		margin: 0;
	}
	table {
		width: 100%;
		font-size: var(--text-sm);
		font-variant-numeric: tabular-nums;
	}
	caption {
		padding-bottom: var(--space-1);
		font-weight: 600;
		text-align: left;
	}
	th,
	td {
		padding: 4px 8px;
		border-bottom: 1px solid var(--border);
		text-align: left;
		vertical-align: top;
	}
	thead th {
		color: var(--text-3);
		font-size: var(--text-xs);
		font-weight: 600;
	}
	.num {
		text-align: right;
	}
	.mono {
		font-family: var(--font-mono);
		font-variant-ligatures: none;
		white-space: pre;
	}
	tr.on td,
	tr.on th {
		background: var(--accent-soft);
	}
	.run {
		display: flex;
		flex-direction: column;
		gap: var(--space-4);
		min-width: 0;
	}
	.step-bar {
		padding: var(--space-3);
		border: 1px solid var(--border);
		border-radius: var(--radius-lg);
		background: var(--surface);
		box-shadow: var(--shadow-sm);
	}
	@media (min-width: 720px) {
		.step-bar {
			position: sticky;
			top: calc(56px + var(--space-2));
			z-index: 20;
			box-shadow: var(--shadow);
		}
	}
	.views {
		display: grid;
		grid-template-columns: minmax(0, 1fr);
		gap: var(--space-4);
		align-items: start;
	}
	@media (min-width: 1000px) {
		.views {
			grid-template-columns: minmax(0, 7fr) minmax(0, 4fr);
		}
	}
	.main,
	.side {
		display: flex;
		flex-direction: column;
		gap: var(--space-4);
		min-width: 0;
	}
	.replaced {
		margin-top: var(--space-2);
	}
	.merge-table,
	.counts,
	.vocab,
	.pieces-table,
	.emb-table,
	.pos-table {
		max-width: 100%;
		overflow-x: auto;
	}
	.merge-table {
		margin-top: var(--space-4);
	}
	.counts {
		max-height: 22rem;
		overflow-y: auto;
	}
	tr.chosen td {
		background: var(--active-soft);
		font-weight: 700;
	}
	tr.tied td {
		background: var(--surface-2);
	}
	.note {
		color: var(--text-3);
		font-size: var(--text-xs);
	}
	.tie-note {
		margin: var(--space-3) 0 0;
		padding: var(--space-2) var(--space-3);
		border-left: 3px solid var(--active);
		border-radius: 0 var(--radius-sm) var(--radius-sm) 0;
		background: var(--active-soft);
		font-size: var(--text-sm);
		line-height: 1.5;
	}
	.result {
		margin: var(--space-3) 0 0;
		padding: var(--space-2) var(--space-3);
		border-left: 3px solid var(--accept);
		border-radius: 0 var(--radius-sm) var(--radius-sm) 0;
		background: var(--accept-soft);
		font-size: var(--text-sm);
	}
	.keys {
		margin: 0;
		color: var(--text-3);
		font-size: var(--text-sm);
		line-height: 1.8;
	}
	@media (hover: none) {
		.keys {
			display: none;
		}
	}
	.count-line {
		margin: 0;
		font-weight: 600;
	}
	.two {
		display: grid;
		grid-template-columns: minmax(0, 1fr);
		gap: var(--space-5);
		align-items: start;
	}
	@media (min-width: 900px) {
		.two {
			grid-template-columns: minmax(0, 1fr) minmax(0, 1fr);
		}
	}
	.col > p {
		margin: 0;
		line-height: 1.55;
	}
	.col h3 {
		margin: 0;
		font-size: var(--text-lg);
	}
	.col > :global(.embedding),
	.col > .pieces-table,
	.col > .emb-table {
		align-self: stretch;
	}
	.split {
		display: flex;
		flex-wrap: wrap;
		gap: 4px;
		margin: 0;
		padding: 0;
		list-style: none;
	}
	.piece {
		padding: 2px 8px;
		border: 1px solid var(--border-strong);
		border-radius: var(--radius-sm);
		background: var(--surface-2);
		font-family: var(--font-mono);
		font-variant-ligatures: none;
	}
	.banner {
		margin: 0;
		padding: var(--space-2) var(--space-3);
		border-left: 3px solid var(--tok-2);
		border-radius: 0 var(--radius-sm) var(--radius-sm) 0;
		background: var(--tok-2-soft);
		font-size: var(--text-sm);
		line-height: 1.5;
	}
	.stats {
		margin: 0;
		padding-left: 1.2rem;
		font-size: var(--text-sm);
		line-height: 1.6;
	}
	.estimate {
		display: grid;
		grid-template-columns: repeat(auto-fill, minmax(9rem, 1fr));
		gap: var(--space-2) var(--space-3);
		width: 100%;
		margin: 0;
	}
	.estimate dt {
		color: var(--text-3);
		font-size: var(--text-xs);
		font-weight: 600;
	}
	.estimate dd {
		margin: 0;
		font-size: var(--text-lg);
		font-weight: 600;
		font-variant-numeric: tabular-nums;
	}
	.near {
		margin: 0;
		font-size: var(--text-sm);
	}
	.positions {
		display: grid;
		grid-template-columns: minmax(0, 1fr);
		gap: var(--space-4);
		margin: var(--space-3) 0;
	}
	@media (min-width: 900px) {
		.positions {
			grid-template-columns: minmax(0, 1fr) minmax(0, 1fr);
		}
	}
	.questions {
		display: grid;
		grid-template-columns: minmax(0, 1fr);
		gap: var(--space-4) var(--space-5);
	}
	@media (min-width: 900px) {
		.questions {
			grid-template-columns: repeat(2, minmax(0, 1fr));
		}
	}
	.question {
		display: flex;
		flex-direction: column;
		align-items: flex-start;
		gap: var(--space-1);
		min-width: 0;
	}
	.q {
		margin: 0;
		font-weight: 500;
	}
	.question :global(.disclosure) {
		align-self: stretch;
	}
	.question :global(.content) {
		display: flex;
		flex-direction: column;
		align-items: flex-start;
		gap: var(--space-2);
	}
	.question :global(.content p) {
		margin: 0;
		font-size: var(--text-sm);
	}
</style>
