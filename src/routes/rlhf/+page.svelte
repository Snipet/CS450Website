<script lang="ts">
	import { tick } from 'svelte';
	import {
		Badge,
		Button,
		CitationTag,
		Disclosure,
		Icon,
		Kbd,
		NumberField,
		Panel,
		PresetMenu,
		SegmentedControl,
		StepControls,
		Stepper,
		ToolPage,
		stepperKeys,
		type Preset
	} from '$lib/components/ui';
	import {
		QUALITY_PEAK,
		baselineAdvantage,
		dpoLoss,
		groupAdvantages,
		overOptimization,
		ppoClip,
		ppoCurve,
		preferenceLoss,
		preferenceProbability,
		pushDirection,
		rlhfObjective,
		sigmoid,
		tdAdvantage
	} from '$lib/theory/rl';
	import { tool } from '$lib/tools/catalog/rlhf';
	import LineChart from '$lib/tools/rlhf/LineChart.svelte';
	import {
		DPO_TABLE,
		LLM_TABLE,
		NOTES,
		QUESTIONS,
		REWARD_SOURCES,
		RLVR_TABLE
	} from '$lib/tools/rlhf/content';
	import { formatNumber, formatSigned, inFormula } from '$lib/tools/rlhf/format';
	import {
		RLHF_PRESETS,
		applyPreset,
		matchPreset,
		presetById,
		type RlhfScenario
	} from '$lib/tools/rlhf/presets';
	import {
		LIMIT,
		MAX_BETA,
		MAX_LOGP,
		MAX_RATIO,
		completeRlhfState,
		defaultRlhfState,
		isSavedRlhfState,
		type RlhfState,
		type Spread
	} from '$lib/tools/rlhf/state';
	import {
		EPISODE_PROMPT,
		MAX_GROUP,
		MIN_GROUP,
		describeEpisodeStep,
		episodeSteps,
		niceDomain,
		niceStep,
		parseScores,
		resizeGroup,
		ticks,
		toggleScore
	} from '$lib/tools/rlhf/view';
	import { syncToHash } from '$lib/url-state';

	// ------------------------------------------------------------------
	// State (mirrored in the URL hash; the episode step lives in the stepper)
	// ------------------------------------------------------------------

	let s = $state<RlhfState>(defaultRlhfState());
	let loaded = $state<string | null>(null);
	const episode = episodeSteps();
	const stepper = new Stepper(() => episode.length, { speed: 1 });
	const step = $derived(stepper.index);
	const preset = $derived(matchPreset({ ...s, step }, loaded));

	syncToHash(() => ({ ...$state.snapshot(s), step, preset: preset?.id }), {
		validate: isSavedRlhfState,
		onLoad(saved) {
			const p = saved.preset ? presetById(saved.preset) : undefined;
			const base = p ? applyPreset(defaultRlhfState(), p) : defaultRlhfState();
			const next = completeRlhfState(saved, base);
			const { step: at, ...rest } = next;
			Object.assign(s, rest);
			stepper.set(at);
			loaded = p?.id ?? null;
		}
	});

	async function openPreset(p: Preset<RlhfScenario>) {
		const next = applyPreset({ ...$state.snapshot(s), step }, p);
		const { step: at, ...rest } = next;
		Object.assign(s, rest);
		stepper.pause();
		stepper.set(at);
		loaded = p.id;
		await tick();
		const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
		document
			.getElementById(`rlhf-${p.value.panel}`)
			?.scrollIntoView({ block: 'start', behavior: reduce ? 'auto' : 'smooth' });
	}

	function openPresetId(id: string) {
		const p = presetById(id);
		if (p) openPreset(p);
	}

	function jump(id: string) {
		const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
		document
			.getElementById(id)
			?.scrollIntoView({ block: 'start', behavior: reduce ? 'auto' : 'smooth' });
	}

	// ------------------------------------------------------------------
	// Calculations
	// ------------------------------------------------------------------

	const current = $derived(episode[step]);

	const pA = $derived(preferenceProbability(s.rA, s.rB));
	const chosen = $derived(s.pick === 'A' ? s.rA : s.rB);
	const rejected = $derived(s.pick === 'A' ? s.rB : s.rA);
	const loss = $derived(preferenceLoss(chosen, rejected));
	const diff = $derived(s.rA - s.rB);
	const sigmaPoints = ticks(-6, 6, 0.25).map((x) => [x, sigmoid(x)] as [number, number]);

	const objective = $derived(rlhfObjective(s.reward, s.kl, s.beta));

	const overPoints = ticks(0, 10, 0.25);
	const over = $derived(overOptimization(s.pressure));

	const baseline = $derived(baselineAdvantage(s.G, s.b));
	const td = $derived(tdAdvantage(s.r, s.gamma, s.vNext, s.v));

	const clipNow = $derived(ppoClip(s.ratio, s.advantage, s.epsilon));
	const clipTo = $derived(Math.max(1.8, Math.ceil(s.ratio * 10) / 10));
	const clipFrom = $derived(Math.min(0.4, Math.floor(s.ratio * 10) / 10));
	const clipCurve = $derived(ppoCurve(s.advantage, s.epsilon, clipFrom, clipTo, 0.05));
	const clipY = $derived.by(() => {
		const ys = clipCurve.map((p) => p.objective);
		const lo = Math.min(0, ...ys);
		const hi = Math.max(0, ...ys);
		const st = niceStep(lo, hi, 4);
		return { domain: niceDomain(lo, hi, st), step: st };
	});
	const clipBands = $derived(
		s.advantage > 0
			? [{ from: 1 + s.epsilon, to: clipTo, label: 'Flat: no gradient' }]
			: s.advantage < 0
				? [{ from: clipFrom, to: Math.max(clipFrom, 1 - s.epsilon), label: 'Flat: no gradient' }]
				: []
	);

	const scoreList = $derived(parseScores(s.scores));
	const group = $derived(groupAdvantages(scoreList, s.spread));
	const dpo = $derived(
		dpoLoss({
			beta: s.dpoBeta,
			chosen: { policy: s.chosenPolicy, reference: s.chosenRef },
			rejected: { policy: s.rejectedPolicy, reference: s.rejectedRef }
		})
	);

	const DIRECTION = { up: 'more likely', down: 'less likely', none: 'unchanged' } as const;
	const directionTone = (a: number): 'accept' | 'reject' | 'muted' =>
		a > 0 ? 'accept' : a < 0 ? 'reject' : 'muted';
	const spreadOptions: { value: Spread; label: string }[] = [
		{ value: 'population', label: 'Population (÷ G)' },
		{ value: 'sample', label: 'Sample (÷ (G − 1))' }
	];
