<!--
@component
Parameter-count practice: the independent numbers each node's CPT needs, the
network's total, and the independent entries of the full joint table, for
Boolean variables or for variables with given numbers of values. "Show
answer" works out each count and links to the Bayesian networks tool
(Boolean variables only; the tool has no domain sizes).
-->
<script lang="ts">
	import Button from '$lib/components/ui/Button.svelte';
	import Callout from '$lib/components/ui/Callout.svelte';
	import CitationTag from '$lib/components/ui/CitationTag.svelte';
	import Icon from '$lib/components/ui/Icon.svelte';
	import SegmentedControl from '$lib/components/ui/SegmentedControl.svelte';
	import TextField from '$lib/components/ui/TextField.svelte';
	import NetworkGraph from '$lib/tools/bayes-net/NetworkGraph.svelte';
	import { networkPositions, networkScene } from '$lib/tools/bayes-net/scene';
	import { toolLink } from '$lib/tools/links';
	import { countText, feedbackTone } from './answers';
	import {
		countDrill,
		countFeedback,
		gradeCounts,
		jointWork,
		nodeRows,
		nodeWork,
		totalWork,
		type CountGrade,
		type CountMode
	} from './parameter-count-drill';

	let mode = $state<CountMode>('boolean');
	let seed = $state(1);
	let nodes = $state<string[]>(countDrill(1, 'boolean').net.nodes.map(() => ''));
	let total = $state('');
	let joint = $state('');
	let grade = $state<CountGrade | null>(null);
	let revealed = $state(false);

	const drill = $derived(countDrill(seed, mode));
	const counts = $derived(drill.counts);
	const scene = $derived(networkScene(drill.net, networkPositions(drill.net)));
	const boolean = $derived(mode === 'boolean');
	const href = $derived(
		boolean ? toolLink('bayes-net', { network: drill.text, tab: 'counts' }) : null
	);
	const lines = $derived(grade ? countFeedback(drill, grade) : null);
	const tone = $derived(lines ? feedbackTone(lines) : 'info');
	const wrongNodes = $derived(new Set(grade?.nodes.wrong ?? []));

	const modeOptions = [
		{ value: 'boolean' as const, label: 'Boolean' },
		{ value: 'sizes' as const, label: 'Domain sizes' }
	];

	function reset() {
		nodes = drill.net.nodes.map(() => '');
		total = '';
		joint = '';
		grade = null;
		revealed = false;
	}

	function next() {
		seed++;
		reset();
	}

	function submit() {
		grade = gradeCounts(drill, { nodes, total, joint });
	}

	function sizeText(name: string): string {
		const d = drill.sizes[name];
		const values = drill.values[name];
		return values ? `${d} (${values.join(', ')})` : String(d);
	}
</script>

