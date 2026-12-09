<script lang="ts">
	import { tick } from 'svelte';
	import {
		Button,
		Callout,
		CitationTag,
		CodeEditor,
		Disclosure,
		Icon,
		Kbd,
		Panel,
		PresetMenu,
		RichText,
		SegmentedControl,
		StepControls,
		Stepper,
		TextField,
		Toggle,
		ToolPage,
		stepperKeys,
		type Preset
	} from '$lib/components/ui';
	import { hasErrors } from '$lib/theory/diagnostics';
	import {
		GPT2_SMALL,
		GPT_FAMILY,
		MAX_ATTENTION_CHARS,
		MAX_ATTENTION_WORDS,
		MAX_COMPONENT,
		MAX_DIMENSION,
		MAX_WORDS_CHARS,
		count,
		highlightAttention,
		millions,
		parameterCounts,
		parseAttention,
		progressAt,
		vector
	} from '$lib/theory/llm';
	import AttentionTable from '$lib/tools/attention/AttentionTable.svelte';
	import BlockDiagram from '$lib/tools/attention/BlockDiagram.svelte';
	import MaskGrid from '$lib/tools/attention/MaskGrid.svelte';
	import WeightBars from '$lib/tools/attention/WeightBars.svelte';
	import {
		ASSISTANT,
		ATTENTION_STEPS,
		BLOCK_PARTS,
		CONTEXT_CARDS,
		DESIGNS,
		GPT_STACK,
		PREFERENCE_FLOW,
		QUESTIONS,
		ROLES,
		SLIDE_16_WEIGHTS,
		STAGES
	} from '$lib/tools/attention/content';
	import { describeRow, describeStep } from '$lib/tools/attention/describe';
	import {
		ATTENTION_PRESETS,
		completeAttentionLink,
		isSavedAttentionLink,
		matchPreset
	} from '$lib/tools/attention/presets';
	import {
		SLIDE_18_INPUT,
		defaultAttentionState,
		type AttentionScenario,
		type BlockPart,
		type MatrixView,
		type SavedAttentionState,
		type ScoreSource
	} from '$lib/tools/attention/state';
	import { maskCounts, matrixFor, runAttention, sentenceTokens } from '$lib/tools/attention/view';
	import { tool } from '$lib/tools/catalog/attention';
	import { toolLink } from '$lib/tools/links';
	import { syncToHash } from '$lib/url-state';

	const initial = defaultAttentionState();

	// ------------------------------------------------------------------
	// Editable state (mirrored in the URL hash)
	// ------------------------------------------------------------------

	/** The attention text as typed, and the last text without errors (what the views show). */
	let text = $state(initial.input);
	let validText = $state(initial.input);
	let scale = $state(initial.scale);
	let sentence = $state(initial.sentence);
	let scores = $state<ScoreSource>(initial.scores);
	let view = $state<MatrixView>(initial.view);
	let row = $state(initial.row);
	let part = $state<BlockPart>(initial.part);

	const parsed = $derived(parseAttention(text));
	const textHasErrors = $derived(hasErrors(parsed.diagnostics));

	// ------------------------------------------------------------------
	// The single-query run (recomputed when the input changes, not per step)
	// ------------------------------------------------------------------

	const run = $derived(runAttention(validText, scale)!);
	const stepper = new Stepper(() => run.steps.length, { speed: 1 });
	const step = $derived(stepper.index);
	const progress = $derived(progressAt(run.input, run.result, run.steps, step));

	syncToHash<SavedAttentionState>(
		() => ({ input: validText, scale, sentence, scores, view, row, part, step }),
		{
			validate: isSavedAttentionLink,
			onLoad(saved) {
				const s = completeAttentionLink(saved);
				load(s, s.step);
				view = s.view;
				row = s.row;
				part = s.part;
			}
		}
	);

	const scenario = $derived<AttentionScenario>({ input: validText, scale, sentence, scores });
	const presetId = $derived(matchPreset(scenario)?.id ?? null);
	const preset = $derived(ATTENTION_PRESETS.find((p) => p.id === presetId) ?? null);

	function load(s: AttentionScenario, at = 0) {
		stepper.pause();
		text = s.input;
		validText = s.input;
		scale = s.scale;
		sentence = s.sentence;
		scores = s.scores;
		stepper.set(at);
	}

	function loadPreset(p: Preset<AttentionScenario>) {
		load(p.value, 0);
	}

	async function openPreset(id: string) {
		const p = ATTENTION_PRESETS.find((x) => x.id === id);
		if (!p) return;
		loadPreset(p);
		await tick();
		const target = p.group === 'The causal mask' ? maskArea : runArea;
		const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
		target?.scrollIntoView({ block: 'start', behavior: reduce ? 'auto' : 'smooth' });
	}

	/** Applies a change; a run shown at its last step stays at its last step. */
	function change(apply: () => void) {
		const end = stepper.total > 1 && stepper.atEnd;
		apply();
		if (end) stepper.last();
	}

	function editText(value: string) {
		text = value;
		if (hasErrors(parseAttention(value).diagnostics) || value === validText) return;
		change(() => (validText = value));
	}

	const isSlide18 = $derived(validText === SLIDE_18_INPUT && !scale);
	const current = $derived(run.steps[step]);

	// ------------------------------------------------------------------
	// The causal mask and the matrix
	// ------------------------------------------------------------------

	const sentenceInfo = $derived(sentenceTokens(sentence));
	const matrix = $derived(matrixFor(sentenceInfo.tokens, scores, scale));
	const shownRow = $derived(Math.min(row, Math.max(0, matrix.tokens.length - 1)));
	const maskInfo = $derived(maskCounts(matrix.mask));
	const viewOptions: { value: MatrixView; label: string }[] = [
		{ value: 'mask', label: 'Mask' },
		{ value: 'scores', label: 'Scores' },
		{ value: 'weights', label: 'Weights' }
	];
	const scoreOptions: { value: ScoreSource; label: string }[] = [
		{ value: 'toy', label: 'Invented vectors' },
		{ value: 'equal', label: 'Equal scores' }
	];

	// ------------------------------------------------------------------
	// The block
	// ------------------------------------------------------------------

	const partInfo = $derived(BLOCK_PARTS.find((p) => p.id === part) ?? BLOCK_PARTS[1]);
	const params = parameterCounts(GPT2_SMALL);
	const rlhfLink = toolLink('rlhf', {});
	const decodingLink = toolLink('decoding', { preset: 'slide-5' });

	let runArea = $state<HTMLElement>();
	let maskArea = $state<HTMLElement>();
