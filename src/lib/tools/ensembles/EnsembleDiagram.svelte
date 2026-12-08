<!--
@component
The general procedure of slide 10: Step 1 creates data sets D₁ … D_t from the
original training data D, Step 2 builds classifiers C₁ … C_t, Step 3 combines
them into C*. Drawn top to bottom so it fits narrow screens.
-->
<script lang="ts">
	const W = 340;
	const cols = ['1', '2', '…', 't−1', 't'];
	const colX = (i: number) => 58 + i * 56;
	const box = { w: 46, h: 28 };
	const rows = { d: 20, data: 92, models: 164, star: 236 };
</script>

<svg
	viewBox="0 0 {W} 280"
	role="img"
	aria-label="Original training data D; Step 1: create multiple data sets D1 to Dt; Step 2: build multiple classifiers C1 to Ct; Step 3: combine classifiers into C*."
>
	<defs>
		<marker
			id="ens-arrow"
			viewBox="0 0 10 10"
			refX="9"
			refY="5"
			markerWidth="7"
			markerHeight="7"
			orient="auto-start-reverse"
		>
			<path d="M0 0 10 5 0 10z" class="head" />
		</marker>
	</defs>
	<rect class="data" x={W / 2 - 80} y={rows.d} width="160" height={box.h} rx="4" />
	<text
		class="name"
		x={W / 2}
		y={rows.d + box.h / 2}
		text-anchor="middle"
		dominant-baseline="central">D: original training data</text
	>
	{#each cols as c, i (c)}
		{#if c !== '…'}
			<line
				class="edge"
				x1={W / 2}
				y1={rows.d + box.h}
				x2={colX(i)}
				y2={rows.data - 2}
				marker-end="url(#ens-arrow)"
			/>
			<rect
				class="data"
				x={colX(i) - box.w / 2}
				y={rows.data}
				width={box.w}
				height={box.h}
				rx="4"
			/>
			<text
				class="name"
				x={colX(i)}
				y={rows.data + box.h / 2}
				text-anchor="middle"
				dominant-baseline="central">D<tspan class="sub" dy="4">{c}</tspan></text
			>
			<line
				class="edge"
				x1={colX(i)}
				y1={rows.data + box.h}
				x2={colX(i)}
				y2={rows.models - 2}
				marker-end="url(#ens-arrow)"
			/>
			<circle class="model" cx={colX(i)} cy={rows.models + box.h / 2} r={box.h / 2 + 2} />
			<text
				class="name"
				x={colX(i)}
				y={rows.models + box.h / 2}
				text-anchor="middle"
				dominant-baseline="central">C<tspan class="sub" dy="4">{c}</tspan></text
			>
			<line
				class="edge"
				x1={colX(i)}
				y1={rows.models + box.h + 2}
				x2={W / 2}
				y2={rows.star - 4}
				marker-end="url(#ens-arrow)"
			/>
		{:else}
			<text
				class="dots"
				x={colX(i)}
				y={rows.data + box.h / 2}
				text-anchor="middle"
				dominant-baseline="central">…</text
			>
			<text
				class="dots"
				x={colX(i)}
				y={rows.models + box.h / 2}
				text-anchor="middle"
				dominant-baseline="central">…</text
			>
		{/if}
	{/each}
	<polygon
		class="star"
		points={Array.from({ length: 6 }, (_, k) => {
			const a = (Math.PI / 3) * k;
			return `${W / 2 + 24 * Math.cos(a)},${rows.star + 18 + 20 * Math.sin(a)}`;
		}).join(' ')}
	/>
	<text class="name" x={W / 2} y={rows.star + 18} text-anchor="middle" dominant-baseline="central"
		>C*</text
	>
</svg>

<style>
	svg {
		display: block;
		width: 100%;
		max-width: 420px;
		height: auto;
	}
	.data {
		fill: var(--info-soft);
		stroke: var(--info);
	}
	.model {
		fill: var(--explored-soft);
		stroke: var(--explored);
	}
	.star {
		fill: var(--active-soft);
		stroke: var(--active);
		stroke-width: 1.5;
	}
	.name {
		fill: var(--text);
		font-family: var(--font-sans);
		font-size: 12px;
		font-weight: 600;
	}
	.sub {
		font-size: 9px;
	}
	.dots {
		fill: var(--text-2);
		font-size: 16px;
	}
	.edge {
		stroke: var(--edge);
		stroke-width: 1.2;
	}
	.head {
		fill: var(--edge);
	}
</style>
