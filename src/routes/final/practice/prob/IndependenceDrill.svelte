<!--
@component
Independence practice in a Bayesian network (the burglar alarm network or a
random one): is X conditionally independent of Y given the observed set Z?
For each path between X and Y, the pattern at each inner node and whether it
blocks the path; then Yes or No. "Show answer" lists every path with each
triple's reason, marks the paths in the drawing, and links to the Bayesian
networks tool.
-->
<script lang="ts">
	import Button from '$lib/components/ui/Button.svelte';
	import Callout from '$lib/components/ui/Callout.svelte';
	import CitationTag from '$lib/components/ui/CitationTag.svelte';
	import Icon from '$lib/components/ui/Icon.svelte';
	import SegmentedControl from '$lib/components/ui/SegmentedControl.svelte';
	import Select from '$lib/components/ui/Select.svelte';
	import NetworkGraph, {
		type EdgeLook,
		type NodeLook
	} from '$lib/tools/bayes-net/NetworkGraph.svelte';
	import { networkPositions, networkScene } from '$lib/tools/bayes-net/scene';
	import { listText } from '$lib/tools/bayes-net/view';
	import { toolLink } from '$lib/tools/links';
	import type { TriplePattern } from '$lib/theory/probability';
	import { feedbackTone } from './answers';
	import {
		PATTERNS,
		PATTERN_NAMES,
		explain,
		gradeIndependence,
		independenceDrill,
		independenceFeedback,
		pathArcs,
		pathText,
		questionTexts,
		type IndependenceGrade,
		type IndependenceSource
	} from './independence-drill';

	type Pattern = TriplePattern | '';
	type Block = 'blocked' | 'active' | '';

	let source = $state<IndependenceSource>('burglary');
	let seed = $state(1);
	let independent = $state<'' | 'yes' | 'no'>('');
	let patterns = $state<Pattern[]>(independenceDrill(1, 'burglary').triples.map(() => ''));
	let blocked = $state<Block[]>(independenceDrill(1, 'burglary').triples.map(() => ''));
	let grade = $state<IndependenceGrade | null>(null);
	let revealed = $state(false);

	const drill = $derived(independenceDrill(seed, source));
	const q = $derived(drill.question);
	const texts = $derived(questionTexts(q));
	const explanation = $derived(explain(drill));
	const scene = $derived(networkScene(drill.net, networkPositions(drill.net)));
	const href = $derived(
		toolLink('bayes-net', {
			network: drill.text,
			tab: 'independence',
			xs: [q.x],
			ys: [q.y],
			given: q.given
		})
	);
	const rules = $derived(
		q.given.length
			? `For each path between ${q.x} and ${q.y} (arcs in either direction), name the pattern at each inner node and say whether that triple blocks the path given the observed nodes. A path is active when no triple blocks it; ${q.x} and ${q.y} are conditionally independent given the observed nodes when every path is blocked. A common effect lets the path through when it or one of its descendants is observed (the descendant case is the textbook’s rule; the slides show only the observed node).`
			: `For each path between ${q.x} and ${q.y} (arcs in either direction), name the pattern at each inner node and say whether that triple blocks the path when nothing is observed. A path is active when no triple blocks it; ${q.x} and ${q.y} are independent when every path is blocked.`
	);
	const lines = $derived(grade ? independenceFeedback(drill, grade) : null);
	const tone = $derived(lines ? feedbackTone(lines) : 'info');
	const wrongPatterns = $derived(new Set(grade?.patterns.wrong ?? []));
	const wrongBlocked = $derived(new Set(grade?.blocked.wrong ?? []));

	/** Arcs on the paths after "Show answer": active if on an active path, else blocked. */
	const arcs = $derived(pathArcs(drill.paths));

	const sourceOptions = [
		{ value: 'burglary' as const, label: 'Burglar alarm' },
		{ value: 'generated' as const, label: 'Random network' }
	];
	const patternOptions = [
		{ value: '' as Pattern, label: '—' },
		...PATTERNS.map((p) => ({
			value: p as Pattern,
			label: PATTERN_NAMES[p][0].toUpperCase() + PATTERN_NAMES[p].slice(1)
		}))
	];
	const blockOptions = [
		{ value: 'active' as const, label: 'Active' },
		{ value: 'blocked' as const, label: 'Blocked' }
	];
	const yesNo = [
		{ value: 'yes' as const, label: 'Yes' },
		{ value: 'no' as const, label: 'No' }
	];

	function reset() {
		independent = '';
		patterns = drill.triples.map(() => '');
		blocked = drill.triples.map(() => '');
		grade = null;
		revealed = false;
	}

	function next() {
		seed++;
		reset();
	}

	function submit() {
		grade = gradeIndependence(drill, {
			independent: independent === '' ? null : independent === 'yes',
			patterns: patterns.map((p) => (p === '' ? null : p)),
			blocked: blocked.map((b) => (b === '' ? null : b === 'blocked'))
		});
	}

	function look(name: string): NodeLook {
		return {
			ring: name === q.x ? 'x' : name === q.y ? 'y' : null,
			fill: q.given.includes(name) ? 'given' : null
		};
	}

	function edgeLook(from: string, to: string): EdgeLook {
		if (!revealed) return null;
		return arcs.get(`${from}→${to}`) ?? 'faded';
	}

	function nodeLabel(name: string): string {
		if (name === q.x) return `${name} (X)`;
		if (name === q.y) return `${name} (Y)`;
		return q.given.includes(name) ? `${name} (observed)` : name;
	}

	/** Index of the first asked triple of path `p`. */
	const firstTriple = (p: number) => drill.triples.findIndex((t) => t.path === p);
