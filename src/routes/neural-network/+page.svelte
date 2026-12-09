<script lang="ts">
	import { tick } from 'svelte';
	import {
		Button,
		CitationTag,
		Disclosure,
		Icon,
		Kbd,
		Panel,
		PresetMenu,
		RichText,
		Stepper,
		Tabs,
		ToolPage,
		stepperKeys,
		type Preset
	} from '$lib/components/ui';
	import { trainMlp } from '$lib/theory/neural';
	import { tool } from '$lib/tools/catalog/neural-network';
	import { toolLink } from '$lib/tools/links';
	import ActivationsTab from '$lib/tools/neural-network/ActivationsTab.svelte';
	import ForwardTab from '$lib/tools/neural-network/ForwardTab.svelte';
	import SoftmaxTab from '$lib/tools/neural-network/SoftmaxTab.svelte';
	import TrainingTab from '$lib/tools/neural-network/TrainingTab.svelte';
	import { NOTES, QUESTIONS } from '$lib/tools/neural-network/content';
	import { forwardSteps, networkFromWeights } from '$lib/tools/neural-network/forward';
	import {
		NETWORK_PRESETS,
		matchTab,
		matchesPreset,
		presetById,
		type NetworkPreset
	} from '$lib/tools/neural-network/presets';
	import {
		completeNetworkState,
		defaultNetworkState,
		isSavedNetworkState,
		scenarioOf,
		type NetTab,
		type NetworkScenario,
		type SavedNetworkState
	} from '$lib/tools/neural-network/state';
	import { shapeOf, trainingData } from '$lib/tools/neural-network/training';
	import { syncToHash } from '$lib/url-state';

	const initial = defaultNetworkState();

	// ------------------------------------------------------------------
	// Editable state (mirrored in the URL hash)
	// ------------------------------------------------------------------

	let cfg = $state<NetworkScenario>(scenarioOf(initial));
	/** The preset last loaded, for the check mark in the menu while it still matches. */
	let loaded = $state<string | null>(null);

	// ------------------------------------------------------------------
	// Forward pass (recomputed when the network or the input changes, not per step)
	// ------------------------------------------------------------------

	const net = $derived(networkFromWeights(cfg.weights, cfg.activation));
	const steps = $derived(forwardSteps(net, cfg.input, cfg.round));
	const fstepper = new Stepper(() => steps.length, { speed: 1 });

	// ------------------------------------------------------------------
	// Training (recomputed when a training setting changes, not per step)
	// ------------------------------------------------------------------

	const data = $derived(
		trainingData({ dataset: cfg.dataset, dataSeed: cfg.dataSeed, points: cfg.points })
	);
	const shape = $derived(data.dataset ? shapeOf(cfg, data.dataset.classes) : null);
	const run = $derived(
		data.dataset && shape
			? trainMlp(shape, data.dataset.points, {
					alpha: cfg.alpha,
					batchSize: Math.min(cfg.batch, data.dataset.points.length),
					epochs: cfg.epochs,
					seed: cfg.seed
				})
			: null
	);
	const tstepper = new Stepper(() => run?.frames.length ?? 0, { speed: 4 });

	syncToHash<SavedNetworkState>(() => ({ ...cfg, fstep: fstepper.index, tstep: tstepper.index }), {
		validate: isSavedNetworkState,
		onLoad(saved) {
			const s = completeNetworkState(saved);
			load(scenarioOf(s));
			fstepper.set(s.fstep);
			// A link without a snapshot opens a training run at its end, as a preset does.
			if (saved.tstep === undefined && s.tab === 'training') tstepper.last();
			else tstepper.set(s.tstep);
			loaded = saved.preset ?? null;
		}
	});

	function load(s: NetworkScenario) {
		fstepper.pause();
		tstepper.pause();
		cfg = { ...s, weights: [...s.weights], names: [...s.names], scores: [...s.scores] };
	}

	/** Applies a change; a pass or run shown at its end stays at its end. */
	function change(apply: () => void) {
		const stepper = cfg.tab === 'training' ? tstepper : fstepper;
		const end = stepper.total > 1 && stepper.atEnd;
		apply();
		if (end) stepper.last();
	}

	const selected = $derived.by(() => {
		const p = presetById(loaded);
		return p && p.tab === cfg.tab && matchesPreset(p, cfg) ? p.id : null;
	});
	/** The preset note of the open tab: the loaded preset while it matches, else the first that matches. */
	const tabPreset = $derived(presetById(selected) ?? matchTab(cfg.tab, cfg) ?? null);

	let tabsArea = $state<HTMLElement>();

	async function loadPreset(p: Preset<Partial<NetworkScenario>>) {
		const preset = p as NetworkPreset;
		load({ ...cfg, ...preset.value, tab: preset.tab });
		fstepper.set(0);
		loaded = preset.id;
		await tick();
		// A training run starts at its last snapshot; a forward pass at its first step.
		if (preset.tab === 'training') tstepper.last();
		else tstepper.set(0);
		const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
		tabsArea?.scrollIntoView({ block: 'start', behavior: reduce ? 'auto' : 'smooth' });
	}

	function openPreset(id: string) {
		const p = presetById(id);
		if (p) void loadPreset(p);
	}

	const tabs: { id: NetTab; label: string }[] = [
		{ id: 'forward', label: 'Forward pass' },
		{ id: 'activations', label: 'Activations' },
		{ id: 'softmax', label: 'Softmax and loss' },
		{ id: 'training', label: 'Training' }
	];

	async function setTab(id: string) {
		const atEnd = cfg.tab !== 'training' && id === 'training';
		cfg.tab = id as NetTab;
		if (atEnd) {
			await tick();
			if (tstepper.index === 0) tstepper.last();
		}
	}

	const neuronLink = $derived(toolLink('neuron', { preset: 'hidden-1' }));
