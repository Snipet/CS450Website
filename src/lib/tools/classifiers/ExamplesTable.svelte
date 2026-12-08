<!--
@component
The deck's examples of learning problems: input x, output y, the kind of
problem, and the supervision, filterable by supervision.
-->
<script lang="ts">
	import CitationTag from '$lib/components/ui/CitationTag.svelte';
	import SegmentedControl from '$lib/components/ui/SegmentedControl.svelte';
	import Toggle from '$lib/components/ui/Toggle.svelte';
	import { EXAMPLES, type Supervision } from './content';

	type Filter = 'all' | Supervision;
	let filter = $state<Filter>('all');
	let showKinds = $state(true);

	const options: { value: Filter; label: string }[] = [
		{ value: 'all', label: 'All' },
		{ value: 'Supervised', label: 'Supervised' },
		{ value: 'Unsupervised', label: 'Unsupervised' },
		{ value: 'Other supervision', label: 'Other' }
	];
	const rows = $derived(EXAMPLES.filter((e) => filter === 'all' || e.supervision === filter));
	const tone: Record<string, string> = {
		Classification: 'var(--tok-0)',
		Regression: 'var(--tok-2)',
		'Structured prediction': 'var(--tok-3)',
		Unsupervised: 'var(--tok-1)'
	};
</script>

<div class="examples">
	<div class="controls">
		<SegmentedControl label="Show" showLabel size="sm" {options} bind:value={filter} />
		<Toggle label="Show the kind of problem" bind:checked={showKinds} />
	</div>
	<!-- svelte-ignore a11y_no_noninteractive_tabindex -->
	<div class="table-wrap" tabindex="0" role="region" aria-label="Learning problems on the slides">
		<table>
			<caption class="visually-hidden">Learning problems on the slides</caption>
			<thead>
				<tr>
					<th scope="col">Example</th>
					<th scope="col">Input x</th>
					<th scope="col">Output y</th>
					<th scope="col">Kind</th>
				</tr>
			</thead>
			<tbody>
				{#each rows as e (e.id)}
					<tr>
						<th scope="row">
							<span class="name">{e.name}</span>
							<CitationTag cite={e.cite} />
						</th>
						<td data-label="Input x">{e.input}</td>
						<td data-label="Output y">{e.output}</td>
						<td data-label="Kind">
							{#if showKinds}
								<span class="kind" style="--kind: {tone[e.kind] ?? 'var(--text-3)'}">{e.kind}</span>
							{:else}
								<span class="hidden-kind">?</span>
							{/if}
						</td>
					</tr>
				{/each}
			</tbody>
		</table>
	</div>
</div>

<style>
	.examples {
		display: flex;
		flex-direction: column;
		gap: var(--space-3);
		min-width: 0;
	}
	.controls {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		gap: var(--space-2) var(--space-5);
	}
	.table-wrap {
		overflow-x: auto;
	}
	table {
		width: 100%;
		min-width: 34rem;
		border-collapse: collapse;
		font-size: var(--text-sm);
	}
	thead th {
		text-align: left;
		font-weight: 600;
		color: var(--text-2);
		border-bottom: 1px solid var(--border-strong);
		padding: var(--space-1) var(--space-2);
	}
	tbody th,
	td {
		padding: var(--space-2);
		border-bottom: 1px solid var(--border);
		vertical-align: top;
		text-align: left;
	}
	tbody th {
		font-weight: 500;
	}
	.name {
		display: block;
		margin-bottom: 2px;
	}
	.kind {
		display: inline-block;
		padding: 0 var(--space-2);
		border-left: 3px solid var(--kind);
		white-space: nowrap;
	}
	.hidden-kind {
		color: var(--text-3);
	}
	@media (max-width: 640px) {
		table {
			min-width: 0;
		}
		thead {
			display: none;
		}
		table,
		tbody,
		tr,
		tbody th,
		td {
			display: block;
		}
		tr {
			padding: var(--space-2) 0;
			border-bottom: 1px solid var(--border);
		}
		tbody th,
		td {
			padding: 2px 0;
			border-bottom: none;
		}
		td::before {
			content: attr(data-label) ': ';
			color: var(--text-3);
		}
	}
</style>
