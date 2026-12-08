<script lang="ts">
	import { NEURAL_DRILLS } from '../practice/neural';
</script>

<svelte:head><title>Neural drills preview</title></svelte:head>

<div class="page">
	<h1>Neural drills preview</h1>
	{#each NEURAL_DRILLS as d (d.id)}
		<section id={d.id}>
			<h2>{d.title}</h2>
			<p>{d.description}</p>
			<d.component />
		</section>
	{/each}
</div>

<style>
	.page {
		max-width: 60rem;
		margin: 0 auto;
		padding: var(--space-4);
		display: flex;
		flex-direction: column;
		gap: var(--space-6);
	}
	section {
		display: flex;
		flex-direction: column;
		gap: var(--space-3);
		/* The final review page gives a drill 244 px at a 360 px viewport. */
		padding: var(--space-4) calc(var(--space-4) + 9px);
		border: 1px solid var(--border);
		border-radius: var(--radius);
		background: var(--surface);
	}
</style>
