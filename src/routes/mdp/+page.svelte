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
		ToolPage,
		stepperKeys,
		type Preset
	} from '$lib/components/ui';
	import { hasErrors } from '$lib/theory/diagnostics';
	import {
		ARROWS,
		GRID_ACTIONS,
		backup,
		formatPolicy,
		isExit,
		parseGridWorld,
		type GridAction
	} from '$lib/theory/rl';
	import { tool } from '$lib/tools/catalog/mdp';
	import BackupInspector from '$lib/tools/mdp/BackupInspector.svelte';
	import CorridorPanel from '$lib/tools/mdp/CorridorPanel.svelte';
	import DiscountPanel from '$lib/tools/mdp/DiscountPanel.svelte';
	import GameShowPanel from '$lib/tools/mdp/GameShowPanel.svelte';
	import PlanPanel from '$lib/tools/mdp/PlanPanel.svelte';
	import SweepTable from '$lib/tools/mdp/SweepTable.svelte';
	import WorldEditor from '$lib/tools/mdp/WorldEditor.svelte';
	import WorldGrid from '$lib/tools/mdp/WorldGrid.svelte';
	import { NOTES, QUESTIONS, REWARD_VARIANTS } from '$lib/tools/mdp/content';
	import { describeStep, exitsText } from '$lib/tools/mdp/describe';
	import { formatNumber, formatSigned, formatTolerance } from '$lib/tools/mdp/format';
	import {
		MDP_PRESETS,
		applyPreset,
		matchPreset,
		presetById,
		type MdpPanel,
		type MdpScenario
	} from '$lib/tools/mdp/presets';
	import {
		MAX_STEP_REWARD,
		MAX_TEXT,
		OPTIMAL_POLICY,
		SHORTCUT_POLICY,
		UP_POLICY,
		completeMdpState,
		defaultMdpState,
		isSavedMdpState,
		type MdpAlgorithm,
		type SavedMdpState,
		type MdpToolState
	} from '$lib/tools/mdp/state';
	import {
		buildRun,
		inspectAt,
		policySummary,
		stateNamed,
		variantPolicies,
		viewAt,
		worldOf
	} from '$lib/tools/mdp/view';
	import { syncToHash } from '$lib/url-state';

	const initial = defaultMdpState();

	// ------------------------------------------------------------------
	// Editable state (mirrored in the URL hash)
	// ------------------------------------------------------------------

	/** Grid text as typed, and the last text without errors (what the views show). */
	let worldText = $state(initial.world);
	let validWorld = $state(initial.world);
	let stepReward = $state(initial.stepReward);
	let gamma = $state(initial.gamma);
	let forward = $state(initial.forward);
	let algorithm = $state<MdpAlgorithm>(initial.algorithm);
	let policyText = $state(initial.policy);
	let square = $state(initial.square);
	let corridor = $state({
		squares: initial.corridorSquares,
		goal: initial.corridorGoal,
		gamma: initial.corridorGamma,
		reward: initial.corridorReward
	});
	let prizes = $state(initial.prizes);
	let chances = $state(initial.chances);
	let discount = $state({
		gamma: initial.discountGamma,
		k: initial.discountK,
		rewards: initial.rewards
	});
	/** The last preset opened. */
	let loaded = $state<string | null>(null);
	let showValues = $state(true);
	let showArrows = $state(true);

	const parsed = $derived(parseGridWorld(worldText));
	const worldHasErrors = $derived(hasErrors(parsed.diagnostics));
	const world = $derived(worldOf(validWorld)!);

	// ------------------------------------------------------------------
	// The run (recomputed when the world or a setting changes, not per step)
	// ------------------------------------------------------------------

	const run = $derived(buildRun(world, { stepReward, gamma, forward }, algorithm, policyText));
	const mdp = $derived(run.mdp);
	const stepper = new Stepper(() => run.steps, { speed: 2 });
	const step = $derived(stepper.index);
	const view = $derived(viewAt(run, step));
	const selected = $derived(stateNamed(mdp, square));
	const inspected = $derived(inspectAt(run, view, selected));
	const check = $derived(backup(mdp, view.values, selected));
	const variants = $derived(variantPolicies(world, forward, REWARD_VARIANTS));
	const isFourByThree = $derived(validWorld === initial.world);

	function snapshot(): MdpToolState {
		return {
			world: validWorld,
			stepReward,
			gamma,
			forward,
			algorithm,
			policy: policyText,
			step,
			square,
			corridorSquares: corridor.squares,
			corridorGoal: corridor.goal,
			corridorGamma: corridor.gamma,
			corridorReward: corridor.reward,
			prizes,
			chances,
			discountGamma: discount.gamma,
			discountK: discount.k,
			// Typed text is not capped; the hash keeps at most MAX_TEXT characters of it.
			rewards: discount.rewards.slice(0, MAX_TEXT)
		};
	}

	const preset = $derived(matchPreset(snapshot(), loaded));

	syncToHash<SavedMdpState>(() => ({ ...snapshot(), preset: preset?.id }), {
		validate: isSavedMdpState,
		onLoad(saved) {
			const p = saved.preset ? presetById(saved.preset) : undefined;
			const base = p ? applyPreset(defaultMdpState(), p) : defaultMdpState();
			load(completeMdpState(saved, base));
			loaded = p?.id ?? null;
			// A link may ask for a part of the page (the hash written back drops `panel`, so a
			// reload keeps the scroll position instead).
			if (saved.panel) scrollToPanel(saved.panel);
		}
	});

	function load(s: MdpToolState) {
		stepper.pause();
		worldText = s.world;
		validWorld = s.world;
		stepReward = s.stepReward;
		gamma = s.gamma;
		forward = s.forward;
		algorithm = s.algorithm;
		policyText = s.policy;
		square = s.square;
		corridor = {
			squares: s.corridorSquares,
			goal: s.corridorGoal,
			gamma: s.corridorGamma,
			reward: s.corridorReward
		};
		prizes = [...s.prizes];
		chances = [...s.chances];
		discount = { gamma: s.discountGamma, k: s.discountK, rewards: s.rewards };
		stepper.set(s.step);
	}

	const PANEL_IDS: Record<MdpPanel, string> = {
		world: 'mdp-run',
		corridor: 'mdp-corridor',
		show: 'mdp-show',
		discount: 'mdp-discount'
	};

	async function scrollToPanel(panel: MdpPanel) {
		await tick();
		const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
		document
			.getElementById(PANEL_IDS[panel])
			?.scrollIntoView({ block: 'start', behavior: reduce ? 'auto' : 'smooth' });
	}

	function openPreset(p: Preset<MdpScenario>) {
		load(applyPreset(snapshot(), p));
		loaded = p.id;
		scrollToPanel(p.value.panel);
	}

	function openPresetId(id: string) {
		const p = presetById(id);
		if (p) openPreset(p);
	}

	/** Applies a change; a run shown at its last step stays at its last step. */
	function change(apply: () => void) {
		const atEnd = stepper.total > 1 && stepper.atEnd;
		apply();
		if (atEnd) stepper.last();
	}

	function editWorld(text: string) {
		worldText = text;
		if (hasErrors(parseGridWorld(text).diagnostics) || text === validWorld) return;
		change(() => (validWorld = text));
	}

	// ------------------------------------------------------------------
	// Policy iteration's starting policy
	// ------------------------------------------------------------------

	const startOptions = [
		{ value: SHORTCUT_POLICY, label: 'Shortcut: along the bottom, up past −1 (slide 14)' },
		{ value: UP_POLICY, label: 'Up everywhere, Right along the top row (slide 13)' },
		{ value: 'UUU.UU.UUUU', label: 'Up everywhere' },
		{ value: OPTIMAL_POLICY, label: 'The optimal policy (slide 8)' }
	];
	const startText = $derived(formatPolicy(mdp, run.start));
	const startChoice = $derived(
		startOptions.some((o) => o.value === startText) && isFourByThree ? startText : 'custom'
	);
	const startSelectOptions = $derived([
		...(isFourByThree ? startOptions : []),
		{ value: 'custom', label: isFourByThree ? 'Custom (set per square)' : 'Set per square' }
	]);

	function setStartPolicy(text: string) {
		if (text === 'custom') return;
		policyText = text;
		stepper.set(0);
	}

	function setStartAction(state: number, action: number) {
		const next = [...run.start];
		next[state] = action;
		policyText = formatPolicy(mdp, next);
		stepper.set(0);
	}

	// ------------------------------------------------------------------
	// Controls and labels
	// ------------------------------------------------------------------

	const algorithmOptions: { value: MdpAlgorithm; label: string; title: string }[] = [
		{ value: 'vi', label: 'Value iteration', title: 'Sweeps of Bellman updates (slide 19)' },
		{ value: 'pi', label: 'Policy iteration', title: 'Evaluate, then improve (slide 24)' }
	];

	const ordinaryCount = $derived(mdp.states.filter((_, s) => !isExit(mdp, s)).length);
	const side = $derived(Number(((1 - forward) / 2).toFixed(4)));
	const gridTitle = $derived(
		run.pi
			? view.kind === 'evaluate'
				? `Round ${view.index}: Vπ of the policy`
				: `Round ${view.index}: the improved policy`
			: view.kind === 'start'
				? 'Starting values'
				: `Values after ${view.index} sweep${view.index === 1 ? '' : 's'}`
	);
	const gridSubtitle = $derived(
		run.pi
			? `${run.pi.rounds.length} round${run.pi.rounds.length === 1 ? '' : 's'}`
			: `${run.vi.sweeps.length - 1} sweeps in all`
	);
	const gridLabel = $derived(
		`${gridTitle}. Squares (column, row) from the bottom left; arrow keys move between squares.`
	);
