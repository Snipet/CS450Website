<script lang="ts">
	import { LLM_DRILLS } from '../practice/llm';
</script>

<h1>LLM drills preview (temporary)</h1>
{#each LLM_DRILLS as d (d.id)}
	<section id={d.id} style="margin-block: 2rem;">
		<h2>{d.title}</h2>
		<p>{d.description}</p>
		<d.component />
	</section>
{/each}
