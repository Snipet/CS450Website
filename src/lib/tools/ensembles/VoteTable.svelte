<!--
@component
The vote table of slides 23 and 37: one row per round with each base
classifier's prediction for every x, then (when `totals`) the rows Sum,
Sign, and True. With weights (AdaBoost) the Sum is Σ αᵢ Cᵢ(x).
-->
<script lang="ts">
	import { type Data1D, type Label, numberText } from '$lib/theory/trees';
	import { labelText, num } from './format';

	interface Props {
		data: Data1D;
		rows: readonly { round: number; predictions: readonly Label[] }[];
		/** α per row (AdaBoost); the sum is weighted. */
		alphas?: readonly number[] | null;
		totals?: { sums: readonly number[]; signs: readonly Label[] } | null;
		/** The round of the current step (highlighted). */
		current?: number | null;
		/** Before each x in the header (slide 23 writes "x=0.1", slide 37 just "0.1"). */
		prefix?: string;
		caption: string;
	}

	let {
		data,
		rows,
		alphas = null,
		totals = null,
		current = null,
		prefix = 'x=',
		caption
	}: Props = $props();

	const tone = (y: number) => (y === 1 ? 1 : 2);
</script>

<!-- svelte-ignore a11y_no_noninteractive_tabindex -->
<div class="table-scroll" tabindex="0" role="region" aria-label={caption}>
	<table class="data-table votes">
		<caption class="visually-hidden">{caption}</caption>
		<thead>
			<tr>
				<th scope="col">Round</th>
				{#if alphas}<th scope="col" class="num">α</th>{/if}
				{#each data.x as x, j (j)}
					<th scope="col" class="num">{prefix}{numberText(x)}</th>
				{/each}
			</tr>
		</thead>
		<tbody>
			{#each rows as row, r (row.round)}
				<tr class={{ on: row.round === current }}>
					<th scope="row">{row.round}</th>
					{#if alphas}<td class="num">{num(alphas[r])}</td>{/if}
					{#each row.predictions as p, j (j)}
						<td class="num cls" style="--c: var(--tok-{tone(p)})">{labelText(p)}</td>
					{/each}
				</tr>
			{/each}
		</tbody>
		{#if totals}
			<tfoot>
				<tr>
					<th scope="row">Sum</th>
					{#if alphas}<td></td>{/if}
					{#each totals.sums as s, j (j)}
						<td class="num">{alphas ? num(s, 3) : num(s)}</td>
					{/each}
				</tr>
				<tr>
					<th scope="row">Sign</th>
					{#if alphas}<td></td>{/if}
					{#each totals.signs as s, j (j)}
						<td class={['num', 'cls', { wrong: s !== data.y[j] }]} style="--c: var(--tok-{tone(s)})"
							>{labelText(s)}</td
						>
					{/each}
				</tr>
				<tr>
					<th scope="row">True</th>
					{#if alphas}<td></td>{/if}
					{#each data.y as y, j (j)}
						<td class="num cls" style="--c: var(--tok-{tone(y)})">{labelText(y)}</td>
					{/each}
				</tr>
			</tfoot>
		{/if}
	</table>
</div>

<style>
	.cls {
		color: var(--c);
		font-weight: 600;
	}
	.wrong {
		background: var(--reject-soft);
	}
	tfoot th,
	tfoot td {
		border-top: 2px solid var(--border-strong);
	}
	tfoot tr + tr th,
	tfoot tr + tr td {
		border-top: none;
	}
</style>
