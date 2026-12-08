<!--
@component
The agent–environment loop of slide 4: the agent chooses an action, the environment
responds with a new state and a reward, and the loop repeats.
-->
<svg
	class="loop"
	viewBox="0 0 440 172"
	role="img"
	aria-label="The agent chooses an action; the environment responds with a new state and a reward; repeat."
>
	<defs>
		<marker
			id="loop-arrow"
			viewBox="0 0 10 10"
			refX="9"
			refY="5"
			markerWidth="7"
			markerHeight="7"
			orient="auto-start-reverse"
		>
			<path d="M0 0 L10 5 L0 10 z" class="head" />
		</marker>
	</defs>
	<rect x="10" y="56" width="130" height="60" rx="10" class="agent" />
	<text x="75" y="81" class="title">Agent</text>
	<text x="75" y="101" class="sub">chooses actions</text>
	<rect x="300" y="56" width="130" height="60" rx="10" class="env" />
	<text x="365" y="81" class="title">Environment</text>
	<text x="365" y="101" class="sub">responds</text>
	<path d="M75 56 C 75 22, 365 22, 365 52" class="edge" marker-end="url(#loop-arrow)" />
	<text x="220" y="18" class="label">action</text>
	<path d="M365 116 C 365 150, 75 150, 75 120" class="edge" marker-end="url(#loop-arrow)" />
	<text x="220" y="166" class="label">new state + reward</text>
</svg>

<style>
	.loop {
		display: block;
		width: 100%;
		max-width: 440px;
		height: auto;
	}
	rect {
		stroke-width: 1.5;
	}
	.agent {
		fill: var(--accent-soft);
		stroke: var(--accent);
	}
	.env {
		fill: var(--accept-soft);
		stroke: var(--accept);
	}
	.title {
		fill: var(--text);
		font-family: var(--font-serif);
		font-size: 16px;
		font-weight: 600;
		text-anchor: middle;
	}
	.sub,
	.label {
		fill: var(--text-2);
		font-size: 12px;
		text-anchor: middle;
	}
	.label {
		font-weight: 600;
	}
	.edge {
		fill: none;
		stroke: var(--edge);
		stroke-width: 1.6;
	}
	.head {
		fill: var(--edge);
	}
</style>
