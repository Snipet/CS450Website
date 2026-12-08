<!--
@component
The learning and inference pipeline (Machine Learning, slides 11 and 23)
drawn as two rows of boxes: training samples and labels into a learned
model; a test sample through the same features into a prediction.
-->
<script lang="ts">
	const LEARNING = ['Training Samples', 'Features', 'Training', 'Learned model'];
	const INFERENCE = ['Test Sample', 'Features', 'Prediction'];
</script>

<div class="pipeline">
	<section aria-labelledby="pl-learning">
		<h3 id="pl-learning">Learning</h3>
		<ol class="flow">
			{#each LEARNING as box, i (i)}
				<li class="box" class:model={box === 'Learned model'}>
					{#if box === 'Training'}
						<span class="feed">Training Labels ↓</span>
					{/if}
					{box}
				</li>
			{/each}
		</ol>
	</section>
	<section aria-labelledby="pl-inference">
		<h3 id="pl-inference">Inference</h3>
		<ol class="flow">
			{#each INFERENCE as box, i (i)}
				<li class="box" class:prediction={box === 'Prediction'}>
					{#if box === 'Prediction'}
						<span class="feed">Learned model ↓</span>
					{/if}
					{box}
				</li>
			{/each}
		</ol>
	</section>
</div>

<style>
	.pipeline {
		display: flex;
		flex-direction: column;
		gap: var(--space-4);
	}
	h3 {
		margin: 0 0 var(--space-2);
		font-size: var(--text-base);
	}
	.flow {
		display: flex;
		flex-wrap: wrap;
		align-items: stretch;
		gap: var(--space-2) var(--space-5);
		margin: 0;
		padding: 0;
		list-style: none;
	}
	.box {
		position: relative;
		display: flex;
		flex-direction: column;
		justify-content: center;
		gap: var(--space-1);
		min-width: 7.5rem;
		padding: var(--space-2) var(--space-3);
		border: 1px solid var(--info);
		border-radius: var(--radius);
		background: var(--info-soft);
		font-size: var(--text-sm);
		text-align: center;
	}
	.box + .box::before {
		content: '→';
		position: absolute;
		left: calc(-1 * var(--space-5) + 4px);
		top: 50%;
		transform: translateY(-50%);
		color: var(--text-3);
		font-size: var(--text-lg);
	}
	.box.model,
	.box.prediction {
		border-color: var(--accept);
		background: var(--accept-soft);
	}
	.feed {
		color: var(--text-2);
		font-size: var(--text-xs);
	}
	@media (max-width: 560px) {
		.flow {
			flex-direction: column;
			gap: var(--space-4);
		}
		.box + .box::before {
			content: '↓';
			left: 50%;
			top: calc(-1 * var(--space-4) - 2px);
			transform: translateX(-50%);
			font-size: var(--text-base);
		}
	}
</style>