</script>

<ToolPage {tool}>
	{#snippet actions()}
		<PresetMenu presets={ATTENTION_PRESETS} selected={presetId} onselect={loadPreset} align="end" />
	{/snippet}

	<div class="tool" tabindex="-1" {@attach stepperKeys(stepper)}>
		<Panel title="Words need context">
			<div class="context">
				{#each CONTEXT_CARDS as card (card.mark)}
					<div class="card">
						{#each card.sentences as s (s)}
							<p class="sentence">
								{#each s.split(new RegExp(`(\\b${card.mark}\\b)`)) as bit, i (i)}{#if bit === card.mark}<strong
											class="mark">{bit}</strong
										>{:else}{bit}{/if}{/each}
							</p>
						{/each}
						<p class="caption">{card.caption}</p>
					</div>
				{/each}
			</div>
			<p class="banner">
				Fix: let each word look at the others and update its vector. That is <strong
					>attention</strong
				>.
			</p>
			<CitationTag cite={{ deck: 'llm', slide: 15 }} />
			<div class="slide16">
				<div>
					<h3>Attention from “it” (illustrative)</h3>
					<p class="hint">
						The animal didn’t cross the street because <strong>it</strong> was tired
					</p>
					<WeightBars items={SLIDE_16_WEIGHTS} label="Attention weights from it" />
				</div>
				<ul class="plain">
					<li>Attention weights say how much “it” should draw on each other word.</li>
					<li>Weights add up to 1: another softmax.</li>
					<li>“it” becomes a blend, mostly “animal”.</li>
					<li>Context-free vector in, context-aware vector out.</li>
				</ul>
			</div>
			<CitationTag cite={{ deck: 'llm', slide: 16 }} />
		</Panel>

		<div class="setup">
			<Panel title="Query, keys and values" subtitle="one query">
				<div class="editor">
					<CodeEditor
						label="Attention input"
						value={text}
						language="attention"
						highlight={highlightAttention}
						diagnostics={parsed.diagnostics}
						minRows={5}
						maxRows={14}
						oninput={editText}
					/>
					<p class="format">
						<code>q = [1, 1]</code> for the query, then one word per line:
						<code>animal: key [2, 1], value [1, 0]</code>. Add <code>masked</code> for a word the
						causal mask blocks; <code>#</code> starts a comment. At most {MAX_ATTENTION_WORDS} words,
						vectors of up to {MAX_DIMENSION} numbers between −{MAX_COMPONENT} and {MAX_COMPONENT}, {count(
							MAX_ATTENTION_CHARS
						)} characters.
					</p>
					<Toggle
						label="Divide the scores by √dₖ"
						description="As in the formula softmax(Q Kᵀ / √dₖ) V; slide 18 leaves it out for simple arithmetic."
						checked={scale}
						onchange={(v) => change(() => (scale = v))}
					/>
				</div>
				{#if preset}
					<div class="preset-note">
						<p><strong>{preset.label}.</strong> {preset.description}</p>
						{#if preset.cite}<CitationTag cite={preset.cite} />{/if}
					</div>
				{/if}
			</Panel>

			<Panel title="Query, key, value" subtitle="each token makes its own">
				<!-- svelte-ignore a11y_no_noninteractive_tabindex -->
				<div class="roles" role="region" aria-label="Query, key and value" tabindex="0">
					<table>
						<thead>
							<tr
								><th scope="col">Role</th><th scope="col">What it is</th><th scope="col">Library</th
								></tr
							>
						</thead>
						<tbody>
							{#each ROLES as r (r.role)}
								<tr>
									<th scope="row">{r.role}</th>
									<td>{r.what}</td>
									<td class="lib">{r.library}</td>
								</tr>
							{/each}
						</tbody>
					</table>
				</div>
				<ol class="flow" aria-label="Attention steps">
					{#each ATTENTION_STEPS as s (s.n)}
						<li><strong>{s.n} {s.title}</strong> — {s.text}</li>
					{/each}
				</ol>
				<p class="hint">
					Each token makes its own Q, K, and V using three learned weight matrices.
					<CitationTag cite={{ deck: 'llm', slide: 17 }} />
				</p>
			</Panel>
		</div>

		<section class="run" aria-label="Attention steps" bind:this={runArea}>
			<div class="step-bar">
				<StepControls {stepper} ariaLabel="Attention steps" speeds={[0.5, 1, 2, 4]}>
					{#snippet label(i)}<RichText text={describeStep(run, i)} scripts />{/snippet}
				</StepControls>
			</div>
			{#if textHasErrors}
				<Callout tone="warn">
					The input has errors (listed under the editor). The table shows the last input without
					errors.
				</Callout>
			{/if}
			<Panel title="Attention for one query" subtitle="score, softmax, mix, output">
				<AttentionTable input={run.input} result={run.result} {progress} {current} />
				{#if isSlide18}
					<p class="hint note">
						The weights are rounded to 3 decimals; the output uses the exact weights (0.66524,
						0.09003, 0.24473), as the slide’s [0.91, 0.33] does. Adding the rounded weights 0.090 +
						0.245 gives 0.335, which would round to 0.34.
						<CitationTag cite={{ deck: 'llm', slide: 18 }} />
					</p>
				{/if}
			</Panel>
			<p class="keys">
				With focus in the tool: <Kbd>←</Kbd>
				<Kbd>→</Kbd> previous and next step, <Kbd>Home</Kbd>
				<Kbd>End</Kbd> first and last step, <Kbd>Space</Kbd> play or pause.
			</p>
		</section>

		<section bind:this={maskArea} class="mask-section" aria-label="The causal mask">
			<Panel title="The causal mask" subtitle="no peeking ahead">
				<div class="mask-top">
					<div class="mask-controls">
						<TextField
							label="Sentence"
							description="Word tokens, at most 10."
							value={sentence}
							maxlength={MAX_WORDS_CHARS}
							oninput={(e) => (sentence = e.currentTarget.value)}
						/>
						{#each sentenceInfo.diagnostics as d, i (i)}<p class="hint">{d.message}</p>{/each}
						<SegmentedControl
							label="Show"
							showLabel
							size="sm"
							options={viewOptions}
							bind:value={view}
						/>
						<SegmentedControl
							label="Scores from"
							showLabel
							size="sm"
							options={scoreOptions}
							bind:value={scores}
						/>
					</div>
					<ul class="plain">
						<li>A token may attend only to itself and earlier tokens.</li>
						<li>Otherwise training could “cheat” by reading the answer.</li>
						<li>Lets the model train on every position at once.</li>
						<li>Blocked scores are set to −∞ before the softmax, so their weight is 0.</li>
					</ul>
				</div>
				{#if matrix.tokens.length === 0}
					<p class="hint">Type a sentence.</p>
				{:else}
					<MaskGrid {matrix} {view} selected={shownRow} onselect={(r) => (row = r)} />
					<p class="hint">
						Row = token looking, column = token looked at. {maskInfo.allowed} of {maskInfo.total} cells
						allowed. Pick a row with its button.
					</p>
					<p class="row-detail" aria-live="polite">{describeRow(matrix, shownRow)}</p>
					<p class="banner">GPT = decoder-only: attention looks only backward</p>
					<CitationTag cite={{ deck: 'llm', slide: 20 }} />
					<div class="formula">
						<p>
							<span class="math"
								>Attention(Q, K, V) = softmax( Q K<sup>T</sup> / √d<sub>k</sub> ) V</span
							>
							<CitationTag cite={{ deck: 'llm', slide: 64 }} />
						</p>
						<p class="hint">
							Q, K, V have one row per token; Q Kᵀ is the n × n table of scores; softmax runs on
							each row; in a GPT the scores above the diagonal are set to −∞ first. {scale
								? 'Scores are divided by √dₖ (the toggle above).'
								: 'The toggle above switches the division by √dₖ on.'}
							{scores === 'toy'
								? 'Here each token has invented 2-D query, key and value vectors made from its text.'
								: 'Here every score is 0, so each row averages the values it may see.'}
						</p>
					</div>
					<Disclosure summary="Show the vectors" openSummary="Hide the vectors" variant="boxed">
						<!-- svelte-ignore a11y_no_noninteractive_tabindex -->
						<div
							class="vectors"
							role="region"
							aria-label="Query, key and value vectors"
							tabindex="0"
						>
							<table>
								<thead>
									<tr>
										<th scope="col">Token</th>
										<th scope="col">q</th>
										<th scope="col">k</th>
										<th scope="col">v</th>
										<th scope="col">Output</th>
									</tr>
								</thead>
								<tbody>
									{#each matrix.tokens as t, i (i)}
										<tr>
											<td class="mono">{t}</td>
											<td class="mono">{vector(matrix.vectors[i].q)}</td>
											<td class="mono">{vector(matrix.vectors[i].k)}</td>
											<td class="mono">{vector(matrix.vectors[i].v)}</td>
											<td class="mono">{vector(matrix.result.outputs[i], 2)}</td>
										</tr>
									{/each}
								</tbody>
							</table>
						</div>
						<p class="hint">Invented numbers, the same for the same token text.</p>
					</Disclosure>
				{/if}
				<div class="designs">
					{#each DESIGNS as d (d.name)}
						<div class="card">
							<h3>{d.name}</h3>
							<p class="examples">{d.examples}</p>
							<p>{d.text}</p>
						</div>
					{/each}
				</div>
				<CitationTag cite={{ deck: 'llm', slide: 67 }} />
			</Panel>
		</section>

		<Panel title="The transformer block">
			<div class="block-area">
				<div class="block-figure">
					<BlockDiagram selected={part} onselect={(p) => (part = p)} />
				</div>
				<div class="block-text" aria-live="polite">
					<h3>{partInfo.label}</h3>
					<ul class="plain">
						{#each partInfo.points as point (point)}<li>{point}</li>{/each}
					</ul>
					<CitationTag cite={partInfo.cite} />
					<p class="hint">
						The slide draws the original transformer’s order (normalize after each sub-layer); GPT-2
						normalizes before each sub-layer (pre-norm).
					</p>
				</div>
			</div>
			<p class="banner">GPT-2 small stacks 12 of these blocks</p>
			<CitationTag cite={{ deck: 'llm', slide: 25 }} />

			<div class="stack-area">
				<div>
					<h3>The full GPT model</h3>
					<ol class="stack" aria-label="The full GPT model, top to bottom">
						{#each GPT_STACK as box (box.label)}<li class={box.tone}>{box.label}</li>{/each}
					</ol>
				</div>
				<div>
					<ul class="plain">
						<li>GPT-2 small: 12 blocks. GPT-3: 96 blocks.</li>
						<li>
							Last layer: one score per vocabulary token, then softmax (the same softmax as a
							classifier, with 50,257 classes).
						</li>
						<li>Block 1 → 12 is the same design repeated; only the weights differ.</li>
					</ul>
					{#if decodingLink}
						<p class="hint">
							<!-- eslint-disable-next-line svelte/no-navigation-without-resolve -- toolLink resolves the path -->
							<a href={decodingLink}>Next-token prediction and decoding</a> picks the next token from
							those probabilities.
						</p>
					{/if}
					<CitationTag cite={{ deck: 'llm', slide: 27 }} />
					<!-- svelte-ignore a11y_no_noninteractive_tabindex -->
					<div class="params" role="region" aria-label="GPT-2 small parameters" tabindex="0">
						<table>
							<caption>GPT-2 small’s parameters (d = 768)</caption>
							<thead>
								<tr
									><th scope="col">Part</th><th scope="col">Size</th><th scope="col" class="num"
										>Weights</th
									></tr
								>
							</thead>
							<tbody>
								<tr>
									<td>Token embeddings</td><td>50,257 × 768</td><td class="num"
										>{millions(params.tokenEmbeddings)}</td
									>
								</tr>
								<tr>
									<td>Position embeddings</td><td>1,024 × 768</td><td class="num"
										>{millions(params.positionEmbeddings)}</td
									>
								</tr>
								<tr>
									<td>Attention</td><td>12 × 4d²</td><td class="num"
										>{millions(params.attention)}</td
									>
								</tr>
								<tr>
									<td>Feed-forward</td><td>12 × 8d²</td><td class="num"
										>{millions(params.feedForward)}</td
									>
								</tr>
							</tbody>
							<tfoot>
								<tr>
									<th scope="row">Total</th><td></td><td class="num">{millions(params.total)}</td>
								</tr>
							</tfoot>
						</table>
					</div>
					<p class="hint">
						Biases and normalization weights left out; the slide rounds the total to 124 million.
						<CitationTag cite={{ deck: 'llm', slide: 66 }} />
					</p>
					<!-- svelte-ignore a11y_no_noninteractive_tabindex -->
					<div class="params" role="region" aria-label="The GPT family" tabindex="0">
						<table>
							<caption>The GPT family by the numbers</caption>
							<thead>
								<tr>
									<th scope="col">Model</th>
									<th scope="col" class="num">Year</th>
									<th scope="col">Parameters</th>
									<th scope="col" class="num">Layers</th>
									<th scope="col" class="num">Vector size</th>
									<th scope="col" class="num">Context (tokens)</th>
								</tr>
							</thead>
							<tbody>
								{#each GPT_FAMILY as m (m.model)}
									<tr>
										<th scope="row">{m.model}</th>
										<td class="num">{m.year}</td>
										<td>{m.parameters}</td>
										<td class="num">{m.layers}</td>
										<td class="num">{count(m.width)}</td>
										<td class="num">{count(m.context)}</td>
									</tr>
								{/each}
							</tbody>
						</table>
					</div>
					<p class="hint">
						Same recipe, scaled up: about 1,500× more parameters from GPT-1 to GPT-3.
						<CitationTag cite={{ deck: 'llm', slide: 28 }} />
					</p>
				</div>
			</div>
		</Panel>

		<Panel title="From completer to assistant" subtitle="three stages">
			<div class="raw">
				<div>
					<h3>Limits of raw GPT-3</h3>
					<ul class="plain">
						{#each ASSISTANT.rawLimits as l (l)}<li>{l}</li>{/each}
					</ul>
				</div>
				<div class="card">
					<p><strong>Prompt:</strong> {ASSISTANT.rawPrompt}</p>
					<p><strong>GPT-3 continues:</strong> {ASSISTANT.rawContinuation}</p>
				</div>
			</div>
			<CitationTag cite={{ deck: 'llm', slide: 37 }} />
			<ol class="stages" aria-label="Three stages">
				{#each STAGES as s (s.n)}
					<li class="stage stage-{s.n}">
						<strong>{s.n} {s.title}</strong>
						<span>{s.text}</span>
					</li>
				{/each}
			</ol>
			<ul class="plain">
				<li>{ASSISTANT.knowledge}</li>
				<li>{ASSISTANT.behavior}</li>
			</ul>
			<p class="banner">{ASSISTANT.banner}</p>
			<CitationTag cite={{ deck: 'llm', slide: 41 }} />
			<div class="stage-details">
				<section aria-labelledby="sft-title">
					<h3 id="sft-title">Stage 2: Supervised fine-tuning</h3>
					<ul class="plain">
						{#each ASSISTANT.sft as l (l)}<li>{l}</li>{/each}
					</ul>
					<div class="card">
						<p><strong>Prompt:</strong> {ASSISTANT.sftPrompt}</p>
						<p><strong>Ideal response (human-written):</strong> {ASSISTANT.sftResponse}</p>
					</div>
					<p class="hint">
						Small data, big change in behavior, because the knowledge is already in the model. The
						example pair is illustrative.
					</p>
					<CitationTag cite={{ deck: 'llm', slide: 42 }} />
				</section>
				<section aria-labelledby="pref-title">
					<h3 id="pref-title">Stage 3: Learning from human preferences</h3>
					<ol class="flow" aria-label="Learning from human preferences">
						{#each PREFERENCE_FLOW as box (box)}<li>{box}</li>{/each}
					</ol>
					<ul class="plain">
						{#each ASSISTANT.preference as l (l)}<li>{l}</li>{/each}
					</ul>
					<p class="banner">{ASSISTANT.preferenceBanner}</p>
					{#if rlhfLink}
						<p class="hint">
							<!-- eslint-disable-next-line svelte/no-navigation-without-resolve -- toolLink resolves the path -->
							<a href={rlhfLink}>RLHF in the reinforcement learning tools</a>
						</p>
					{/if}
					<CitationTag cite={{ deck: 'llm', slide: 43 }} />
				</section>
			</div>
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
	.hint {
		margin: 0;
		color: var(--text-2);
		font-size: var(--text-sm);
		line-height: 1.5;
	}
	.note {
		margin-top: var(--space-3);
	}
	h3 {
		margin: 0 0 var(--space-2);
		font-size: var(--text-lg);
	}
	.context,
	.designs,
	.raw,
	.stage-details,
	.slide16,
	.stack-area {
		display: grid;
		grid-template-columns: minmax(0, 1fr);
		gap: var(--space-3) var(--space-5);
		margin-bottom: var(--space-3);
	}
	@media (min-width: 760px) {
		.context,
		.raw,
		.stage-details,
		.slide16,
		.stack-area {
			grid-template-columns: repeat(2, minmax(0, 1fr));
		}
		.designs {
			grid-template-columns: repeat(3, minmax(0, 1fr));
		}
	}
	.slide16 {
		margin-top: var(--space-4);
		align-items: start;
	}
	.card {
		padding: var(--space-2) var(--space-3);
		border: 1px solid var(--border);
		border-radius: var(--radius);
		background: var(--surface-2);
		font-size: var(--text-sm);
		line-height: 1.5;
	}
	.card p {
		margin: 0 0 var(--space-1);
	}
	.card h3 {
		margin: 0;
		font-family: var(--font-sans);
		font-size: var(--text-sm);
		font-weight: 700;
	}
	.card .examples {
		color: var(--accent);
		font-weight: 600;
	}
	.sentence {
		font-size: var(--text-base);
	}
	.mark {
		color: var(--active);
	}
	.caption {
		color: var(--text-2);
		font-style: italic;
	}
	.banner {
		margin: var(--space-2) 0;
		padding: var(--space-2) var(--space-3);
		border-left: 3px solid var(--tok-2);
		border-radius: 0 var(--radius-sm) var(--radius-sm) 0;
		background: var(--tok-2-soft);
		font-size: var(--text-sm);
		line-height: 1.5;
	}
	.plain {
		margin: 0 0 var(--space-2);
		padding-left: 1.2rem;
		font-size: var(--text-sm);
		line-height: 1.55;
	}
	.setup {
		display: grid;
		grid-template-columns: minmax(0, 1fr);
		gap: var(--space-5);
		align-items: start;
	}
	@media (min-width: 1040px) {
		.setup {
			grid-template-columns: minmax(0, 6fr) minmax(0, 5fr);
		}
	}
	.editor {
		display: flex;
		flex-direction: column;
		gap: var(--space-3);
		min-width: 0;
	}
	.format {
		margin: 0;
		color: var(--text-3);
		font-size: var(--text-xs);
		line-height: 1.6;
	}
	.preset-note {
		display: flex;
		flex-direction: column;
		align-items: flex-start;
		gap: var(--space-1);
		margin-top: var(--space-3);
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
		white-space: nowrap;
	}
	.roles,
	.vectors,
	.params {
		position: relative;
		max-width: 100%;
		overflow-x: auto;
	}
	.lib {
		color: var(--text-2);
		font-style: italic;
	}
	.flow {
		display: flex;
		flex-wrap: wrap;
		gap: var(--space-1);
		margin: var(--space-3) 0;
		padding: 0;
		list-style: none;
		font-size: var(--text-sm);
	}
	.flow li {
		padding: 2px 8px;
		border: 1px solid var(--border);
		border-radius: var(--radius-sm);
		background: var(--surface-2);
	}
	.flow li + li::before {
		content: '→ ';
		color: var(--text-3);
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
	.mask-section {
		min-width: 0;
	}
	.mask-top {
		display: grid;
		grid-template-columns: minmax(0, 1fr);
		gap: var(--space-3) var(--space-5);
		margin-bottom: var(--space-3);
	}
	@media (min-width: 900px) {
		.mask-top {
			grid-template-columns: minmax(0, 1fr) minmax(0, 1fr);
		}
	}
	.mask-controls {
		display: flex;
		flex-direction: column;
		align-items: flex-start;
		gap: var(--space-3);
		min-width: 0;
	}
	.mask-controls > :global(:first-child) {
		align-self: stretch;
	}
	.row-detail {
		margin: var(--space-2) 0;
		padding: var(--space-2) var(--space-3);
		border-left: 3px solid var(--active);
		border-radius: 0 var(--radius-sm) var(--radius-sm) 0;
		background: var(--active-soft);
		font-size: var(--text-sm);
		line-height: 1.5;
	}
	.formula {
		margin: var(--space-3) 0;
	}
	.formula > p:first-child {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		gap: var(--space-2) var(--space-3);
		margin: 0 0 var(--space-1);
		font-family: var(--font-serif);
		font-size: var(--text-lg);
	}
	.designs {
		margin-top: var(--space-4);
	}
	.block-area {
		display: grid;
		grid-template-columns: minmax(0, 1fr);
		gap: var(--space-4) var(--space-6);
		align-items: start;
	}
	@media (min-width: 760px) {
		.block-area {
			grid-template-columns: auto minmax(0, 1fr);
		}
	}
	.block-figure {
		min-width: 0;
		overflow-x: auto;
		padding: 4px;
	}
	.block-text {
		display: flex;
		flex-direction: column;
		align-items: flex-start;
		gap: var(--space-2);
		min-width: 0;
	}
	.stack-area {
		margin-top: var(--space-5);
		padding-top: var(--space-4);
		border-top: 1px solid var(--border);
	}
	.stack {
		display: flex;
		flex-direction: column;
		gap: 14px;
		max-width: 20rem;
		margin: 0;
		padding: 0;
		list-style: none;
	}
	.stack li {
		position: relative;
		padding: var(--space-2) var(--space-3);
		border: 2px solid var(--explored);
		border-radius: var(--radius);
		background: var(--explored-soft);
		font-size: var(--text-sm);
		font-weight: 600;
		text-align: center;
	}
	.stack li.block {
		border-color: var(--info);
		background: var(--info-soft);
	}
	.stack li.input {
		border-color: var(--border-strong);
		background: var(--surface-3);
	}
	.stack li:last-child {
		border-color: var(--tok-2);
		background: var(--tok-2-soft);
	}
	.stack li + li::before {
		content: '';
		position: absolute;
		bottom: calc(100% + 2px);
		left: 50%;
		width: 2px;
		height: 10px;
		background: var(--edge);
	}
	.params {
		margin: var(--space-3) 0 var(--space-1);
	}
	.stages {
		display: grid;
		grid-template-columns: minmax(0, 1fr);
		gap: var(--space-2);
		margin: var(--space-4) 0 var(--space-3);
		padding: 0;
		list-style: none;
		counter-reset: none;
	}
	@media (min-width: 760px) {
		.stages {
			grid-template-columns: repeat(3, minmax(0, 1fr));
		}
	}
	.stage {
		display: flex;
		flex-direction: column;
		gap: 2px;
		padding: var(--space-3);
		border: 2px solid var(--info);
		border-radius: var(--radius-lg);
		background: var(--info-soft);
		font-size: var(--text-sm);
		text-align: center;
	}
	.stage-2 {
		border-color: var(--explored);
		background: var(--explored-soft);
	}
	.stage-3 {
		border-color: var(--tok-2);
		background: var(--tok-2-soft);
	}
	.stage-details section {
		display: flex;
		flex-direction: column;
		align-items: flex-start;
		gap: var(--space-2);
		min-width: 0;
	}
	.stage-details h3 {
		margin: 0;
	}
	.stage-details .flow {
		margin: 0;
	}
	.stage-details .banner {
		margin: 0;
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