</script>

<ToolPage {tool}>
	{#snippet actions()}
		<PresetMenu
			presets={MDP_PRESETS}
			selected={preset?.id ?? null}
			onselect={(p) => openPreset(p)}
			align="end"
		/>
	{/snippet}

	<div class="tool" tabindex="-1" {@attach stepperKeys(stepper)}>
		<div class="setup">
			<Panel title="The world" subtitle="{mdp.states.length} states · {ordinaryCount} ordinary">
				<dl class="parts">
					<div class="part">
						<dt><span class="sym">S</span> States</dt>
						<dd>{mdp.states.length} squares</dd>
					</div>
					<div class="part">
						<dt><span class="sym">A</span> Actions</dt>
						<dd>Up, Down, Left, Right</dd>
					</div>
					<div class="part">
						<dt><span class="sym">P(s′ | s, a)</span> Transition model</dt>
						<dd>{formatNumber(forward)} / {formatNumber(side)} / {formatNumber(side)}</dd>
					</div>
					<div class="part">
						<dt><span class="sym">R(s, a, s′)</span> Reward</dt>
						<dd>{formatSigned(stepReward)} per step; {exitsText(mdp) || 'no'} at exits</dd>
					</div>
					<div class="part">
						<dt><span class="sym">γ</span> Discount</dt>
						<dd>γ = {formatNumber(gamma)}</dd>
					</div>
				</dl>
				<div class="fields">
					<NumberField
						label="Step reward R"
						value={stepReward}
						min={-MAX_STEP_REWARD}
						max={MAX_STEP_REWARD}
						step={0.01}
						size="sm"
						onchange={(v) => change(() => (stepReward = v))}
					/>
					<NumberField
						label="Discount γ"
						value={gamma}
						min={0}
						max={1}
						step={0.01}
						size="sm"
						onchange={(v) => change(() => (gamma = v))}
					/>
					<NumberField
						label="Moves as intended"
						value={forward}
						min={0}
						max={1}
						step={0.05}
						size="sm"
						onchange={(v) => change(() => (forward = v))}
					/>
				</div>
				<p class="hint">
					Each side slip gets half of what is left ({formatNumber(side)}). Bumping into a wall or
					the edge: stay put. Every move pays R, including the move into an exit; an exit then
					counts with its value. Solving the MDP means finding the policy with the highest expected
					total reward.
					<CitationTag cite={{ deck: 'rl', slide: [7, 9] }} />
				</p>

				{#if preset && preset.value.panel === 'world'}
					<div class="preset-note">
						<p><strong>{preset.label}.</strong> {preset.description}</p>
						{#if preset.cite}<CitationTag cite={preset.cite} />{/if}
					</div>
				{/if}

				<div class="disclosures">
					<Disclosure summary="Edit the world" openSummary="Hide the grid text" variant="boxed">
						<WorldEditor text={worldText} diagnostics={parsed.diagnostics} oninput={editWorld} />
					</Disclosure>
				</div>
			</Panel>

			<Panel title="Algorithm" subtitle={algorithm === 'vi' ? 'slide 19' : 'slide 24'}>
				<div class="controls">
					<SegmentedControl
						label="Algorithm"
						options={algorithmOptions}
						value={algorithm}
						onchange={(v) => {
							algorithm = v;
							stepper.set(0);
						}}
					/>
					{#if algorithm === 'vi'}
						<pre class="code">V(s) ← 0 for every state
repeat:
    for each state s:
        V′(s) ← maxₐ Σ P(s′|s,a) [ R + γ V(s′) ]
    V ← V′
until no value changes by more than a tiny ε
π(s) ← the action that achieved the max</pre>
						<p class="hint">
							Sweeps are synchronous (every V′ from the previous sweep’s values) and exits keep
							their values. Here ε = {formatTolerance(run.vi.tolerance)}; ties between actions
							(within 10⁻⁶) go to the first of Up, Down, Left, Right.
						</p>
					{:else}
						<Select
							label="Starting policy"
							size="sm"
							options={startSelectOptions}
							value={startChoice}
							onchange={setStartPolicy}
						/>
						<p class="hint">
							1 Evaluate: compute Vπ for the current policy (no max, so linear equations, solved
							exactly). 2 Improve: switch each square to its best action under Vπ. Repeat until the
							policy stops changing. To change the starting policy of one square, select it and pick
							its action under the backup.
						</p>
					{/if}
				</div>
			</Panel>
		</div>

		<section class="run" id="mdp-run" aria-label="Run">
			<div class="step-bar">
				<StepControls
					{stepper}
					ariaLabel={run.pi ? 'Policy iteration steps' : 'Value iteration sweeps'}
					speeds={[0.5, 1, 2, 4, 8]}
				>
					{#snippet label(i)}{describeStep(run, i)}{/snippet}
				</StepControls>
			</div>

			{#if worldHasErrors}
				<Callout tone="warn">
					The grid text has errors (listed under the editor). The views show the last world without
					errors.
				</Callout>
			{/if}
			{#each [...run.diagnostics, ...parsed.diagnostics.filter((d) => d.severity === 'warning')] as d, i (i)}
				<Callout
					tone={d.severity === 'error' ? 'error' : d.severity === 'warning' ? 'warn' : 'info'}
					>{d.message}</Callout
				>
			{/each}

			<div class="views">
				<Panel title={gridTitle} subtitle={gridSubtitle}>
					<div class="grid-area">
						<WorldGrid
							{mdp}
							values={showValues ? view.values : null}
							policy={showArrows ? view.policy : null}
							{selected}
							changed={view.changed}
							differs={view.differs}
							shaded={view.below}
							label={gridLabel}
							onselect={(s) => (square = mdp.states[s])}
						/>
						<ul class="legend" aria-label="Legend">
							<li><span class="swatch sel"></span> Selected square</li>
							<li><span class="swatch ring"></span> Arrow changed at this step</li>
							<li>
								<span class="arrow-key">{ARROWS.Up}</span> Arrow differs from the optimal policy
							</li>
							{#if run.pi}<li>
									<span class="swatch shade"></span> Vπ below V* (as on slide 14)
								</li>{/if}
						</ul>
						<div class="toggles">
							<label><input type="checkbox" bind:checked={showValues} /> Values</label>
							<label><input type="checkbox" bind:checked={showArrows} /> Arrows</label>
						</div>
					</div>
				</Panel>

				<Panel
					title="Bellman backup at {mdp.states[selected]}"
					subtitle={run.pi ? 'Qπ under Vπ' : 'slides 18, 22'}
				>
					<BackupInspector {run} {view} state={selected} b={inspected} {check} />
					{#if run.pi && !isExit(mdp, selected)}
						<div class="start-action">
							<SegmentedControl
								label="Starting action at {mdp.states[selected]}"
								showLabel
								size="sm"
								options={GRID_ACTIONS.map((a, i) => ({
									value: i,
									label: `${ARROWS[a as GridAction]} ${a}`
								}))}
								value={run.start[selected] ?? 0}
								onchange={(a) => setStartAction(selected, a)}
							/>
						</div>
					{/if}
				</Panel>
			</div>

			<Panel
				title={run.pi ? 'Rounds' : 'Sweeps'}
				subtitle={run.pi ? 'Vπ per round' : 'value per square after each sweep'}
			>
				<SweepTable {run} {step} onjump={(s) => stepper.set(s)} />
				{#if !run.pi && run.vi.converged}
					<p class="table-note">
						The greedy policy stops changing at sweep {run.vi.policyStableFrom}; the values settle
						(no change above {formatTolerance(run.vi.tolerance)}) at sweep {run.vi.sweeps.length -
							1}.
						<CitationTag cite={{ deck: 'rl', slide: 21 }} />
					</p>
				{/if}
			</Panel>

			<p class="keys">
				With focus in the tool: <Kbd>←</Kbd>
				<Kbd>→</Kbd> previous and next step, <Kbd>Home</Kbd>
				<Kbd>End</Kbd> first and last step, <Kbd>Space</Kbd> play or pause. In the grid, arrow keys move
				between squares.
			</p>
		</section>

		<Panel title="Rewards shape behavior" subtitle="optimal policy for each step reward">
			<div class="variants">
				{#each REWARD_VARIANTS as v, i (v.preset)}
					<figure class="variant">
						<figcaption class="variant-title">
							Step reward {formatSigned(v.stepReward)}{v.gamma !== 1
								? `, γ = ${formatNumber(v.gamma)}`
								: ''}
						</figcaption>
						<WorldGrid
							mdp={variants[i].mdp}
							policy={variants[i].policy}
							size="sm"
							label="Optimal policy with step reward {formatSigned(v.stepReward)}. {policySummary(
								variants[i].mdp,
								variants[i].policy
							)}"
						/>
						{#if isFourByThree && forward === 0.8}<p class="variant-caption">{v.caption}</p>{/if}
						<Button size="sm" variant="ghost" onclick={() => openPresetId(v.preset)}>
							{#snippet icon()}<Icon name="play" />{/snippet}
							Load
						</Button>
					</figure>
				{/each}
			</div>
			<p class="table-note">
				Same world, different rewards → very different “best” behavior. Policies by value iteration
				(γ = 1; γ = 0.99 for +0.1, which needs γ &lt; 1). Where all actions tie the arrow shows Up.
				<CitationTag cite={{ deck: 'rl', slide: 11 }} />
			</p>
		</Panel>

		<div class="pair">
			<Panel title="Return and discounting" id="mdp-discount">
				<DiscountPanel
					bind:gamma={discount.gamma}
					bind:k={discount.k}
					bind:rewards={discount.rewards}
				/>
				<p class="cite-line"><CitationTag cite={{ deck: 'rl', slide: 12 }} /></p>
			</Panel>
			<Panel title="Why a fixed plan isn’t enough">
				<PlanPanel {mdp} {forward} />
				<p class="cite-line"><CitationTag cite={{ deck: 'rl', slide: 8 }} /></p>
			</Panel>
		</div>

		<div class="pair">
			<Panel title="Value iteration by hand: a corridor" id="mdp-corridor">
				<CorridorPanel
					bind:squares={corridor.squares}
					bind:goal={corridor.goal}
					bind:gamma={corridor.gamma}
					bind:reward={corridor.reward}
				/>
				<p class="hint">
					Moves are certain; the Goal square is worth its value (like the +1 exit) and each row uses
					the previous row. Left from A stays put.
				</p>
				<p class="cite-line"><CitationTag cite={{ deck: 'rl', slide: 20 }} /></p>
			</Panel>
			<Panel title="Warm-up: a game show" id="mdp-show">
				<GameShowPanel bind:prizes bind:chances />
				<p class="cite-line"><CitationTag cite={{ deck: 'rl', slide: [15, 16] }} /></p>
			</Panel>
		</div>

		<Panel title="From the slides">
			<div class="notes">
				{#each NOTES as note (note.id)}
					<section class="note" aria-labelledby="note-{note.id}">
						<h3 id="note-{note.id}">{note.title}</h3>
						<CitationTag cite={note.cite} />
						<ul>
							{#each note.points as point, i (i)}
								<li>{point}</li>
							{/each}
						</ul>
						{#if note.preset}
							{@const p = note.preset}
							<Button size="sm" variant="ghost" onclick={() => openPresetId(p.id)}>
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
						<p class="q">{q.question}</p>
						<CitationTag cite={q.cite} />
						<Disclosure openSummary="Hide answer">
							<p>{q.answer}</p>
							{#if q.preset}
								{@const p = q.preset}
								<Button size="sm" onclick={() => openPresetId(p.id)}>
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
	.tool:focus {
		outline: none;
	}
	.setup {
		display: grid;
		grid-template-columns: minmax(0, 1fr);
		gap: var(--space-5);
		align-items: start;
	}
	@media (min-width: 1040px) {
		.setup {
			grid-template-columns: minmax(0, 7fr) minmax(0, 5fr);
		}
	}
	.parts {
		display: grid;
		grid-template-columns: repeat(auto-fill, minmax(7.25rem, 1fr));
		gap: var(--space-2);
		margin: 0 0 var(--space-3);
	}
	.part {
		padding: var(--space-2) var(--space-3);
		border: 1px solid var(--border);
		border-radius: var(--radius);
		background: var(--surface-2);
	}
	.part dt {
		color: var(--text-3);
		font-size: var(--text-xs);
		font-weight: 600;
	}
	.sym {
		display: block;
		color: var(--text);
		font-family: var(--font-serif);
		font-size: var(--text-base);
	}
	.part dd {
		margin: 2px 0 0;
		font-size: var(--text-sm);
	}
	.fields {
		display: flex;
		flex-wrap: wrap;
		gap: var(--space-2) var(--space-4);
		margin-bottom: var(--space-2);
	}
	.fields :global(input) {
		width: 7ch;
	}
	.hint,
	.table-note {
		margin: var(--space-2) 0 0;
		color: var(--text-2);
		font-size: var(--text-sm);
		line-height: 1.55;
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
	.disclosures {
		display: flex;
		flex-direction: column;
		gap: var(--space-2);
		margin-top: var(--space-3);
	}
	.controls {
		display: flex;
		flex-direction: column;
		align-items: flex-start;
		gap: var(--space-3);
	}
	.controls .hint {
		margin: 0;
	}
	.code {
		max-width: 100%;
		padding: var(--space-2) var(--space-3);
		border-radius: var(--radius);
		background: var(--surface-2);
		font-size: var(--text-xs);
		line-height: 1.6;
	}
	.run {
		display: flex;
		flex-direction: column;
		gap: var(--space-4);
		min-width: 0;
		scroll-margin-top: calc(56px + var(--space-4));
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
	@media (min-width: 1100px) {
		.views {
			grid-template-columns: minmax(0, 5fr) minmax(0, 6fr);
		}
	}
	.grid-area {
		display: flex;
		flex-direction: column;
		gap: var(--space-3);
	}
	.legend {
		display: flex;
		flex-wrap: wrap;
		gap: var(--space-1) var(--space-4);
		margin: 0;
		padding: 0;
		list-style: none;
		color: var(--text-2);
		font-size: var(--text-xs);
	}
	.legend li {
		display: inline-flex;
		align-items: center;
		gap: 6px;
	}
	.swatch {
		display: inline-block;
		width: 14px;
		height: 14px;
		border: 1px solid var(--border);
		border-radius: 3px;
		background: var(--surface-2);
	}
	.swatch.sel {
		box-shadow: inset 0 0 0 2px var(--accent);
	}
	.swatch.ring {
		box-shadow: inset 0 0 0 2px var(--active);
	}
	.swatch.shade {
		background: var(--tok-2-soft);
	}
	.arrow-key {
		color: var(--reject);
		font-weight: 700;
	}
	.toggles {
		display: flex;
		gap: var(--space-4);
		font-size: var(--text-sm);
	}
	.toggles label {
		display: inline-flex;
		align-items: center;
		gap: 6px;
		cursor: pointer;
	}
	.toggles input {
		accent-color: var(--accent);
	}
	.start-action {
		margin-top: var(--space-3);
		padding-top: var(--space-3);
		border-top: 1px solid var(--border);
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
	.variants {
		display: grid;
		grid-template-columns: repeat(auto-fill, minmax(10.5rem, 1fr));
		gap: var(--space-4);
	}
	.variant {
		display: flex;
		flex-direction: column;
		align-items: flex-start;
		gap: var(--space-2);
		margin: 0;
		min-width: 0;
	}
	.variant-title {
		font-size: var(--text-sm);
		font-weight: 600;
	}
	.variant :global(.world-grid) {
		width: 100%;
	}
	.variant-caption {
		margin: 0;
		color: var(--text-2);
		font-size: var(--text-xs);
	}
	.pair {
		display: grid;
		grid-template-columns: minmax(0, 1fr);
		gap: var(--space-5);
		align-items: start;
	}
	@media (min-width: 1040px) {
		.pair {
			grid-template-columns: repeat(2, minmax(0, 1fr));
		}
	}
	.pair :global(section[id]) {
		scroll-margin-top: calc(56px + var(--space-4));
	}
	.cite-line {
		margin: var(--space-3) 0 0;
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
		font-size: var(--text-sm);
	}
</style>
