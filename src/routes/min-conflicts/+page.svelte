<script lang="ts">
	import {
		Badge,
		Button,
		Callout,
		CitationTag,
		Icon,
		Kbd,
		NumberField,
		Panel,
		PresetMenu,
		SegmentedControl,
		StepControls,
		Stepper,
		TextField,
		Toggle,
		ToolPage,
		stepperKeys,
		type Preset
	} from '$lib/components/ui';
	import {
		MAX_BOARD,
		MAX_LOCAL_STEPS,
		MIN_BOARD,
		formatQueensBoard,
		parseQueensBoard,
		randomBoard
	} from '$lib/theory/csp';
	import { tool } from '$lib/tools/catalog/min-conflicts';
	import MCBoard from '$lib/tools/min-conflicts/MCBoard.svelte';
	import { MIN_CONFLICTS_PRESETS, matchPreset, presetById } from '$lib/tools/min-conflicts/presets';
	import {
		MAX_SEED,
		completeMinConflictsState,
		defaultMinConflictsState,
		isSavedMinConflictsState,
		type ChooseMode,
		type MinConflictsScenario,
		type SavedMinConflictsState
	} from '$lib/tools/min-conflicts/state';
	import {
		boardAt,
		describeEnd,
		describeLocal,
		hSeries,
		runLocal
	} from '$lib/tools/min-conflicts/view';
	import { syncToHash } from '$lib/url-state';

	const initial = defaultMinConflictsState();

	let board = $state(initial.board);
	let boardText = $state(initial.board);
	let mode = $state<ChooseMode>(initial.mode);
	let seed = $state(initial.seed);
	let columns = $state<number[]>([...initial.columns]);
	let maxSteps = $state(initial.maxSteps);
	let counts = $state(true);
	let size = $state(8);

	const scenario = $derived<MinConflictsScenario>({ board, mode, seed, columns, maxSteps });
	const run = $derived(runLocal(scenario) ?? runLocal(defaultMinConflictsState())!);
	const stepper = new Stepper(() => run.boards.length, { speed: 1.5 });
	const step = $derived(stepper.index);

	syncToHash<SavedMinConflictsState>(() => ({ ...scenario, step }), {
		validate: isSavedMinConflictsState,
		onLoad(saved) {
			const s = completeMinConflictsState(saved, presetById);
			load(s, s.step);
		}
	});
	const presetId = $derived(matchPreset(scenario)?.id ?? null);
	const preset = $derived(MIN_CONFLICTS_PRESETS.find((p) => p.id === presetId) ?? null);

	function load(s: MinConflictsScenario, at = 0) {
		stepper.pause();
		board = s.board;
		boardText = s.board;
		mode = s.mode;
		seed = s.seed;
		columns = [...s.columns];
		maxSteps = s.maxSteps;
		stepper.set(at);
	}
	function loadPreset(p: Preset<MinConflictsScenario>) {
		load(presetById(p.id)!, 0);
	}

	const boardError = $derived(parseQueensBoard(boardText).diagnostics[0]?.message);
	function editBoard(text: string) {
		boardText = text;
		const r = parseQueensBoard(text);
		if (!r.rows) return;
		board = formatQueensBoard(r.rows);
		columns = [];
		stepper.set(0);
	}

	function randomStart() {
		let next = seed;
		while (next === seed) next = 1 + Math.floor(Math.random() * 9999);
		seed = next;
		const b = formatQueensBoard(randomBoard(size, next));
		board = b;
		boardText = b;
		columns = [];
		stepper.set(0);
	}

	function pick(c: number) {
		const done = run.steps.slice(0, step).map((s) => s.column);
		columns = [...done, c];
		stepper.set(done.length + 1);
	}

	const view = $derived(boardAt(run, step));
	const hs = $derived(hSeries(run));
	const atEnd = $derived(stepper.atEnd);
	const modeOptions: { value: ChooseMode; label: string; title: string }[] = [
		{
			value: 'manual',
			label: 'Choose the column',
			title: 'Click a conflicted column to move its queen'
		},
		{
			value: 'random',
			label: 'Random conflicted column',
			title: 'Seeded random choice, as on slide 49'
		}
	];

	// The h chart.
	const W = 320;
	const H = 90;
	const chart = $derived.by(() => {
		const max = Math.max(1, ...hs);
		const dx = hs.length > 1 ? W / (hs.length - 1) : 0;
		return {
			max,
			points: hs.map((h, i) => ({ x: i * dx, y: H - (h / max) * (H - 8) - 4 }))
		};
	});