</script>

<div class="drill">
	<div class="controls">
		<SegmentedControl
			label="Network"
			options={sourceOptions}
			bind:value={source}
			size="sm"
			onchange={reset}
		/>
		<Button size="sm" onclick={next}>
			{#snippet icon()}<Icon name="dice" size={15} />{/snippet}
			New problem
		</Button>
	</div>

	<p class="prompt">
		{texts.question}
		{texts.equation}
	</p>
	<p class="rules">
		{rules}
	</p>

	<div class="graph">
		<NetworkGraph
			{scene}
			fit
			ariaLabel="Bayesian network with nodes {drill.net.nodes
				.map((n) => n.name)
				.join(', ')}. X is {q.x}, Y is {q.y}, observed: {q.given.length
				? listText(q.given)
				: 'none'}."
			{look}
			{edgeLook}
			{nodeLabel}
		/>
		<ul class="legend" aria-hidden="true">
			<li><span class="swatch ring-x"></span>X = {q.x}</li>
			<li><span class="swatch ring-y"></span>Y = {q.y}</li>
			<li>
				<span class="swatch given"></span>Observed: {q.given.length ? listText(q.given) : 'none'}
			</li>
			{#if revealed && drill.paths.some((p) => p.active)}
				<li><span class="swatch line active"></span>Active path</li>
			{/if}
			{#if revealed && drill.paths.some((p) => !p.active)}
				<li><span class="swatch line blocked"></span>Blocked path</li>
			{/if}
		</ul>
	</div>

	<form
		class="answers"
		onsubmit={(e) => {
			e.preventDefault();
			submit();
		}}
	>
		{#each drill.paths as path, p (p)}
			<fieldset class="path">
				<legend>
					{drill.paths.length > 1 ? `Path ${p + 1}` : 'Path'}:
					<span class="path-text">{pathText(path)}</span>
				</legend>
				{#each path.triples as t, j (j)}
					{@const i = firstTriple(p) + j}
					<div class="triple">
						<span class="node">{t.node}</span>
						<div class={['pick', { wrong: wrongPatterns.has(i) }]}>
							<Select
								label="{drill.paths.length > 1 ? `Path ${p + 1}, ` : ''}pattern at {t.node}"
								hideLabel
								size="sm"
								options={patternOptions}
								bind:value={patterns[i]}
								onchange={() => (grade = null)}
							/>
						</div>
						<div class={['pick', { wrong: wrongBlocked.has(i) }]}>
							<SegmentedControl
								label="{drill.paths.length > 1
									? `Path ${p + 1}, `
									: ''}does {t.node} block the path?"
								options={blockOptions}
								bind:value={blocked[i]}
								size="sm"
								onchange={() => (grade = null)}
							/>
						</div>
					</div>
				{/each}
			</fieldset>
		{/each}
		<div class="final">
			<SegmentedControl
				label={q.given.length ? 'Conditionally independent?' : 'Independent?'}
				showLabel
				options={yesNo}
				bind:value={independent}
				size="sm"
				onchange={() => (grade = null)}
			/>
			<div class="buttons">
				<Button type="submit" variant="primary" size="sm">Check</Button>
				<Button size="sm" onclick={() => (revealed = !revealed)}>
					{revealed ? 'Hide answer' : 'Show answer'}
				</Button>
			</div>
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
			<p><strong>{explanation.verdict}</strong></p>
			<p class="formula">{explanation.equation}</p>
			<ul class="paths">
				{#each explanation.paths as path, p (p)}
					<li>
						<span class="path-text">{path.text}</span>
						<span class={['status', path.active ? 'active' : 'blocked']}>
							{path.active ? 'active' : 'blocked'}
						</span>
						<ul>
							{#each path.triples as t, j (j)}<li>{t}</li>{/each}
						</ul>
					</li>
				{/each}
			</ul>
			<p>{explanation.conclusion}</p>
			{#if explanation.rule}<p>{explanation.rule}</p>{/if}
			<p class="cites">
				<CitationTag cite={{ deck: 'bayes-nets', slide: [21, 22] }} />
				<CitationTag cite={{ deck: 'bayes-nets', slide: 16 }} />
			</p>
			{#if href}
				<!-- eslint-disable-next-line svelte/no-navigation-without-resolve -- toolLink resolves the path -->
				<a class="tool-link" {href}>
					Open in the Bayesian networks tool <Icon name="arrow-right" size={15} />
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
	.rules {
		margin: 0;
	}
	.rules {
		color: var(--text-3);
		font-size: var(--text-sm);
	}
	.graph {
		display: flex;
		flex-direction: column;
		gap: var(--space-2);
		min-width: 0;
	}
	.legend {
		display: flex;
		flex-wrap: wrap;
		gap: var(--space-1) var(--space-4);
		margin: 0;
		padding: 0;
		color: var(--text-2);
		font-size: var(--text-sm);
		list-style: none;
	}
	.legend li {
		display: inline-flex;
		align-items: center;
		gap: 6px;
	}
	.swatch {
		display: inline-block;
		flex: none;
		width: 18px;
		height: 12px;
		border-radius: 50%;
		border: 1.5px solid var(--node-stroke);
		background: var(--node-fill);
	}
	.swatch.ring-x {
		box-shadow: 0 0 0 2.5px var(--tok-4);
	}
	.swatch.ring-y {
		box-shadow: 0 0 0 2.5px var(--tok-3);
	}
	.swatch.given {
		border: 2px solid var(--info);
		background: var(--info-soft);
	}
	.swatch.line {
		height: 0;
		border-radius: 0;
		border: 0;
		border-top: 3px solid var(--accept);
		background: none;
	}
	.swatch.line.blocked {
		border-top: 3px dashed var(--reject);
	}
	.answers {
		display: flex;
		flex-direction: column;
		gap: var(--space-3);
	}
	.path {
		display: flex;
		flex-direction: column;
		gap: var(--space-2);
		min-width: 0;
		margin: 0;
		padding: var(--space-2) var(--space-3) var(--space-3);
		border: 1px solid var(--border);
		border-radius: var(--radius);
	}
	.path legend {
		padding: 0 var(--space-1);
		color: var(--text-2);
		font-size: var(--text-sm);
		font-weight: 500;
	}
	.path-text {
		font-family: var(--font-mono);
		font-variant-ligatures: none;
		overflow-wrap: anywhere;
	}
	.triple {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		gap: var(--space-2) var(--space-3);
	}
	.node {
		min-width: 6.5rem;
		font-weight: 600;
	}
	.pick {
		border-radius: var(--radius);
	}
	.pick.wrong {
		outline: 2px solid var(--reject);
		outline-offset: 2px;
	}
	.final {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		gap: var(--space-2) var(--space-4);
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
	.formula {
		font-family: var(--font-mono);
		font-size: var(--text-sm);
		font-variant-ligatures: none;
		overflow-wrap: anywhere;
	}
	.paths {
		display: flex;
		flex-direction: column;
		gap: var(--space-2);
		margin: 0;
		padding-left: var(--space-5);
	}
	.paths ul {
		margin: 2px 0 0;
		padding-left: var(--space-5);
		font-size: var(--text-sm);
	}
	.status {
		margin-left: var(--space-2);
		padding: 0 6px;
		border-radius: 999px;
		font-size: var(--text-xs);
		font-weight: 600;
	}
	.status.active {
		background: var(--accept-soft);
		color: var(--accept);
	}
	.status.blocked {
		background: var(--reject-soft);
		color: var(--reject);
	}
	.cites {
		display: flex;
		flex-wrap: wrap;
		gap: var(--space-2);
	}
	.tool-link {
		display: inline-flex;
		align-items: center;
		gap: 6px;
		align-self: flex-start;
		font-weight: 500;
	}
</style>