</script>

<ToolPage {tool}>
	{#snippet actions()}
		<PresetMenu presets={NETWORK_PRESETS} {selected} onselect={loadPreset} align="end" />
	{/snippet}

	<div class="tool">
		<section class="tabs-area" aria-label="Neural network views" bind:this={tabsArea}>
			<Tabs label="Neural network views" {tabs} value={cfg.tab} onchange={setTab}>
				{#snippet children(id: string)}
					<div
						class="tab-body"
						tabindex="-1"
						{@attach stepperKeys(id === 'training' ? tstepper : fstepper)}
					>
						{#if tabPreset}
							<div class="preset-note">
								<p><strong>{tabPreset.label}.</strong> {tabPreset.description}</p>
								{#if tabPreset.cite}<CitationTag cite={tabPreset.cite} />{/if}
							</div>
						{/if}
						{#if id === 'forward'}
							<ForwardTab bind:cfg {net} {steps} stepper={fstepper} {change} />
						{:else if id === 'activations'}
							<ActivationsTab bind:cfg onpreset={openPreset} />
						{:else if id === 'softmax'}
							<SoftmaxTab bind:cfg />
						{:else}
							<TrainingTab bind:cfg {data} {shape} {run} stepper={tstepper} {change} />
						{/if}
						{#if id === 'forward' || id === 'training'}
							<p class="keys">
								With focus in this tab: <Kbd>←</Kbd>
								<Kbd>→</Kbd> previous and next step, <Kbd>Home</Kbd>
								<Kbd>End</Kbd> first and last step, <Kbd>Space</Kbd> play or pause.
							</p>
						{/if}
					</div>
				{/snippet}
			</Tabs>
		</section>

		{#if neuronLink}
			<p class="link">
				<!-- eslint-disable-next-line svelte/no-navigation-without-resolve -- toolLink resolves the path -->
				<a href={neuronLink}>One neuron at a time, AND and OR versus XOR, and the perceptron rule</a
				>
			</p>
		{/if}

		<Panel title="From the slides">
			<div class="notes">
				{#each NOTES as note (note.id)}
					<section class="note" aria-labelledby="note-{note.id}">
						<h3 id="note-{note.id}">{note.title}</h3>
						<CitationTag cite={note.cite} />
						<ul>
							{#each note.points as point, i (i)}
								<li><RichText text={point} /></li>
							{/each}
						</ul>
						{#if note.preset}
							{@const p = note.preset}
							<Button size="sm" variant="ghost" onclick={() => openPreset(p.id)}>
								{#snippet icon()}<Icon name="play" />{/snippet}
								Load “{p.label}”
							</Button>
						{/if}
					</section>
				{/each}
			</div>
		</Panel>

		<Panel title="Questions from the slides">
			<div class="questions">
				{#each QUESTIONS as q (q.id)}
					<div class="question">
						<p class="q"><RichText text={q.question} /></p>
						<CitationTag cite={q.cite} />
						<Disclosure openSummary="Hide answer">
							<p><RichText text={q.answer} /></p>
							{#if q.preset}
								{@const p = q.preset}
								<Button size="sm" onclick={() => openPreset(p.id)}>
									{#snippet icon()}<Icon name="play" />{/snippet}
									Load “{p.label}”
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
	.tabs-area {
		scroll-margin-top: calc(56px + var(--space-3));
		min-width: 0;
	}
	.tab-body {
		display: flex;
		flex-direction: column;
		gap: var(--space-4);
		padding-top: var(--space-4);
		min-width: 0;
	}
	.tab-body:focus {
		outline: none;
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
	.link {
		margin: 0;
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
	.notes {
		display: grid;
		grid-template-columns: minmax(0, 1fr);
		gap: var(--space-5);
	}
	@media (min-width: 900px) {
		.notes {
			grid-template-columns: repeat(2, minmax(0, 1fr));
		}
	}
	@media (min-width: 1280px) {
		.notes {
			grid-template-columns: repeat(3, minmax(0, 1fr));
		}
	}
	.note {
		display: flex;
		flex-direction: column;
		align-items: flex-start;
		gap: var(--space-2);
		min-width: 0;
	}
	.note h3 {
		margin: 0;
		font-size: var(--text-lg);
	}
	.note ul {
		margin: 0;
		padding-left: 1.2rem;
		font-size: var(--text-sm);
		line-height: 1.55;
	}
	.note li + li {
		margin-top: var(--space-1);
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
	}
</style>