<div class="drill">
	<div class="controls">
		<SegmentedControl
			label="Variables"
			showLabel
			options={modeOptions}
			bind:value={mode}
			size="sm"
			onchange={reset}
		/>
		<Button size="sm" onclick={next}>
			{#snippet icon()}<Icon name="dice" size={15} />{/snippet}
			New problem
		</Button>
	</div>

	<p class="prompt">
		{drill.origin ? `${drill.origin.text}.` : 'A Bayesian network.'} How many independent numbers does
		each node’s conditional probability table need, how many does the network need in all, and how many
		independent entries does the full joint distribution table have?
	</p>
	<p class="rules">
		{boolean
			? 'Every variable is Boolean.'
			: 'Each variable has the number of values in the Values column.'} A CPT has one row per combination
		of its parents’ values. Write whole numbers.
	</p>

	<div class="graph">
		<NetworkGraph
			{scene}
			fit
			ariaLabel="Bayesian network: {drill.net.nodes
				.map((n) => (n.parents.length ? `${n.name} with parents ${n.parents.join(', ')}` : n.name))
				.join('; ')}."
		/>
	</div>

	<form
		class="answers"
		onsubmit={(e) => {
			e.preventDefault();
			submit();
		}}
	>
		<div class="table-wrap">
			<table>
				<caption class="visually-hidden">Numbers each node’s CPT needs</caption>
				<thead>
					<tr>
						<th scope="col">Node</th>
						<th scope="col">Parents</th>
						{#if !boolean}<th scope="col">Values</th>{/if}
						<th scope="col">Numbers</th>
					</tr>
				</thead>
				<tbody>
					{#each counts.nodes as n, i (n.name)}
						<tr>
							<th scope="row">{n.name}</th>
							<td>{n.parents.length ? n.parents.join(', ') : '—'}</td>
							{#if !boolean}<td>{sizeText(n.name)}</td>{/if}
							<td>
								<div class={['count', { wrong: wrongNodes.has(i) }]}>
									<TextField
										label="Numbers for {n.name}"
										hideLabel
										bind:value={nodes[i]}
										size="sm"
										inputmode="numeric"
										oninput={() => (grade = null)}
									/>
								</div>
								{#if revealed}
									<span class="work">{nodeWork(drill, n)}</span>
									{#if !boolean}<span class="rows">{nodeRows(n)}</span>{/if}
								{/if}
							</td>
						</tr>
					{/each}
				</tbody>
			</table>
		</div>
		<div class="totals">
			<div class={['count', 'wide', { wrong: grade?.total.status === 'wrong' }]}>
				<TextField
					label="Network total"
					bind:value={total}
					size="sm"
					inputmode="numeric"
					oninput={() => (grade = null)}
				/>
			</div>
			<div class={['count', 'wide', { wrong: grade?.joint.status === 'wrong' }]}>
				<TextField
					label="Full joint distribution"
					bind:value={joint}
					size="sm"
					inputmode="numeric"
					oninput={() => (grade = null)}
				/>
			</div>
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
			<p>
				{boolean
					? 'A Boolean node with k Boolean parents has 2ᵏ rows, one number each: P(X = true | parent values); the false entry is 1 minus it.'
					: 'A node with d values has one row per combination of its parents’ values and d − 1 numbers per row; the last value’s probability is 1 minus the others. (The slides count Boolean variables only; this is the same reasoning for d values.)'}
				The numbers per node are in the table.
			</p>
			<p class="math">Network: {totalWork(counts)}</p>
			<p class="math">
				Full joint distribution: {jointWork(drill)} independent entries (of {countText(
					counts.entries
				)}, which sum to 1)
			</p>
			<p>
				The network needs {countText(counts.total)} numbers instead of {countText(
					counts.fullJoint
				)}.
			</p>
			<p class="cites">
				{#if drill.origin && drill.origin.cite.slide !== 23}
					<CitationTag cite={drill.origin.cite} />
				{/if}
				<CitationTag cite={{ deck: 'bayes-nets', slide: 23 }} />
				{#if Object.keys(drill.values).length}
					<CitationTag cite={{ deck: 'probability', slide: 10 }} />
				{/if}
				<CitationTag cite={{ deck: 'probability', slide: 15 }} />
				<CitationTag cite={{ deck: 'probability', slide: 29 }} />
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
		min-width: 0;
	}
	.answers {
		display: flex;
		flex-direction: column;
		gap: var(--space-3);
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
		padding: 4px 10px;
		border: 1px solid var(--border);
		text-align: left;
		vertical-align: middle;
	}
	thead th {
		color: var(--text-2);
		font-weight: 500;
	}
	tbody th {
		font-weight: 600;
		white-space: nowrap;
	}
	.count {
		width: 4.5rem;
		border-radius: var(--radius);
	}
	.count.wide {
		width: 11rem;
	}
	.count.wrong :global(input) {
		border-color: var(--reject);
		box-shadow: 0 0 0 1px var(--reject);
	}
	.work,
	.rows {
		display: block;
		margin-top: 2px;
		white-space: nowrap;
	}
	.work {
		color: var(--accept);
		font-weight: 600;
	}
	.rows {
		color: var(--text-3);
		font-size: var(--text-xs);
	}
	.totals {
		display: flex;
		flex-wrap: wrap;
		align-items: flex-end;
		gap: var(--space-2) var(--space-3);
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
	@media (max-width: 480px) {
		th,
		td {
			padding: 4px 6px;
		}
		.count {
			width: 3.75rem;
		}
	}
	.math {
		font-family: var(--font-serif);
		font-variant-numeric: tabular-nums;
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