</script>

<ToolPage {tool}>
	{#snippet actions()}
		<PresetMenu
			presets={RLHF_PRESETS}
			selected={preset?.id ?? null}
			onselect={(p) => openPreset(p)}
			align="end"
		/>
	{/snippet}

	<div class="tool">
		<Panel title="RL meets language models" id="rlhf-episode">
			<div class="two">
				<div>
					<div class="table-wrap">
						<table class="plain">
							<thead>
								<tr><th scope="col">RL idea</th><th scope="col">For an LLM</th></tr>
							</thead>
							<tbody>
								{#each LLM_TABLE as [idea, llm] (idea)}
									<tr><th scope="row">{idea}</th><td>{llm}</td></tr>
								{/each}
							</tbody>
						</table>
					</div>
					<p class="lead">
						An LLM is already a policy, so policy-gradient methods fit naturally. Reward comes only
						at the end (credit assignment again), and RL fine-tunes a model already trained by
						next-token prediction; it does not start from scratch.
					</p>
					<CitationTag cite={{ deck: 'rl', slide: 44 }} />
				</div>
				<div class="episode" tabindex="-1" {@attach stepperKeys(stepper)}>
					<h3 class="sub">One episode, token by token</h3>
					<StepControls {stepper} ariaLabel="Episode steps" speeds={[0.5, 1, 2]}>
						{#snippet label(i)}{describeEpisodeStep(episode, i)}{/snippet}
					</StepControls>
					<dl class="mapping">
						<div>
							<dt>State</dt>
							<dd>
								<span class="prompt">{EPISODE_PROMPT}</span>
								{current.state.slice(EPISODE_PROMPT.length)}{#if !current.done}<span class="cursor"
										>▍</span
									>{/if}
							</dd>
						</div>
						<div>
							<dt>Action</dt>
							<dd>
								{current.action === null
									? '— (the answer is finished)'
									: `the token “${current.action}”`}
							</dd>
						</div>
						<div>
							<dt>Reward</dt>
							<dd>
								{current.reward}
								{#if current.done}<Badge tone="accept">checker: final answer matches the key</Badge
									>{:else}<span class="muted">(only at the end)</span>{/if}
							</dd>
						</div>
					</dl>
					<p class="hint">
						Each word stands for a token here. The checker is the RLVR reward of slide 51: 1 or 0.
						<Kbd>←</Kbd>
						<Kbd>→</Kbd> step with focus here.
					</p>
				</div>
			</div>
		</Panel>

		<Panel title="Where does the reward come from?">
			<div class="sources">
				{#each REWARD_SOURCES as src (src.method)}
					<button type="button" class="source" onclick={() => jump(src.panel)}>
						<span class="src">{src.source}</span>
						<span class="arrow" aria-hidden="true">↓</span>
						<strong>{src.method}</strong>
						<span class="box">{src.box}</span>
					</button>
				{/each}
			</div>
			<p class="lead">Same RL machinery throughout; what changes is the source of the reward.</p>
			<CitationTag cite={{ deck: 'rl', slide: 45 }} />
		</Panel>

		<Panel title="RLHF: learning a reward from human rankings" id="rlhf-rlhf">
			<ol class="pipeline">
				<li>Model writes two answers</li>
				<li>Person picks the better one</li>
				<li>Train a reward model on picks</li>
				<li>PPO: maximize reward − β·KL</li>
			</ol>
			<div class="two">
				<section class="calc" aria-labelledby="bt-title">
					<h3 id="bt-title" class="sub">Reward model: P(A beats B) = σ(r(A) − r(B))</h3>
					<div class="fields">
						<NumberField
							label="r(A)"
							bind:value={s.rA}
							min={-LIMIT}
							max={LIMIT}
							step={0.5}
							size="sm"
						/>
						<NumberField
							label="r(B)"
							bind:value={s.rB}
							min={-LIMIT}
							max={LIMIT}
							step={0.5}
							size="sm"
						/>
						<SegmentedControl
							label="The person picked"
							showLabel
							size="sm"
							options={[
								{ value: 'A', label: 'A' },
								{ value: 'B', label: 'B' }
							]}
							bind:value={s.pick}
						/>
					</div>
					<p class="result">
						P(A beats B) = σ({formatNumber(s.rA)} − {inFormula(s.rB)}) = σ({formatNumber(diff)}) =
						<strong>{formatNumber(pA, 3)}</strong>
					</p>
					<p class="result">
						Loss on the pick = −log σ(r({s.pick}) − r({s.pick === 'A' ? 'B' : 'A'})) = −log σ({formatNumber(
							chosen - rejected
						)}) = <strong>{formatNumber(loss, 3)}</strong>
					</p>
					<p class="hint">
						Training lowers the loss by raising the picked answer’s score and lowering the other’s.
						With equal scores, P = σ(0) = 0.5.
					</p>
					<LineChart
						series={[{ id: 'sigma', label: 'σ(x)', points: sigmaPoints, tone: 'accent' }]}
						x={{ domain: [-6, 6], step: 2, label: 'r(A) − r(B)' }}
						y={{ domain: [0, 1], step: 0.5, label: 'P(A beats B)' }}
						marker={{
							x: Math.max(-6, Math.min(6, diff)),
							y: sigmoid(Math.max(-6, Math.min(6, diff))),
							tone: 'active'
						}}
						ariaLabel="The sigmoid curve σ(x) from 0 to 1; the marked point is x = {formatNumber(
							diff
						)}, P = {formatNumber(pA, 3)}."
					/>
				</section>
				<section class="calc" aria-labelledby="kl-title">
					<h3 id="kl-title" class="sub">PPO’s objective: reward − β·KL</h3>
					<div class="fields">
						<NumberField
							label="Reward-model score"
							bind:value={s.reward}
							min={-LIMIT}
							max={LIMIT}
							step={0.5}
							size="sm"
						/>
						<NumberField
							label="KL to the reference"
							bind:value={s.kl}
							min={0}
							max={LIMIT}
							step={0.1}
							size="sm"
						/>
						<NumberField
							label="β"
							bind:value={s.beta}
							min={0}
							max={MAX_BETA}
							step={0.05}
							size="sm"
						/>
					</div>
					<p class="result">
						{formatNumber(s.reward)} − {formatNumber(s.beta)} × {formatNumber(s.kl)} =
						<strong>{formatNumber(objective)}</strong>
					</p>
					<ul class="points">
						<li>
							KL penalty: stay close to the reference, a frozen copy of the starting model
							(Kullback–Leibler divergence).
						</li>
						<li>Without it, the model drifts into text that fools the reward model.</li>
						<li>
							PPO-based RLHF keeps four models in memory: the policy, the reference, the reward
							model, and PPO’s critic.
						</li>
						<li>Result: people preferred 1.3B InstructGPT over 175B GPT-3.</li>
					</ul>
					<p class="formula">
						maximize E[ r<sub>φ</sub>(x, y) ] − β · KL( π<sub>θ</sub>(·|x) ‖ π<sub>ref</sub>(·|x) )
					</p>
					<p class="cite-line"><CitationTag cite={{ deck: 'rl', slide: 65 }} /></p>
				</section>
			</div>
			<p class="cite-line"><CitationTag cite={{ deck: 'rl', slide: 46 }} /></p>
		</Panel>

		<Panel title="Reward hacking and sycophancy" id="rlhf-hacking">
			<div class="two">
				<ul class="points">
					<li>Goodhart’s law: a measure that becomes a target stops being a good measure.</li>
					<li>Boat race: the agent circles hitting targets for points and never finishes.</li>
					<li>
						Sycophancy: people tend to prefer answers that agree with them, so models learn to
						flatter.
					</li>
					<li>More optimization against a learned reward can make true quality worse.</li>
				</ul>
				<div>
					<LineChart
						series={[
							{
								id: 'proxy',
								label: 'Reward model score',
								points: overPoints.map((x) => [x, overOptimization(x).proxy]),
								tone: 'accent'
							},
							{
								id: 'quality',
								label: 'True quality',
								points: overPoints.map((x) => [x, overOptimization(x).quality]),
								tone: 'reject'
							}
						]}
						x={{
							domain: [0, 10],
							step: 1,
							label: 'how hard we optimize (drift from the starting model)'
						}}
						y={{ domain: [-12, 10], step: 2, label: 'score' }}
						bareTicks
						marker={{ x: s.pressure, y: over.quality, tone: 'reject' }}
						ariaLabel="Illustrative curves: the reward model score rises steadily; true quality rises, peaks near 2.9 and then falls below zero."
					/>
					<label class="slider">
						<span>How hard we optimize</span>
						<input type="range" min="0" max="10" step="0.25" bind:value={s.pressure} />
					</label>
					<p class="hint" role="status">
						{s.pressure <= QUALITY_PEAK
							? 'Both curves still rise here.'
							: over.quality > 0
								? 'Past the peak: the reward model score keeps rising, true quality falls.'
								: 'Far past the peak: true quality is now worse than at the start, while the reward model score is still rising.'}
						The chart is an illustration of the shape (as on the slide), not measured data.
					</p>
				</div>
			</div>
			<p class="cite-line"><CitationTag cite={{ deck: 'rl', slide: 47 }} /></p>
		</Panel>

		<Panel title="Taming the noise: baselines and advantage" id="rlhf-advantage">
			<div class="two">
				<section class="calc" aria-labelledby="base-title">
					<h3 id="base-title" class="sub">Baseline: weight by G − b</h3>
					<div class="fields">
						<NumberField label="Return G" bind:value={s.G} min={-LIMIT} max={LIMIT} size="sm" />
						<NumberField label="Baseline b" bind:value={s.b} min={-LIMIT} max={LIMIT} size="sm" />
					</div>
					<p class="result">
						G − b = {formatNumber(s.G)} − {inFormula(s.b)} =
						<strong>{formatSigned(baseline)}</strong>
						<Badge tone={directionTone(baseline)}>{DIRECTION[pushDirection(baseline)]}</Badge>
					</p>
					<p class="hint">
						“Better than usual?”, not “good?”. REINFORCE weights each action by its raw return G:
						noisy, and luck swamps the signal.
					</p>
				</section>
				<section class="calc" aria-labelledby="td-title">
					<h3 id="td-title" class="sub">Advantage A ≈ r + γV(s′) − V(s): the TD error</h3>
					<div class="fields">
						<NumberField label="r" bind:value={s.r} min={-LIMIT} max={LIMIT} size="sm" />
						<NumberField label="γ" bind:value={s.gamma} min={0} max={1} step={0.05} size="sm" />
						<NumberField label="V(s′)" bind:value={s.vNext} min={-LIMIT} max={LIMIT} size="sm" />
						<NumberField label="V(s)" bind:value={s.v} min={-LIMIT} max={LIMIT} size="sm" />
					</div>
					<p class="result">
						A = {formatNumber(s.r)} + {formatNumber(s.gamma)} × {inFormula(s.vNext)} − {inFormula(
							s.v
						)} =
						<strong>{formatSigned(td)}</strong>
						<Badge tone={directionTone(td)}>{DIRECTION[pushDirection(td)]}</Badge>
					</p>
					<p class="hint">
						With b = V(s), A(s, a) = Q(s, a) − V(s). Actor: θ ← θ + α · A · ∇ log π(a | s). Critic:
						nudge V(s) toward r + γV(s′).
					</p>
				</section>
			</div>
			<p class="cite-line">
				<CitationTag cite={{ deck: 'rl', slide: 37 }} />
				<CitationTag cite={{ deck: 'rl', slide: 39 }} />
				<CitationTag cite={{ deck: 'rl', slide: 64 }} />
			</p>
		</Panel>

		<Panel title="PPO: clip the change" id="rlhf-ppo">
			<div class="two">
				<div>
					<p class="formula">
						ratio = π<sub>new</sub>(a|s) / π<sub>old</sub>(a|s): how much more likely the action
						became
					</p>
					<div class="fields">
						<NumberField
							label="Ratio"
							bind:value={s.ratio}
							min={0}
							max={MAX_RATIO}
							step={0.05}
							size="sm"
						/>
						<NumberField
							label="Advantage A"
							bind:value={s.advantage}
							min={-LIMIT}
							max={LIMIT}
							step={0.5}
							size="sm"
						/>
						<NumberField
							label="Clip ε"
							bind:value={s.epsilon}
							min={0}
							max={1}
							step={0.05}
							size="sm"
						/>
					</div>
					<p class="result">
						min( r·A, clip(r, {formatNumber(1 - s.epsilon)}, {formatNumber(1 + s.epsilon)})·A ) =
						min({formatNumber(clipNow.unclipped)}, {formatNumber(clipNow.clipped)}) =
						<strong>{formatNumber(clipNow.objective)}</strong>
						{#if clipNow.flat}<Badge tone="muted">flat: no gradient</Badge>{:else}<Badge tone="info"
								>sloped: still pushing</Badge
							>{/if}
					</p>
					<ul class="points">
						<li>
							Good action: raise its probability, but no credit past {formatNumber(1 + s.epsilon)}×.
						</li>
						<li>Bad action: lower it, but no credit past {formatNumber(1 - s.epsilon)}×.</li>
						<li>Flat part = no gradient = stop pushing.</li>
					</ul>
					<p class="formula">
						L<sup>CLIP</sup>(θ) = E[ min( r<sub>t</sub> A<sub>t</sub> , clip(r<sub>t</sub>, 1−ε,
						1+ε) A<sub>t</sub> ) ]
					</p>
				</div>
				<LineChart
					series={[
						{
							id: 'obj',
							label: 'objective',
							points: clipCurve.map((p) => [p.ratio, p.objective]),
							tone: s.advantage >= 0 ? 'info' : 'reject'
						}
					]}
					x={{ domain: [clipFrom, clipTo], step: 0.2, label: 'ratio πnew / πold' }}
					y={{ domain: clipY.domain, step: clipY.step, label: 'objective' }}
					bands={clipBands}
					marker={{ x: s.ratio, y: clipNow.objective, tone: 'active' }}
					ariaLabel="PPO's objective against the ratio for advantage {formatNumber(
						s.advantage
					)} and ε = {formatNumber(s.epsilon)}; the marked point is ratio {formatNumber(
						s.ratio
					)}, objective {formatNumber(clipNow.objective)}."
				/>
			</div>
			<p class="hint">
				The slide’s plots use A = +1 (“Advantage > 0 (good action)”) and A = −1 (“Advantage &lt; 0
				(bad action)”) with ε = 0.2. Proximal Policy Optimization: a guardrail on each update:
				improve, but not by too much at once.
			</p>
			<p class="cite-line">
				<CitationTag cite={{ deck: 'rl', slide: 42 }} />
				<CitationTag cite={{ deck: 'rl', slide: 65 }} />
			</p>
		</Panel>

		<Panel title="GRPO: the group is the baseline" id="rlhf-grpo">
			<p class="lead">One problem: “Solve: 3x + 5 = 20”. Sampled answers, checked: 1 = correct.</p>
			<div class="tiles" role="group" aria-label="Scores of the sampled answers">
				{#each scoreList as score, i (i)}
					<button
						type="button"
						class={['tile', score ? 'right' : 'wrong']}
						aria-pressed={score === 1}
						aria-label="Answer {i + 1}: {score
							? 'correct (1)'
							: 'wrong (0)'}; score − group average {formatSigned(group.centered[i], 3)}"
						onclick={() => (s.scores = toggleScore(s.scores, i))}
					>
						<span class="num">#{i + 1}</span>
						<span class="score">{score}</span>
						<span class="adv">{formatSigned(group.centered[i], 3)}</span>
					</button>
				{/each}
			</div>
			<div class="fields">
				<Button
					size="sm"
					onclick={() => (s.scores = resizeGroup(s.scores, -1))}
					disabled={s.scores.length <= MIN_GROUP}
				>
					{#snippet icon()}<Icon name="minus" />{/snippet}
					Fewer answers
				</Button>
				<Button
					size="sm"
					onclick={() => (s.scores = resizeGroup(s.scores, 1))}
					disabled={s.scores.length >= MAX_GROUP}
				>
					{#snippet icon()}<Icon name="plus" />{/snippet}
					More answers
				</Button>
				<SegmentedControl
					label="Spread"
					showLabel
					size="sm"
					options={spreadOptions}
					bind:value={s.spread}
				/>
			</div>
			<p class="hint">
				Click an answer to mark it right or wrong. Under each tile: score − group average.
			</p>
			<div class="table-wrap">
				<table class="plain">
					<tbody>
						<tr>
							<th scope="row">Group average (the baseline)</th>
							<td class="mono">{formatNumber(group.mean, 4)}</td>
						</tr>
						<tr>
							<th scope="row">Correct answers: score − average</th>
							<td>
								<span class="mono"
									>{scoreList.includes(1) ? formatSigned(1 - group.mean, 4) : '—'}</span
								>
								{#if !group.allEqual && scoreList.includes(1)}<Badge tone="accept"
										>more likely</Badge
									>{/if}
							</td>
						</tr>
						<tr>
							<th scope="row">Wrong answers: score − average</th>
							<td>
								<span class="mono"
									>{scoreList.includes(0) ? formatSigned(0 - group.mean, 4) : '—'}</span
								>
								{#if !group.allEqual && scoreList.includes(0)}<Badge tone="reject"
										>less likely</Badge
									>{/if}
							</td>
						</tr>
						<tr>
							<th scope="row">Spread (std, {s.spread})</th>
							<td class="mono">{formatNumber(group.std, 4)}</td>
						</tr>
						<tr>
							<th scope="row">Âᵢ = (rᵢ − mean) / std: correct, wrong</th>
							<td class="mono">
								{#if group.allEqual}
									0 for every answer
								{:else}
									{formatSigned((1 - group.mean) / group.std, 4)}, {formatSigned(
										-group.mean / group.std,
										4
									)}
								{/if}
							</td>
						</tr>
					</tbody>
				</table>
			</div>
			{#if group.allEqual}
				<p class="result" role="status">
					Every answer scored {scoreList[0]}: all advantages are 0, nothing to learn from this
					problem.
				</p>
			{/if}
			<ul class="points">
				<li>Advantage = (score − group average) / spread: the baseline idea from Part 2.</li>
				<li>No critic network: cheaper than PPO, otherwise PPO-style clipped updates.</li>
				<li>RLVR is usually trained with GRPO.</li>
			</ul>
			<p class="hint">
				The slide gives score − average (+0.375, −0.625) and the formula with std; it does not say
				which standard deviation. This tool divides by the population one (÷ G) unless you pick the
				sample one.
			</p>
			<p class="cite-line">
				<CitationTag cite={{ deck: 'rl', slide: 52 }} />
				<CitationTag cite={{ deck: 'rl', slide: 66 }} />
			</p>
		</Panel>

		<Panel title="DPO: skip the reward model and the RL loop" id="rlhf-dpo">
			<div class="two">
				<div>
					<div class="flows">
						<p><strong>RLHF:</strong> Preference pairs → Reward model → PPO with sampling</p>
						<p><strong>DPO:</strong> Preference pairs → One supervised-style training run</p>
					</div>
					<ul class="points">
						<li>
							Key insight: the best policy for the RLHF objective can be written in closed form, so
							the policy itself can play the role of the reward model.
						</li>
						<li>
							Loss: raise the chosen answer’s probability, lower the rejected one’s, relative to the
							starting model.
						</li>
					</ul>
					<p class="formula">
						L = −E log σ( β log [π<sub>θ</sub>(y<sub>w</sub>|x) / π<sub>ref</sub>(y<sub>w</sub>|x)]
						− β log [π<sub>θ</sub>(y<sub>l</sub>|x) / π<sub>ref</sub>(y<sub>l</sub>|x)] )
					</p>
					<div class="table-wrap">
						<table class="plain">
							<thead>
								<tr
									><th scope="col"></th><th scope="col">PPO-based RLHF</th><th scope="col">DPO</th
									></tr
								>
							</thead>
							<tbody>
								{#each DPO_TABLE as [row, a, b] (row)}
									<tr><th scope="row">{row}</th><td>{a}</td><td>{b}</td></tr>
								{/each}
							</tbody>
						</table>
					</div>
					<p class="cite-line">
						<CitationTag cite={{ deck: 'rl', slide: [48, 49] }} />
					</p>
				</div>
				<section class="calc" aria-labelledby="dpo-title">
					<h3 id="dpo-title" class="sub">DPO loss for one pair</h3>
					<div class="fields">
						<NumberField
							label="β"
							bind:value={s.dpoBeta}
							min={0}
							max={MAX_BETA}
							step={0.05}
							size="sm"
						/>
					</div>
					<div class="fields">
						<NumberField
							label="log πθ(yw|x)"
							bind:value={s.chosenPolicy}
							min={-MAX_LOGP}
							max={0}
							size="sm"
						/>
						<NumberField
							label="log πref(yw|x)"
							bind:value={s.chosenRef}
							min={-MAX_LOGP}
							max={0}
							size="sm"
						/>
					</div>
					<div class="fields">
						<NumberField
							label="log πθ(yl|x)"
							bind:value={s.rejectedPolicy}
							min={-MAX_LOGP}
							max={0}
							size="sm"
						/>
						<NumberField
							label="log πref(yl|x)"
							bind:value={s.rejectedRef}
							min={-MAX_LOGP}
							max={0}
							size="sm"
						/>
					</div>
					<p class="result">
						Chosen y<sub>w</sub>: β × ({formatNumber(s.chosenPolicy)} − {inFormula(s.chosenRef)}) =
						<strong>{formatSigned(dpo.chosenReward)}</strong>
					</p>
					<p class="result">
						Rejected y<sub>l</sub>: β × ({formatNumber(s.rejectedPolicy)} − {inFormula(
							s.rejectedRef
						)}) =
						<strong>{formatSigned(dpo.rejectedReward)}</strong>
					</p>
					<p class="result">
						L = −log σ({formatNumber(dpo.chosenReward)} − {inFormula(dpo.rejectedReward)}) = −log σ({formatNumber(
							dpo.margin
						)}) = −log {formatNumber(dpo.probability, 3)} =
						<strong>{formatNumber(dpo.loss, 3)}</strong>
					</p>
					<p class="hint">
						Log-probabilities are of whole answers (natural log; example numbers). y<sub>w</sub> =
						preferred (winning) answer, y<sub>l</sub> = rejected; β plays the KL role.
					</p>
					<p class="cite-line"><CitationTag cite={{ deck: 'rl', slide: 66 }} /></p>
				</section>
			</div>
		</Panel>

		<Panel title="RL with verifiable rewards and AI feedback" id="rlhf-verifiable">
			<div class="two">
				<div>
					<div class="table-wrap">
						<table class="plain">
							<thead>
								<tr
									><th scope="col">Task</th><th scope="col">Checker</th><th scope="col">Reward</th
									></tr
								>
							</thead>
							<tbody>
								{#each RLVR_TABLE as [task, checker, reward] (task)}
									<tr><th scope="row">{task}</th><td>{checker}</td><td>{reward}</td></tr>
								{/each}
							</tbody>
						</table>
					</div>
					<ul class="points">
						<li>No reward model to fool; cheap: run a program, not a person.</li>
						<li>Only for tasks with checkable answers.</li>
						<li>Hacking still possible: weak tests, guessing formats.</li>
					</ul>
					<p class="cite-line"><CitationTag cite={{ deck: 'rl', slide: 51 }} /></p>
				</div>
				<div>
					<ol class="pipeline compact">
						<li>People write principles</li>
						<li>Model compares two answers</li>
						<li>AI preference labels</li>
						<li>Reward model + RL</li>
					</ol>
					<p class="lead">
						Constitutional AI: a written list of principles guides the AI judge. Catch: the AI
						judge’s blind spots become the reward’s blind spots.
					</p>
					<p class="cite-line"><CitationTag cite={{ deck: 'rl', slide: 50 }} /></p>
				</div>
			</div>
		</Panel>

		<Panel title="From the slides">
			<div class="notes">
				{#each NOTES as note (note.id)}
					<section class="note" aria-labelledby="note-{note.id}">
						<h3 id="note-{note.id}">{note.title}</h3>
						<CitationTag cite={note.cite} />
						<ul>
							{#each note.points as point, i (i)}
								<li>{point}</li>
							{/each}
						</ul>
					</section>
				{/each}
			</div>
		</Panel>

		<Panel title="Questions from the slides">
			<div class="questions">
				{#each QUESTIONS as q (q.id)}
					<div class="question">
						<p class="q">{q.question}</p>
						<CitationTag cite={q.cite} />
						<Disclosure openSummary="Hide answer">
							<p>{q.answer}</p>
							{#if q.preset}
								{@const p = q.preset}
								<Button size="sm" onclick={() => openPresetId(p.id)}>
									{#snippet icon()}<Icon name="play" />{/snippet}
									Load “{p.label}”
								</Button>
							{/if}
						</Disclosure>
					</div>
				{/each}
			</div>
		</Panel>
	</div>
</ToolPage>

<style>
	.tool {
		display: flex;
		flex-direction: column;
		gap: var(--space-5);
		min-width: 0;
	}
	.tool :global(section[id]) {
		scroll-margin-top: calc(56px + var(--space-4));
	}
	.two {
		display: grid;
		grid-template-columns: minmax(0, 1fr);
		gap: var(--space-5);
		align-items: start;
	}
	@media (min-width: 960px) {
		.two {
			grid-template-columns: repeat(2, minmax(0, 1fr));
		}
	}
	.sub {
		margin: 0 0 var(--space-3);
		font-size: var(--text-base);
	}
	.lead {
		margin: var(--space-3) 0 var(--space-2);
		font-size: var(--text-sm);
		line-height: 1.55;
	}
	.hint {
		margin: var(--space-2) 0;
		color: var(--text-2);
		font-size: var(--text-sm);
		line-height: 1.55;
	}
	.muted {
		color: var(--text-3);
	}
	.points {
		margin: var(--space-2) 0;
		padding-left: 1.2rem;
		font-size: var(--text-sm);
		line-height: 1.6;
	}
	.table-wrap {
		overflow-x: auto;
	}
	.plain {
		min-width: 100%;
		font-size: var(--text-sm);
	}
	.plain th,
	.plain td {
		padding: 5px 10px;
		border-bottom: 1px solid var(--border);
		text-align: left;
		vertical-align: top;
	}
	.plain thead th {
		color: var(--text-3);
		font-size: var(--text-xs);
		font-weight: 600;
	}
	.plain tbody th {
		font-weight: 600;
	}
	.mono {
		font-family: var(--font-mono);
	}
	.episode {
		display: flex;
		flex-direction: column;
		gap: var(--space-3);
		min-width: 0;
		padding: var(--space-3);
		border: 1px solid var(--border);
		border-radius: var(--radius);
		background: var(--surface-2);
	}
	.episode:focus {
		outline: none;
	}
	.episode .sub {
		margin: 0;
	}
	.mapping {
		display: flex;
		flex-direction: column;
		gap: var(--space-2);
		margin: 0;
		font-size: var(--text-sm);
	}
	.mapping div {
		display: grid;
		grid-template-columns: 4.5rem minmax(0, 1fr);
		gap: var(--space-2);
	}
	.mapping dt {
		color: var(--text-3);
		font-weight: 600;
	}
	.mapping dd {
		margin: 0;
		overflow-wrap: anywhere;
	}
	.prompt {
		padding: 0 4px;
		border-radius: var(--radius-sm);
		background: var(--accent-soft);
	}
	.cursor {
		color: var(--accent);
	}
	.sources {
		display: grid;
		grid-template-columns: repeat(auto-fit, minmax(11rem, 1fr));
		gap: var(--space-3);
	}
	.source {
		display: flex;
		flex-direction: column;
		align-items: center;
		gap: 2px;
		padding: var(--space-3);
		border: 1px solid var(--border);
		border-radius: var(--radius);
		background: var(--surface-2);
		color: var(--text);
		font: inherit;
		font-size: var(--text-sm);
		text-align: center;
		cursor: pointer;
	}
	.source:hover {
		border-color: var(--accent);
	}
	.source .src {
		color: var(--text-2);
	}
	.source .arrow {
		color: var(--text-3);
	}
	.source strong {
		color: var(--accent);
	}
	.source .box {
		color: var(--text-2);
		font-size: var(--text-xs);
	}
	.pipeline {
		display: flex;
		flex-wrap: wrap;
		gap: var(--space-2);
		margin: 0 0 var(--space-4);
		padding: 0;
		list-style: none;
		counter-reset: stage;
	}
	.pipeline li {
		flex: 1 1 9rem;
		padding: var(--space-2) var(--space-3);
		border-radius: var(--radius);
		background: var(--info);
		color: var(--accent-contrast);
		font-size: var(--text-sm);
		font-weight: 600;
		counter-increment: stage;
	}
	.pipeline li::before {
		content: counter(stage) '  ';
		opacity: 0.75;
	}
	.pipeline.compact li {
		background: var(--explored);
	}
	.calc {
		display: flex;
		flex-direction: column;
		gap: var(--space-2);
		min-width: 0;
	}
	.fields {
		display: flex;
		flex-wrap: wrap;
		align-items: flex-end;
		gap: var(--space-2) var(--space-4);
	}
	.fields :global(input[type='number']) {
		width: 7ch;
	}
	.result {
		margin: 0;
		padding: var(--space-2) var(--space-3);
		border-left: 3px solid var(--explored);
		border-radius: 0 var(--radius-sm) var(--radius-sm) 0;
		background: var(--surface-2);
		font-size: var(--text-sm);
		overflow-wrap: anywhere;
	}
	.formula {
		margin: var(--space-2) 0;
		padding: var(--space-2) var(--space-3);
		border-radius: var(--radius);
		background: var(--surface-2);
		font-family: var(--font-serif);
		overflow-wrap: anywhere;
	}
	.slider {
		display: flex;
		flex-direction: column;
		gap: 4px;
		margin-top: var(--space-2);
		font-size: var(--text-sm);
		font-weight: 500;
		color: var(--text-2);
	}
	.slider input {
		width: 100%;
		max-width: 480px;
		accent-color: var(--accent);
	}
	.tiles {
		display: flex;
		flex-wrap: wrap;
		gap: 6px;
		margin-bottom: var(--space-3);
	}
	.tile {
		display: flex;
		flex-direction: column;
		align-items: center;
		width: 4.2rem;
		padding: 6px 4px;
		border: 0;
		border-radius: var(--radius);
		color: var(--accent-contrast);
		font: inherit;
		cursor: pointer;
	}
	.tile.right {
		background: var(--info);
	}
	.tile.wrong {
		background: var(--reject);
	}
	.tile .num {
		font-size: var(--text-xs);
		opacity: 0.85;
	}
	.tile .score {
		font-size: var(--text-xl);
		font-weight: 700;
		line-height: 1.1;
	}
	.tile .adv {
		font-family: var(--font-mono);
		font-size: 0.7rem;
	}
	.flows p {
		margin: 0 0 var(--space-1);
		font-size: var(--text-sm);
	}
	.cite-line {
		display: flex;
		flex-wrap: wrap;
		gap: var(--space-2);
		margin: var(--space-3) 0 0;
	}
	.notes {
		display: grid;
		grid-template-columns: minmax(0, 1fr);
		gap: var(--space-5);
	}
	@media (min-width: 900px) {
		.notes {
			grid-template-columns: repeat(2, minmax(0, 1fr));
		}
	}
	@media (min-width: 1280px) {
		.notes {
			grid-template-columns: repeat(3, minmax(0, 1fr));
		}
	}
	.note {
		display: flex;
		flex-direction: column;
		align-items: flex-start;
		gap: var(--space-2);
		min-width: 0;
	}
	.note h3 {
		margin: 0;
		font-size: var(--text-lg);
	}
	.note ul {
		margin: 0;
		padding-left: 1.2rem;
		font-size: var(--text-sm);
		line-height: 1.55;
	}
	.questions {
		display: grid;
		grid-template-columns: minmax(0, 1fr);
		gap: var(--space-4) var(--space-5);
	}
	@media (min-width: 900px) {
		.questions {
			grid-template-columns: repeat(2, minmax(0, 1fr));
		}
	}
	.question {
		display: flex;
		flex-direction: column;
		align-items: flex-start;
		gap: var(--space-1);
		min-width: 0;
	}
	.q {
		margin: 0;
		font-weight: 500;
	}
	.question :global(.disclosure) {
		align-self: stretch;
	}
	.question :global(.content) {
		display: flex;
		flex-direction: column;
		align-items: flex-start;
		gap: var(--space-2);
	}
	.question :global(.content p) {
		margin: 0;
		font-size: var(--text-sm);
	}
</style>
