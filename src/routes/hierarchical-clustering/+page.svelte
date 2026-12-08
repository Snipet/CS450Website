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
		Select,
		StepControls,
		Stepper,
		ToolPage,
		stepperKeys,
		type Preset
	} from '$lib/components/ui';
	import { hasErrors } from '$lib/theory/diagnostics';
	import {
		LINKAGES,
		LINKAGE_NAMES,
		MAX_HIER_POINTS,
		agglomerate,
		clusterLabel,
		cutAssignment,
		cutClusters,
		cutRange,
		linkageUsesCoordinates,
		parsePointsText,
		type Linkage
	} from '$lib/theory/clustering';
	import { tool } from '$lib/tools/catalog/hierarchical-clustering';
	import Dendrogram from '$lib/tools/hierarchical-clustering/Dendrogram.svelte';
	import ProximityMatrix from '$lib/tools/hierarchical-clustering/ProximityMatrix.svelte';
	import { LINKAGE_NOTES, NOTES, QUESTIONS } from '$lib/tools/hierarchical-clustering/content';
	import {
		currentMerge,
		cutHeight,
		dendrogramLayout,
		mergesDone
	} from '$lib/tools/hierarchical-clustering/dendrogram';
	import { describeStep, updateText } from '$lib/tools/hierarchical-clustering/describe';
	import { outlinePath, type Pt } from '$lib/tools/hierarchical-clustering/hull';
	import {
		HIER_PRESETS,
		matchPreset,
		presetById,
		presetWithText
	} from '$lib/tools/hierarchical-clustering/presets';
	import {
		PARSE_OPTIONS,
		completeHierState,
		defaultHierState,
		isSavedHierState,
		type HierScenario
	} from '$lib/tools/hierarchical-clustering/state';
	import {
		clusterDepths,
		labelOf,
		matrixDigits,
		mergeSegments,
		runHier,
		stepDigits
	} from '$lib/tools/hierarchical-clustering/view';
	import PointsEditor from '$lib/tools/k-means/PointsEditor.svelte';
	import Pseudocode from '$lib/tools/k-means/Pseudocode.svelte';
	import ScatterPlot from '$lib/tools/k-means/ScatterPlot.svelte';
	import { coord, fixed } from '$lib/tools/k-means/format';
	import {
		clusterColor,
		clusterShape,
		clusterSoft,
		crossPath,
		dataBounds,
		markerPath
	} from '$lib/tools/k-means/plot';
	import { AGGLOMERATIVE_CODE } from '$lib/tools/k-means/pseudocode';
	import { syncToHash } from '$lib/url-state';

	const initial = defaultHierState();

	let text = $state(initial.points);
	let validText = $state(initial.points);
	let linkage = $state<Linkage>(initial.linkage);
	let k = $state(initial.k);

	const parsed = $derived(parsePointsText(text, PARSE_OPTIONS));
	const textHasErrors = $derived(hasErrors(parsed.diagnostics));
	const data = $derived(parsePointsText(validText, PARSE_OPTIONS).data!);
	const run = $derived(runHier(data, linkage));
	const result = $derived(run.result);
	const n = $derived(result.n || data.matrix?.length || data.points.length);
	const kk = $derived(Math.max(1, Math.min(k, Math.max(1, result.n))));

	const stepper = new Stepper(() => result.steps.length, { speed: 1.2 });
	const step = $derived(stepper.index);
	const current = $derived(result.steps[step]);
	const done = $derived(mergesDone(result, current));
	const merge = $derived(currentMerge(current));
	const layout = $derived(dendrogramLayout(result));
	const digits = $derived(
		matrixDigits([...result.base.flat(), ...result.merges.map((m) => m.height)])
	);
	/** Decimals of the current step's matrix and sentences. */
	const sd = $derived(stepDigits(run, step));
	const assignment = $derived(result.n ? cutAssignment(result, kk) : []);
	const clusters = $derived(result.n ? cutClusters(result, kk) : []);
	const range = $derived(result.n ? cutRange(result, kk) : null);
	const cut = $derived(cutHeight(range, layout.top));

	syncToHash(
		() => {
			const preset = presetWithText(validText)?.id;
			return { preset, points: preset ? undefined : validText, linkage, k, step };
		},
		{
			validate: isSavedHierState,
			onLoad(saved) {
				const s = completeHierState(saved);
				load(s, s.step);
			}
		}
	);

	const scenario = $derived<HierScenario>({ points: validText, linkage, k });
	const presetId = $derived(matchPreset(scenario)?.id ?? null);
	const preset = $derived(presetId ? presetById(presetId) : undefined);

	function load(s: HierScenario, at = 0) {
		stepper.pause();
		text = s.points;
		validText = s.points;
		linkage = s.linkage;
		k = s.k;
		stepper.set(at);
	}

	function loadPreset(p: Preset<HierScenario>) {
		load(p.value, 0);
	}

	async function openPreset(id: string) {
		const p = presetById(id);
		if (!p) return;
		loadPreset(p);
		await tick();
		const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
		runArea?.scrollIntoView({ block: 'start', behavior: reduce ? 'auto' : 'smooth' });
	}

	function change(apply: () => void) {
		const end = stepper.total > 1 && stepper.atEnd;
		apply();
		if (end) stepper.last();
	}

	function editText(value: string) {
		text = value;
		if (hasErrors(parsePointsText(value, PARSE_OPTIONS).diagnostics) || value === validText) return;
		change(() => (validText = value));
	}

	const linkageOptions = LINKAGES.map((l) => ({ value: l, label: LINKAGE_NAMES[l] }));
	const note = $derived(LINKAGE_NOTES[linkage]);
	const hasPoints = $derived(data.points.length > 0);
	const sourceText = $derived(
		linkageUsesCoordinates(linkage)
			? 'computed from the coordinates (Euclidean distances between points and centroids)'
			: data.matrix
				? 'the proximity matrix in the text'
				: 'Euclidean distances computed from the coordinates'
	);
	const dataSubtitle = $derived(
		`${n} point${n === 1 ? '' : 's'}${data.matrix ? ' · proximity matrix' : ''}${
			hasPoints ? '' : ' · no coordinates'
		}`
	);

	const phase = $derived(
		!current
			? 'no run'
			: current.kind === 'init'
				? `${result.n} clusters`
				: current.kind === 'done'
					? 'one cluster'
					: `merge ${merge! + 1} of ${result.merges.length}`
	);
	const codeLine = $derived(
		!current
			? null
			: current.kind === 'init'
				? 1
				: current.kind === 'merge'
					? 4
					: current.kind === 'update'
						? 5
						: 6
	);

	// Scatter plot: clusters formed so far as nested outlines, the current merge's lines.
	const depths = $derived(clusterDepths(result));
	/** Merged clusters so far, outermost first so inner outlines stay visible. */
	const formed = $derived(
		result.merges.slice(0, done).sort((a, b) => depthOf(b.cluster) - depthOf(a.cluster))
	);
	function depthOf(id: number) {
		return depths[id] ?? 0;
	}
	const segments = $derived(
		merge !== null ? mergeSegments(run, merge) : { lines: [], centroids: [] }
	);
	const bounds = $derived(dataBounds(data.points, 0.12));

	let runArea = $state<HTMLElement>();

	function jumpToMerge(i: number) {
		const at = result.steps.findIndex((s) => s.kind === 'merge' && s.merge === i);
		if (at >= 0) {
			stepper.pause();
			stepper.set(at);
		}
	}

	// Every linkage on the same input, for the comparison table.
	const comparison = $derived(
		LINKAGES.map((l) => ({
			linkage: l,
			result: linkageUsesCoordinates(l) && !hasPoints ? null : agglomerate(run.input, l)
		}))
	);
	/** Decimals per column (each linkage's merge heights). */
	const compareDigits = $derived(
		comparison.map((c) => (c.result ? matrixDigits(c.result.merges.map((m) => m.height)) : 2))
	);

	const cutText = $derived.by(() => {
		if (!result.n) return '';
		if (kk === result.n)
			return `Below the first merge (height ${fixed(result.merges[0]?.height ?? 0, digits)}) every point is its own cluster.`;
		if (kk === 1) return 'Above the last merge all points form one cluster.';
		if (!range)
			return `No single height gives exactly ${kk} clusters here (merges ${result.n - kk} and ${result.n - kk + 1} are at the same height or out of order); the cut undoes the last ${kk - 1} merges.`;
		return `A cut between heights ${fixed(range[0], digits)} and ${fixed(range[1], digits)} undoes the last ${kk - 1} merge${kk === 2 ? '' : 's'}.`;
	});
