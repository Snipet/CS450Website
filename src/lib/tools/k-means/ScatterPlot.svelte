<!--
@component
A 2-D scatter plot for the clustering tools: points with a color, marker
shape and size each, axes with nice ticks (optionally one scale for both
axes), snippets drawn under and over the points, and an optional selected
point. With `onselect`, the plot is focusable: arrow keys move the selection
through the points, Escape clears it, and a click selects the nearest point.
-->
<script lang="ts">
	import type { Snippet } from 'svelte';
	import type { Attachment } from 'svelte/attachments';
	import {
		markerPath,
		nearestPoint,
		plotFrame,
		tickText,
		type Bounds,
		type Frame,
		type FrameOptions,
		type PointStyle
	} from './plot';

	interface Props {
		points: readonly (readonly number[])[];
		style: (i: number) => PointStyle;
		/** Text next to a point (names). */
		tag?: (i: number) => string | null;
		/** Tooltip per point. */
		title?: (i: number) => string;
		bounds: Bounds;
		frameOptions?: FrameOptions;
		xLabel?: string | null;
		yLabel?: string | null;
		ariaLabel: string;
		selected?: number | null;
		onselect?: (i: number | null) => void;
		onhover?: (i: number | null) => void;
		/** Describes the selected point (announced politely). */
		describe?: (i: number) => string;
		under?: Snippet<[Frame]>;
		over?: Snippet<[Frame]>;
	}

	let {
		points,
		style,
		tag,
		title,
		bounds,
		frameOptions = {},
		xLabel = null,
		yLabel = null,
		ariaLabel,
		selected = null,
		onselect,
		onhover,
		describe,
		under,
		over
	}: Props = $props();

	let measured = $state(0);
	const width = $derived(Math.max(280, Math.min(900, measured || frameOptions.width || 560)));
	const frame = $derived(
		plotFrame(bounds, {
			...frameOptions,
			// Narrow screens: allow a taller plot so the points do not shrink too much.
			maxRatio: width < 480 ? Math.max(frameOptions.maxRatio ?? 1, 1.3) : frameOptions.maxRatio,
			width,
			margin: {
				left: yLabel ? 56 : 44,
				bottom: xLabel ? 40 : 26,
				...frameOptions.margin
			}
		})
	);
	const interactive = $derived(!!onselect);
	let svg: SVGSVGElement | undefined = $state();

	function local(event: MouseEvent): { x: number; y: number } | null {
		if (!svg) return null;
		const r = svg.getBoundingClientRect();
		if (!r.width) return null;
		return {
			x: ((event.clientX - r.left) / r.width) * frame.width,
			y: ((event.clientY - r.top) / r.height) * frame.height
		};
	}

	function pointerMove(event: PointerEvent) {
		if (!onhover || event.pointerType === 'touch') return;
		const p = local(event);
		onhover(p ? nearestPoint(points, frame, p.x, p.y) : null);
	}

	function click(event: MouseEvent) {
		if (!onselect) return;
		const p = local(event);
		if (!p) return;
		const i = nearestPoint(points, frame, p.x, p.y, 18);
		onselect(i === selected ? null : i);
	}

	function keydown(event: KeyboardEvent) {
		if (!onselect || !points.length) return;
		const n = points.length;
		let next: number | null | undefined;
		switch (event.key) {
			case 'ArrowRight':
			case 'ArrowDown':
				next = selected === null ? 0 : (selected + 1) % n;
				break;
			case 'ArrowLeft':
			case 'ArrowUp':
				next = selected === null ? n - 1 : (selected - 1 + n) % n;
				break;
			case 'Home':
				next = 0;
				break;
			case 'End':
				next = n - 1;
				break;
			case 'Escape':
				if (selected === null) return;
				next = null;
				break;
			default:
				return;
		}
		event.preventDefault();
		event.stopPropagation();
		onselect(next);
	}

	/**
	 * Arrow keys, Home, End and Escape are the plot's own: a native listener (Svelte
	 * delegates `onkeydown` to the document root) handles them before an enclosing
	 * `stepperKeys` sees them, and marks them handled so the run does not step.
	 */
	const ownKeys: Attachment<HTMLElement> = (node) => {
		node.addEventListener('keydown', keydown);
		return () => node.removeEventListener('keydown', keydown);
	};

	const r0 = 4.5;
	const live = $derived(selected !== null && describe ? describe(selected) : '');
</script>

