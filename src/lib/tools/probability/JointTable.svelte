<!--
@component
The joint distribution as on the slides: one row per atomic event
("Cavity = false ∧ Toothache = false") and its probability as typed. Rows can
be marked (summed, selected) and, on the events tab, put in event A or B
with checkboxes.
-->
<script lang="ts">
	import { atomicEventText, type JointDistribution } from '$lib/theory/probability';
	import type { RowMark } from './view';

	interface Props {
		joint: JointDistribution;
		texts: readonly string[];
		title: string;
		marks?: readonly RowMark[];
		/** Events tab: membership of each atomic event in A and B. */
		events?: {
			a: readonly number[];
			b: readonly number[];
			ontoggle: (which: 'a' | 'b', row: number) => void;
		};
	}

	let { joint, texts, title, marks = [], events }: Props = $props();

	const rows = $derived(joint.p.map((_, r) => r));
	const inA = $derived(new Set(events?.a ?? []));
	const inB = $derived(new Set(events?.b ?? []));
</script>

<div class="scroll" class:long={joint.p.length > 12}>
	<table>
		<thead>
			<tr>
				<th scope="col" class="event">{title}</th>
				{#if events}
					<th scope="col" class="check">A</th>
					<th scope="col" class="check">B</th>
				{/if}
				<th scope="col" class="p">P</th>
			</tr>
		</thead>
		<tbody>
			{#each rows as r (r)}
				{@const text = atomicEventText(joint, r)}
				<tr class:active={marks[r] === 'active'} class:selected={marks[r] === 'selected'}>
					<td class="event">{text}</td>
					{#if events}
						<td class="check a">
							<input
								type="checkbox"
								checked={inA.has(r)}
								aria-label="{text} in A"
								onchange={() => events.ontoggle('a', r)}
							/>
						</td>
						<td class="check b">
							<input
								type="checkbox"
								checked={inB.has(r)}
								aria-label="{text} in B"
								onchange={() => events.ontoggle('b', r)}
							/>
						</td>
					{/if}
					<td class="p">{texts[r]}</td>
				</tr>
			{/each}
		</tbody>
	</table>
</div>

<style>
	.scroll {
		max-width: 100%;
		overflow-x: auto;
	}
	.scroll.long {
		max-height: 28rem;
		overflow-y: auto;
	}
	table {
		width: 100%;
		font-size: var(--text-sm);
		font-variant-numeric: tabular-nums;
	}
	th {
		position: sticky;
		top: 0;
		z-index: 1;
		padding: var(--space-1) var(--space-2);
		border-bottom: 1px solid var(--border-strong);
		background: var(--surface);
		font-weight: 600;
		text-align: left;
	}
	td {
		padding: 3px var(--space-2);
		border-bottom: 1px solid var(--border);
	}
	td.event {
		color: var(--accent);
		font-style: italic;
	}
	.p {
		width: 1%;
		text-align: right;
		white-space: nowrap;
	}
	.check {
		width: 1%;
		text-align: center;
	}
	.check input {
		width: 1rem;
		height: 1rem;
		margin: 0;
		vertical-align: middle;
	}
	.check.a input {
		accent-color: var(--tok-0);
	}
	.check.b input {
		accent-color: var(--tok-2);
	}
	tr.selected td {
		background: var(--info-soft);
	}
	tr.active td {
		background: var(--active-soft);
	}
	tr.active td.p,
	tr.selected td.p {
		font-weight: 600;
	}
</style>