</script>

<ToolPage {tool}>
	{#snippet actions()}
		<PresetMenu presets={HIER_PRESETS} selected={presetId} onselect={loadPreset} align="end" />
	{/snippet}

	<div class="tool" tabindex="-1" {@attach stepperKeys(stepper)}>
		<div class="setup">
			<Panel title="Data" subtitle={dataSubtitle}>
				{#if preset}
					<div class="preset-note">
						<p><strong>{preset.label}.</strong> {preset.description}</p>
						{#if preset.cite}<CitationTag cite={preset.cite} />{/if}
					</div>
				{/if}
				<p class="hint">Proximities: {sourceText}.</p>
				<div class="disclosures">
					<Disclosure
						summary="Edit points and distances"
						openSummary="Hide points text"
						variant="boxed"
					>
						<PointsEditor
							{text}
							diagnostics={parsed.diagnostics}
							oninput={editText}
							matrix
							maxPoints={MAX_HIER_POINTS}
							label="Points and proximity matrix"
						/>
					</Disclosure>
				</div>
			</Panel>

			<Panel title="Cluster proximity" subtitle={LINKAGE_NAMES[linkage]}>
				<div class="controls">
					<div class="row">
						<Select
							label="Cluster proximity"
							size="sm"
							options={linkageOptions}
							value={linkage}
							onchange={(v) => change(() => (linkage = v))}
						/>
						<NumberField
							label="Cut into k clusters"
							size="sm"
							value={kk}
							min={1}
							max={Math.max(1, result.n)}
							onchange={(v) => (k = v)}
						/>
					</div>
					<div class="linkage-note">
						<p>
							{note.definition}{#if note.view}
								<span class="view">({note.view})</span>{/if}
						</p>
						{#if note.pros.length || note.cons.length}
							<ul>
								{#each note.pros as p (p)}<li class="pro">Pro: {p}</li>{/each}
								{#each note.cons as c (c)}<li class="con">Con: {c}</li>{/each}
							</ul>
						{/if}
						<CitationTag cite={note.cite} />
					</div>
					<p class="hint">
						Ties: the pair that comes first in the matrix (rows and columns ordered by smallest
						point, scanned row by row) is merged.
					</p>
				</div>
			</Panel>
		</div>

		<section class="run" aria-label="Agglomerative clustering run" bind:this={runArea}>
			<div class="step-bar">
				<StepControls {stepper} ariaLabel="Clustering steps" speeds={[0.5, 1, 2, 4]}>
					{#snippet label(i)}{describeStep(run, i, stepDigits(run, i))}{/snippet}
				</StepControls>
			</div>

			{#if textHasErrors}
				<Callout tone="warn">
					The points text has errors (listed under the editor). The views show the last text without
					errors.
				</Callout>
			{/if}
			{#each result.diagnostics as d, i (i)}
				<Callout tone="error">{d.message}</Callout>
			{/each}

			{#if result.n}
				<div class="views">
					<div class="main">
						<Panel title="Proximity matrix" subtitle={phase}>
							<ProximityMatrix {run} {step} digits={sd} />
							{#if current?.kind === 'update' && current.updates?.length}
								<h3 class="sub">
									New entries for {labelOf(run, result.merges[current.merge!].cluster)}
								</h3>
								<ul class="updates">
									{#each current.updates as u (u.other)}
										<li class="mono">
											{updateText(run, result.merges[current.merge!].cluster, u, sd)}
										</li>
									{/each}
								</ul>
							{:else if current?.kind === 'merge'}
								<p class="hint">
									Highlighted: the smallest entry{result.merges[merge!].ties.length
										? '; outlined: entries tied with it'
										: ''}.
								</p>
							{/if}
							{#if linkage === 'ward'}
								<p class="hint">
									Ward: each entry is the increase in total SSE if the two clusters merge.
								</p>
							{/if}
						</Panel>

						<Panel title="Dendrogram" subtitle="{done} of {result.merges.length} merges">
							<Dendrogram
								{layout}
								names={run.short}
								{done}
								current={merge}
								{cut}
								cutClusters={assignment}
								k={kk}
								{digits}
								ariaLabel="Dendrogram: leaves {result.order
									.map((p) => run.short[p])
									.join(' ')}; {done} of {result.merges
									.length} merges done; merge heights {result.merges
									.map((m) => fixed(m.height, digits))
									.join(', ')}."
							/>
							<ul class="legend">
								<li><span class="key done"></span> merged so far</li>
								<li><span class="key cur"></span> this step’s merge</li>
								<li><span class="key later"></span> later merges</li>
								<li><span class="key cut"></span> cut into k = {kk} clusters (leaf colors)</li>
							</ul>
						</Panel>
					</div>

					<div class="side">
						<Panel title="Pseudocode" subtitle="agglomerative clustering">
							<Pseudocode
								title="Agglomerative clustering"
								lines={AGGLOMERATIVE_CODE}
								current={codeLine}
							/>
							<p class="code-cite"><CitationTag cite={{ deck: 'clustering', slide: 34 }} /></p>
						</Panel>

						{#if hasPoints}
							<Panel title="Points" subtitle="nested clusters" padding="none">
								<div class="figure">
									<ScatterPlot
										points={data.points}
										style={(i) => ({
											color: clusterColor(assignment[i] ?? 0),
											shape: clusterShape(assignment[i] ?? 0),
											r: 5
										})}
										tag={(i) => run.short[i]}
										title={(i) => `${run.names[i]} ${coord(data.points[i], 3)}`}
										{bounds}
										frameOptions={{ equal: true, minRatio: 0.5, maxRatio: 1, width: 420 }}
										xLabel={data.xLabel}
										yLabel={data.yLabel}
										ariaLabel="Points with outlines around the {formed.length} clusters merged so far; colors: the {kk} clusters of the cut."
									>
										{#snippet under(frame)}
											{#each formed as m (m.cluster)}
												{@const members = result.clusters[m.cluster].members}
												{@const pts = members.map(
													(i) => [frame.sx(data.points[i][0]), frame.sy(data.points[i][1])] as Pt
												)}
												<path
													class={['outline', { cur: m.step - 1 === merge }]}
													d={outlinePath(pts, 7 + 6 * (depths[m.cluster] - 1))}
												/>
											{/each}
										{/snippet}
										{#snippet over(frame)}
											{#each segments.lines as [a, b], i (i)}
												<line
													class={['link-line', { thin: segments.lines.length > 1 }]}
													x1={frame.sx(a[0])}
													y1={frame.sy(a[1])}
													x2={frame.sx(b[0])}
													y2={frame.sy(b[1])}
												/>
											{/each}
											{#each segments.centroids as c, i (i)}
												<path class="cmark" d={crossPath(frame.sx(c[0]), frame.sy(c[1]), 6)} />
											{/each}
										{/snippet}
									</ScatterPlot>
								</div>
								<p class="plot-note">
									Outlines: the clusters merged so far{merge !== null
										? `; the line${segments.lines.length > 1 ? 's' : ''} show${segments.lines.length > 1 ? '' : 's'} ${
												linkage === 'min'
													? 'the closest pair (MIN)'
													: linkage === 'max'
														? 'the farthest pair (MAX)'
														: linkage === 'average'
															? 'every pair (group average)'
															: 'the two centroids'
											} of this merge`
										: ''}. Colors: the {kk} clusters of the cut.
								</p>
							</Panel>
						{:else}
							<Panel title="Points">
								<p class="hint">The text has only a proximity matrix, so there is no plot.</p>
							</Panel>
						{/if}

						<Panel title="Merges" subtitle="{result.merges.length} in all">
							<ol class="merges">
								{#each result.merges as m, i (i)}
									<li class={{ cur: i === merge, later: i >= done && i !== merge }}>
										<button type="button" class="merge-btn" onclick={() => jumpToMerge(i)}>
											<span class="mono">{labelOf(run, m.left)} + {labelOf(run, m.right)}</span>
											<span class="h">{fixed(m.height, digits)}</span>
										</button>
									</li>
								{/each}
							</ol>
						</Panel>
					</div>
				</div>
			{/if}

			<p class="keys">
				With focus in the tool: <Kbd>←</Kbd>
				<Kbd>→</Kbd> previous and next step, <Kbd>Home</Kbd>
				<Kbd>End</Kbd> first and last step, <Kbd>Space</Kbd> play or pause.
			</p>
		</section>

		{#if result.n}
			<div class="after">
				<Panel title="Cut into {kk} cluster{kk === 1 ? '' : 's'}" subtitle="the dendrogram cut">
					<ul class="clusters">
						{#each clusters as members, c (c)}
							<li>
								<svg width="14" height="14" viewBox="0 0 14 14" aria-hidden="true">
									<path
										d={markerPath(clusterShape(c), 7, 7, 4.5)}
										style="fill: {clusterColor(c)}"
									/>
								</svg>
								<span class="chip mono" style="--s: {clusterSoft(c)}"
									>{clusterLabel(members, run.short, 12)}</span
								>
							</li>
						{/each}
					</ul>
					<p class="hint">{cutText}</p>
					<p class="code-cite">
						Any desired number of clusters can be obtained by cutting the dendrogram at the proper
						level. <CitationTag cite={{ deck: 'clustering', slide: 33 }} />
					</p>
				</Panel>

				<Panel title="Time and space" subtitle="n = {result.n}">
					<dl class="facts">
						<div>
							<dt>Proximity matrix</dt>
							<dd>
								{result.n} × {result.n}, {(result.n * (result.n - 1)) / 2} distinct entries: space O(n²)
							</dd>
						</div>
						<div>
							<dt>Merges</dt>
							<dd>
								{result.merges.length} (n − 1; the slide counts n steps), each searching the matrix: time
								O(n³)
							</dd>
						</div>
					</dl>
					<p class="code-cite"><CitationTag cite={{ deck: 'clustering', slide: [41, 43] }} /></p>
				</Panel>
			</div>

			<Panel title="Compare cluster proximities" subtitle="the same input, every merge">
				<!-- svelte-ignore a11y_no_noninteractive_tabindex -->
				<div class="table-wrap" tabindex="0" role="region" aria-label="Compare cluster proximities">
					<table class="compare">
						<thead>
							<tr>
								<th scope="col">Merge</th>
								{#each comparison as c (c.linkage)}
									<th scope="col" class={{ on: c.linkage === linkage }}
										>{LINKAGE_NAMES[c.linkage]}</th
									>
								{/each}
							</tr>
						</thead>
						<tbody>
							{#each result.merges as m, i (i)}
								<tr>
									<th scope="row">{m.step}</th>
									{#each comparison as c, ci (c.linkage)}
										<td class={{ on: c.linkage === linkage }}>
											{#if c.result}
												{@const mm = c.result.merges[i]}
												<span class="mono"
													>{clusterLabel(c.result.clusters[mm.cluster].members, run.short, 6)}</span
												>
												<span class="h">{fixed(mm.height, compareDigits[ci])}</span>
											{:else}
												<span class="na">needs coordinates</span>
											{/if}
										</td>
									{/each}
								</tr>
							{/each}
						</tbody>
					</table>
				</div>
				<p class="hint">
					Each cell: the cluster formed and the merge height. MIN, MAX and group average use {data.matrix
						? 'the matrix in the text'
						: 'Euclidean distances of the points'}; centroid distance and Ward use the coordinates;
					Ward’s heights are increases in SSE.
					<CitationTag cite={{ deck: 'clustering', slide: 39 }} />
				</p>
			</Panel>
		{/if}

		<Panel title="From the slides">
			<div class="notes">
				{#each NOTES as n (n.id)}
					<section class="note" aria-labelledby="note-{n.id}">
						<h3 id="note-{n.id}">{n.title}</h3>
						<CitationTag cite={n.cite} />
						<ul>
							{#each n.points as p, i (i)}<li>{p}</li>{/each}
						</ul>
						{#if n.preset}
							{@const p = n.preset}
							<Button size="sm" variant="ghost" onclick={() => openPreset(p.id)}>
								{#snippet icon()}<Icon name="play" />{/snippet}
								Load “{p.label}”
							</Button>
						{/if}
					</section>
				{/each}
				<section class="note" aria-labelledby="note-proximity">
					<h3 id="note-proximity">Cluster proximity</h3>
					<CitationTag cite={{ deck: 'clustering', slide: [35, 40] }} />
					<ul>
						{#each LINKAGES as l (l)}
							<li>{LINKAGE_NOTES[l].definition}</li>
						{/each}
					</ul>
				</section>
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
							{#if q.presets}
								<div class="q-presets">
									{#each q.presets as p (p.id)}
										<Button size="sm" onclick={() => openPreset(p.id)}>
											{#snippet icon()}<Icon name="play" />{/snippet}
											{p.label}
										</Button>
									{/each}
								</div>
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
	.setup,
	.after {
		display: grid;
		grid-template-columns: minmax(0, 1fr);
		gap: var(--space-5);
		align-items: start;
	}
	@media (min-width: 1040px) {
		.setup,
		.after {
			grid-template-columns: minmax(0, 1fr) minmax(0, 1fr);
		}
	}
	.preset-note {
		display: flex;
		flex-direction: column;
		align-items: flex-start;
		gap: var(--space-1);
		margin-bottom: var(--space-3);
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
		margin-top: var(--space-3);
	}
	.controls {
		display: flex;
		flex-direction: column;
		align-items: flex-start;
		gap: var(--space-3);
	}
	.row {
		display: flex;
		flex-wrap: wrap;
		align-items: flex-end;
		gap: var(--space-3);
		max-width: 100%;
	}
	.linkage-note {
		display: flex;
		flex-direction: column;
		align-items: flex-start;
		gap: var(--space-1);
		padding: var(--space-2) var(--space-3);
		border-radius: var(--radius);
		background: var(--surface-2);
		font-size: var(--text-sm);
	}
	.linkage-note p {
		margin: 0;
	}
	.linkage-note ul {
		margin: 0;
		padding-left: 1.1rem;
	}
	.view {
		color: var(--text-3);
	}
	.pro {
		color: var(--accept);
	}
	.con {
		color: var(--reject);
	}
	.hint {
		margin: 0;
		color: var(--text-2);
		font-size: var(--text-sm);
		line-height: 1.5;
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
	@media (min-width: 1100px) {
		.views {
			grid-template-columns: minmax(0, 7fr) minmax(0, 5fr);
		}
	}
	.main,
	.side {
		display: flex;
		flex-direction: column;
		gap: var(--space-4);
		min-width: 0;
	}
	.sub {
		margin: var(--space-3) 0 var(--space-1);
		font-family: var(--font-sans);
		font-size: var(--text-sm);
		font-weight: 600;
	}
	.updates {
		display: flex;
		flex-direction: column;
		gap: 2px;
		margin: 0;
		padding-left: 1.1rem;
		font-size: var(--text-sm);
		overflow-wrap: anywhere;
	}
	.mono {
		font-family: var(--font-mono);
		font-size: 0.92em;
	}
	.figure {
		padding: 0 var(--space-3) var(--space-2);
	}
	.outline {
		fill: var(--explored-soft);
		fill-opacity: 0.35;
		stroke: var(--explored);
		stroke-width: 1.3;
	}
	.outline.cur {
		fill: var(--active-soft);
		fill-opacity: 0.5;
		stroke: var(--active);
		stroke-width: 2.2;
	}
	.link-line {
		stroke: var(--active);
		stroke-width: 2.5;
		stroke-linecap: round;
	}
	.link-line.thin {
		stroke-width: 1;
		opacity: 0.8;
	}
	.cmark {
		stroke: var(--active);
		stroke-width: 2.4;
		stroke-linecap: round;
	}
	.plot-note {
		margin: 0 var(--space-4) var(--space-3);
		color: var(--text-2);
		font-size: var(--text-sm);
	}
	.legend {
		display: flex;
		flex-wrap: wrap;
		gap: var(--space-1) var(--space-4);
		margin: var(--space-2) 0 0;
		padding: 0;
		list-style: none;
		color: var(--text-2);
		font-size: var(--text-sm);
	}
	.legend li {
		display: inline-flex;
		align-items: center;
		gap: 6px;
	}
	.key {
		display: inline-block;
		width: 20px;
		height: 0;
		border-top: 2px solid var(--explored);
	}
	.key.cur {
		border-top: 3px solid var(--active);
	}
	.key.later {
		border-top: 1.5px dashed var(--border-strong);
	}
	.key.cut {
		border-top: 2px dashed var(--reject);
	}
	.code-cite {
		margin: var(--space-2) 0 0;
		color: var(--text-3);
		font-size: var(--text-xs);
		line-height: 1.6;
	}
	.merges {
		display: flex;
		flex-direction: column;
		gap: 2px;
		margin: 0;
		padding-left: 1.4rem;
		font-size: var(--text-sm);
	}
	.merges li.later {
		color: var(--text-3);
	}
	.merges li.cur {
		border-radius: var(--radius-sm);
		background: var(--active-soft);
	}
	.merge-btn {
		display: flex;
		justify-content: space-between;
		gap: var(--space-3);
		width: 100%;
		padding: 2px var(--space-2);
		border: none;
		border-radius: var(--radius-sm);
		background: none;
		color: inherit;
		font: inherit;
		text-align: left;
		cursor: pointer;
	}
	.merge-btn:hover {
		background: var(--surface-2);
	}
	.h {
		font-variant-numeric: tabular-nums;
	}
	.clusters {
		display: flex;
		flex-wrap: wrap;
		gap: var(--space-2) var(--space-3);
		margin: 0 0 var(--space-2);
		padding: 0;
		list-style: none;
	}
	.clusters li {
		display: inline-flex;
		align-items: center;
		gap: 5px;
	}
	.chip {
		padding: 1px 6px;
		border-radius: var(--radius-sm);
		background: var(--s);
	}
	.facts {
		display: grid;
		gap: var(--space-2);
		margin: 0;
		font-size: var(--text-sm);
	}
	.facts dt {
		color: var(--text-3);
		font-size: var(--text-xs);
		font-weight: 600;
	}
	.facts dd {
		margin: 0;
	}
	.table-wrap {
		/* Contains visually hidden text, which is absolutely positioned. */
		position: relative;
		max-width: 100%;
		overflow-x: auto;
	}
	.compare {
		width: 100%;
		font-size: var(--text-sm);
		font-variant-numeric: tabular-nums;
	}
	.compare th,
	.compare td {
		padding: 4px var(--space-2);
		border-bottom: 1px solid var(--border);
		text-align: left;
		white-space: nowrap;
		vertical-align: top;
	}
	.compare thead th {
		color: var(--text-3);
		font-size: var(--text-xs);
		font-weight: 600;
		white-space: normal;
	}
	.compare .on {
		background: var(--accent-soft);
	}
	.compare td .h {
		margin-left: var(--space-2);
		color: var(--text-2);
	}
	.na {
		color: var(--text-3);
		font-size: var(--text-xs);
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
		font-size: var(--text-sm);
	}
	.q-presets {
		display: flex;
		flex-wrap: wrap;
		gap: var(--space-2);
	}
</style>