<div class="scatter" bind:clientWidth={measured}>
	<!-- svelte-ignore a11y_no_noninteractive_tabindex -->
	<div
		class={['frame', { interactive }]}
		tabindex={interactive ? 0 : undefined}
		role={interactive ? 'group' : undefined}
		aria-label={interactive
			? `${ariaLabel}. Arrow keys select a point, Escape clears the selection.`
			: undefined}
		{@attach ownKeys}
		onpointermove={pointerMove}
		onpointerleave={() => onhover?.(null)}
		onclick={click}
	>
		<svg
			bind:this={svg}
			viewBox="0 0 {frame.width} {frame.height}"
			width={frame.width}
			height={frame.height}
			role="img"
			aria-label={ariaLabel}
		>
			<rect
				class="area"
				x={frame.margin.left}
				y={frame.margin.top}
				width={frame.width - frame.margin.left - frame.margin.right}
				height={frame.height - frame.margin.top - frame.margin.bottom}
			/>
			<g class="grid" aria-hidden="true">
				{#each frame.xTicks as t (t)}
					<line
						x1={frame.sx(t)}
						x2={frame.sx(t)}
						y1={frame.margin.top}
						y2={frame.height - frame.margin.bottom}
					/>
				{/each}
				{#each frame.yTicks as t (t)}
					<line
						x1={frame.margin.left}
						x2={frame.width - frame.margin.right}
						y1={frame.sy(t)}
						y2={frame.sy(t)}
					/>
				{/each}
			</g>
			<g class="axes" aria-hidden="true">
				{#each frame.xTicks as t (t)}
					<text
						class="tick"
						x={frame.sx(t)}
						y={frame.height - frame.margin.bottom + 15}
						text-anchor="middle">{tickText(t, frame.xTicks)}</text
					>
				{/each}
				{#each frame.yTicks as t (t)}
					<text
						class="tick"
						x={frame.margin.left - 6}
						y={frame.sy(t)}
						text-anchor="end"
						dominant-baseline="central">{tickText(t, frame.yTicks)}</text
					>
				{/each}
				{#if xLabel}
					<text
						class="axis-label"
						x={(frame.margin.left + frame.width - frame.margin.right) / 2}
						y={frame.height - 6}
						text-anchor="middle">{xLabel}</text
					>
				{/if}
				{#if yLabel}
					<text
						class="axis-label"
						transform="translate(13 {(frame.margin.top + frame.height - frame.margin.bottom) /
							2}) rotate(-90)"
						text-anchor="middle">{yLabel}</text
					>
				{/if}
			</g>
			<svg
				x={frame.margin.left}
				y={frame.margin.top}
				width={frame.width - frame.margin.left - frame.margin.right}
				height={frame.height - frame.margin.top - frame.margin.bottom}
				viewBox="{frame.margin.left} {frame.margin.top} {frame.width -
					frame.margin.left -
					frame.margin.right} {frame.height - frame.margin.top - frame.margin.bottom}"
				overflow="hidden"
			>
				{#if under}{@render under(frame)}{/if}
				<g class="points">
					{#each points as p, i (i)}
						{@const st = style(i)}
						{@const x = frame.sx(p[0])}
						{@const y = frame.sy(p[1])}
						{@const r = st.r ?? r0}
						<g
							class={[
								'pt',
								{
									faded: st.faded,
									hollow: st.color === null,
									outline: st.hollow && st.color !== null,
									sel: i === selected
								}
							]}
							style={st.color ? `--c: ${st.color}` : ''}
						>
							{#if st.ring}
								<circle class="ring" cx={x} cy={y} r={r + 3.5} style="--ring: {st.ring}" />
							{/if}
							{#if st.cross}
								<path
									class="cross"
									d="M{x - r} {y - r}L{x + r} {y + r}M{x - r} {y + r}L{x + r} {y - r}"
								/>
							{:else}
								<path class="mark" d={markerPath(st.shape, x, y, r)} />
							{/if}
							{#if i === selected}
								<circle class="selring" cx={x} cy={y} r={r + 5} />
							{/if}
							{#if title}<title>{title(i)}</title>{/if}
						</g>
					{/each}
				</g>
				{#if tag}
					<g class="tags" aria-hidden="true">
						{#each points as p, i (i)}
							{@const t = tag(i)}
							{#if t}
								<text x={frame.sx(p[0]) + 6} y={frame.sy(p[1]) - 6}>{t}</text>
							{/if}
						{/each}
					</g>
				{/if}
				{#if over}{@render over(frame)}{/if}
			</svg>
		</svg>
	</div>
	{#if describe}
		<p class="visually-hidden" aria-live="polite">{live}</p>
	{/if}
</div>

<style>
	.scatter {
		width: 100%;
		min-width: 0;
	}
	.frame {
		width: 100%;
		border-radius: var(--radius);
	}
	.frame svg {
		display: block;
		width: 100%;
		height: auto;
		max-width: 100%;
	}
	.frame.interactive {
		cursor: pointer;
	}
	.area {
		fill: var(--surface);
		stroke: var(--border-strong);
		stroke-width: 1;
	}
	.grid line {
		stroke: var(--border);
		stroke-width: 1;
	}
	.tick {
		fill: var(--text-3);
		font-size: 11px;
		font-variant-numeric: tabular-nums;
	}
	.axis-label {
		fill: var(--text-2);
		font-size: 12px;
		font-weight: 500;
	}
	.pt .mark {
		fill: var(--c, var(--text-3));
		fill-opacity: 0.85;
		stroke: var(--surface);
		stroke-width: 0.8;
	}
	.pt.hollow .mark {
		fill: var(--surface);
		fill-opacity: 1;
		stroke: var(--text-3);
		stroke-width: 1.3;
	}
	.pt.outline .mark {
		fill: var(--surface);
		fill-opacity: 1;
		stroke: var(--c);
		stroke-width: 2.2;
	}
	.pt.faded {
		opacity: 0.28;
	}
	.pt .cross {
		stroke: var(--c, var(--reject));
		stroke-width: 2;
		stroke-linecap: round;
		fill: none;
	}
	.ring {
		fill: none;
		stroke: var(--ring);
		stroke-width: 2;
	}
	.selring {
		fill: none;
		stroke: var(--text);
		stroke-width: 1.6;
		stroke-dasharray: 3 2;
	}
	.tags text {
		fill: var(--text-2);
		font-size: 10.5px;
		font-weight: 500;
		paint-order: stroke;
		stroke: var(--surface);
		stroke-width: 3px;
		stroke-linejoin: round;
	}
</style>