</script>

<ToolPage {tool}>
	{#snippet actions()}
		<PresetMenu
			presets={MIN_CONFLICTS_PRESETS}
			selected={presetId}
			onselect={loadPreset}
			align="end"
		/>
	{/snippet}

	<div class="tool" tabindex="-1" {@attach stepperKeys(stepper)}>
		<div class="setup">
			<Panel title="Start" subtitle="{run.boards[0].length}-queens, one queen per column">
				<div class="controls">
					<div class="board-field">
						<TextField
							label="Start board"
							description="The row of the queen in each column, left to right (1 = top), e.g. 3232."
							size="sm"
							mono
							value={boardText}
							maxlength={30}
							error={boardError}
							oninput={(e) => editBoard(e.currentTarget.value)}
						/>
					</div>
					<div class="random">
						<NumberField
							label="n"
							value={size}
							min={MIN_BOARD}
							max={MAX_BOARD}
							size="sm"
							onchange={(v) => (size = v)}
						/>
						<Button size="sm" onclick={randomStart}>
							{#snippet icon()}<Icon name="dice" />{/snippet}
							Random board
						</Button>
					</div>
				</div>
				{#if preset}
					<div class="preset-note">
						<p><strong>{preset.label}.</strong> {preset.description}</p>
						{#if preset.cite}<CitationTag cite={preset.cite} />{/if}
					</div>
				{/if}
			</Panel>
			<Panel title="Search">
				<div class="controls col">
					<SegmentedControl
						label="Conflicted variable"
						showLabel
						size="sm"
						options={modeOptions}
						value={mode}
						onchange={(v) => {
							mode = v;
							stepper.set(0);
						}}
					/>
					{#if mode === 'random'}
						<div class="random">
							<NumberField
								label="Seed"
								value={seed}
								min={0}
								max={MAX_SEED}
								size="sm"
								onchange={(v) => {
									seed = v;
									stepper.set(0);
								}}
							/>
							<NumberField
								label="Most moves"
								value={maxSteps}
								min={1}
								max={MAX_LOCAL_STEPS}
								size="sm"
								onchange={(v) => {
									maxSteps = v;
									stepper.set(0);
								}}
							/>
						</div>
					{:else}
						<p class="hint">
							Use the numbered buttons above the board to move a conflicted column’s queen.
						</p>
					{/if}
					<Toggle label="Conflicts in every square" bind:checked={counts} />
					<p class="hint">
						The queen moves to the row with the fewest conflicts in its column; ties are broken at
						random (seeded), and the current row counts too. Variables here are the columns, as on
						the slide 49 boards (the n-queens formulation of slide 8 uses rows).
					</p>
				</div>
			</Panel>
		</div>

		<section class="run" aria-label="Min-conflicts run">
			<div class="step-bar">
				<StepControls
					{stepper}
					ariaLabel="Local search moves"
					noun="Board"
					speeds={[0.5, 1, 2, 4, 8]}
				>
					{#snippet label(i)}{describeLocal(run, i, mode)}{/snippet}
				</StepControls>
			</div>
			<div class="views">
				<Panel title="Board" subtitle="h = {view.h}">
					<MCBoard
						{view}
						{counts}
						onpick={mode === 'manual' && view.h > 0 ? pick : undefined}
						label="Board {step + 1}: queens in rows {view.rows.join(', ')}; h = {view.h}."
					/>
					<p class="status">
						{#if view.h === 0}
							<Badge tone="accept">Solution</Badge> h = 0: no two queens attack each other.
						{:else if view.localMinimum}
							<Badge tone="reject">Local minimum</Badge> h = {view.h}, and no move of a single queen
							lowers it: the best gives h = {view.bestMove}.
						{:else}
							<Badge tone="info">h = {view.h}</Badge> Conflicted columns: {view.conflicted
								.map((c) => c + 1)
								.join(', ')}.
						{/if}
					</p>
				</Panel>
				<Panel title="h per move" subtitle="h = number of conflicts">
					<svg
						class="chart"
						viewBox="-8 -4 {W + 16} {H + 24}"
						role="img"
						aria-label="h after each move: {hs.join(', ')}"
					>
						<line class="axis" x1="0" y1={H} x2={W} y2={H} />
						<polyline class="line" points={chart.points.map((p) => `${p.x},${p.y}`).join(' ')} />
						{#each chart.points as p, i (i)}
							<circle
								class={['dot', { on: i === step }]}
								cx={p.x}
								cy={p.y}
								r={i === step ? 5 : 3}
							/>
						{/each}
						<text class="lab" x="0" y={H + 16}>start</text>
						<text class="lab end" x={W} y={H + 16}>{hs.length - 1} moves</text>
					</svg>
					<p class="series">
						h: {hs.length <= 30
							? hs.join(' → ')
							: `${hs.slice(0, 12).join(' → ')} → … → ${hs.at(-1)}`}
					</p>
					{#if atEnd}
						<p class="result" role="status">{describeEnd(run, mode)}</p>
					{/if}
				</Panel>
			</div>
			{#if run.steps.length === 0 && view.h > 0 && mode === 'random'}
				<Callout tone="info">No moves yet.</Callout>
			{/if}
			<p class="keys">
				With focus in the tool: <Kbd>←</Kbd>
				<Kbd>→</Kbd> previous and next board, <Kbd>Home</Kbd>
				<Kbd>End</Kbd> first and last, <Kbd>Space</Kbd> play or pause.
			</p>
		</section>

		<Panel title="From the slides">
			<ul class="notes">
				<li>
					Start with “complete” states, i.e., all variables assigned; allow states with unsatisfied
					constraints.
				</li>
				<li>Attempt to improve states by reassigning variable values.</li>
				<li>
					Hill-climbing search: in each iteration, randomly select any conflicted variable and
					choose the value that violates the fewest constraints, i.e., attempt to greedily minimize
					the total number of violated constraints.
				</li>
				<li>Problem: local minima.</li>
			</ul>
			<p class="cite"><CitationTag cite={{ deck: 'csp', slide: [49, 51] }} /></p>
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
	.setup,
	.views {
		display: grid;
		grid-template-columns: minmax(0, 1fr);
		gap: var(--space-5);
		align-items: start;
	}
	@media (min-width: 1040px) {
		.setup,
		.views {
			grid-template-columns: minmax(0, 1fr) minmax(0, 1fr);
		}
	}
	.controls {
		display: flex;
		flex-wrap: wrap;
		align-items: flex-end;
		gap: var(--space-3) var(--space-4);
	}
	.controls.col {
		flex-direction: column;
		align-items: flex-start;
	}
	.board-field {
		flex: 1 1 14rem;
		max-width: 20rem;
	}
	.random {
		display: flex;
		flex-wrap: wrap;
		align-items: flex-end;
		gap: var(--space-2) var(--space-3);
	}
	.random :global(input) {
		width: 4.5rem;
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
	.status {
		display: flex;
		flex-wrap: wrap;
		align-items: baseline;
		gap: var(--space-2);
		margin: var(--space-3) 0 0;
		font-size: var(--text-sm);
	}
	.chart {
		display: block;
		width: 100%;
		max-width: 28rem;
		height: auto;
	}
	.axis {
		stroke: var(--border-strong);
	}
	.line {
		fill: none;
		stroke: var(--accent);
		stroke-width: 2;
	}
	.dot {
		fill: var(--accent);
	}
	.dot.on {
		fill: var(--active);
	}
	.lab {
		fill: var(--text-3);
		font-size: 11px;
	}
	.lab.end {
		text-anchor: end;
	}
	.series {
		margin: var(--space-2) 0 0;
		font-family: var(--font-mono);
		font-size: var(--text-sm);
		overflow-wrap: anywhere;
	}
	.result {
		margin: var(--space-3) 0 0;
		padding: var(--space-2) var(--space-3);
		border-left: 3px solid var(--accent);
		background: var(--accent-soft);
		font-size: var(--text-sm);
	}
	.keys {
		margin: 0;
		color: var(--text-3);
		font-size: var(--text-sm);
	}
	@media (hover: none) {
		.keys {
			display: none;
		}
	}
	.notes {
		margin: 0;
		padding-left: 1.2rem;
		font-size: var(--text-sm);
		line-height: 1.55;
	}
	.cite {
		margin: var(--space-2) 0 0;
	}
</style>
