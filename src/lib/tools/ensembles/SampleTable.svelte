<!--
@component
A sample D_i as the slides print it: a row of x values (sorted) and a row
of their y values, with the instances left out (out of bag).
-->
<script lang="ts">
	import { type Data1D, numberText } from '$lib/theory/trees';
	import { labelText } from './format';

	interface Props {
		data: Data1D;
		/** Instance indices, sorted by x. */
		sample: readonly number[];
		caption: string;
	}

	let { data, sample, caption }: Props = $props();

	const tone = (y: number) => (y === 1 ? 1 : 2);
</script>

<!-- svelte-ignore a11y_no_noninteractive_tabindex -->
<div class="table-scroll" tabindex="0" role="region" aria-label={caption}>
	<table class="data-table">
		<caption class="visually-hidden">{caption}</caption>
		<tbody>
			<tr>
				<th scope="row">x</th>
				{#each sample as j, k (k)}<td class="num">{numberText(data.x[j])}</td>{/each}
			</tr>
			<tr>
				<th scope="row">y</th>
				{#each sample as j, k (k)}
					<td class="num cls" style="--c: var(--tok-{tone(data.y[j])})">{labelText(data.y[j])}</td>
				{/each}
			</tr>
		</tbody>
	</table>
</div>

<style>
	.cls {
		color: var(--c);
		font-weight: 600;
	}
</style>
