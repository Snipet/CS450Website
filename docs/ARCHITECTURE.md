# Architecture and conventions

This document is the contract every part of the site is built against. Read it
before adding a tool or touching the engine. Where it and the code disagree,
the code wins and this file is updated.

## 1. Principles

1. **Everything runs in the browser.** The site is prerendered static HTML plus
   client-side Svelte 5. No backend, no network calls, no analytics.
2. **Engine and UI are separate.** Algorithms and data live in
   `src/lib/theory/` as pure, framework-free TypeScript with unit tests. Svelte
   components only render and orchestrate; their non-trivial logic lives in
   pure `.ts` helpers next to them, also unit-tested.
3. **Lecture fidelity.** Terms, notation, example problems and their numbers
   follow the CMSC450 lecture decks exactly (see §3). Where the decks are
   silent we pick one documented default (§3.4) and apply it everywhere.
4. **Algorithms expose their steps.** Every search returns the final result
   _and_ a step trace, so any tool can play it forward and backward.
5. **Plain copy.** Pages say what a tool does and what the controls do. Copy
   never describes the site's teaching purpose or how it "helps" anyone. Avoid
   phrases like "helps you understand", "build intuition", "learn by
   exploring", "self-exploration", and labels like "common mistake" or
   "misconception". Questions from the slides may be posed as-is (answers go
   in a `Disclosure`).
6. **Accessible and responsive.** Keyboard reachable controls, visible focus,
   labels on inputs, `aria-live` for step announcements, no horizontal page
   scroll at 360 px, light and dark themes via tokens in `src/app.css`.

## 2. Layout of the code

```
src/
  app.css                     design tokens (light/dark), base element styles, hl-* classes
  app.html                    page shell; applies the saved theme before first paint
  lib/
    site.ts                   site name, nav links, pageTitle(), toolHref()
    lectures.ts               deck catalog, Citation, formatCitation()
    url-state.ts              share-link state in the URL hash (re-exports url-state.svelte.ts)
    assets/                   favicon.svg
    theory/                   pure TS engine (no Svelte, no DOM); *.spec.ts next to each module
      diagnostics.ts          Diagnostic, Span, hasErrors()
      search/                 SearchProblem, search(), frontiers, strategy properties, RBFS (§4.1)
      graphs/                 weighted graphs, lecture graphs, text format, heuristic analysis, layout (§4.2)
      puzzle/                 8-puzzle boards, moves, h1/h2, solvability, scrambles (§4.3)
      grid/                   grid problems, URL encoding, edits, preset layouts (§4.4)
      agents/                 vacuum world, its state space, task environments (§4.5)
      games/                  game trees and their text format, minimax, alpha-beta, max-n;
                              tic-tac-toe (§4.6)
      lisp/                   a Common Lisp subset: reader, printer, evaluator, TRACE output (§4.7)
      csp/                    CSPs, their text format, backtracking, arc consistency, tree CSPs,
                              min-conflicts (§4.8)
      probability/            joint tables, Bayes' rule, naïve Bayes, Bayesian networks:
                              inference, independence, construction, parameter counts (§4.9)
      learning/               k-NN, linear classifiers, data splits, cross-validation, confusion
                              matrices, model complexity (§4.10)
      trees/                  impurity, splits, ID3 and Hunt's algorithm, tree text, pruning,
                              decision regions, bagging, AdaBoost, random forests (§4.11)
      neural/                 neurons, activations, perceptron rule, networks, softmax, loss,
                              gradient descent and backprop (§4.12)
      llm/                    next-token distributions and decoding, BPE, attention (§4.13)
      rl/                     grid-world MDPs, value and policy iteration, Q-learning, bandits,
                              RLHF calculators (§4.14)
      clustering/             points text, k-means, agglomerative clustering, DBSCAN (§4.15)
    components/
      layout/                 SiteHeader, SiteFooter, ThemeToggle, CourseMap
      ui/                     UI kit (§5.4) plus pure helpers: stepper.svelte.ts, tones.ts,
                              editor-lines.ts, diagnostic-summary.ts, types.ts
      search/                 StateGraph, SearchTree, FrontierView, StatusLegend (§5.3) plus pure
                              helpers: describe.ts, tree-view.ts, tree-layout.ts, tree-scene.ts,
                              graph-scene.ts, geometry.ts, legend.ts
      games/                  GameTree (§5.5) plus pure helpers: game-tree-scene.ts, summary.ts,
                              types.ts
      review/                 review pages (§5.6): ReviewPage, TopicCard, Fold, TermList,
                              ReviewTable, CodeBlock; types.ts (the sheet's shape), checklist.ts +
                              checklist.svelte.ts (check-offs and view settings in localStorage)
    tools/
      types.ts                ToolMeta, Topic
      registry.ts             glob-imports catalog/*.ts: tools, topics, toolBySlug(), toolsForTopic()
      links.ts                cross-tool links (LinkStates, toolLink) (§5.2)
      lecture-index.ts        each deck with the tools citing it (lectures page)
      catalog/<slug>.ts       one file per tool: `export const tool: ToolMeta`
      <slug>/                 tool-specific components, presets and logic (table below)
  routes/
    +layout.ts                prerender = true, trailingSlash = 'never'
    +layout.svelte            skip link, header, main, footer
    +error.svelte             error page (build/404.html renders it)
    +page.svelte              home: course map and tools grouped by topic
    notation/                 notation reference: +page.svelte, notation.ts (page data computed
                              with the engine and describe.ts, tested) and glyph components
    lectures/+page.svelte     lecture decks with the tools that cite them
    midterm/                  midterm review: +page.svelte, sheet.ts (the review sheet's sections and
                              items: facts with citations, tool links, slide questions), practice/
                              (drill generators and graders on the engines), and the drill components
    final/                    final review: +page.svelte, sheet.ts (point groups; assembles the
                              sheet), sheet-types.ts, sections/<id>.ts (one section each: key
                              points, details, glossaries, tables, worked examples, questions,
                              tool links) with readability.spec.ts (the reading budget, §5.6),
                              FinalExtra.svelte, practice/<group>/ (each topic group's drills:
                              generator + grader modules with specs, components, index.ts with
                              their metadata) and practice/index.ts (DRILLS by id)
    <slug>/+page.svelte       one route per tool
static/                       _headers (Cloudflare Pages response headers), robots.txt
docs/                         ARCHITECTURE.md (this file), DEPLOYMENT.md
vite.config.ts                SvelteKit (adapter-static, prerender options) and Vitest config;
                              there is no svelte.config.js
.github/workflows/ci.yml      lint, check, test, build on pull requests and pushes to main
```

Tool folders (`src/lib/tools/<slug>/`, route `/<slug>`):

| Slug                      | Tool                                       | Folder contents besides components                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                     |
| ------------------------- | ------------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `approaches`              | Approaches to AI                           | `content.ts` (Introduction to AI slides 2–18), `board.ts` (application board), `state.ts`                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                              |
| `history`                 | AI history                                 | `content.ts` (Introduction to AI slides 19–27), `timeline.ts` (timeline layout), `state.ts`                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                            |
| `vacuum`                  | Vacuum-cleaner agent                       | `presets.ts`, `describe.ts`, `pseudocode.ts`, `chart.ts`, `state.ts`                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                   |
| `environments`            | Task environments                          | `presets.ts`, `questions.ts`, `view.ts`, `state.ts`                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                    |
| `state-spaces`            | State spaces                               | `content.ts`, `space.ts` (problems as state spaces, BFS/UCS growth), `presets.ts`, `state.ts`                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                          |
| `search`                  | Tree and graph search                      | `presets.ts`, `view.ts` (run, expansion order, IDS iterations), `state.ts`                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                             |
| `strategies`              | Comparing search strategies                | `problems.ts`, `compare.ts`, `counts.ts`, `chart.ts`, `problem-view.ts`, `properties-view.ts`, `state.ts`                                                                                                                                                                                                                                                                                                                                                                                                                                                                                              |
| `heuristics`              | Heuristics                                 | `analysis.ts`, `second.ts` (the compared heuristic), `edit.ts`, `presets.ts`, `state.ts`                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                               |
| `eight-puzzle`            | 8-puzzle                                   | `solvers.ts`, `solver.worker.ts` + `worker.ts` + `queue.ts` (Web Worker), `describe.ts`, `chart.ts`, `presets.ts`, `reference.ts`, `state.ts`                                                                                                                                                                                                                                                                                                                                                                                                                                                          |
| `grid`                    | Path finding on a grid                     | `view.ts` (per-step cell states), `describe.ts`, `presets.ts`, `state.ts`                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                              |
| `minimax`                 | Minimax and alpha-beta                     | `view.ts` (per-step tree display), `describe.ts`, `pseudocode.ts`, `content.ts`, `presets.ts`, `state.ts`                                                                                                                                                                                                                                                                                                                                                                                                                                                                                              |
| `tic-tac-toe`             | Tic-tac-toe                                | `players.ts`, `game.ts`, `analysis.ts`, `tree.ts` (game tree below a position), `describe.ts`, `content.ts`, `presets.ts`, `state.ts`                                                                                                                                                                                                                                                                                                                                                                                                                                                                  |
| `rbfs`                    | Recursive best-first search                | `view.ts` (open calls and stored f per step), `tree-scene.ts`, `describe.ts`, `pseudocode.ts`, `content.ts`, `presets.ts`, `state.ts`                                                                                                                                                                                                                                                                                                                                                                                                                                                                  |
| `lisp`                    | Lisp evaluator                             | `exercises.ts` (interpret and write exercises), `check.ts`, `reference.ts`, `view.ts`, `presets.ts`, `state.ts`                                                                                                                                                                                                                                                                                                                                                                                                                                                                                        |
| `csp`                     | Constraint satisfaction problems           | `explore.ts` (assignment check, assignment space, sentences), `grids.ts` (Sudoku, crossword and cryptarithm cells), `view.ts` (display helpers the other CSP tools import: value tones, subscripted names, domain rows, phrases), `content.ts` (definitions and questions of both decks), `presets.ts`, `state.ts`; its map, constraint graph and network, domain table, queens board, CSP editor and step dock components are used by the other CSP tools too                                                                                                                                         |
| `backtracking`            | Backtracking search for CSPs               | `view.ts` (search tree, domain rows, pseudocode line, slide 13–14 counts), `describe.ts`, `content.ts`, `presets.ts`, `state.ts`                                                                                                                                                                                                                                                                                                                                                                                                                                                                       |
| `arc-consistency`         | Arc consistency                            | `view.ts` (runs, supports, pseudocode lines, split tree), `describe.ts`, `content.ts`, `presets.ts`, `state.ts`                                                                                                                                                                                                                                                                                                                                                                                                                                                                                        |
| `csp-structure`           | CSP structure                              | `view.ts` (tree and cutset runs, the linear order at a step), `describe.ts`, `content.ts`, `presets.ts`, `state.ts`                                                                                                                                                                                                                                                                                                                                                                                                                                                                                    |
| `min-conflicts`           | Min-conflicts local search                 | `view.ts` (run, board at a step, sentences), `presets.ts`, `state.ts`                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                  |
| `probability`             | Probability distributions                  | `presets.ts`, `view.ts` (tab choices, normalization-trick stages, row marks, table counts), `describe.ts`, `content.ts` (Probability Review notes and questions), `state.ts`                                                                                                                                                                                                                                                                                                                                                                                                                           |
| `bayes-rule`              | Bayes’ rule                                | `presets.ts` (problem statements, rounding notes), `view.ts` (parsed inputs, derivation lines, population), `tree.ts` (probability tree layout), `describe.ts`, `content.ts`, `state.ts`                                                                                                                                                                                                                                                                                                                                                                                                               |
| `naive-bayes`             | Naïve Bayes                                | `presets.ts` (incl. the made-up hand corpus), `view.ts` (model, running products and log scores), `describe.ts`, `content.ts` (notes, conventions, questions), `state.ts`                                                                                                                                                                                                                                                                                                                                                                                                                              |
| `bayes-net`               | Bayesian networks                          | `presets.ts`, `scene.ts` (layered layout, ellipses, arcs), `view.ts` (tab choices, slide notation, enumeration and construction steps), `describe.ts`, `content.ts`, `state.ts`                                                                                                                                                                                                                                                                                                                                                                                                                        |
| `classifiers`             | Nearest neighbors and linear classifiers   | `presets.ts`, `view.ts` (k-NN run, neighbor rows, formula and line text, score rows), `describe.ts`, `plot.ts` (scatter frame, markers, region runs, half-plane), `content.ts` (Machine Learning notes, the 19 example problems, questions), `state.ts`                                                                                                                                                                                                                                                                                                                                                |
| `evaluation`              | Evaluating classifiers                     | `run.ts` (data pool, models, cycle, holdout by seed, CV, grid, tally), `describe.ts` (step sentences, `acc`), `presets.ts` (mammal and three-class records), `content.ts`, `state.ts` (incl. `parseCandidates`)                                                                                                                                                                                                                                                                                                                                                                                        |
| `overfitting`             | Overfitting and underfitting               | `run.ts` (samples, sweeps, level models, bias-variance), `chart.ts` (error chart), `tree-layout.ts` (M1/M2 diagrams), `plot.ts` (copy of the classifiers one), `describe.ts`, `presets.ts`, `content.ts`, `state.ts`                                                                                                                                                                                                                                                                                                                                                                                   |
| `k-means`                 | k-means clustering                         | `presets.ts`, `view.ts` (run on scaled points, per-step view, cluster rows, runs table), `describe.ts`, `pseudocode.ts` (slides 17 and 34), `content.ts`, `cluster-types.ts` (slides 13–15 figures), `format.ts` and `plot.ts` (number formatting; plot frame, ticks, markers, cluster colors), `state.ts`; `format.ts`, `plot.ts` and the components (`ScatterPlot`, `LineChart`, `PointsEditor`, `Pseudocode`) are also used by the other clustering tools and the drills                                                                                                                            |
| `hierarchical-clustering` | Hierarchical clustering                    | `view.ts` (input, matrix marks, merge lines, matrix decimals), `dendrogram.ts` (layout, cut height), `hull.ts` (cluster outlines), `describe.ts`, `content.ts`, `presets.ts`, `state.ts`                                                                                                                                                                                                                                                                                                                                                                                                               |
| `dbscan`                  | DBSCAN                                     | `view.ts` (labels known at a step, k-distance plot, ordinals), `describe.ts`, `content.ts`, `presets.ts`, `state.ts`                                                                                                                                                                                                                                                                                                                                                                                                                                                                                   |
| `decision-tree`           | Decision trees                             | `build.ts` (learner options, hand-picked splits keyed by node path, gain rows, the slide 41 threshold table), `classify.ts` (record values, the slide 8–13 walk), `regions-view.ts` (points, regions, line, error curve), `prune-view.ts`, `formulas.ts` (impurity and gain written out), `tree-scene.ts` (tree drawing layout), `plots.ts` (ticks, scales, curves), `describe.ts`, `content.ts`, `presets.ts`, `state.ts`; `TreeDiagram`, `DataEditor`, `RecordForm`, `ExamplesTable`, `classify.ts`, `formulas.ts` and `plots.ts` are also used by `ensembles`, `random-forest` and the trees drills |
| `ensembles`               | Ensemble methods                           | `view.ts` (bagging and AdaBoost runs, with the slides' samples on the slides' data; trace steps; the vote along x), `format.ts` (numbers, percentages, subscripts; also used by `random-forest`), `describe.ts`, `content.ts`, `presets.ts`, `state.ts`                                                                                                                                                                                                                                                                                                                                                |
| `random-forest`           | Random forests                             | `view.ts` (forest options, m for a subset choice, the build trace), `curves.ts` (error against trees and against m, tree against forest regions, as sliced jobs), `jobs.ts` (time-sliced runner, 12 ms slices), `describe.ts`, `content.ts`, `presets.ts`, `state.ts`                                                                                                                                                                                                                                                                                                                                  |
| `neuron`                  | A single neuron                            | `view.ts` (the +1 region and line clipped to the plot, the perceptron run at a step), `describe.ts` (slide 9 formulas, verdicts, perceptron step sentences), `content.ts` (slides 3–6 and 8 notes, questions), `presets.ts`, `state.ts`                                                                                                                                                                                                                                                                                                                                                                |
| `neural-network`          | Neural networks                            | `forward.ts` (the 2-2-1 network from nine weights, forward steps and sentences, truth rows, the linear collapse), `diagram.ts` (layered network layout with bias nodes), `chart.ts` (ticks, scales, paths, bars), `activation-view.ts` (slide 8 charts, slope products), `softmax-view.ts` (slide 12 table, loss text and curve), `training.ts` (data, shape, decision grid, snapshot sentences, forward and backward pass of one example), `content.ts`, `presets.ts`, `state.ts`                                                                                                                     |
| `gradient-descent`        | Gradient descent                           | `plot.ts` (w range, parabola; scale and ticks copied from `neural-network/chart.ts`), `describe.ts` (step sentences, α behavior, SGD counts), `content.ts`, `presets.ts`, `state.ts`                                                                                                                                                                                                                                                                                                                                                                                                                   |
| `decoding`                | Next-token prediction and decoding         | `state.ts` (the slide 4, 8, 33, 34 texts, validator), `presets.ts`, `view.ts` (decision rows in rank order, the slide 33 method table, passes, text pieces, the single distribution and its sample counts), `describe.ts` (predict, pick, append, stop sentences), `content.ts` (slide 30 loss table and training loop, slide 36 cards, slides 37 and 53 lists, questions)                                                                                                                                                                                                                             |
| `tokenizer`               | Tokens and byte-pair encoding              | `state.ts` (the slide 9 and 10 texts), `presets.ts` (with the corpus text), `view.ts` (tiles, pair-count rows, the slide 10 table, vocabulary per step, piece counts), `describe.ts` (merge sentences, tie rules), `content.ts` (slide 9 split and table, slide 11 rules of thumb, questions)                                                                                                                                                                                                                                                                                                          |
| `attention`               | Attention and the transformer block        | `state.ts` (the slide 18 input, the slide 20 sentence, matrix view, block part), `presets.ts`, `view.ts` (single-query run, sentence tokens, the masked matrix with invented vectors, mask counts), `describe.ts` (step and matrix-row sentences), `content.ts` (slides 15–17, 25–27, 37, 41–43, 67, questions)                                                                                                                                                                                                                                                                                        |
| `mdp`                     | Markov decision processes                  | `view.ts` (value or policy iteration run, per-step values and arrows, inspected backup, slide 11 policies), `describe.ts` (step sentences, backups in the slide 22 arithmetic), `bellman-tree.ts` (slide 17 tree layout), `corridor-view.ts` (per-sweep corridor backups), `discount-view.ts` (return formula), `plan.ts` (typed plans), `format.ts`, `content.ts` (slides 3–26 notes and questions), `presets.ts`, `state.ts`                                                                                                                                                                         |
| `q-learning`              | Q-learning                                 | `view.ts` (problem MDP, run, per-step Q table and policy, experience log rows, episode jumps, policy comparison), `describe.ts`, `bandit-view.ts` (slide 30 machines and simulations), `format.ts`, `content.ts` (slides 3–5, 27–39, 55 and 62: tables, notes, questions), `presets.ts`, `state.ts`                                                                                                                                                                                                                                                                                                    |
| `rlhf`                    | Reinforcement learning for language models | `view.ts` (slide 44 episode, GRPO score text, chart scales and paths), `format.ts`, `content.ts` (slides 36–55: tables, notes, questions), `presets.ts`, `state.ts`                                                                                                                                                                                                                                                                                                                                                                                                                                    |

A tool owns `src/routes/<slug>/`, `src/lib/tools/catalog/<slug>.ts`, and (if
needed) `src/lib/tools/<slug>/`. Tools never edit each other's folders.
Anything two tools need goes into `theory/` or `components/`. A route folder
may hold helpers only its page uses (as `notation/` does); files without a `+`
prefix are not routes.

## 3. Notation canon

### 3.1 Search problems (Solving Problems by Searching)

| Term                  | Meaning / rendering                                                                                        | Source       |
| --------------------- | ---------------------------------------------------------------------------------------------------------- | ------------ |
| Search problem        | Initial state, actions, transition model (**successor**), goal state, path cost                            | slide 5      |
| State space           | All states reachable from the initial state; a directed graph (nodes = states, links = actions)            | slide 7      |
| Successor function    | Given a state, apply all applicable actions and list the resulting (successor) states                      | slide 14     |
| Frontier              | The list of unexpanded nodes (always "frontier", never "fringe" or "open list")                            | slide 13     |
| Expand                | Generate a node's children with the successor function                                                     | slide 13     |
| Node vs. state        | A state represents the world; a node is a search-tree data structure with a parent pointer and a path cost | slide 27     |
| Explored set          | States already expanded (graph search)                                                                     | slide 36     |
| Tree search           | The outline on slide 28 (no repeated-state handling)                                                       | slide 28     |
| Graph search          | Tree search plus the explored set and frontier check of slide 36 ("search without repeated states")        | slides 36–43 |
| Step cost / path cost | Path cost is a sum of nonnegative step costs                                                               | slide 5      |
| Optimal solution      | The action sequence with the lowest path cost to the goal                                                  | slide 5      |

Symbols (Uninformed Search slides 30, 44, 45; Informed Search slides 5, 16,
25, 38): `b` maximum branching factor, `d` depth of the optimal solution, `m`
maximum length of any path in the state space, `C*` cost of the optimal
solution, `ε` a positive lower bound on step costs, `g(n)` cost of the path
from the start state to node n, `h(n)` heuristic estimate of the cost from n
to a goal, `h*(n)` true cost from n to the goal, `f(n) = g(n) + h(n)`, `α` the
weighted A* inflation factor (`f(n) = g(n) + α·h(n)`), `h1`/`h2` misplaced
tiles / Manhattan distance (8-puzzle). Complexity uses `O(b^d)` with
superscripts in the UI (`O(bᵈ)`, `O(bᵐ)`, `O(bd)`, `O(bm)`, `O(b^(C*/ε))`).

Strategy names and short forms (`strategyName`, `strategyShort`):
breadth-first search (BFS), depth-first search (DFS), depth-limited search
(DLS, used by IDS), iterative deepening search (IDS), uniform-cost search
(UCS), greedy best-first search (Greedy), A* search (A\*), weighted A* search
(Weighted A\*). Queues (`queueName`): "FIFO queue" (BFS), "LIFO queue" (DFS,
DLS, IDS), "Priority queue ordered by g(n)" / "h(n)" / "f(n) = g(n) + h(n)" /
"g(n) + α·h(n)".

### 3.2 Search trees and state-space diagrams

- Search tree: root at the top, children left to right in successor order.
  Each node shows its state name. Under it, per strategy, as on the slides
  (`defaultAnnotation`): UCS `g` (e.g. `140`), greedy `h` (`253`), A\*
  `f=g+h` (`393=140+253`), weighted A\* the weighted sum (`646=140+2·253`),
  BFS/DFS/DLS/IDS nothing. The current node has the slides' arrow marker at
  its left.
- Node status colors: being expanded `--active`; on the frontier `--info`
  (outlined); expanded `--explored` (filled soft); dropped as a repeated state
  `--reject`, dashed with a cross (the slides cross out repeated states); cut
  off at the depth limit `--reject`, dashed; replaced on the frontier by a
  cheaper node: faded, `--dead` dashed, name struck through; goal node and
  solution path `--accept` (goal states get a double outline). Statuses are
  computed by `statusesAt` (§5.3); the legend (`StatusLegend`) lists only the
  statuses on screen.
- State-space graph: circles for states (small squares with outside labels
  for the Romania map, as drawn on the slide; boxes with pictures via
  `nodeBox`), costs on edges, arrows on directed edges. The start state has an
  arrow in from nowhere labelled `start`; goal states have a double outline.
  The same status colors apply to states (current, frontier, explored,
  solution path); dropped and cut-off states get a dashed `--reject` ring.

### 3.3 Step descriptions

One sentence per step, in the lecture's words (`describeStep`, golden-tested
in `describe.spec.ts`). A node taken off the frontier shows the strategy's
priority in parentheses (`g = …` UCS, `h = …` greedy, `f = …` A\* and
weighted A\*; nothing for BFS, DFS, DLS, IDS):

| Step                       | Sentence                                                                                                                                                                                                                 |
| -------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| init                       | "Initialize the frontier with Arad." DLS: "Initialize the frontier with A (depth limit 1)." IDS: "Start iteration with depth limit 1: initialize the frontier with A."                                                   |
| expand                     | "Take Sibiu off the frontier (f = 393). Not a goal; expand it: Arad, Fagaras, Oradea, Rimnicu Vilcea."                                                                                                                   |
| expand, no successors      | "Take q off the frontier. Not a goal, and it has no successors."                                                                                                                                                         |
| cutoff                     | "Take B off the frontier. Not a goal. B is at the depth limit 1; not expanded."                                                                                                                                          |
| goal                       | "Take Bucharest off the frontier. It contains the goal state: return the solution Arad → Sibiu → Rimnicu Vilcea → Pitesti → Bucharest (cost 418)."                                                                       |
| goal, tested at generation | "G contains the goal state (tested when generated): return the solution S → e → r → f → G (cost 14)."                                                                                                                    |
| fail                       | "The frontier is empty: return failure (no solution)." DLS/IDS: "The frontier is empty and no node was cut off at the depth limit 3: return failure (no solution)."                                                      |
| fail after cutoffs         | DLS: "The frontier is empty and nodes were cut off at the depth limit 1: no solution within the limit." IDS: "…: start again with depth limit 2.", at the largest limit "…, the largest limit: stop without a solution." |
| fail at the run's limit    | "Stop after taking 500 nodes off the frontier (the limit for this run); no solution found yet." or "Stop after generating 50,000 nodes (the limit for this run); no solution found yet."                                 |

An expand sentence is followed by one note per child that was not simply
added, grouped by reason in order of first appearance: "Arad is in the
explored set; not added." / "Sibiu and Zerind are in the explored set; not
added." / "S is already on this path; not added." (path check) / "e is
already on the frontier; not added." (BFS, DFS) / "Craiova is already on the
frontier with a lower path cost (366); not added." (or "the same path cost";
priority strategies) / "Bucharest (path cost 418) replaces Bucharest (path
cost 450) on the frontier." / "G contains the goal state." (goal test at
generation). `describeResult` gives the closing summary: "Solution: Arad →
… → Bucharest (cost 418)." (IDS adds the iteration it was found in) or why
there is none, then "N nodes taken off the frontier, N expanded, N
generated."

### 3.4 Defaults where the decks are silent

- **Successor order**: alphabetical by state name ("name order",
  `compareNames`: case-insensitive, digit runs by value). This reproduces
  every slide trace: BFS `S,d,e,p,b,c,e,h,r,q,a,a,h,r,p,q,f,p,q,f,q,c,G`, DFS
  `(S,)d,b,a,c,a,e,h,p,q,q,r,f,c,a,G`, UCS `S,p,d,b,e,a,r,f,e,G` (Uninformed
  Search slides 4, 6, 41), and the Romania trees (Arad → Sibiu, Timisoara,
  Zerind). Typed-in graphs can switch to "listed" (edge order).
- **DFS** pushes children so the first successor is expanded first.
- **Goal test** when a node is taken off the frontier (Tree Search Algorithm
  Outline, slide 28); an option tests at generation instead (the root is then
  tested when the frontier is initialized).
- **Expansion order** lists every node taken off the frontier, including the
  goal node (the slides end their orders with `G`).
- **Ties** in a priority queue go to the node added first (FIFO).
- **Graph search** (slide 36): a node's state enters the explored set when the
  node is expanded; a child whose state is explored is not added. A child whose
  state is already on the frontier replaces that frontier node only for
  priority-queue strategies (UCS, greedy, A\*, weighted A\*) and only when its
  path cost is lower; otherwise it is not added. The replacing node is a new
  frontier entry (it takes its place in the tie order as a new node).
- **Path check** ("avoid repeated states along path", Uninformed Search slide
  32): a child whose state already appears on the path from the root to it is
  not added. Offered for every strategy; it is how DFS and IDS are made
  complete in finite spaces.
- **Depth limit** (DLS, and each IDS iteration): a node at depth = limit is
  goal-tested but not expanded (it is _cut off_, even when it has no
  children). IDS tries limits 0, 1, 2, … and stops at the first limit with a
  solution, or when an iteration cuts nothing off (no solution), or at the
  largest limit.
- **Counts**: _generated_ counts every node created, including the root and
  children that were not added; _expanded_ counts nodes whose successors were
  generated; _popped_ counts nodes taken off the frontier (expanded, cut off,
  or the goal). The slides' "time" is nodes generated, "space" is the largest
  frontier (plus the explored set in graph search).
- **Informed search without a heuristic**: h = 0 for states with no value.
- **Weighted A\***: `α` defaults to 2.

### 3.5 Rational agents

- An agent perceives its environment through **sensors** and acts on it
  through **actuators** (Rational Agents, slide 2).
- Vacuum world: squares `A` and `B`; percepts `[A, Dirty]` (location and
  status); actions `Left`, `Right`, `Suck`, `NoOp` (slide 3). The reflex agent
  program is exactly:

  ```
  function Vacuum-Agent([location, status]) returns an action
    if status = Dirty then return Suck
    else if location = A then return Right
    else if location = B then return Left
  ```

- **Vacuum state names**: the agent's square, a space, then `D` (dirty) or
  `C` (clean) for each square from left to right. `A DD` is the slide 3
  picture (agent in A, both squares dirty); `B CD` has the agent in B with
  only B dirty. The two-square states in the order of the state-space diagram
  (Solving Problems by Searching, slide 9): `A DD`, `B DD`, `A CD`, `B CD`,
  `A DC`, `B DC`, `A CC`, `B CC`. The n-square world (2–5 squares, lettered
  A–E, n·2ⁿ states; slide 8) uses the same names (`C DCD`). Its actions are
  `Left`, `Right`, `Suck`, each with cost 1; an action with no effect is a
  self-loop, as on the slide 9 diagram.
- **PEAS**: Performance measure, Environment, Actuators, Sensors (slide 6).
- Environment types (slides 9–16, review on slide 20), in this order, with
  the slide 17 row labels and value names: Observable — Fully / Partially;
  Deterministic — Deterministic / Stochastic / Strategic; Episodic — Episodic
  / Sequential; Static — Static / Dynamic / Semidynamic; Discrete — Discrete /
  Continuous; Single agent — Single / Multi; Known — Known / Unknown. Full
  names ("Fully observable", "Multi-agent") are used in sentences.
- Expected utility: `EU(action) = Σ_outcomes P(outcome | action) U(outcome)`
  (slide 4).

### 3.6 8-puzzle

- Boards are written row by row; the blank is shown as an empty tile (text:
  `_`, formatted `7 2 4 / 5 _ 6 / 8 3 1`). Slide start state
  `7 2 4 / 5 _ 6 / 8 3 1`, goal `_ 1 2 / 3 4 5 / 6 7 8` (Informed Search,
  slide 32). In URL state and in the engine a board is nine digits with `0`
  for the blank: `724506831`.
- Typed boards (`parseBoard`): one character per square, `1`–`8` for tiles
  and `_` or `0` for the blank; spaces, commas, semicolons, slashes, `|`,
  brackets and line breaks are ignored, so `7 2 4 / 5 _ 6 / 8 3 1`,
  `724506831` and one row per line read the same. Unknown characters, a
  wrong number of squares, repeated or missing tiles, and a missing blank are
  errors.
- Actions move the blank: `Left`, `Right`, `Up`, `Down` (successor order),
  step cost 1 (Solving Problems by Searching, slide 10).
- `h1(n)` = number of misplaced tiles (the blank does not count); `h2(n)` =
  total Manhattan distance of the tiles. Slide values for the start state:
  `h1 = 8`, `h2 = 3+1+2+2+2+3+3+2 = 18` (tiles 1–8 in order).
- 181,440 reachable states (9!/2); a board is reachable from the goal iff the
  inversion parities match.

### 3.7 Grid path finding

Cells `(column, row)` from the top-left (cell index `row · width + column`);
walls block; 4-connected (step cost 1) or 8-connected (diagonal cost √2, no
corner cutting past walls). Heuristics: Manhattan, Euclidean, octile,
Chebyshev, zero; the default is the open-grid distance (Manhattan, or octile
with diagonals), and every heuristic is admissible except Manhattan with
diagonal moves. Weighted A\* multiplies h by α (Informed Search, slides
23–24, 38–40). Successor order is clockwise from up (`Up, Right, Down, Left`;
with diagonals `Up, Up-Right, Right, …, Up-Left`).

Grid text (`encodeGrid`/`decodeGrid`, the `grid` field of the grid tool's
URL state) is URL-safe: `<columns>x<rows>~s<column>.<row>~g<column>.<row>`
then, when there are walls, one wall field, whichever is shorter: `r` run
lengths in base 36 separated by `.` (alternating open and wall cells row by
row from the top-left, starting with open; a trailing open run is left out)
or `b` a base64url bitmap (six cells per character, first cell in the high
bit, trailing `A`s left out). Example, the concave obstacle of slide 23:
`32x22~s7.18~g23.2~r5m.a.m.a.u.2.u.2.u.2.u.2.u.2`. Sides are 1–100 cells;
problems are diagnostics with spans (a start or goal on a wall is a warning
and the wall is removed).

### 3.8 Citations

Presets cite the deck and slide with `formatCitation({ deck: 'uninformed', slide: 4 })`
→ "Uninformed Search · slide 4" (a range `[6, 8]` → "slides 6–8"). Deck ids:
`intro`, `agents`, `search`, `uninformed`, `informed`, `adversarial` (see
`lectures.ts`).
Never name the instructor or university, and never link to the slide files.

### 3.9 Games (Games and Adversarial Search)

- Players are `MAX` and `MIN`; MAX moves first and utilities are written for
  MAX (slides 4–6). Tic-tac-toe: X is MAX, O is MIN, utilities +1 / 0 / −1.
- Game trees are drawn as on slides 9–19: MAX nodes as up-pointing triangles,
  MIN nodes as down-pointing triangles, terminal utilities underneath, action
  labels `A1, A2, A3 / A11 … A33` on the edges (generated when a tree gives
  none; `A1.10` style once a node has more than nine children), level labels
  `MAX`/`MIN` on the left, backed-up values beside the nodes.
- Alpha-beta follows the slide 21–22 pseudocode exactly: α, β start at −∞,
  +∞; Min-Value returns when `v ≤ α`, otherwise `β = min(β, v)`; Max-Value
  returns when `v ≥ β`, otherwise `α = max(α, v)`. A partly searched node
  shows its bound (`≥3` at MAX, `≤2` at MIN) as on slides 15–18; pruned
  branches are dashed and crossed.
- Children are searched left to right; among equal values the first child
  (leftmost action, lowest square) is chosen. Move ordering options: as
  given, best first (perfect ordering, slide 23), worst first; tic-tac-toe
  also offers center, corners, edges.
- Depth cutoff (slide 24): a node at the cutoff depth takes its evaluation
  value. Tic-tac-toe's evaluation is `Eval(s) = w1·X2 + w2·X1 + w3·O2 + w4·O1`
  (lines with two / one X and no O, and the same for O), default weights
  (3, 1, −3, −1); wins and losses score ±100 so they outrank every
  evaluation (|Eval| ≤ 80).
- Games with more than two players (slide 13): utilities are tuples; the
  player to move cycles through a player order (the slide's tree is 1, 3, 2);
  each player picks the child maximizing its own component, ties leftmost.
- Game tree text (`parseGameTree` / `formatGameTree`): nested brackets
  `[[3 12 8] [2 4 6] [14 5 2]]` left to right, numbers are terminal
  utilities; optional header `min:` / `max:` (root player) and
  `order: 1 3 2`; optional labels `name: …` (words or "quoted"); `{v}` before
  a list is that node's evaluation value; tuples `(1,2,6)` for multi-player
  utilities and `{1,2,3}` for their evaluations; `#` comments; commas between
  nodes optional. Depth ≤ 10, at most 2,000 nodes; problems are diagnostics
  with spans. The printer writes labels only where they differ from the
  defaults and round-trips exactly.

### 3.10 Constraint satisfaction (Constraint Satisfaction Problems; CSPs and Arc Consistency)

Deck ids `csp` ("CSP 3" below is its slide 3) and `csp-pm` ("AC 3").

| Term                    | Meaning / rendering                                                                                                                                                     | Source      |
| ----------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------- |
| CSP                     | Variables Xᵢ with values from domains Dᵢ (AC: V₁ … Vₙ, `D_{V_{i}}`); constraints on subsets of the variables are the goal test                                          | CSP 3; AC 2 |
| Solution                | A complete, consistent assignment; each constraint shows satisfied, violated, or not yet checked                                                                        | CSP 3, 5    |
| Constraint graph        | A node per variable, an edge between variables sharing a constraint; the map, K₄ and tree at the slide positions                                                        | CSP 42–48   |
| Constraint network      | Variable ovals with their domains, constraint rectangles, an arc from each variable to each of its constraints; scheduling at the slide 10 positions                    | AC 9–10     |
| Domain / arc consistent | No value is ruled out by a unary constraint / ⟨X, r(X, Ȳ)⟩: every x ∈ dom(X) has some ȳ ∈ dom(Ȳ) with r(x, ȳ); TDA is the to-do list of arcs ⟨X, c⟩                     | AC 7–14     |
| Arc X → Y               | Consistent iff every value of X has an allowed value of Y; AC-3 queues pairs (Xi, Xj) and writes DOMAIN[Xi]                                                             | CSP 34–41   |
| Outcomes                | "One domain is empty ⟹ no solution" / "Each domain has a single value ⟹ unique solution" / "Some domains have more than one value ⟹ there may or may not be a solution" | AC 15       |
| Heuristics              | Minimum remaining values (MRV); most constraining variable (degree heuristic), alone or as MRV's tie-breaker; least constraining value (LCV)                            | CSP 20–25   |
| Inference               | Forward checking; maintaining arc consistency (MAC, the "Arc consistency" option)                                                                                       | CSP 26–40   |
| Generate-and-test       | Test every assignment of `D = D_{V_{1}} × … × D_{V_{n}}` (written D = D₁ × … × Dₙ)                                                                                      | AC 4        |

- Symbols: n variables, m values per domain (d on AC 4). The UI writes `dⁿ` (`4⁵ = 1,024`; a
  product `4 × 3 × 4 = 48` when sizes differ), `n! · mⁿ` paths and `mⁿ` leaves (CSP 13–14),
  `O(nm²)`, `O(mᶜ (n − c) m²)`, `O(mⁿ)` (CSP 47–48, 55), and `h` = pairs of attacking queens.
- Names of letters then digits get subscripts (`displayName`: `Q1` → `Q₁`); text and URL state
  keep the plain form. Labels print `≠ ≤ ≥ −` for `!= <= >= -`, `Alldiff(…)`,
  `non-threatening(Q1, Q2)` (CSP 8), `(WA, NT) ∈ {(red, green), …}` (CSP 4). Value colors
  (`valueTone`): red `--tok-4`, green `--tok-1`, blue `--tok-0`.
- Pseudocode as printed: RECURSIVE-BACKTRACKING (CSP 19) with CSP 26's inference line, AC-3 and
  REMOVE-INCONSISTENT-VALUES (CSP 41). The AC deck prints no algorithm; the network view shows
  the textbook's generalized arc consistency, labelled as the textbook's.
- Drawings: the backtracking tree (`WA=red` nodes below `{ }`) dashes untried consistent values
  (CSP 16–18) and crosses rejected ones; the domain table has a row per assignment on the path
  (CSP 32); the tree algorithm crosses out removed values and circles chosen ones (CSP 46).
- n-queens: `csp` and `backtracking` use CSP 8's Qᵢ = column of the queen in row i (`csp`'s n:
  4–8; `backtracking` draws a board for Q1 … Qn with n = 4–12);
  `min-conflicts` uses the CSP 49 boards' column variables (`rows[c]`, row 1 at the top), with
  each square's conflicts and dashed lines between attacking queens. CSP 7's Xᵢⱼ is not offered.
- Formulations: cryptarithms (CSP 9) have the letters in order of appearance and carries `X1,
X2, …` from the ones column, all `0..9`, a constraint per column, Alldiff, no leading zero;
  Sudoku (CSP 10) `X11 … X99` in `1..9`, givens as unary constraints, Alldiff per unit; the
  crossword (AC 17) slots `1A, 1D, 2D, 3A, 4A` (site names), `len(1A) = 3`, `1A[3] = 2D[1]`.
- CSP text (`parseCspText`, the `text` of every CSP tool's URL state): a declaration or
  constraint per line, several joined by `∧ & && ;`, `#` comments. `A, B in {1, 2, 3}` or
  `in 1..4` (also `∈`, `…`); values are whole numbers or words. Relations `= == != <> ≠`,
  `< <= =< ≤ > >= => ≥`; `+ − * · ×` and `|…|` on numbers; `alldiff(…)`; `queens(Q1, …, Qn)` (pairs
  (1, 2), (1, 3), …); `(X, Y) in {(a, b), …}`; `X[k]` and `len(X)` on words. A name is a
  variable if declared, else a value. At most 100 variables, 1,000 constraints, 20,000
  characters, 60 values in a range. Diagnostics with spans; `csp` is null on an error.
- Assignment lists (`parseAssignments`: `WA = red, Q = green`) and AC-3 arc lists (`parseArcList`:
  `SA → NSW, NSW -> SA, V NSW`, at most 200, each over a binary constraint) give diagnostics with
  spans (sources `first`, `arcs`); a list with errors is ignored. Queens boards (`3232`, `a b c` =
  rows 10–12, 4–12 columns) and cryptarithm words (A–Z, ≤ 8 letters) give them without spans.

Defaults where the slides are silent:

- **Order**: variables as declared, values in domain order (red, green, blue). Alldiff becomes
  pairwise ≠ (`toBinary`) for backtracking and arc consistency.
- **Backtracking**: variable ties go to the one listed first (CSP 21 takes NT before SA); MRV +
  degree breaks MRV ties by unassigned neighbors, then list order. LCV ranks consistent values
  by the legal values they remove from unassigned neighbors, ties in domain order, inconsistent
  values last. Without inference every domain value is tried (unary constraints are checked
  like the rest); forward checking and MAC try the pruned domain. Forward checking prunes every
  neighbor before testing for an empty domain (CSP 32's fourth row); MAC is arc consistency
  (c′ ≠ c) on the unassigned variables and stops at the first empty domain. A backtrack is one
  "remove {var = value}". Caps: 5,000 values tried, 500 tree nodes drawn.
- **Network arc consistency**: unary constraints first; TDA starts in constraint order, scope
  order within a constraint, first in first out, no duplicates; revisit rule c′ ≠ c (`'all'`
  is AC 14 as written); no stop at an empty domain unless asked. Splitting halves the first
  variable with several values (the first ⌈k/2⌉ values, then the rest) and puts back only its arcs
  ⟨Z, c⟩ (`restart` puts back all). Caps: 3,000 arc checks, 200 split nodes, 200,000 tuples.
- **AC-3**: unary constraints first; the queue starts with (Xi, Xj), Xi then Xj in variable
  order, no duplicates; as printed, Xj is re-added and an empty domain does not stop the loop.
  Constraints on 3+ variables are left out with a warning. Cap: 2,000 arcs.
- **Tree algorithm**: unary constraints first; breadth-first order from the root, neighbors in
  variable order, other components after; the forward phase takes the first consistent value.
  Loops and 3+-variable constraints are errors. Cutsets: instantiations in domain order, ≤ 729.
- **Min-conflicts**: the conflicted column and row ties come from mulberry32 (seed 1 by default);
  the current row is a candidate; hand-picked columns not in conflict are skipped; ≤ 1,000 moves.
- **Counts**: the `csp` tool's `solveAll` counts up to 1,000 solutions within 100,000 values
  tried. Numbers the slides do not give are labelled "computed" (18 map solutions, 7 for TWO +
  TWO = FOUR, 164 values tried and the 36-check arc consistency trace on scheduling).
- **Drills** (`src/routes/final/practice/csp/`): arc consistency on seeded 3–5-variable networks
  and MRV, degree and LCV on a partly colored map, graded by `gac`, `orderingAt`, `lcvOrderAt`.

Slide errors and gaps the tools state:

- CSP 23's colors do not follow red, green, blue: the `degree` preset lists blue, green, red.
- CSP 34–40 pick the arcs by hand; the AC-3 queue on those domains empties NT on arc 5.
- CSP 41's AC-3 re-adds Xj and runs past an empty domain (options `excludeSource`, `stopOnEmpty`).
- CSP 46 circles D = green, E = blue by no stated rule; "Last value" reproduces them.
- AC 7–8 name only B = 3; C = 2 is not domain consistent either (AC 10 drops both).
- AC 14 as written revisits the arcs of the constraint just used: 43 checks against 36.
- AC 4 and AC 16 leave their questions open; the answers given (dⁿ; no restart) say so.

### 3.11 Probability and Bayesian networks (Probability Review; Bayesian Inference and Naïve Bayes; Bayesian Networks)

- **Joint tables** (Probability Review slides 10–18): capitalized variables,
  values as typed; an atomic event is a full assignment, shown
  `Cavity = false ∧ Toothache = false`; n variables of d values give dⁿ atomic
  events, dⁿ − 1 independent numbers. Events print as propositions
  (`Weather = Cloudy ∨ Weather = Snow`, `(Die1, Die2) ∈ {(5, 6), (6, 5)}`);
  a marginal entry sums the typed entries (`0.8 + 0.1 = 0.9`).
- **Rules** (slides 12, 19–29): `P(A ∨ B) = P(A) + P(B) − P(A ∧ B)`,
  `P(A | B) = P(A ∧ B) / P(B)`, the product and chain rules; independence is
  `P(x, y) = P(x) P(y)` for all values (given Z: each z with P(z) > 0). The
  normalization trick steps Select → Sum out → Sum = P(e) → Renormalize
  (slide 22); sizes print as `2 × 2 × 2 − 1 = 7` vs. `1 + 2 × (1 + 1) = 5`.
- **Bayes' rule** (Bayesian Inference slides 2–8): typed h and e, negated as
  `¬rain` or `¬(Cavity = true)`; `P(h)` prior, `P(e | h)` likelihood (causal),
  `P(e)` evidence by total probability (slide 5), `P(h | e)` posterior
  (diagnostic); odds `P(¬h | e) / P(h | e)` (slide 8); slide 7's five
  derivation lines as stacked fractions; a tree split on h, then e, with
  probabilities or counts.
- **Naïve Bayes** (slides 12–30):
  `P(class | document) ∝ P(class) Πᵢ P(wᵢ | class)`,
  `L = log P(class) + Σᵢ log P(wᵢ | class)` (slide 30),
  `P(word | class) = (count + k) / (total + k·V)`, k = 1 Laplacian smoothing,
  k = 0 maximum likelihood (slides 27–28); slide 26's values to 4 places.
- **Networks** (Bayesian Networks slides 2–3, 17–23): ellipses, arcs parent →
  child; CPTs headed `P(A | B, E)` with `T`/`F` rows and `P(X = true | row)`
  as typed (`.90`, slide 19). Values are lower-cased short names, `b` and
  `¬b`; slide 20's product `P(¬b) P(¬e) P(a | ¬b, ¬e) P(j | a) P(m | a)`
  = `.999 × .998 × .001 × .90 × .70`; 2ᵏ numbers per node (10 vs. 31).
- **Independence in networks** (slides 9–17, 21–22): the slides' question and
  equation (`P(JohnCalls | Alarm, Burglary) = P(JohnCalls | Alarm)`, `!=` if
  not); each triple is a causal chain, common cause, or common effect ("Alarm:
  common effect, observed: active"); the non-descendants rule when given = X's
  parents; the textbook's rule for longer paths and observed descendants.
- **Enumeration and construction**: `P(B | j, m) = α Σ P(B, j, m, e, a)`
  (slide 1) term by term, the two sums, then α = 1 / P(e); construction
  (slide 24) adds each variable, then its arcs, counting numbers (M, J, A, B,
  E: 13). Slide 34's car network colors nodes by `CAR_ROLES`.
- **Typed probabilities** (`parseProbability`): `0.8`, `.001`, `5/365`,
  `9.6%`, ≤ 1, ≤ 12 digits; diagnostics with spans; an exact fraction is kept.
- **Joint table text** (`parseJointText`): a header of names (optional last
  column `P`), then a line per atomic event, its values and probability split
  by spaces or commas; `#` comments. ≤ 5 variables, 8 values each, 256 events,
  24-character names, 12,000 characters. Diagnostics with spans; the sum must
  be 1 within 10⁻⁶; a missing event is a warning (0).
- **Training documents** (`parseCorpus`): `class: text` per line; ≤ 100
  documents, 6 classes, 20,000 characters; diagnostics with spans; k is 0–10.
- **Network text** (`parseNetwork`): `Name (S) | Parent, Parent: p₁ … pₙ` (n = 2ᵏ) per
  line (short name, parents and CPT optional; slide 19's row order); names are
  words or `"quoted"`; `at: Name x y` positions count when every node has one.
  ≤ 20 nodes, 6 parents, 8,000 characters; diagnostics with spans (a cycle is
  an error).

Defaults where the slides are silent:

- **Printing**: the probability tool 3 decimals, zeros dropped (`0.059`; 3
  significant digits below 0.01); the others 3 significant digits; below 10⁻⁴
  `6.64 × 10⁻⁵`, from 10¹⁵ `1 × 10²²`; logs 3 decimals; given entries as typed.
- **Tables**: domains in order of first appearance, rows row-major (first
  variable outermost); comparisons within an absolute 10⁻⁶; a chain-rule
  factor keeps the smallest parent set, ties to the first in the ordering.
- **Population**: the lcm of the denominators of P(h), P(h) P(e | h) and P(¬h)
  P(e | ¬h), × 10 until ≥ 100 (wedding 730, screening 12,500); above 10⁷, the
  smallest 10ᵏ ≥ 100 with N·min(P(h), P(¬h)) ≥ 10, at most 10⁷.
- **Naïve Bayes**: words are lower-cased letter and digit runs, each
  occurrence counted; prior = share of documents; V = distinct training words;
  k = 1; test words unseen in training (or, with slide 26's parameters, not
  listed for every class) are left out; ln; ties to the larger prior, then the
  first class; a 0 product with a finite log is underflow.
- **Networks**: CPT rows first parent slowest, T first; topological ties go to
  the first listed node; enumeration: query true first, hidden variables in
  that order, true first (≤ 10); construction drops each earlier variable the
  node is independent of given the rest; ≤ 60 paths shown, verdict by
  reachability.
- **Not on the slides** (labelled): nova ε = 1/1000; weather 0.6 / 0.29 /
  0.1 / 0.01; fair dice; the textbook's dentist table; a made-up corpus;
  Bayesian Networks slide 6's answers and slide 20's 0.000628, ordering
  M, J, E, B, A (31).
- **Drills** (`final/practice/prob/`): seeded; answers within 1.5% relative;
  forecast priors exactly N/365, rounded-prior answers accepted; from seed 6,
  ~30% observe the opposite result; independence: non-adjacent X, Y, ≤ 2
  observed nodes, 3 paths, 4 triples; d − 1 numbers per CPT row for d values.

Slide errors the tools surface:

- Bayesian Inference slide 6 works with 0.014 (0.113) but prints 1/9 = 0.111.
- Slide 7 prints 0.09504 as 0.095; its 0.0776 (= 25/322) is unrounded.
- Slide 26's prior box says ¬spam, its figure "ham"; its word lists are cut.
- Probability Review slide 21 prints 1/9 as 0.111 (the tools use 1/9).
- Bayesian Networks slide 34 has no domains; Boolean count: 63 vs. 65,535.

### 3.12 Machine learning: general (Machine Learning; Decision Trees, slides 61–92)

- **Supervised learning** (Machine Learning slides 10–11, 27–41): `y = f(x)`
  (y "output", f "classification function", **x** "input"), the training set
  `{(x₁, y₁), …, (x_N, y_N)}`, _test example_, the slide 11 pipeline boxes,
  the kinds of problem (27–40) and the continuum of supervision (41).
- **Nearest neighbors** (slides 16–18): "f(x) = label of the training example
  nearest to x"; `k`, axes `x1`, `x2`, "5-NN classifier" (NN = nearest
  neighbor, slide 22). The first class is drawn as squares, the second as
  circles, the test example as a star, with a circle through the k-th
  neighbor; a class named after a color (`red`) gets it, others `--tok-*`.
- **Linear classifiers** (slides 20–21): `f(x) = sgn(w · x + b)`, printed as
  `sgn(1.7·x1 − 1·x2 − 4.9)` with the line `x2 = 1.7·x1 − 4.9`; the + side
  is shaded, wrong points ringed. Several classes: `f(xᵢ; W, b) = W xᵢ + b`,
  one row of W per class ("cat score"), each sum written out
  (`0.2·56 + (−0.5)·231 + 0.1·24 + 2·2 + 1.1`).
- **Data sets** (ML slide 24; Decision Trees slides 61, 82, 90–92):
  parameters on the training set, hyperparameters ("implementation choices")
  on the held out validation set, the test set once; scikit-learn names
  (`max_depth`, `min_samples_leaf`, `cross_val_score`, `GridSearchCV`), set
  as code in sentences (`hyperMark`, `levelMark` give the marked-up name) and
  literal in field labels, panel titles and subtitles, axis labels and
  aria-labels. The slide 91 diagram: Round r holds out Fold r ("score"),
  the rest "train".
- **Error rate** (slides 62–65): `(1/n) Σᵢ₌₁ⁿ I(yᵢ ≠ ŷᵢ)`; the matrix has
  "Predicted Class" across, "Actual Class" down, `Class = 1`, `Class = 0`
  and cells `f₁₁ f₁₀ / f₀₁ f₀₀` (actual, predicted); accuracy
  `(f₁₁ + f₀₀) / (f₁₁ + f₁₀ + f₀₁ + f₀₀)`; more classes use their names
  ("actual c, predicted d"). Regression: `MSE = (1/n) Σ (yᵢ − f̂(xᵢ))²`.
- **Overfitting** (slides 66–79, 88): training vs. generalization (testing)
  errors (72); "← Underfitting" and "Overfitting →" either side of the
  validation minimum (67); bias and variance (68); presence of noise, lack
  of representative samples (74). M1 and M2 (75–78) keep the slide labels
  (Body Temperature, Warm-blooded, Four-legged, Mammals / Non-mammals).
- **Points text** (`parsePoints`): `[name:] x y class` per line, fields
  split by spaces or commas, `#` comments; names and classes are words or
  "quoted"; numbers like `-2.5`, `.5`, `−3`. An optional `classes:` line
  before the points fixes the class order (else first appearance). ≤ 300
  points, 6 classes, |coordinate| ≤ 10⁶; diagnostics with spans.
- **Records text** (`parseRecords`): `[name:] actual predicted` per line (a
  name may hold spaces); optional `classes: Yes, No` first (≥ 2; the first
  is Class = 1). ≤ 500 records, 6 classes; diagnostics with spans.
- **Candidate lists** (evaluation tool): `2, 4, 8`, duplicates dropped, ≤ 8
  values (≤ 4 for min_samples_leaf); a bad list gets one message.

Defaults where the slides are silent:

- **k-NN**: Euclidean; equal distances rank in list order; a tied vote goes
  to the tied class with the nearest member (`'nearest'`) or stays
  unclassified (`'none'`, unshaded like slide 18's white areas); k is
  clamped to 1 … n (typed k ≤ 50); a training point is its own nearest neighbor.
- **Linear**: `sgn(z) = +1` if z > 0, else −1 (the Neural Networks deck), so
  a point on the line is −1; a tie in W x + b goes to the first row.
- **Figure data** (no numbers printed; said on the page): slide 16 in grid
  units, y upward (S1 at √45); slide 17 in pixels; slide 6 on a 0.1 grid;
  lines `6x1 + x2 − 360 = 0` (slide 20) and `x2 = 1.7·x1 − 4.9` (slide 6:
  3 of 64 wrong); slide 18's clusters generated with seed 18.
- **Generated data** (mulberry32, 3 decimals, ≤ 1,000 points): uniform in
  the unit square, class 1 above `y = 0.5 + 0.25 sin 2πx`, inside a circle
  of radius 0.32, or above `y = 0.15 + 0.7x`; each label flips with
  probability noise (≤ 0.4); regression `y = sin(2πx) + ε`, ε ~ N(0, σ²).
- **Trees**: binary `x ≤ v` splits at midpoints, Gini, gain > 0; ties x
  before y, then the smaller threshold; majority ties to the first class.
- **Splits and CV**: a seeded shuffle (the data seed), then consecutive
  parts; whole percentages summing to 100, training ≥ 10; the first n mod k
  folds get one more (k 2–10); CV and grid search use training + validation;
  the CV score is the mean fold accuracy; the best score wins, ties to the
  first tried (first hyperparameter slowest); grids ≤ 8 × 4; the grid's best
  is retrained on training + validation and scored once on the test set.
- **Complexity**: `max_depth` 0–8, 10, 12, 15; `k` 151 down to 1 (≤ n);
  degree 0–10, 12 (least squares by QR). The lowest validation error picks
  the level, ties to the simpler (Occam's Razor); the step text gives the
  test error at that level only (a test curve is optional). Samples use
  seeds s, s + 1000, s + 2000; the y axis is capped near 3× the simplest
  level's validation error, and points above it are hollow.
- **Bias and variance**: the line is least squares on ±1 targets (slide 22
  leaves training open), the complex model 1-NN; variance is the share of a
  60 × 60 grid whose class changes when points are added.
- **Matrix and rates**: rows actual, columns predicted; Class = 1 is the
  first class listed; only accuracy, error rate and MSE (the decks define no
  others); computed rates to 3 decimals (0.825 / 0.175), slide 92's to 2.
- **Drills** (`final/practice/ml/`): `ml-confusion-matrix` (two-class seeds 1
  and 2 are M1 and M2 on slide 76's test set), `ml-cross-validation` (folds
  in order, k ∈ {3, 4, 5, 6, 8, 10}, grid count combinations × k, no final
  refit); answers count within 0.005.

Slide errors the tools surface:

- Machine Learning slide 21 prints the ship score 61.95, W x without its
  bias −1.2: `W x + b` gives 60.75 (a callout; the golden test pins both).
- Decision Trees slide 92's grid is "example numbers": labelled, 2 decimals.

### 3.13 Decision trees and ensembles (Decision Trees, Ensemble Methods)

Deck ids `decision-trees` ("DT 28" below is its slide 28) and `ensembles` ("EM 5"); the
restaurant example is Machine Learning (`ml-intro`) slides 13–15.

| Term           | Meaning / rendering                                                                                                                                                                                                                                                                                              | Source               |
| -------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------- |
| Node types     | Root (no incoming edge), internal node (one in, two or more out), leaf (one in, none out, a class); drawn as ovals with the attribute and boxes with the class, conditions on the edges, undecided nodes dashed `?`; `D_{t}` = the training records that reach node t                                            | DT 5, 14, 16         |
| Impurity       | `Entropy(n) = −Σ p_{i} log₂ p_{i}`, `Gini(n) = 1 − Σ [p_{i}]²`, `MisclassificationError(n) = 1 − max p_{i}`; per branch `Entropy(Outlook = Sunny) = −(2/5) log₂(2/5) − (3/5) log₂(3/5) = 0.971`, `1 − (2/10)² − (8/10)² = 0.32`, `1 − max[1/6, 5/6] = 0.167`                                                     | DT 28, 34–35         |
| Gain           | `Δ = I(parent) − Σ (N(v_{j})/N) I(v_{j})`: "Weighted average = 5/10 × 0.48 + 5/10 × 0 = 0.24", then "Information gain" (entropy) or "Gain" (DT 50–57 write `Gini_GivesBirth = .32 − .24 = .08`); `GainRatio = Δ_{info} / Split_{Info}`, `Split_{Info} = −Σ P(v_{i}) log₂ P(v_{i})` over the non-empty partitions | DT 31, 38, 43, 50–57 |
| Splits         | Multiway (a branch per value); binary groupings `{Single, Divorced} and {Married}`; numeric `A <= v` / `A > v`, edges with the unit (`<= 97.5K`)                                                                                                                                                                 | DT 22–24, 41         |
| Rule           | One per root-to-leaf path, leaves left to right: `If 4 legged And Not Gives Birth Then No` (yes/no attributes by name, else `Outlook = Sunny`, groups `in {…}`)                                                                                                                                                  | DT 59                |
| Error rate     | `(1/n) Σ I(y_i ≠ ŷ_i)`; confusion matrix rows actual, columns predicted; with two classes the cells f11, f10, f01, f00 (first class = 1)                                                                                                                                                                         | DT 62–63             |
| `e_{ensemble}` | `Σ_{i>n/2} C(n, i) εⁱ (1 − ε)ⁿ⁻ⁱ` for n independent base classifiers of error ε; identical ones err ε                                                                                                                                                                                                            | EM 4–7               |
| Stump          | "If x <= 0.35 then y = 1" / "If x > 0.35 then y = -1"; samples `D_{1} … D_{t}`; vote rows Sum, Sign, True                                                                                                                                                                                                        | EM 19–23             |
| AdaBoost       | `εᵢ = (1/N) [Σ ωⱼ I(Cᵢ(xⱼ) ≠ yⱼ)]`, `αᵢ = ½ ln((1 − εᵢ)/εᵢ)`; ωⱼ × `e^{−α}` if right, × `e^{α}` if wrong, over Zᵢ; rows True Y / Pred. Y; `C*(x)` = sign of `Σ αᵢ Cᵢ(x)`                                                                                                                                         | EM 29–37             |
| Random forest  | d features, m drawn at each split (Forest-RI): `⌊√d⌋` (sqrt(d)), `⌊log₂ d + 1⌋`, or d (bagged trees); out-of-bag error; feature importance                                                                                                                                                                       | EM 39–44             |

- Sub- and superscripts in the notes, presets and step sentences are written in the inline markup
  of §5.4 (`p_{i}`, `Split_{Info}`, `e^{−αⱼ}`; `SPLIT_INFO` in `decision-tree/formulas.ts`) and
  rendered by `RichText`; scikit-learn names (`n_estimators`, `oob_score_`) are set as code (literal
  in field labels and panel subtitles). The preset menu renders the markup too.
- Numbers: impurities and gains get 3 decimals unless fewer are exact (`formatMeasure`: `0.940`,
  `0.5`, `0.32`; gain tables offer 4); thresholds up to 4 (`97.5`, `77.5K`; DT 41 prints 97).
  Ensembles: up to 4 decimals (`2.7784`), 3 significant digits below 0.01 (`0.00088`), `∞`, labels
  `1` / `-1`. Class k is `classTone(k)`: `--tok-1`, `--tok-2`, `--tok-0`, `--tok-3`, … (y = 1 is first).
- Build sentences: "At Outlook = Sunny (5 examples: 2 Yes, 3 No; entropy 0.971): Humidity has the
  highest information gain (0.971). Split on Humidity into High and Normal." Ties, hand-picked
  splits and leaf reasons are named (`random-forest`'s steps use `LEAF_REASON_TEXT`); the
  Classify walk has DT 8–13's frames.
- Data table text (`parseDataset`, `formatDataset`; the `data` of `decision-tree` and
  `random-forest`): settings `class:` (default: last column), `classes:` (class order), `id:` (row
  names), `order:` (attribute order), `categorical:`; a header; one example per line, cells split
  by commas, or tabs or `|` if the header has them; `training:`, `validation:`, `test:` sections.
  Numbers with one unit (`125K`) make a column numeric; `?` only as a validation or test class;
  `#` comments. ≤ 500 examples, 16 attributes, 30 values, 10 classes, 40-character cells, 60,000
  characters. Diagnostics with spans; `formatDataset` round-trips.
- Tree text (`parseTreeText`, `formatTreeText`; the `tree` of `decision-tree`): the root
  `Home Owner?` (or a class), then `condition: Attribute?` or `condition: class` indented below its
  node; a condition is a value, a comma list, or `<`, `<=`, `>`, `>=`, `≤`, `≥` with a number and
  unit, branches tried in order. With a data set, unknown values or classes, a wrong unit and
  one-branch nodes are warnings. ≤ 400 nodes, 16 levels; diagnostics with spans.
- 1-D data text (`parseData1D`, `formatData1D`; the `data` of `ensembles`): `x: 0.1 0.2 …` and
  `y: 1 1 -1 …`, y 1 or -1, 2–30 instances, 4,000 characters; diagnostics with spans.

Defaults where the slides are silent:

- **Logs, zeros, ties**: log₂ (ln in α); 0 log 0 = 0; an empty node has impurity 0; scores within
  1e-9 tie. Attributes tie to the one listed first (`data.order`, DT 45's rule; `MAMMAL_DATA`'s
  `order:` gives DT 58's Gives Birth, the restaurant's five-way tie at 0.252 goes to Hungry).
  Majority ties (leaves, unmatched values, pruning, forest votes) go to the class listed first.
- **Splits**: midpoints between adjacent distinct values (DT 41), ties to the smallest, ≤ first;
  `class-change` keeps positions between values not all of one class. A binary grouping's first
  group holds the first value; above 12 values, one value against the rest.
- **ID3, Hunt's**: ID3 branches only on values present and stops at best gain 0; Hunt's makes a
  branch per value (empty: a leaf with the parent's majority) and splits while a test separates
  the records; identical records give a majority leaf. Multiway attributes are used once per
  path, numeric and grouped ones again; ID3 splits numbers at thresholds (as C4.5).
- **Pre-pruning** (DT 81–82): root depth 0, a node at `maxDepth` is a leaf; `minSplit` (≥ 2),
  `minLeaf` (≥ 1, per non-empty branch), `minGain` (the node's own gain); ≤ 2,000 nodes.
- **Applying, pruning**: an unmatched value (or `?`) gets the node's training majority (DT 45);
  Yes/No branches match T/F and true/false (ML 15). Reduced-error pruning (DT 85) visits internal
  nodes in postorder, uses the training majority (an ancestor's if no example reaches the node),
  and keeps a change when the validation examples classified correctly do not fall.
- **Regions**: Hunt's on the two axis attributes; the line is least squares on ±1 (first class
  +1). DT 93's boundary is read as X₂ = 0.55·X₁ − 0.5, DT 94's as yellow where X₁ ≥ −1 and X₂ < 1;
  points uniform in [−2, 2]², 2 decimals, ≤ 400, seed 1; the DT 73 curve uses depths 0–12.
- **Stumps, votes**: depth-1 `learnTree` with entropy; split-point ties to the smallest (bagging
  round 5: 0.35, not 0.8), side ties to 1; a one-class sample is constant, written at smallest x −
  half the gap (0.05). n classifiers err when more than n/2 do (odd n ≤ 101); a sum of 0 goes to 1
  (info diagnostic). EM 22's and 33's samples need EM 19's data; else seeded (seed 1, 10 or 3 rounds).
- **AdaBoost**: ε with the deck's 1/N (`'deck'`; `'standard'` drops it, labelled as not the
  slides'); full-precision weights; ε = 0 keeps the round with α = ∞ and stops; ε > 0.5
  (standard only) resets the weights to 1/N and redraws, at most 10 times.
- **Random forests**: m = ⌊√d⌋ (default) or ⌊log₂ d + 1⌋, clamped to 1…d; tree t draws from
  `seededRandom(treeSeed(seed, t))`, bootstrap sample first (the same tree in any forest size);
  m features per node from those unused (more if none splits); ID3, entropy, no pruning.
  Importance: per-tree impurity decrease, averaged over trees that split, normalized. The m
  curve grows min(trees, 40) trees per m; Forest vs tree's other sets use seeds seed + 1000k.
  Caps: 30 trees (Grow), 100 (Trees and m), 50 (Forest vs tree), 200 in the engine.
- **Drills** (`src/routes/final/practice/trees/`): `trees-id3` (seeded 6–10-example sets; entropy
  and gains within 0.003), `trees-ensemble-vote` (votes, `e_{ensemble}`; sums within 0.01, rates 0.001).

Slide errors and gaps the tools state:

- DT 17 writes 80K for figure (d)'s income test; the subset's midpoint is 77.5K (same split).
- DT 29 prints 5.65 for 52 cards (1/52 rounded to 0.019); exactly, log₂ 52 = 5.70.
- DT 52 prints .3168 and .0032 (from Gini .278 rounded); exactly, .3167 and .0033.
- DT 75–78 label M1 and M2 Warm-blooded, Mammals, …; the tree text uses the table's values.
- DT 42 (branch counts only) and DT 95 (a plot) are rebuilt as data, as their comments say.
- EM 5 rounds `e_{ensemble}` = 0.0604 to 0.06; EM 30 plots ln((1 − ε)/ε), that is 2α.
- EM 22 prints round 10 as "If x > 0.05 then y = -1"; D₁₀ is all y = 1, so the stump predicts 1.
- EM 33 and 35 round the weights (0.01 for 0.0096; 0.029, 0.009 for 0.0285, 0.00088); those give α₂ = 2.7587, α₃ = 2.956.
- EM 37 prints Sign −1 at x = 0.3, where Sum = 5.16; the sign is 1.

### 3.14 Neural networks (Neural Networks)

Deck id `neural-nets` (23 slides).

- **Neuron** (slide 3): inputs `x₁ … xₙ`, weights `w₁ … wₙ`, bias `b`, `w·x = w₁x₁ + … + wₙxₙ`,
  `Output = sgn(w·x + b)`, "Fire (+1) if the total is above 0, else (−1)"; the perceptron.
  Written as on slide 9 (`neuronFormula`), the bias a weight on the constant input 1, negative
  factors in parentheses: `sigmoid(1.0×3.7 + 0.0×3.7 + 1×(−1.5)) = sigmoid(2.2) = 0.90`.
- **Activations** (slide 8): `sgn` ("Step (sgn)", ±1), `sigmoid(z) = 1 / (1 + e^{−z})` (steepest
  slope 0.25), `ReLU(z) = max(0, z)`, and "none" (`linear`): one weighted sum, for the slide 9
  weights `1.57·x1 + 1.57·x2 + 14.65`. Vanishing gradient `0.25ⁿ`: `0.25¹⁰` = 1 in 1,048,576.
- **One straight line** (slide 5): a truth table lists the outputs for (0, 0), (0, 1), (1, 0),
  (1, 1): AND `0001`, OR `0111`, XOR `0110`; unnamed ones in words (`expressionOf`: "x1 and not
  x2"). Plots put x₂ across and x₁ up, filled dot = output 1, open dot = 0 (the slide 5 figure),
  the sgn = +1 side shaded, each point marked right or wrong; lines read `x1 + x2 − 1.5 = 0`.
- **Perceptron rule** (slide 6): Predict `y′ = sgn(w·x + b)` → Compare `y′` vs. `y` → Nudge
  `w ← w + α(y − y′)x`. "Epoch 1, example (1, 1) with label y = +1: w·x + b = 0, so y′ = −1.
  Wrong: w ← (0, 0) + 0.5×2×(1, 1) = (1, 1); b ← 0 + 0.5×2 = 1."
- **Layers** (slides 7, 9): one column per layer; neurons `H1`, `H2`, `O` (`H1.1`, `O1` … when
  there are several), "Hidden 1", "Output" in sentences; a bias node "1" ("1 = constant input
  that carries each neuron's bias") under every column but the last; `3×4 + 4×4 + 4×1 = 32` weights.
- **Forward pass** (slide 9): `XOR_NETWORK`, 2-2-1 sigmoid (H1 3.7, 3.7, −1.5; H2 2.9, 2.9, −4.5;
  O 4.5, −5.2, −2.0), stepped neuron by neuron: "… = sigmoid(1.17) = 0.76. Input (1, 0) → 0.76:
  above 0.5, “yes”." Above 0.5 is "yes" (notes); the four inputs give 0.22, 0.76, 0.76, 0.17.
- **Softmax** (slides 11–12): one raw score (logit) `z` per class,
  `softmax(z_{i}) = e^{z_{i}} / Σ_{j} e^{z_{j}}`, "Step 1: exponentiate", "Step 2: divide by the
  total"; the slide 12 table (Class, Score z, `e^{z}`, Softmax, a Total row; `z/T` and `e^{z/T}`
  when T ≠ 1): Cat 2.0, Dog 1.0, Truck −1.0 → 7.39, 2.72, 0.37, 10.48 → 0.705, 0.259, 0.035.
  Temperature T divides the scores first (notes): T < 1 sharper.
- **Loss** (slide 13): `loss = −ln(probability given to the correct class)`, natural log:
  `−ln(0.705) = 0.35` (`lossText`), and the −ln p curve for p = 0.02 … 1.
- **Gradient descent** (slide 14): `w ← w − α · gradient` on `loss = w²`; the chart's dots from
  w = −2.5, α = 0.15: −2.5, −1.75, −1.225, −0.8575, −0.60025, −0.420175. "Step 1: the gradient at
  w = −2.5 is 2w = −5; w ← −2.5 − 0.15×(−5) = −1.75 (moved +0.75). Loss = 3.0625."
- **Backpropagation, SGD** (slides 15–16): the backward pass shows δ = ∂loss/∂total per neuron
  (`δ = p − y` at the output) and the steepest weight gradient. Batch = one weight update, epoch
  = one full pass, learning rate = a hyperparameter; `⌈N / B⌉` updates per epoch.
- **Points text** (`parsePointsText`): one `x1 x2 class` per line, fields split by spaces,
  commas or semicolons, `#` comments; numbers `-0.5`, `.5`, `+1` (ASCII signs, no exponents),
  |x| ≤ 100; classes 0–5, the largest at least 1; ≤ 300 points. Errors in a line carry spans; a class
  number below the largest with no point is a warning. `formatPointsText` rounds to three decimals.
- **Layer sizes** (`parseLayerSizes`): `3 4 4 1` or `3-4-4-1` (spaces, commas, `-`, `–`, `x`,
  `×`); 2–8 layers of 1–12 neurons; diagnostics without spans.

Defaults where the slides are silent:

- **sgn**: +1 only above 0, so sgn(0) = −1; Boolean 1 is the label +1, 0 is −1. Slopes: sgn 0
  everywhere, ReLU 0 for z ≤ 0. Neuron, `checkPoints`, `forward` and perceptron sums go through
  `cleanSum` (9 decimals; |v| ≥ 10⁶ unchanged), so 0.1 + 0.2 − 0.3 is 0 and sgn gives −1.
- **Perceptron**: starts at 0 in the tool (the slide: random); the bias is a weight on the
  constant 1, `b ← b + α(y − y′)`; truth-table order; α 0.5 (0.001–10). Stops after an epoch
  without mistakes, at weights seen at the start or an earlier epoch's end (`cycle`), or after 30
  epochs (≤ 200). AND: mistakes 1, 3, 3, 2, 1, 0 → w = (2, 1), b = −2; OR: 1, 2, 1, 0 → (1, 1),
  0; XOR: 2, 3, 4, and epoch 3 ends where epoch 2 did.
- **Separating line** (`separatingLine`): the widest margin, halfway between the classes, first
  on ties: AND `x1 + x2 − 1.5`, OR `x1 + x2 − 0.5` (slide 5); constant functions w = (0, 0), b = ±1.
- **Slide 9 rounding** (default): hidden outputs rounded to two decimals (halves away from zero)
  before the next layer; the full-precision toggle prints outputs and totals to four decimals.
- **Formats**: true minus sign; sigmoid outputs 2 decimals; e^z and the total 2 (`9.54 × 10⁻⁷`
  below 0.001 or from 10⁶, up to 3 decimals from 0.001 to 0.005); probabilities 3 (bar labels 2,
  as slide 12's chart); loss 2. Exponents: the inline markup of §5.4 where `RichText` renders the
  text (`ActivationInfo.formula`, the notes), Unicode where markup cannot go (`formulaLabel`
  `e⁻ᶻ` in title attributes; `eᶻ` in a preset description, which the preset menu also lists).
- **Softmax**: the largest score is subtracted first; the top class is the first on ties; 2–10
  classes, |z| ≤ 50, names ≤ 16 characters, T 0.1–10; `crossEntropy(0)` = ∞.
- **Training** (`trainMlp`): two classes use one sigmoid output (P(class 1)), more a softmax;
  loss averaged per batch, an epoch's loss over all points after it. Weights seeded uniform in
  ±√(6/(fan-in + fan-out)) (ReLU layers ±√(6/fan-in)), biases 0. Each epoch shuffles (seeded),
  one update per batch, the last batch may be smaller. Class: most probable, first on ties.
  Defaults: XOR, one hidden layer of 2 sigmoid neurons, α = 2, batch 4, 2,000 epochs, seed 1.
  Caps: 0–3 hidden layers of 1–8, α 0.0001–100, ≤ 5,000 epochs, epochs × points × parameters ≤
  10⁷, ≤ 201 snapshots (epoch 0, evenly spaced, the last); non-finite weights end the run at the
  last finite ones (both with a warning). Decision regions: a 36 × 36 grid.
- **Data sets** (`makeDataset`, mulberry32, seed 1, three decimals): XOR, AND, OR corners; two
  clusters (60), XOR clusters (80), circle (100: r ≤ 0.5 vs. 0.75–1), spiral (100), three clusters (90).
- **Gradient descent**: start −2.5 (the chart's data), α 0.15 (notes), 5 steps; |start| ≤ 10,
  α 0–2, ≤ 100 steps. By α: 0 stuck, ≤ 0.05 crawls, < 0.5 converges, 0.5 one step, < 1
  oscillates, 1 bounces, > 1 diverges (w × (1 − 2α) per step); the chart is −3 to 3, widened to
  |w| ≤ 50. SGD: 1,000 examples, batch 32, 10 epochs → 32 updates per epoch (last batch 8), 320.
- **Drills** (`final/practice/neural/`): `neural-neuron` (2–3 inputs; total and sigmoid/ReLU
  output within 0.005, sgn exactly ±1; separability with any weights `checkPoints` accepts, or a
  sgn neuron's four outputs) and `neural-softmax` (3–4 classes, T 0.5 or 2; e^z within 0.01,
  total 0.02, probabilities 0.005, loss 0.01 of −ln p for the exact or three-decimal p).

Slide errors and gaps the tools state:

- Slide 9 rounds H1, H2 to 0.90, 0.17 first (1.166, printed 1.17); unrounded: 1.1776, 0.7645.
- Slide 12's probabilities add to 0.999 at three decimals; its Total row prints 1.000.
- Slide 8's sigmoid chart prints ticks −0.1, 0.4, 0.9; the tool draws 0, 0.5, 1 and says so.
- Slide 7 notes count 32 weights without biases; the tool adds the 9 biases (41 numbers).
- Slide 3 notes give the umbrella weights 1, 3, 0.5 and no bias; b = −2 is labelled the tool's.
- Slide 6 gives no trace, bias update, α or stopping rule; the Learn AND preset notes the missing
  trace, the perceptron Conventions the random start and the w-only update.

### 3.15 Large language models (Large Language Models)

Deck id `llm` (67 slides; 63–67 are backup slides after the sources).

- **Predict, pick, append** (slides 4–5): "a probability for every possible next token", one model
  pass per new token (The cat sat → on → the → mat). Steps start / predict / pick / append / stop,
  one sentence each ("Greedy picks the top token: on (0.70)."; "Top-k with k = 2 keeps on and
  down, renormalized to 0.778 and 0.222; the draw u = 0.627 picks on."); `___` marks the blank.
- **Training pairs** (slide 8): Context so far | Target, n tokens → n − 1 pairs. **Loss** (slide
  30): `Loss = −ln(p)`, p given to the true next token "mat": 0.90 → 0.11, 0.40 → 0.92, 0.01 → 4.61.
- **Temperature** (slides 34, 65): `p_i = e^{z_i/T} / Σ_j e^{z_j/T}` (sub- and superscripts in the
  UI); the z_i are **scores**, never "logits". Slide 65 table: mat 2, floor 1, sofa 0, roof −1 at
  T = 0.5, 1, 2 (mat 0.865, 0.644, 0.455); a typed T adds a column.
- **Decoding** (slide 33, Method | How it picks | Effect): Greedy "always the top token", Sampling
  "random draw by probability", Top-k "sample among the k likeliest", Top-p "sample from the
  smallest set adding to p"; k = 1 is greedy (slide 35). Slide 33: mat 0.40, floor 0.25, sofa
  0.15, roof 0.10, other 0.10; k = 2 → 0.615 / 0.385; p = 0.9 → 0.444 / 0.278 / 0.167 / 0.111.
  Decision table: Token | p | p at T | Cumulative | Kept | Renormalized | Drawn.
- **Prompts** (slides 36, 53): zero-, one- and few-shot prompts ending `cheese =>`, one model;
  hallucination is "a fluent, confident statement that is false" ("The capital of Atlantis is").
- **Tokens** (slides 9–11): "·" marks a leading space (`Token`, `ization`, `·is`, …); ~4 characters
  per token, ~75 words ≈ 100 tokens, 50,257 tokens in GPT-2's vocabulary.
- **BPE** (slide 10): aaabdaaabac → ZabdZabac → ZYdZYac → XdXac; table Step | Merge | Text, a merge
  written `aa → Z` (letters naming) or `a + a → aa` (joined). "Merge 1: aa is the most frequent
  adjacent pair (4 times); merge it into Z: ZabdZabac (9 tokens)."
- **Embeddings** (slides 12–14, illustrative): 50,257 × 768 = 38,597,376 ≈ 38.6 million weights;
  the slide 13 plot ("invented coordinates"; Animals · Cities · Vehicles); model input = token
  embedding + position vector ("dog bites man" / "man bites dog").
- **Attention** (slides 15–18): Query / Key / Value; 1 Score (query · each key), 2 Softmax (scores
  → weights), 3 Mix (weighted sum of values), 4 Output (context-aware vector). Vectors `[2, 1]`,
  dot products `1×2 + 1×1 = 3`; table Word | Key | Score = q·key | ÷ √dₖ | `e^{score}` | Softmax
  weight | Value | Weight × value. Slide 18: q = [1, 1]; animal, street, tired → 3, 1, 2; 20.09,
  2.72, 7.39 (total 30.19); 0.665, 0.090, 0.245; output [0.91, 0.33].
- **Matrix form** (slide 64): `Attention(Q, K, V) = softmax(Q Kᵀ / √dₖ) V`, dₖ the key length.
  **Causal mask** (slide 20): row = token looking, column = token looked at; blocked → −∞ →
  weight 0; "The cat sat on the" allows 15 of 25 cells.
- **Transformer** (slides 25–28, 66): Input vectors → Attention → Add & normalize → Feed-forward
  network → Add & normalize, two shortcuts; 768 → 3,072 + GELU → 768; 38.6 / 0.8 / 28.3 / 56.6
  million parameters (token, position, attention, feed-forward). Slides 41–43: Pretraining →
  Supervised fine-tuning → Preference tuning (RLHF, DPO).
- **Distribution text** (`parseDistribution`): `mat 0.40` lines; the number is the last field
  (after a space, `:` or `=`), the token all before it (≤ 24 characters, `"quoted"` allowed); `#`
  comments. Probabilities in [0, 1] (divided by their sum, with a warning, when it is not 1) or
  scores |z| ≤ 50; ≤ 12 tokens, ≤ 2,000 characters. Diagnostics with spans where a line is at fault.
- **Attention text** (`parseAttention`): `q = [1, 1]` (or `query`; `=`/`:` optional), then
  `animal: key [2, 1], value [1, 0]` per word (`k`/`v`, either order, commas optional, `masked`
  for a blocked word; `"quoted"` words); `#` comments. ≤ 8 words, 1–4 numbers per vector, |x| ≤
  10, ≤ 2,000 characters; keys as long as q, values of one length, not all masked. Line errors have spans.
- **Word text** (`readWords`): runs of letters, digits, `_ ' ’ -` and each other non-space character
  are tokens; ≤ 300 characters, 40 tokens, the mask sentence 10. BPE text ≤ 400 characters.

Defaults where the slides are silent:

- **Decoding**: temperature first (scores = ln p: p^(1/T) renormalized), then the cut; greedy takes
  the top model token at any T. Rank by probability, ties in listed order (roof before other on
  slide 33). Top-k clamps k to 1…n; top-p keeps the smallest set in rank order with sum ≥ p − 10⁻⁹
  (0.40 + 0.25 + 0.15 + 0.10 reaches 0.9); the kept set is always renormalized.
- **Draws**: u ∈ [0, 1) from mulberry32(seed) picks the first kept token (rank order) whose
  cumulative renormalized probability exceeds u; pass i uses the i-th number, for every method.
- **Toy model**: maps the whole text so far to next tokens; only "The cat sat on the" has slide
  numbers (slide 4), the rest are invented with the slides' picks on top. A run stops at its
  limit (1–8 passes), after ".", when the draw picks `other` (the rest of the vocabulary), or
  when the table has no entry. Defaults: "The cat sat", 3 passes, greedy, T = 1 (0.05–10), k = 2,
  p = 0.9, seed 1 (0–99,999), the slide 33 distribution, 100 draws, loss p = 0.4.
- **Formats**: Unicode minus; model and slide probabilities 2 decimals, computed ones and
  attention weights 3, loss 2; attention scores up to 2, e^score 2 (`1.4 × 10⁶⁵` from 10,000),
  the output 2 from the exact weights. Cross-entropy uses the natural log. The attention step
  sentences write exponents as marks of §5.4 (`e^{3} = 20.09`, `e^{−∞} = 0`; `RichText` with
  `scripts`); `√dₖ` is Unicode in sentences, labels and the summary.
- **BPE**: overlapping pair counts ("aa" 4 times, slide 10 notes), merges left to right without
  overlaps. Ties (`TieRule`): `older` (default) prefers the pair whose newer token was made first,
  then the leftmost; `first` the leftmost; `alphabetical` the merged text in code-point order.
  Stops when no pair occurs twice or the names Z, Y, X, … (skipping letters in the text) run out.
- **BPE words**: split at whitespace, "·" opens a word after a space, no pair crosses words; ids:
  single characters in code-point order, then merges as made; unknown characters stay tokens
  without an id (warning). Defaults: aaabdaaabac, 3 merges, letters naming, tokenize "abaaabd".
- **Attention**: √dₖ off (slide 18); a masked score is −∞, weight 0. The matrix uses invented 2-D
  q, k, v per token (entries −1 … 1 by 0.5, from an FNV-1a hash of its text; "The" ≠ "the"), or
  q = k = 0 for "all equal"; default row 3. GPT sizes leave out biases and norms (slide 66).
- **Drills** (`final/practice/llm/`): `llm-decoding` (4–6 whole percentages; greedy, top-k, top-p
  within 0.005; scores −2…3 at T = 0.5 or 2) and `llm-attention` (3–4 2-D keys, whole scores −2…4;
  scores and output within 0.01, weights 0.005; optional ÷ √2; one causal-mask row).

Slide errors and gaps the tools state:

- Slide 18's [0.91, 0.33] comes from the exact weights; the printed 0.090 + 0.245 = 0.335 → 0.34.
- Slide 18 leaves out the √dₖ of slide 64 ("for simple arithmetic"); the toggle is off by default.
- Slide 10's step 2 is a tie (Za and ab both twice); the slide merges ab without a rule.
- Slide 25 draws the post-norm order; GPT-2 normalizes before each sub-layer (pre-norm).
- Slide 66 rounds the total to 124 million; without biases and norms it is 124,318,464.

### 3.16 Markov decision processes and reinforcement learning (Reinforcement Learning)

Deck id `rl` (66 slides): Part 1 MDPs (3–26), Part 2 RL (27–39), Part 3 RL for language models
(40–55).

- **MDP** (slide 9): `S` states, `A` actions, `P(s′ | s, a)` the transition model, `R(s, a, s′)` the
  reward, `γ` the discount. `π(s)`, an action for every state (slide 8); `Vπ(s)`, `Qπ(s, a)`,
  `V*(s)`, `Q*(s, a)`, `π*(s)` (slide 13); `Vπ(s) ≤ V*(s)` (slide 14). Return
  `G = r₁ + γ r₂ + γ² r₃ + …`; +1 per step forever totals `1/(1 − γ)` (slide 12).
- **4×3 world** (slides 7, 9, 21): squares `(column, row)`, `(1,1)` bottom left, no space (`(3,1)`);
  wall `(2,2)`, exits `+1` at `(4,3)`, `−1` at `(4,2)`, start `(1,1)`; actions `Up`, `Down`, `Left`,
  `Right` (↑ ↓ ← →); 0.8 as intended, 0.1 to each side at right angles; a move into a wall or the
  edge stays put; step reward −0.04, γ = 1.
- **Bellman equation** (slides 17–18): `V*(s) = maxₐ Σₛ′ P(s′ | s, a) [R(s, a, s′) + γ V*(s′)]`
  (slide 17 draws it as a max node over chance nodes). **Value iteration** follows slide 19's
  pseudocode; values after sweep k are `Vₖ`; **policy iteration** (slide 24) alternates evaluate
  (`Vπ`, no max; `Vπ < V*` squares shaded) and improve ("(1,1) Right → Up (0.673 > 0.508)").
- **Backups** as on slides 18 and 22:
  `0.8(−0.04 + 1) + 0.1(−0.04 + 0.918) + 0.1(−0.04 + 0.660) = 0.918` (γ < 1: `0.8(0 + 0.9 × 10)`),
  outcomes `0.8 → +1, 0.1 → stay (0.918), 0.1 → (3,2) (0.660)`. Values to three decimals with U+2212
  (`−0.040`, `+∞`), probabilities and rewards without trailing zeros, chances as fractions (`9/10`).
- **Small examples**: the corridor A, B, C, Goal = 10, step cost 0, γ = 0.9 (slides 20, 32); the
  game show $100, $1,000, $10,000, $50,000 at 9/10, 3/4, 1/2, 1/10 with
  `V(Qk) = max(quit, pk × V(Qk+1))` (slides 15–16); the plan Up, Up, Right, Right, Right, 0.8⁵ ≈
  0.33 (0.32776 with slips, slide 8); step rewards −2, −0.04, −0.01, +0.1 at γ = 0.99 (slide 11).
- **Q-learning** (slide 31): `Q(s,a) ← Q(s,a) + α [r + γ maxₐ′ Q(s′,a′) − Q(s,a)]`, target
  `r + γ max Q(s′,·)`, TD error = target − `Q(s,a)`; **SARSA** (slide 62) uses `Q(s′,a′)`. Slide
  32's log: `C, Right → Goal (10), r = 0`; a slip in the tool's 4×3-world log reads
  `(3,2), Up → −1 (slipped Right), r = −0.04`. **ε-greedy** (slide 30): probability ε a random
  action, else the best (slide 30's machines at ε = 0.1: B 0.933, A and C 0.033).
- **RL for language models**: state = prompt + text so far, action = next token, reward only at the
  end (slide 44); `P(A beats B) = σ(r(A) − r(B))` (slide 46); `reward − β·KL` (slides 46, 65);
  `G − b`, `A ≈ r + γV(s′) − V(s)` (slide 37); `min(r·A, clip(r, 1−ε, 1+ε)·A)` with r = πnew(a|s) /
  πold(a|s) (slides 42, 65); GRPO `Âᵢ = (rᵢ − mean) / std` (slides 52, 66); DPO
  `L = −log σ(β log[πθ(yw|x) / πref(yw|x)] − β log[πθ(yl|x) / πref(yl|x)])` (slide 66). The page
  sets the formulas’ scripts with `<sub>`/`<sup>` (`π_{θ}(y_{w}|x)`, `L^{CLIP}`, `r_{t} A_{t}`); field
  labels and the chart axis keep the flat `log πθ(yw|x)` and `ratio πnew / πold`.
- **Grid text** (`parseGridWorld` / `formatGridWorld`): a line per row from the top, squares
  separated by spaces: `.` (or `_`) open, `#` wall, `S` (or `s`) start, a number an exit with that
  value (`+1`, `-1`, `0.5`; `−` reads as minus); blank lines ignored; the 4×3 world is `. . . +1` /
  `. # . -1` / `S . . .`. ≤ 8 × 8 squares, exits within ±100, ≤ 600 characters. Problems are
  diagnostics with spans where a square or row is at fault; a missing `S` (the bottom-left open
  square is used) and no exits are warnings. The printer aligns columns and round-trips.
- **Policy text** (`formatPolicy` / `parsePolicy`): a letter per state, row by row from the top,
  walls skipped: `U D L R`, `.` for exits; optimal `RRR.UU.ULLL`, slide 14's shortcut `RRR.UU.RRUL`.
  Bad text reads as null (the MDP tool starts from Up everywhere). **Reward text** (`parseRewards`):
  ≤ 50 numbers within ±1,000,000, split by spaces, commas or semicolons; diagnostics with spans.
  **Plans**: move names or first letters, ≤ 30.
- **Drills** (`final/practice/rl/`): `rl-value-iteration` (one backup from `Vₖ` rounded to three
  decimals as on slide 21, best action ≥ 0.005 ahead; or a corridor row) and `rl-q-learning` (three
  experiences, the greedy action, ε-greedy probabilities); within 0.002 (grid), 0.01 (corridor),
  0.001 (ε-greedy probabilities).

Defaults where the slides are silent:

- **Rewards and exits**: R(s, a, s′) is the step reward on every move, the move into an exit
  included; an exit keeps its value and enters a backup as γ·V(exit) (slides 18, 20–22, 32).
- **Slips**: each side gets (1 − forward)/2 rounded to 12 decimals; probability-0 outcomes are
  dropped; the intended move first, then Left, Right (for Up, Down) or Up, Down (for Left, Right).
- **Ties**: action values within 10⁻⁶ tie; the first of Up, Down, Left, Right (corridor: Left,
  Right) wins, as slide 11's +0.1 policy shows Up.
- **Value iteration**: synchronous sweeps from V = 0, exits fixed; stop after the first sweep whose
  largest change is below 10⁻⁹ (37 sweeps on the 4×3 world; policy stable from sweep 12), ≤ 3,000
  sweeps, or 100 and a warning when values diverge (γ = 1 with a positive step reward, or with a
  cost and squares that cannot exit). "Bellman holds" within 0.0005.
- **Policy evaluation** is exact (Gaussian elimination); with γ = 1, states that may never exit are
  −∞ (+∞ for a positive step reward, 0 for a zero one). Improvement switches only when worse by more
  than 10⁻⁶, to the first best action; ≤ 50 rounds; the default start is the shortcut.
- **Corridor**: Left goes back one square, Left from A stays put; 1–8 squares; Q-learning's corridor
  pays 0 per move. **Game show**: ties count as quitting; ≤ 8 questions, prizes ≤ $10,000,000.
- **Q-learning**: Q starts at 0; an exit enters the target with its value and ends the episode.
  ε-greedy takes a uniform action over all n with probability ε (the best gets 1 − ε + ε/n), else
  the best, exact ties at random; mulberry32 draws (seed 1 by default). Episodes stop at 100 steps,
  runs at 20,000 steps or 2,000 episodes. The corridor default walks Right (slide 32), α = 0.5.
  Updates are written in full, `4.5 + 0.5 [0 + 0.9 × 10 − 4.5]` (slide 32: `[9 − 4.5]`).
- **Bandit**: true chances default to the slide's averages; payoffs 1 or 0; averages update from the
  slide's counts; ≤ 1,000 plays; ε = 0, the chosen ε and 1 share a seed; "Never exploring" uses
  chances 0.4 / 0.5 / 0.7, labelled a variation.
- **RLHF**: GRPO divides by the population std (÷ G; ÷ (G − 1) optional), equal scores give all 0;
  natural logs; PPO plots ratios 0.4–1.8 by 0.05 (widened to take in the chosen ratio, ≤ 3),
  ε = 0.2; slide 47's curves (`x − 0.012x²`, `1.6x − 0.28x²`) are labelled illustrative; numbers on
  formula-only slides (Bradley–Terry, DPO) are examples.

Slide errors and rounding the tools state:

- Slide 22 notes: the (3,3) Up row uses 0.812 (the value of (1,3)) for the slip into (2,3) (0.868):
  the printed 0.881 is right; 0.812 would give 0.876.
- Slide 13 notes: at (3,1) Up is 0.592 from the printed values, 0.593 from the unrounded ones.
- Slide 26 notes (γ = 0): every action ties at −0.04; "except moves that might reach an exit" needs
  the exit payoff paid as a reward.

### 3.17 Clustering (Clustering; Machine Learning, slides 34–37)

- Slides 3–15: partitional / hierarchical, complete / partial, exclusive /
  non-exclusive clusterings; well-separated, center-based, contiguous clusters
  (made-up points); **centroid** (the mean), **medoid** (slide 14).
- **k-means** (slide 17): `k` in sentences (the manual-start step quotes line 1: "Select K = 3
  points …"), `K` in the verbatim pseudocode,
  whose current line is highlighted (line 5 notes slide 22's "only 1% of the
  points change clusters" when that rule is chosen). Clusters `C1, C2, …`,
  centroids `c1, c2, …` drawn as `+` crosses (slide 18) with dashed trails;
  a `--tok-*` color and marker shape per cluster; changed points are ringed.
- "Euclidean distance", "Manhattan distance" (23); z-score
  `(x − mean) / standard deviation` and min–max to [0, 1] (24), plotted in
  the original units. SSE (25) is given in words only; the page marks the
  formula it writes (Σ `dist(cᵢ, x)²` over every `x` in every `Cᵢ`) as the
  standard one.
- **k-means++** (27): `D(x)`, probability `D(x)² / Σ D(y)²`, dot area ∝
  D(x)². **Choosing k** (49–51): SSE vs. k with the elbow marked;
  `s(i) = (b(i) − a(i)) / max(a(i), b(i))`, with lines from i to the points
  of its own and of the nearest other cluster.
- **Hierarchical** (31–44): "dendrogram" (not slide 33's "dendogram"), the
  slide 34 algorithm verbatim, `LINKAGE_NAMES` as on slides 35–40: MIN (single
  link), MAX (complete link), Group average, Distance between centroids,
  Ward's linkage; O(n²) space, O(n³) time (41–43); divisive described only.
- Clusters as slide 42 writes them, `{3,6}` (names sharing a prefix shorten
  to their numbers, `shortNames`); terms `MIN({3,6},{2,5})`, `MAX(…)`,
  `AVG(…)`, `d(c{3,6}, c{4})`, `ΔSSE(…)`; new entries are written out:
  `MIN({2,3,5,6},{1}) = min(0.22, 0.24) = 0.22`,
  `AVG({3,6},{4}) = (0.15 + 0.22) / 2 = 0.185`.
- Matrix rows go by each cluster's smallest point; a merge step marks the
  smallest entry and outlines ties, an update step the new row and column.
  The plot outlines merged clusters and draws the merge's closest pair
  (MIN), farthest pair (MAX), every pair (average) or two centroids; the
  dendrogram grows with the steps, and a cut line colors the leaves.
- **DBSCAN** (46–47): `Eps`, `MinPts`, Core, Border, Noise. Core points are
  filled (`--info`, then the cluster's color), border hollow, noise an `×` in
  `--reject`, counted-but-not-core hollow gray; the current or chosen point
  shows its Eps circle (a diamond for Manhattan); core points within Eps are
  linked; the sorted k-NN distance plot has a line at Eps.
- **Points text** (`parsePointsText`): `[name:] x y` per line (commas and
  parentheses optional; `-1.5`, `.5`, `2e3`, `−3`; |value| ≤ 10⁶), `#`
  comments; names ≤ 20 letters, digits, `_ . ' -`, unique; `x-axis:`,
  `y-axis:` (≤ 40 characters). k-means takes `centroid: x y` (≤ 10, the
  manual start); hierarchical clustering takes `matrix:` and then rows
  `[name:] d d …`: full (symmetric) or a lower triangle (row i has i values),
  entries ≥ 0, a nonzero diagonal warns; one row per point (names must
  match), or the matrix alone. ≤ 500 points (30 hierarchical, 400 DBSCAN),
  40,000 characters; problems are diagnostics with spans.

Defaults where the slides are silent:

- **k-means**: distance ties go to the lowest-numbered centroid; a centroid
  is the mean and SSE squares the chosen distance (Manhattan too). After each
  update step: stop if the centroids are unchanged, or (1% rule) if ≤ 1% of
  the points changed cluster (iteration 1 counts all); at most 100 iterations.
- **Empty clusters** (28): `keep` (default) leaves the centroid; `farthest`
  takes the point farthest from its closest centroid; `highest-sse` the point
  of the highest-SSE cluster farthest from its centroid; ties lowest index.
- **Seeding**: random picks k distinct points; k-means++ picks uniformly
  first and when every D(x) = 0; mulberry32, seeds 0–99,999 (default 1).
  z-score: population standard deviation; a constant feature scales to 0.
- **Choosing k**: a(i) leaves i out; a singleton has s(i) = 0. The elbow is
  the largest (SSE(k−1) − SSE(k)) / (SSE(k) − SSE(k+1)), first on ties
  (slide 50: k = 4); each k ≤ min(8, n) keeps the least SSE of 10 k-means++
  runs (seeds 1–10; 5 above 200 points; k = 1 runs once). Medoid: least total distance.
- **Hierarchical ties**: clusters ordered by their smallest point, the
  matrix scanned row by row, the first smallest entry merged (10⁻⁹ relative),
  as on slide 42. Dendrogram: the earlier-formed cluster goes left, a merged
  cluster left of a point, two points in index order (leaves 3 6 2 5 4 1).
- **Proximities**: MIN, MAX, average from the given matrix (else Euclidean
  distances); centroid and Ward from the coordinates (an error with a matrix
  alone); heights are the proximities, Ward's the SSE increase
  |A||B| / (|A| + |B|) · ‖c_A − c_B‖²; the cut text says when no height
  gives exactly k clusters.
- **Rounding**: matrix values exact, at most three significant digits of the
  smallest entry, per step; coordinates 3 decimals below a span of 10, 2
  below 100, 1 below 10,000, else 0; SSE 2 decimals (0 from 1,000 up).
- **DBSCAN**: within Eps is ≤ Eps; a point counts itself; a border point
  near two clusters joins the nearest core point's (ties lowest index);
  clusters are numbered by their lowest core point; the k-distance plot uses
  k = MinPts − 1 (core iff the k-distance ≤ Eps).
- **Drills** (`final/practice/clustering/`): `clustering-k-means` (one
  iteration on 6–8 whole-number points, k = 2 or 3; centroids within 0.01, SSE
  0.05), `clustering-linkage` (next merge under MIN, MAX, average; 4–6 points).

Slide errors the tools surface:

- Slide 41: the matrix (from unrounded coordinates) has d(p3, p6) = 0.11, the coordinates give 0.102.
- Slide 42 omits the tie MIN({3,6},{4}) = MIN({3,6},{2,5}) = 0.15.
- Slide 43's "n steps (number of merges)": there are n − 1 merges.

## 4. Engine API (src/lib/theory)

All functions are pure; inputs are never mutated. Errors in user input are
reported as `Diagnostic`s, never thrown. Programming errors may throw.
`search`, `graphs`, `puzzle` and `grid` have an `index.ts`; import agents
modules by file (`$lib/theory/agents/vacuum`).

```ts
// diagnostics.ts
interface Span {
	start: number; // [start, end) string offsets
	end: number;
	source: string | null; // null: the tool's main text
}
interface Diagnostic {
	severity: 'error' | 'warning' | 'info';
	message: string;
	span?: Span;
}
function hasErrors(ds: readonly Diagnostic[]): boolean;
```

### 4.1 Search (`theory/search/`)

```ts
interface Successor<S> {
	action: string;
	state: S;
	cost: number;
}
interface SearchProblem<S> {
	initial: S;
	key(state: S): string; // identity for repeated-state checks
	label?(state: S): string; // display name (defaults to key)
	successors(state: S): readonly Successor<S>[]; // fixed order
	isGoal(state: S): boolean;
	h?(state: S): number;
}
type StrategyId = 'bfs' | 'dfs' | 'dls' | 'ids' | 'ucs' | 'greedy' | 'astar' | 'wastar';
type RepeatMode = 'tree' | 'path' | 'graph';
interface SearchOptions {
	strategy: StrategyId;
	mode?: RepeatMode; // default 'tree'
	depthLimit?: number; // dls: limit (default 3); ids: largest limit (default 50)
	weight?: number; // wastar α (default 2)
	goalTest?: 'expand' | 'generate'; // default 'expand'
	maxExpansions?: number; // nodes taken off the frontier (default 10 000)
	maxNodes?: number; // nodes generated (default 200 000)
	record?: 'full' | 'nodes' | 'summary'; // default 'full'
}
function search<S>(problem: SearchProblem<S>, options: SearchOptions): SearchResult;
// SearchResult: { strategy, mode, options: Required<SearchOptions>, nodes: SearchNode[],
//   steps: SearchStep[], solution: Solution | null, failure: 'exhausted' | 'cutoff' | 'limit' | null,
//   order: string[] /* labels taken off the frontier, incl. goal */, iterations: IterationInfo[], stats }
// SearchNode: { id, parent, key, label, action, depth, g, h, priority, iteration,
//   outcome: 'added' | 'replaced' | 'explored' | 'frontier' | 'on-path' | 'goal' | null,
//   created, closed, replacedAt }   (created/closed/replacedAt are step indices)
// SearchStep: { kind: 'init' | 'expand' | 'cutoff' | 'goal' | 'fail', node, children,
//   iteration, reason?, expanded, generated, frontier? /* pop order */, explored? }
// Solution: { node, path /* node ids */, actions, states /* labels */, cost, depth }
// IterationInfo (DLS, IDS): { limit, firstStep, lastStep, order, found, cutoff }
// stats: { popped, expanded, generated, maxFrontier, explored }
function pathTo(nodes, id): number[]; // node ids from the root to id
function frontierAfter(result, stepIndex): number[]; // recorded snapshot, else ids ascending
function frontierKind(s): 'fifo' | 'lifo' | 'priority';
function usesPriority(s): boolean;
function usesHeuristic(s): boolean; // greedy, astar, wastar
function priorityOf(s, g, h, weight?): number | null;
function normalizeOptions(o): Required<SearchOptions>;
function createFrontier(kind): Frontier; // push, pop, remove, size, snapshot (pop order)
// DEFAULT_MAX_EXPANSIONS, DEFAULT_MAX_NODES, DEFAULT_DLS_LIMIT, DEFAULT_IDS_MAX_LIMIT, DEFAULT_WEIGHT

// properties.ts — the strategy table (Uninformed Search slide 45, Informed Search slide 42)
const STRATEGY_PROPERTIES: readonly StrategyProperties[]; // { strategy, name, complete, optimal, time, space, notes, cite }
const COMPLEXITY_SYMBOLS: readonly { symbol: string; meaning: string }[];
function treeNodes(b, d): bigint; // 1 + b + … + bᵈ
function idsNodes(b, d): bigint; // (d+1)b⁰ + d b¹ + … + bᵈ
function dfsSpace(b, m): bigint; // b·m + 1
function hanoiMoves(n): bigint; // 2ⁿ − 1
const EIGHT_PUZZLE_COSTS; // Informed Search slide 36
function formatCount(n: bigint | number): string; // "1,234,567"
function formatLarge(n: bigint, maxDigits = 15): string; // "1.2 × 10²⁵"
function superscript(n: number): string;
```

`record: 'full'` stores a frontier snapshot (pop order) and explored set per
step and a node for every generated child; use it for problems with up to a
few thousand steps. `'nodes'` drops the snapshots (grids; `frontierOrder`
rebuilds the pop order). `'summary'` keeps no steps and only nodes that
entered the frontier (8-puzzle solvers, `optimalCost`,
`optimalSolutionLength`).

Recursive best-first search lives in `rbfs.ts` and is imported by file
(`$lib/theory/search/rbfs`), not through `index.ts`. The slides only name it
(Informed Search slide 4); it follows the textbook's Figure 3.26 as tree
search: `rbfs(problem, { maxExpansions?, record? })` returns the nodes (a
regenerated node is a new node at the same tree position), steps (`expand`,
`dead-end`, `call`, `return`, `goal`, `fail`) with each call's f_limit, best
and alternative and the backed-up f, the solution, and counts (expanded,
repeated expansions, generated, regenerated, most nodes stored, deepest call).
`stackAt(result, step)` replays the open calls and `storedF` their successors'
f values. Ties go to the first successor in successor order; a call whose best
successor has f = ∞ returns failure, ∞ even when f_limit = ∞ (the printed loop
would not end). Its golden test reproduces the three stages of the Romania
example (Figure 3.27).

Golden tests (search.spec.ts) reproduce the slide traces listed in §3.4, the
greedy and A\* Romania trees (Informed Search slides 8–11, 17–22, including
every `f=g+h` label), the IDS binary tree (Uninformed Search slides 34–37:
`A | ABC | ABDECFG | ABDHIEJKCFLM`), and "A\* gone wrong" (slides 27–29: tree
search cost 5, graph search cost 6). `search.invariants.spec.ts` checks the
engine's invariants on seeded random graphs (parallel edges, self-loops,
zero-cost edges, unreachable goals) for every strategy and option.

### 4.2 Graphs (`theory/graphs/`)

```ts
interface GraphNode { id: string; x?: number; y?: number }   // id = display name
interface GraphEdge { from: string; to: string; cost: number }
interface WeightedGraph { directed: boolean; nodes: GraphNode[]; edges: GraphEdge[] }
// undirected edges are listed once and can be taken both ways
interface GraphProblemSpec {
	graph: WeightedGraph; start: string; goals: string[];
	h?: Readonly<Record<string, number>>; hLabel?: string;   // missing h values are 0
}
type SuccessorOrder = 'alphabetical' | 'listed';
function compareNames(x, y): number;                          // name order (§3.4)
function adjacency(graph, order = 'alphabetical'): Map<string, Neighbor[]>; // Neighbor { to, cost, edge }
function graphProblem(spec, { order? } = {}): SearchProblem<string>; // actions named after the target
function layoutGraph(graph): Map<string, Point>;              // keeps x/y, lays out the rest (deterministic)
function boundsOf(points): { minX, minY, maxX, maxY };
// LAYOUT_SPACING = 120 (drawing units between neighbors)
// builtins.ts: ROMANIA, SLD_BUCHAREST, SLD_FAGARAS, ROMANIA_PROBLEM, ROMANIA_IASI_FAGARAS,
//   TINY_GRAPH, TINY_PROBLEM, ASTAR_WRONG_GRAPH, ASTAR_WRONG_PROBLEM,
//   GREEDY_TRAP_GRAPH, GREEDY_TRAP_PROBLEM, BINARY_TREE, BINARY_TREE_PROBLEM

// text.ts — the graph text format (§4.2.1)
function parseGraphText(text: string): { spec: GraphProblemSpec | null; diagnostics: Diagnostic[] };
function formatGraphText(spec: GraphProblemSpec, opts?: { positions?: boolean }): string;
function highlightGraphText(text: string): HighlightToken[];   // hl-* classes for CodeEditor
// MAX_STATES = 300, MAX_EDGES = 3000

// analysis.ts
function trueCosts(spec): Map<string, number>;   // h*(n): cheapest cost from n to a goal (Infinity if none)
function shortestPath(spec): { cost: number; states: string[] } | null; // ties: name order from the start
interface HeuristicReport {
	admissible: boolean; consistent: boolean; goalsZero: boolean;
	nodes: { id: string; h: number; hStar: number; admissible: boolean }[];
	edges: { from: string; to: string; cost: number; hFrom: number; hTo: number; consistent: boolean }[];
	// consistency is checked per direction: h(n) ≤ c(n, n') + h(n'); undirected edges both ways
}
function checkHeuristic(spec, h = spec.h ?? {}): HeuristicReport;
interface HeuristicComparison {
	dominates: boolean; // h2 ≥ h1 everywhere
	equal: boolean;
	nodes: { id: string; h1: number; h2: number }[];
}
function compareHeuristics(spec, h1, h2): HeuristicComparison;
function maxHeuristic(...hs: Record<string, number>[]): Record<string, number>;
```

#### 4.2.1 Graph text format

One directive or edge per line; `#` starts a comment. Directive words are
case-insensitive. Names are words (letters of any script, digits, `_`, `'`,
`.`) or double-quoted strings (`"Rimnicu Vilcea"`, with `\"` and `\\` as
escapes).

```
# h: Straight-line distance to Bucharest   ← first non-blank line only: the heuristic's label
undirected                 # or: directed. Default: undirected, unless some edge uses ->
start: Arad
goal: Bucharest            # several goals: "goal: G1, G2" (also "goals:")
Arad - Sibiu 140           # an undirected edge with its cost (cost defaults to 1)
S -> d 3                   # a directed edge; the graph becomes directed
Arad Sibiu 140             # no arrow: the graph's direction
A - B: 5                   # the cost may follow a colon
h: Arad=366, Sibiu=253     # heuristic values; several h: lines allowed
at: Arad 26 233            # a drawing position (optional)
node: Lonely               # a state with no edges (also "nodes:"; a list declares several)
```

- Edge operators: `-`, `--`, `->`, `→`, or none. Costs are decimal numbers
  ≥ 0 (`5`, `2.5`, `.5`; no exponents). In a directed graph, `-`, `--` and
  arrowless edges add both directions; in a graph declared `undirected`, an
  arrow is an error. `directed` and `undirected` may be written with or
  without a colon (followed by `-` or `->` they are state names).
- `start`, `goal`, `goals`, `at`, `node`, `nodes` need their colon
  (`start A` is an error, not an edge). `goal:` and `node:` lists are
  separated by commas or spaces.
- Node order is the order in which states first appear on start, goal, node,
  edge and at lines (`h:` lines never create states).
- A duplicate edge (the same pair; in an undirected graph `A - B` and `B - A`
  are the same edge) replaces the earlier one (warning). A later `h:` value
  or `at:` position for the same state wins (warning).
- Limits: `MAX_STATES` (300) states and `MAX_EDGES` (3000) edges, counting a
  two-way edge of a directed graph twice.
- Diagnostics carry spans. Errors: unknown directive, unexpected character,
  unclosed quote or empty name, bad or negative cost, negative h, missing
  colon, missing or second start, missing goal, arrow in an undirected graph,
  both `directed` and `undirected`, too many states or edges, malformed lines.
  Warnings: duplicate edge, repeated h or position, h for a state that is not
  in the graph (ignored), start or goal with no edges. Info: self-loop,
  repeated start line. `spec` is null when there is an error.

`formatGraphText` writes the canonical text: the `# h:` label, the direction,
a `node:` list first when needed to keep the node order, `start:`, `goal:`,
every edge with its cost (`->` or `-`), `node:` lines for states without
edges, `h:` lines (graph order, six per line), and with `positions` the
`at:` lines. `parseGraphText(formatGraphText(spec, { positions: true })).spec`
equals `spec` when its numbers have at most three decimals; tools keep graph
text in their URL state for that reason.

### 4.3 8-puzzle (`theory/puzzle/`)

```ts
type Board = string;   // nine digits row by row, '0' = blank
type PuzzleAction = 'Left' | 'Right' | 'Up' | 'Down';   // blank moves, successor order
type PuzzleHeuristic = 'h1' | 'h2' | 'max' | 'zero';
const SIZE = 3, CELLS = 9, SLIDE_START = '724506831', SLIDE_GOAL = '012345678';
const PUZZLE_ACTIONS, OPPOSITE, PUZZLE_HEURISTICS, REACHABLE_STATES = 181_440;
function isBoard(value: unknown): value is Board;
function rowOf(cell), colOf(cell), tileAt(board, cell), cellOf(board, tile), blankCell(board): number;
function parseBoard(text): { board: Board | null; diagnostics: Diagnostic[] };
function formatBoard(board, { blank?: string /* '_' */; rows?: 'slash' | 'lines' } = {}): string;
function moves(board): { action: PuzzleAction; board: Board; tile: number }[];
function applyMove(board, action): Board | null;
function actionForCell(board, cell): PuzzleAction | null;   // the move that slides the tile on cell
function playMoves(board, actions): Board[];                 // boards visited, starting with board
function misplacedTiles(board, goal): number;                // h1
function manhattanDistance(board, goal): number;             // h2
function tileDistances(board, goal): { tile: number; distance: number }[]; // tiles 1–8
function puzzleHeuristic(goal, h: PuzzleHeuristic): (board: Board) => number;
function inversions(board): number;
function isSolvable(start, goal): boolean;
function puzzleProblem(start, goal, h: PuzzleHeuristic = 'h2'): SearchProblem<Board>; // label: formatBoard
function optimalSolutionLength(start, goal): number | null;  // BFS graph search
const PUZZLE_GRAPH_LIMITS;                                   // maxExpansions/maxNodes that never stop a graph search early
function seededRandom(seed): () => number;                   // mulberry32
function scrambleMoves(goal, count, seed): PuzzleAction[];   // random walk that never undoes its last move
function scramble(goal, moves: number, seed: number): Board;  // reproducible
```

### 4.4 Grids (`theory/grid/`)

```ts
interface Grid { width: number; height: number; walls: boolean[]; start: number; goal: number }
// cell index = row * width + column
type GridHeuristic = 'manhattan' | 'euclidean' | 'octile' | 'chebyshev' | 'zero';
type GridMove = 'Up' | 'Up-Right' | 'Right' | … | 'Up-Left';   // clockwise from Up
const GRID_HEURISTICS, DIAGONAL_COST = Math.SQRT2, MAX_GRID_SIDE = 100;

// problem.ts
function gridProblem(grid, { diagonal?: boolean; heuristic?: GridHeuristic } = {}): SearchProblem<number>;
// key: the index as a string; label: "(column, row)"; h default: defaultHeuristic(diagonal)
function gridSuccessors(grid, cell, diagonal = false): Successor<number>[];
function gridMoves(diagonal): GridMove[];
function cellAt(grid, col, row): number;          // -1 outside the grid
function cellPosition(grid, cell): { col: number; row: number };
function cellLabel(grid, cell): string;           // "(3, 5)"
function isOpen(grid, cell): boolean;
function heuristicDistance(heuristic, dx, dy): number;
function gridHeuristic(grid, heuristic): (cell: number) => number;
function isAdmissible(heuristic, diagonal): boolean;
function defaultHeuristic(diagonal): GridHeuristic; // octile with diagonals, else manhattan
function optimalCost(grid, { diagonal? } = {}): number | null; // UCS graph search
function gridSearchLimits(grid): { maxExpansions: number; maxNodes: number }; // never stop early

// encode.ts — grid text (§3.7)
function encodeGrid(grid): string;
function decodeGrid(text): { grid: Grid | null; diagnostics: Diagnostic[] };

// edit.ts — every edit returns a new grid (or the same grid when nothing changes);
// walls never cover the start or goal, and start ≠ goal
function emptyGrid(width, height): Grid;          // start lower left, goal upper right
function setWall(grid, cell, wall), setWalls(grid, cells, wall), toggleWall(grid, cell): Grid;
function placeStart(grid, cell), placeGoal(grid, cell), clearWalls(grid): Grid;
function wallCount(grid): number;
function resizeGrid(grid, width, height): Grid;   // nearest-neighbor copy of the layout

// presets.ts — deterministic layouts at any size (random ones take a seed)
type GridPresetId = 'concave' | 'open' | 'wall-gap' | 'maze' | 'scattered';
type GridSizeId = 'small' | 'medium' | 'large';   // 16×11, 32×22, 60×40
const GRID_SIZES, GRID_PRESETS /* { id, label, description, random } */, DEFAULT_SEEDS;
function gridPreset(id, width, height, seed?): Grid;
function concaveGrid(w?, h?), openGrid(w?, h?), wallGapGrid(w?, h?), mazeGrid(w?, h?, seed?),
	scatteredGrid(w?, h?, seed?, density?): Grid;
function gridSizeId(width, height): GridSizeId | null;
function isConnected(grid): boolean;              // 4-connected reachability
function seededRandom(seed): () => number;
```

### 4.5 Agents (`theory/agents/`)

```ts
// vacuum.ts — the two-square world (Rational Agents, slides 3–5)
type Square = 'A' | 'B'; type Status = 'Clean' | 'Dirty';
type VacuumAction = 'Left' | 'Right' | 'Suck' | 'NoOp';
interface VacuumWorld { location: Square; dirt: Record<Square, boolean> }
type Percept = [Square, Status];
const SQUARES, VACUUM_ACTIONS, PERCEPTS /* table order */, INITIAL_WORLDS /* slide 9 order */;
function vacuumWorld(location, dirtA, dirtB): VacuumWorld;
function worldName(world): string; function parseWorldName(text): VacuumWorld | null; // "A DD"
function perceive(world): Percept; function formatPercept(p): string;   // "[A, Dirty]"
function perceptKey(p): PerceptKey /* "A,Dirty" */; function perceptIndex(p): number;
function applyAction(world, action): VacuumWorld; function cleanCount(world): number;
function reflexVacuumAgent(percept): VacuumAction;    // the slide 3 program
// Agent programs: { id, name, description, stochastic, rules, init(seed?), act(percept, memory) }
type ProgramId = 'reflex' | 'reflex-state' | 'random' | 'table';
const PROGRAM_IDS, reflexProgram, reflexStateProgram, randomProgram, REFLEX_TABLE;
function tableProgram(table: PerceptTable), agentProgram(id, table?): AgentProgram;
function tableActions(table), tableFromActions(actions);
type MeasureId = 'clean-squares' | 'clean-minus-moves';
const MEASURE_IDS, MEASURES;                          // PerformanceMeasure { id, name, description, reward }
function simulate(config: SimulationConfig): VacuumRun;
// { program, table?, initial, steps (0–MAX_STEPS = 1000), dirtProbability?, measure?, seed? };
// seeded (mulberry32), reproducible; bad numbers are clamped with diagnostics
function evaluate(programs, config: EvaluationConfig): ProgramEvaluation[]; // average over INITIAL_WORLDS
function bestEvaluations(evaluations): number[];
function mulberry32(seed), mulberry32Next(state), seedState(seed), agentSeed(seed);
function isProgramId(v), isVacuumAction(v), isMeasureId(v): boolean;

// vacuum-space.ts — the vacuum world as a search problem (Solving Problems by Searching, slides 8–9)
const MIN_SQUARES = 2, MAX_SQUARES = 5, SPACE_ACTIONS = ['Left', 'Right', 'Suck'], SPACE_SPACING;
interface VacuumState { location: number; dirt: readonly boolean[] }
function vacuumStateName(state): string; function squareLetter(i): string;
function parseVacuumState(text, squares?): { state: VacuumState | null; diagnostics: Diagnostic[] };
function vacuumStates(n): VacuumState[];              // layout order (slide 9 order for n = 2)
function vacuumStateCount(n): number;                 // n·2ⁿ
function vacuumResult(state, action): VacuumState; function isAllClean(state): boolean;
function vacuumTransitions(n): { from; to; action }[]; // edge i of vacuumStateSpace(n) is transition i
function vacuumPositions(n): Map<string, { x: number; y: number }>;
function vacuumStateSpace(n = 2): WeightedGraph;     // directed, cost 1, self-loops included
function vacuumGoals(n): string[];
function vacuumProblem(n, start, { selfLoops? } = {}): SearchProblem<string>; // throws on a bad start
function vacuumProblemSpec(n, start): GraphProblemSpec;

// environments.ts — task environments (Rational Agents, slides 6–20)
type Dimension = 'observable' | 'deterministic' | 'episodic' | 'static' | 'discrete' | 'agents' | 'known';
type EnvironmentProfile = { [D in Dimension]?: DimensionValues[D] };   // any dimension may be unset
const DIMENSION_IDS, DIMENSIONS /* DimensionInfo: label, title, question, details, values, cite */;
function dimension(id), valueInfo(d, v), valueIndex(d, v), isDimension(v), isDimensionValue(d, v);
function isEnvironmentProfile(v), normalizeProfile(p), sameProfile(a, b), profileDiagnostics(p);
const PEAS_PARTS, PEAS_EXAMPLES /* taxi, spam filter (slides 7–8), vacuum */; function emptyPeas(), peasExample(id);
const ENVIRONMENT_EXAMPLES /* slide 17 table first, then site examples */, SLIDE_17_IDS;
function environmentExample(id);
const COURSE_PREVIEW;                                 // "Preview of the course" rows (slide 18)
function matchCourseRow(row, profile): CourseRowMatch; // status 'applies' | 'depends' | 'no', missing, reason
function courseMethods(profile): CourseRowMatch[];    // rows that apply or depend, slide order
function courseRowTitle(row): string;
const SEARCH_SETTING;                                 // fully observable, deterministic, discrete, known
function compareProfile(profile, required): { matches; differs; missing };
// *_CITE constants hold the slide of each part (DIMENSIONS_CITE, PEAS_CITE, SLIDE_17, …)
```

### 4.6 Games (`theory/games/`)

```ts
// tree.ts — game trees (nodes in preorder; players alternate by level)
type Player = 'max' | 'min'; type Utility = number | readonly number[];
interface GameNode { /* id, parent, depth, children, action, utility?, evaluation? */ }
interface GameTree { nodes: GameNode[]; root: Player; order?: number[] /* multi-player */ }
const MAX_DEPTH = 10, MAX_NODES = 2000;
function buildGameTree(spec: NodeSpec, options?): GameTree; function nestedTree(value, root?): GameTree;
function toSpec(tree), defaultActions(tree), isTerminal(tree, id), playerAt(tree, depth);
function playerOrder(tree), playerAtDepth(order, depth), nodeName(tree, id), subtreeSizes(tree);
function treeFacts(tree): TreeFacts; function reorderTree(tree, …): GameTree;
function randomGameTree({ branching, depth, seed, … }): GameTree; // seeded, uniform
function uniformTreeSize(b, d), maxRandomDepth(b), seededRandom(seed);

// text.ts — the game tree text format (§3.9)
function parseGameTree(text): { tree: GameTree | null; diagnostics: Diagnostic[] };
function formatGameTree(tree, options?): string;
function highlightGameTree(text): HighlightToken[];   // tuple entries colored per player
function withRootPlayer(text, player), withPlayerOrder(text, order), parsePlayerOrder(text, players);
function formatUtility(u), formatValue(n), formatTuple(t); const PLAYER_TONES; function playerTone(p);

// minimax.ts — Minimax(node) (slide 11), depth first, left to right
function minimax(tree, { cutoff? }): MinimaxResult;   // values, best action, steps, stats
function normalizeCutoff(tree, cutoff), cutoffCheck(tree, cutoff), rankChildren(…);

// alphabeta.ts — Alpha-Beta-Search (slides 21–22)
type Ordering = 'given' | 'best-first' | 'worst-first';
function alphaBeta(tree, { cutoff?, ordering? }): AlphaBetaResult;
// steps: call (node, α, β), leaf, v update, α/β update, prune (children skipped), return;
// stats: nodes visited, terminal utilities evaluated, subtrees pruned; the tree searched
function perfectOrderingLeaves(b, d): number;         // b^⌈d/2⌉ + b^⌊d/2⌋ − 1
function orderedTree(tree, ordering), fnName(fn) /* 'Max-Value' | 'Min-Value' */, listNames(tree, ids);

// maxn.ts — multi-player back-up (slide 13)
function maxN(tree, { order, cutoff? }): MaxNResult; function checkOrder(tree, order);

// tictactoe.ts — boards: nine characters X / O / . row by row; X is MAX and moves first
const EMPTY_BOARD, LINES, SQUARE_NAMES; function toMove(board), winner(board), isTerminal(board);
function utility(board) /* +1 | 0 | −1 */, legalMoves(board), result(board, square);
function parseBoard(text), readBoardText(text), boardDiagnostics(board), formatBoard(board);
function playMoves(board, squares), moveBetween(before, after), moveText(squares), parseMoveText(text);

// tictactoe-search.ts — minimax, alpha-beta, depth-limited search with Eval
const FEATURES, DEFAULT_WEIGHTS = [3, 1, −3, −1], WIN_SCORE = 100, CENTER_CORNERS_EDGES;
type MoveOrdering = 'squares' | 'center' | 'best';
function features(board), evaluate(board, weights?): number;
function minimax(board, { depth?, weights? }): GameSearch; function minimaxValue(board, options?);
function alphaBeta(board, { ordering?, depth?, weights? }): GameSearch; // per-move values and bounds
function gameTree(board?): TreeCounts;                // 549,946 nodes, 255,168 games from the empty board
function reachableBoards(board?), reachablePositions(board?); // 5,478 positions
```

`games/index.ts` exports the tree, text, minimax, alpha-beta, and max-n
modules; import the tic-tac-toe modules by file (their `minimax` and
`alphaBeta` take boards, not trees).

### 4.7 Lisp (`theory/lisp/`)

A subset of Common Lisp for the Lisp topic (no lecture deck; behavior and
error messages follow SBCL). Data (`types.ts`): interned upper-case symbols,
integers of any size (`bigint`), ratios, single floats, strings, conses, and
functions; NIL is the empty list and false.

```ts
function readAll(text: string, options?: ReadOptions): ReadResult; // forms with spans, diagnostics
function readOne(text: string, options?: ReadOptions): { datum: LispValue | null; diagnostics }; // one datum (exercise answers)
function printValue(value: LispValue, options?: PrintOptions): string; // PRIN1, SBCL style
function eq(a, b): boolean;
function eql(a, b): boolean;
function equal(a, b): boolean;
class Interpreter {
	constructor(options?: InterpreterOptions); // maxSteps 200 000 per form, maxDepth 1 000,
	//                                            maxTraceLines 5 000, maxOutput 100 000
	run(text: string, options?: RunOptions): RunResult; // options: source?, trace? (all user functions)
}
function evaluate(text, options?): RunResult; // a fresh Interpreter's run
// RunResult: { diagnostics, read, forms: FormResult[], trace: TraceEntry[], traceTruncated,
//   output, outputTruncated }
// FormResult: { index, span, text, value, printed, error: { kind, message, span? } | null, output }
// TraceEntry: { kind: 'call' | 'return', depth, name, text, form }
function traceText(entry): string; // "0: (FACT 3)", "0: FACT returned 6"
function formatTrace(entries): string; // indented as TRACE prints it
function tracePartners(entries): number[]; // matching call/return per line
function callStackAt(entries, index): number[]; // calls in progress at a line
function highlightLisp(text: string): HighlightToken[];
```

Each top-level form is evaluated in order; an error stops that form only and
becomes a `Diagnostic` located at the innermost form that signalled it, with
Common Lisp's wording ("The value A is not of type LIST."). The evaluator runs
on an explicit stack, so recursion depth is limited by `maxDepth`, not the
JavaScript stack. Special forms, the ~100 built-ins, and the forms reported as
not supported (LOOP, DO, FLET/LABELS, macros, characters, &KEY) are listed in
`SPECIAL_FORMS`, `BUILTIN_NAMES`, and `UNSUPPORTED_FORMS`. Golden tests pin a
results table of about 290 expressions, the error messages, and TRACE output.

### 4.8 Constraint satisfaction (`theory/csp/`)

```ts
// types.ts — the model (Constraint Satisfaction Problems slide 3); arrays are indexed by variable
type Value = number | string; type Assignment = readonly (Value | undefined)[]; type Domains = readonly (readonly Value[])[];
interface CspVariable { name: string; domain: readonly Value[] } // domain order = static value order
interface Constraint { id; label /* "A ≠ B" */; kind: 'compare' | 'alldiff' | 'queens' | 'table'; scope: readonly number[];
	check(values): boolean | undefined /* undefined: a value is missing */; span?; origin? /* Alldiff id */ }
interface Csp { variables: readonly CspVariable[]; constraints: readonly Constraint[] }

// text.ts — the CSP text format (§3.10)
const MAX_VARIABLES = 100, MAX_DOMAIN_SIZE = 60, MAX_CONSTRAINTS = 1000, MAX_TEXT_LENGTH = 20_000;
function parseCspText(text): { csp: Csp | null; diagnostics: Diagnostic[] };
function parseAssignments(csp, text, source = 'assignments'): { assignments: { variable; value }[]; diagnostics };
function highlightCspText(text): HighlightToken[]; function alldiffCheck(values), formatValue(v), formatDomain(values); // "{1, 2}"

// model.ts — assignments, domain consistency, counts
function variableIndex(csp, name), scopeNames(csp, c), constraintsOn(csp), neighbors(csp), constraintGraphEdges(csp);
function scopeValues(c, a), constraintStatus(c, a): 'satisfied' | 'violated' | 'unchecked';
function checkAssignment(csp, a): AssignmentReport; // assigned, complete, consistent, solution, status, violated, outside
function assignmentFrom(csp, record), assignmentRecord(csp, a), formatAssignment(csp, a); // "WA = red, NT = green"
function initialDomains(csp), commonDomainSize(domains), domainConsistency(csp, domains?): { domains; removals; consistent };
function hasUnary(csp), isBinary(csp), toBinary(csp) /* Alldiff → pairwise ≠ */, assignmentSpace(domains): bigint;
function solveAll(csp, { limit? = 1000, keep? = 20, maxNodes? = 200_000, fixed?, domains? }): SolveResult; // MRV + FC

// problems.ts — the slide problems as CSP text
const AUSTRALIA_TEXT, AUSTRALIA_VARIABLES, AUSTRALIA_COLORS, AUSTRALIA_EDGES, AUSTRALIA_SOLUTION, AUSTRALIA_FC_DOMAINS;
function australiaText({ colors?, domains?, title? }), queensText(n /* MIN_QUEENS = 4 … MAX_QUEENS = 8 */): string;
function cryptarithm(a, b, sum): { puzzle: Cryptarithm | null; diagnostics }; // MAX_WORD_LENGTH = 8; TWO_TWO_FOUR
function sudokuText(grid, title?), sudokuVar(r, c), sudokuUnits(), isSudokuGrid(grid); // SUDOKU_SLIDE_1, SUDOKU_SLIDE_10
const SCHEDULING_TEXT, CROSSWORD_TEXT, K4_TEXT /* CSP 42 */, TREE_TEXT /* CSP 43–46 */; // also *_SOLUTION, CROSSWORD_*

// consistency.ts — supports and revision (gac, backtracking inference; ac3 and tree use removeInconsistentValues); MAX_SUPPORT_TUPLES = 50_000 per search
function findSupport(c, k, x, domains, budget?): Value[] | null; // first in domain order; a spent budget reports one
function revise(c, k, domains, budget?): { kept: { value; support }[]; removed: Value[] };

// backtracking.ts — RECURSIVE-BACKTRACKING (CSP 19, 26); also VARIABLE_ORDERINGS, VALUE_ORDERINGS, INFERENCES, onPathAt
type VariableOrdering = 'static' | 'mrv' | 'mrv-degree' | 'degree'; ValueOrdering = 'static' | 'lcv'; Inference = 'none' | 'fc' | 'mac';
function backtrack(csp, { variableOrdering?, valueOrdering?, inference?, first?, all?, maxTried? /* 5000 */ }): BacktrackResult;
// { csp, options, nodes: BtNode[], steps: BtStep[] /* start | select | order | try | infer | undo | fail | solution | end,
//   each with assignment, domains, path, counts */, solution, solutions, result /* solution | failure | limit | all */, counts }

// ordering.ts — the ordering heuristics after a partial assignment (CSP 20–25), read off backtrack
function orderingAt(csp, partial: PartialAssignment): OrderingState | null; // legal, candidates, mrv, degree, mrvDegree
function lcvOrderAt(csp, partial, variable): ValueRank[] | null;

// gac.ts — arc consistency on a constraint network (AC 9–16); PmArc { variable, constraint } is ⟨X, c⟩
type RevisitRule = 'other' | 'all'; type Outcome = 'empty' | 'unique' | 'several'; type GacLimit = 'checks' | 'nodes' | 'tuples';
const DEFAULT_MAX_CHECKS = 3000, DEFAULT_MAX_SPLIT_NODES = 200, MAX_GAC_TUPLES = 200_000;
function gac(csp, { domains?, revisit?, split?, restart?, stopOnEmpty?, maxChecks?, maxNodes? }): GacResult;
// steps: domain, init, arc, outcome, split, branch, end; also tree: SplitNode[], domains, outcome, solutions, checks, limit
function networkArcs(csp), outcomeOf(domains), revisitArcs(csp, x, c, rule), splitDomain(values);

// ac3.ts — AC-3 as printed (CSP 41); Arc = readonly [number, number] is Xi → Xj
function ac3(csp, { domains?, script?, excludeSource?, stopOnEmpty?, maxChecks? /* 2000 */ }): Ac3Result;
// steps: domain, init, revise, end; also domains, outcome, neighbors, checks, limited, diagnostics (3+-variable constraints)
function binaryNeighbors(csp), allArcs(csp), removeInconsistentValues(csp, arc, domains), arcText(csp, arc); // "SA → NSW"
function parseArcList(csp, text): { arcs: Arc[]; diagnostics };

// tree.ts — tree-structured CSPs and cutset conditioning (CSP 43–48)
function findLoop(csp, keep?), treeDiagnostics(csp, keep?), treeOrder(csp, root, keep?): { order; parent };
function solveTree(csp, root, { domains?, pick?: 'first' | 'last', keep? }): TreeSolve; // order, unary, remove, fail, assign, done
const MAX_CUTSET_CASES = 729; function cutsetConditioning(csp, cutset, { pick? }): CutsetResult; // cutset, rest, diagnostics, cases
function structureCosts(n, m, c): { tree /* nm² */; cutset /* mᶜ(n − c)m² */; backtracking /* mⁿ */ };

// minconflicts.ts — min-conflicts on n-queens (CSP 49–51); rows[c] = row (1 = top) of column c's queen
const MIN_BOARD = 4, MAX_BOARD = 12, MAX_LOCAL_STEPS = 1000, SLIDE_49_BOARD = [3,2,3,2], SLIDE_50_BOARD = [8,3,7,4,2,5,1,6];
function conflictsAt(rows, c, row), conflictCount(rows) /* h */, attackingPairs(rows), conflictTable(rows), conflictedColumns(rows);
function bestNeighborH(rows), isLocalMinimum(rows), minConflictsMove(rows, column, random): LocalStep;
function minConflicts(rows, { seed? = 1, maxSteps? = 100, columns? }): { steps: LocalStep[]; boards; solved };
function seededRandom(seed) /* mulberry32 */, randomBoard(n, seed), parseQueensBoard(text), formatQueensBoard(rows); // "3232"

// layout.ts — drawings (drawing units)
const AUSTRALIA_MAP; function graphLayout(csp, spacing = 120): Point[]; // slide drawings by variable names, else a circle
function networkLayout(csp, { unary?, spacing? = 170 }): NetworkLayout; function normalize(pts, spacing);
function linkPoint(from, to, c, t), linkCrosses(from, to, c, boxes, margin?), linkBend(from, to, boxes, center);
```

`csp/index.ts` exports every module; nothing is imported by file. `backtrack`, `gac` and `ac3` run
on `toBinary(csp)` and return it: variable indices are kept, constraint ids are the pairwise form's.

### 4.9 Probability (`theory/probability/`)

```ts
// numbers.ts — typed probabilities, exact fractions, the decks' number formats
function parseNumber(text, { offset?, source?, what? } = {}): ParsedProbability; // 0.8, .001, 5/365, 9.6%
function parseProbability(text, { offset?, source? } = {}): ParsedProbability;  // also checks ≤ 1
// ParsedProbability: { value: number | null; exact: Fraction /* { num, den: bigint } */ | null; diagnostics }
function formatDecimals(x, decimals = 3), formatSignificant(x, digits = 3): string; // 0.059; 6.64 × 10⁻⁵
function formatCount(x), formatLog(x, decimals = 3): string;  // "12,500", "950.4"; "−13.914"
function approxEqual(a, b, tolerance = TOLERANCE /* 1e-9 */): boolean; // also gcd, lcm, fraction, oneMinus, …
const MAX_DIGITS = 12, SCIENTIFIC_BELOW = 1e-4;

// joint.ts — joint distributions (Probability Review slides 10–29)
interface RandomVariable { name: string; values: readonly string[] }          // values in table order
interface JointDistribution { variables: readonly RandomVariable[]; p: readonly number[] } // row-major
type Assignment = Readonly<Record<string, string>>;  const PROBABILITY_TOLERANCE = 1e-6;
function tableSize(vs), fullJointCount(vs) /* dⁿ − 1 */, independentCount(vs) /* Σ (dᵢ − 1) */: number;
function rowValues(joint, row), rowIndex(joint, values), rowsMatching(joint, a), atomicEventText(joint, row);
function probabilityOf(joint, a): { value; rows };  function marginal(joint, keep): Marginal;
function conditionalDistribution(joint, query, evidence): ConditionalDistribution; // + conditionalProbability
// { query, hidden, evidence, selected, summed, total /* P(e) */, entries }: select, sum out, renormalize
function eventFacts(joint, aRows, bRows): EventFacts;  function describeEvent(joint, rows): string;
function checkIndependence(joint, x, y, given = []): IndependenceCheck | null; // per-z cells, independent
function chainRule(joint, order, row, parents?), factorize(joint, order) /* smallest parent sets, counts */;

// joint-text.ts — the joint table text (§3.11)
function parseJointText(text): { joint: JointDistribution | null; diagnostics; lines; texts /* as typed */ };
function formatJointText(joint, comment?): string;  function highlightJointText(text): HighlightToken[];
const MAX_VARIABLES = 5, MAX_VALUES = 8, MAX_ROWS = 256, MAX_NAME = 24, MAX_TABLE_TEXT = 12_000;

// bayes-rule.ts — Bayes' rule for h and e (Bayesian Inference slides 2–8)
function bayesRule({ prior, likelihood, falseAlarm }): BayesResult; // evidence, posterior, oddsAgainst, …
function checkBayesInputs(inputs): Diagnostic[];  function roundPopulation(prior): number; // 10ᵏ, 100–10⁷
function naturalFrequencies(r, population): NaturalFrequencies; // withH, hAndE, notHAndE, withE, whole, …
function wholePopulation(prior, likelihood, falseAlarm: Fraction, max = MAX_POPULATION): number | null;
const MAX_POPULATION = 10_000_000;

// naive-bayes.ts — bag-of-words naïve Bayes (Bayesian Inference slides 12–30)
function tokenize(text): string[];  function parseCorpus(text): { documents; diagnostics };
function trainNaiveBayes(docs, { k = 1 } = {}): TrainedModel; // NaiveBayesModel = TrainedModel | GivenModel
function likelihood(model, i, word): { value; count?; denominator? } | null; // (count + k) / (words + k·V)
function classify(model, words): Classification; // known, unknown, scores (ln logScore, underflow), best, tied
function wordWeights(model, words), topWords(model, i, n = 8), documentDiagnostics(model, text, c);
const MAX_DOCUMENTS = 100, MAX_CLASSES = 6, MAX_LABEL = 24, MAX_CORPUS_TEXT = 20_000, MAX_K = 10;

// network.ts — Boolean networks and the network text (Bayesian Networks deck)
interface NetNode { name: string; short: string | null; parents: string[]; at: { x; y } | null;
	cpt: number[] | null; cptText?: string[] | null }  // P(X = true | row); as typed. BayesNet { nodes }
function parseNetwork(text): { net: BayesNet | null; diagnostics };  function formatNetwork(net): string;
function topologicalOrder(net), childrenOf(net, n), nonDescendantsOf(net, n): string[]; // + descendantsOf
function cptRow(parentValues): number;  function nodeProbability(node, value, parentValues): number;
function parameterCounts(net): { nodes: { name, parents, numbers /* 2ᵏ */ }[]; total; fullJoint };
function valueText(node, value) /* b, ¬b */, cptHeading(net, node), cptEntryText(node, row): string;
const MAX_NET_NODES = 20, MAX_PARENTS = 6, MAX_SHORT = 8, MAX_NODE_NAME = 32, MAX_NETWORK_TEXT = 8_000;

// network-inference.ts — slides 1, 17, 20
function jointProbability(net, assignment): { factors: JointFactor[]; product }; // topological order
function enumerate(net, query, evidence): { result: Enumeration | null; diagnostics }; // MAX_HIDDEN = 10
// Enumeration: { hidden, terms, sums: [P(x, e), P(¬x, e)], evidenceProbability, posterior }

// independence.ts — slides 9–17, 21–22
function networkPaths(net, xs, ys, given, maxPaths = 60): { paths: NetworkPath[]; truncated: boolean };
// NetworkPath: { nodes, forward, triples: { node, pattern, observed, observedDescendant, blocked }[], active }
function isIndependent(net, xs, ys, given): boolean;     // reachability, no path cap
function triplePattern(net, a, b, c), tripleStatus(…), nonDescendantRule(net, xs, ys, given); // slides 16–17

// construction.ts (slide 24), counts.ts (any domain sizes)
function constructNetwork(reference, ordering): Construction; // steps: node, parents, dropped, numbers; total
function domainParameterCounts(net, sizes = {}): DomainCounts; // (d − 1) × rows per node, total, fullJoint

// builtins.ts — CAVITY_TOOTHACHE, DENTIST, TOOTHACHE_WEATHER, TWO_DICE (joint text); WEDDING, WEDDING_ROUNDED,
// SCREENING, NOVA, CAVITY, BURGLARY_ALARM; SPAM_PARAMETERS, SLIDE_MESSAGES; BURGLARY_NET, MJABE_NET,
// DENTIST_NET, COINS_NET, NAIVE_BAYES_NET, CHAIN_NET, COMMON_CAUSE_NET, COMMON_EFFECT_NET, CAR_NET; CAR_ROLES
```

`probability/index.ts` re-exports every module; the tools and drills import
only from `$lib/theory/probability`, never by file. Golden tests pin the
slide numbers (0.059, 0.889, 7 → 5, 1/9, 0.113, 25/322, the slide 26 logs, 10,
31, 13, slides 9–16, P(B | j, m) ≈ 0.284).

### 4.10 Learning (`theory/learning/`)

```ts
// points.ts — labeled 2-D points (features x1, x2 stored as x, y)
interface LabeledPoint { x: number; y: number; label: string; name?: string }
interface PointSet { points: LabeledPoint[]; classes: string[] } // the first class is Class = 1
function makePointSet(points, classes = []): PointSet;    // given order, then first appearance
function classCounts(set), pointName(set, i), dataBounds(points, extra = []) /* Bounds { x0, x1, y0, y1 } */;
function niceTicks(lo, hi, count = 5), niceBounds(b, pad = 0.06, count = 5); // round axis ticks
function formatNumber(v, digits = 2), formatPercent(fraction, digits = 1): string; // "−0.5", "4.7%"
// random.ts: seededRandom (mulberry32), gaussian, shuffled, range; tokens.ts: tokenize, parseNumber, isName, writeName

// points-text.ts, records-text.ts — the text formats (§3.12)
function parsePoints(text): { data: PointSet | null; diagnostics: Diagnostic[] };
function parseRecords(text): { data: RecordSet | null; diagnostics: Diagnostic[] }; // { classes, records }
// TestRecord: { name?, actual, predicted }; formatPoints, formatRecords; highlightPoints, highlightRecords
const MAX_POINTS = 300, MAX_CLASSES = 6, MAX_COORD = 1_000_000, MAX_RECORDS = 500, MAX_RECORD_CLASSES = 6;

// knn.ts — nearest neighbors (Machine Learning slides 16–18)
type TieRule = 'nearest' | 'none'; const TIE_RULES, DEFAULT_TIE_RULE = 'nearest';
function distance(ax, ay, bx, by), rankNeighbors(points, query): Neighbor[]; // Euclidean; ties: list order
function voteOf(ranked, classes, k, tie?): { votes: Vote[]; winner: string | null; tied: string[] };
function knnClassify(set, query, k, tie?): KnnResult;     // { k, neighbors, votes, winner, tied, radius }
function clampK(k, n): number; function knnTrace(result, classes): KnnStep[]; // distances, neighbor × k, vote
function knnPredictor(set, k, tie?): (x, y) => string | null;
function regionGrid(predict, classes, bounds, cols, rows): RegionGrid; // class index per cell, −1 tie; ≤ 400²
function rankAll(train, queries): Int32Array[]; function predictRanked(train, classes, rankings, k, tie?);

// linear.ts — linear classifiers (slides 20–22)
const sgn = (z) => (z > 0 ? 1 : -1); interface LinearModel { w: [number, number]; b: number }
function linearScore(m, x, y), negativeClass(set, positive) /* "not …" with 3+ classes */;
function classifyLinear(set, m, positive): LinearClassification; // per point score, sign, correct; errors
function lineInBounds(m, bounds), slopeForm(m) /* { slope, intercept } | null */;
function multiClassScores(W, x, b): { terms; wx; scores; best }; // W x + b; best: first row on ties
function leastSquaresLine(set, positive): LinearModel | null;   // ±1 targets

// numeric-tree.ts — trees on two numeric features; polynomial.ts — regression (DT slide 65)
function learnNumericTree(points, classes, { maxDepth, minSamplesLeaf }): NumericTree;
//   nodes: counts, label, feature 0 | 1 | null, threshold, left (≤ threshold), right
function predictNumericTree(tree, x, y), numericTreeSize(tree), numericTreeRegions(tree, bounds), gini(counts);
function fitPolynomial(xs, ys, degree): PolynomialFit; // degree ≤ n − 1, MAX_DEGREE = 15; throws on no points
function evalPolynomial(fit, x), meanSquaredError(actual, predicted): number;

// evaluation.ts — error rate and confusion matrices (Decision Trees slides 62–64)
function indicator(actual, predicted): 0 | 1; function errorRate(actual, predicted), accuracy(…): number; // null: wrong
function confusionMatrix(actual, predicted, classes): number[][]; // [actual][predicted]; null left out
function summarizeMatrix(m): MatrixSummary; // total, correct, wrong, accuracy, errorRate, row/column totals
function binaryCounts(m) /* { f11, f10, f01, f00 } */, matrixFromCounts(c), tallySteps(actual, predicted, classes);

// validation.ts — splits, k-fold cross-validation, grid search (ML slide 24; DT slides 90–92)
function kFolds(n, k, { shuffle = true, seed = 1 } = {}): Folds; // { k, folds, foldOf }; k in 2 … n
const MIN_FOLDS = 2, MAX_FOLDS = 20;
function crossValidate(folds, score: (train, test) => { correct; total }): CrossValidation; // rounds, meanAccuracy
function averageScore(scores): number; function foldRanges(n, k): { first; last; size }[]; // 1-based, in order
function splitThreeWays(n, { train, validation, test }, { shuffle?, seed? }): { train; validation; test };
function combinations(axes), gridSearch(axes, score), bestCell(cells); // first axis slowest; first on ties

// datasets.ts — generated data (seeded, 3 decimals, MAX_GENERATED = 1000 points)
type BoundaryShape = 'wave' | 'circle' | 'line'; const BOUNDARY_SHAPES, GENERATED_CLASSES = ['class 1', 'class 2'];
function generateClasses({ n, shape, noise, seed }): PointSet; // noise: flip probability ≤ 0.5; trueSide, trueClass
function threeClusters(seed, outliers = 12): PointSet;   // red, green, blue: 30 each + outliers, in [0, 100]²
function generateCurve({ n, noise, seed }): CurveData;   // { xs, ys }: trueCurve(x) = sin 2πx, plus ε

// complexity.ts — complexity sweeps (Decision Trees slides 66–73)
type ModelFamily = 'tree' | 'knn' | 'polynomial'; const MODEL_FAMILIES;
function treeSweep(train, validation, test, depths), knnSweep(…, ks), polynomialSweep(…, degrees): ComplexitySweep;
// ComplexitySweep: { family, levels: { value, trainError, validationError, testError, size }[], best }
function bestLevel(levels) /* simplest on ties */, regionChange(a, b) /* share of cells changed */: number;

// lecture-data.ts — SEISMIC, SEISMIC_AXES, SEISMIC_LINE, EARTHQUAKES, EXPLOSIONS (slide 6); NN_TOY,
//   NN_TOY_QUERY, NN_TOY_LINE, CLASS_1, CLASS_2 (16, 20); KNN_FIGURE, KNN_FIGURE_QUERY (17);
//   SLIDE_21 { classes, W, x, b, printed }; SLIDE_92 { rows, columns, scores }; SLIDE_61 { training, test }
// mammals.ts — MAMMAL_COLUMNS, MAMMAL_TRAINING (DT slide 75), MAMMAL_TEST (76), M1, M2 (MammalTree)
function classifyMammal(tree, r): MammalPrediction;       // { record, path, leaf, predicted, correct }
function evaluateMammals(tree, records), edgeFor(test, r), mammalTreeSize(tree);
```

`learning/index.ts` re-exports every module; the tools and drills import only `$lib/theory/learning`.
The two text formats import the `HighlightToken` type from `$lib/components/ui/types`.

### 4.11 Decision trees and ensembles (`theory/trees/`)

```ts
// types.ts — data sets and trees
type AttributeKind = 'categorical' | 'numeric'; type Value = string | number | null /* "?" */;
type Condition = { op: 'in'; values: string[] } | { op: '<' | '<=' | '>' | '>='; value: number }; // an edge's condition
interface Attribute { name; kind; values: string[] /* categorical, in order */; unit: string /* "K" */ }
interface Example { id: string; values: Value[]; label: string | null; line? } // label null: a record to classify
interface Dataset { attributes; className; classes /* tie order */; idName; order: number[] /* tie order */; training; validation; test }
interface TreeNode { id; parent; depth; condition; attribute: string | null; children; label; counts?; rows? } // DecisionTree { nodes /* preorder */; classes }
// impurity.ts — DT 28, 34–38, 43; counts may be weighted
type ImpurityMeasure = 'entropy' | 'gini' | 'misclassification'; const IMPURITY_MEASURES, MEASURE_NAMES;
function entropy(counts), gini(counts), misclassification(counts), impurity(measure, counts), binaryImpurity(measure, p), maxImpurity(measure, c);
function weightedImpurity(measure, parts), gain(measure, parent, parts), splitInfo(sizes), gainRatio(gain, info), entropyTerms(counts);
// dataset.ts — data sets from code, counts, text of values
function makeDataset(spec: DatasetSpec): Dataset; function attributeIndex(data, name): number; // makeDataset throws on programming errors
function classCounts(classes, examples, weights?), majority(classes, counts) /* ties: first */, majorityTied(counts);
function numberText(x, decimals = 4), formatMeasure(x, decimals = 3), countsText(classes, counts), valueText(attribute, value), classTone(k);
// text.ts — the data table text format (§3.13)
function parseDataset(text): { data: Dataset | null; diagnostics }; function formatDataset(data), highlightDataset(text);
const MAX_ROWS = 500, MAX_ATTRIBUTES = 16, MAX_VALUES = 30, MAX_CLASSES = 10, MAX_TEXT = 60_000, MAX_CELL = 40;
// split.ts — candidate splits at a node (DT 22–25, 38–43); rows may repeat, weights per row entry
type Criterion = 'gain' | 'gain-ratio'; type NominalSplit = 'multiway' | 'binary'; type ThresholdMode = 'all' | 'class-change';
interface SplitOptions { measure; criterion; nominal; thresholds; emptyBranches; minLeaf; lean? } // DEFAULT_SPLIT_OPTIONS: entropy, gain, multiway, all, false, 1
// Split { attribute, kind: 'value' | 'group' | 'threshold', parts, weighted, gain, splitInfo, gainRatio, threshold?, left?, allowed }
// Candidate { attribute, best: Split | null, reason?: 'one-value' | 'min-leaf', positions?, sorted?, groupings?, rejected? }
function evaluateAttribute(data, rows, attribute, options?, weights?, examples?): Candidate; // evaluateSplits: one per attribute
function bestCandidate(candidates, criterion): { best; ties }; function score(split, criterion), groupingsOf(values), classChange(a, b);
const MAX_GROUP_VALUES = 12, SCORE_EPS = 1e-9;
// learn.ts — ID3 and Hunt's algorithm; step i decides node i (preorder); MAX_TREE_NODES = 2000, LEAF_REASON_TEXT
function learnTree(data, options?: LearnOptions): { tree; steps: BuildStep[]; diagnostics; settings };
// LearnOptions: algorithm ('id3' | 'hunt'), measure, criterion, nominal, thresholds, maxDepth (∞), minSplit (2), minLeaf (1), minGain (0),
//   rows?, weights?, attributes?, featureSubset?, topK?, random?, choose?(ctx) => Split | 'leaf' | null, maxNodes?, examples?, lean?
// BuildStep { node, kind: 'split' | 'leaf', reason, depth, rows, counts, impurity, available, considered, candidates, best, ties, split, manual }
function nodesAtStep(result, step): { decided; pending };
// tree.ts — applying trees, rules, errors (DT 8–14, 45, 59, 62–63)
function buildTree(spec: TreeSpec, classes), treeSpec(tree, id?), annotateTree(tree, data, examples) /* counts, rows, majority */;
function classify(tree, attributes, example, lookup?): { label; path; stop: 'leaf' | 'no-branch' | 'unknown-attribute' }; // predict()
function errorRate(tree, attributes, examples): { total; wrong; rate }; function confusionMatrix(tree, data, examples): { matrix; unclassified };
function treeRules(tree): Rule[]; function ruleText(rule, attributes?), ruleConditionText(c, attribute?), conditionText(condition, attribute?);
function matches(condition, value), sameValue(a, b) /* Yes = T */, truthOf(text), isLeaf(node), nodeType(node), treeFacts(tree);
function exampleValueText(attributes, example, name); function featureImportance(tree, measure): Map<string, number>; // sums to 1
// tree-text.ts — the tree text format (§3.13); MAX_TREE_LINES = 400, MAX_TREE_DEPTH = 16
function parseTreeText(text, attributes?, classes?): { tree: DecisionTree | null; diagnostics };
function formatTreeText(tree, attributes?), highlightTreeText(text, classes?, attributes?), parseComparison(text) /* "<= 97.5K" */;
// prune.ts — reduced-error pruning (DT 85); also postorderInternal(tree), pruneNodes(tree, ids), removedBelow(tree, ids)
function reducedErrorPrune(tree, data, validation, training?): PruneResult; // original, tree, steps { node, label, before, after, kept, pruned }, total, initial, diagnostics
// regions.ts — decision regions on two numeric attributes and generated data (DT 73, 93–95)
function decisionRegions(tree, x, y, bounds): { regions: Region[]; diagnostics }; function errorCurve(data, options, deepest): CurvePoint[];
function leastSquaresLine(points): Line | null; function lineSide(line, x, y), lineErrors(line, points), clipLine(line, bounds), pointsOf(…), isNumeric(a);
type BoundaryRule = 'linear' | 'box'; function ruleClass(rule, x1, x2), sampleDataset({ rule, n, seed, noise? }); // RULE_BOUNDS = [−2, 2]², MAX_SAMPLE = 400
// random.ts — seededRandom(seed) (mulberry32), sampleWithoutReplacement(items, k, random). lecture-data.ts — data and tree text:
//   LOAN_DATA, LOAN_MODEL_1/2, TENNIS_DATA/TREE, SPAM_DATA, MAMMAL_DATA/TREE, MODEL_M1/M2, RESTAURANT_DATA/TREE, CAR_DATA, FIGURE_4_20_DATA/TREE

// vote.ts — EM 4–8, 14, 17, 29–30; MAX_BASE_CLASSIFIERS = 101, LEFT_OUT_LIMIT = e⁻¹
function ensembleError(n, eps), ensembleTerms(n, eps), ensembleCurve(n, step = 0.05), binomial(n, k), wrongVotesNeeded(n);
function bootstrapLeftOut(n) /* (1 − 1/n)ⁿ */, classifierImportance(eps) /* α, ±∞ */, classLabelVote(classes, coders), randomPartition(…);
// stumps.ts — 1-D data (x:/y: text), stumps (EM 19–37); Label = 1 | -1; Data1D { x; y }; LABELS = [1, -1], MAX_POINTS_1D = 30, MAX_TEXT_1D = 4000
function parseData1D(text): { data: Data1D | null; diagnostics }; function formatData1D(data, comment?), highlightData1D(text), datasetOf(data);
function learnStump(data, sample, measure = 'entropy', table?): Stump; // threshold, left, right, constant, weighted, candidates, ties
function stumpPredict, stumpText /* "If x <= 0.35 then y = 1" */, stumpErrors, bestStumps /* EM 19 */, constantSplitPoint, sampleFromX, sortSample, outOfBag;
// bagging.ts, adaboost.ts — EM 17–24, 25–38; MAX_ROUNDS = 50, MAX_RESETS = 10
function bagging(data, { samples? | rounds? = 10, seed? = 1 }): BaggingResult; // rounds, votes, best, outOfBag, diagnostics
function adaBoost(data, { samples? | rounds? = 3, seed? = 1, convention? = 'deck' }): BoostResult; // rounds, alphas, votes, stopped, diagnostics
function bootstrapDraws(n, random), weightedDraws(weights, n, random), tallyVotes(data, predictions, weights?), signOf(sum) /* 0 → 1 */;
function tieDiagnostic(data, ties), votePieces(stumps, weights, from, to); // BoostRound: weights, draws, stump, error, alpha, z, next, resets, …
// forest.ts — random forests (EM 39–44); MAX_FOREST_TREES = 200, MAX_GENERATED = 400
function growForest(data, options: ForestOptions): Forest; // { trees, m? (null: d), topK?, bootstrap? = true, seed? = 1, algorithm?, measure?, lean? }
function subsetSize(d, rule: 'sqrt' | 'log2' | 'all'), treeSeed(seed, t), forestSettings(data, options), growForestTree(data, options, t), forestOf(…);
function tally(classes, predictions), forestVote(forest, data, example, trees?), treePredictions(forest, data, examples), treesCurve(forest, data);
function outOfBagError(forest, data, upTo?), forestError(forest, data, examples, upTo?), forestImportance(forest, data), treeImportance(…);
function voteGrid(…), forestGrid(forest, data, bounds, cols), treeGrid(tree, data, bounds, cols), disagreement(grids), noisyFeatureDataset(…);
// ensemble-data.ts — ENSEMBLE_DATA, BAGGING_SAMPLES, BAGGING_SLIDE_STUMPS, ADABOOST_SAMPLES, ADABOOST_SLIDE_WEIGHTS/ALPHAS,
//   HARD_INSTANCE_DRAWS/MARKS, TABLE_5_5, ACCURACY_METHODS, summarizeAccuracy(rows?) /* means, best, above, below */
```

`trees/index.ts` exports every module; nothing is imported by file. The ensemble modules run on
the tree learner: a stump is `learnTree` with `maxDepth: 1` on `datasetOf(data)`, a forest tree
`learnTree` with `rows` (the bootstrap draws), `featureSubset` or `topK`, and its own `random`.

### 4.12 Neural networks (`theory/neural/`)

```ts
// activation.ts — sgn, sigmoid, ReLU, none (slides 3, 8)
type ActivationId = 'sgn' | 'sigmoid' | 'relu' | 'linear'; // 'linear': "none"
const ACTIVATION_IDS, ACTIVATIONS; // ActivationInfo { id, name, label, formula, formulaLabel, range, slopeText, cite }
function isActivationId(v), sgn(z): 1 | -1, sigmoid(z) /* no overflow */, relu(z), activate(id, z): number;
function slope(id, z), maxSlope(id) /* 0, 0.25, 1, 1 */, slopeProduct(id, layers) /* maxSlopeⁿ */: number;

// neuron.ts — one neuron (slide 3)
interface Neuron { w: readonly number[]; b: number; activation: ActivationId } // MAX_INPUTS = 6, NEURON_VALUE_LIMIT = 1000
function neuronOutput(neuron, x): NeuronResult;   // { products, dot, total, output, slope }; sums cleaned
function cleanSum(v) /* 9 decimals; |v| ≥ 10⁶ unchanged */: number; function checkNeuron(neuron, x): Diagnostic[];

// boolean.ts — two-input Boolean functions and linear separability (slide 5)
type TruthTable = string;                         // '0001': outputs for (0,0), (0,1), (1,0), (1,1)
const BOOLEAN_INPUTS, BOOLEAN_FUNCTIONS;          // and, or, xor, nand, nor, xnor: { id, name, expression, table, cite? }
function isTruthTable(v), functionOf(table), expressionOf(table) /* "x1 and not x2" */, toggleOutput(table, i);
function booleanExamples(table): LabeledPoint[];  // { x, y: 1 | -1 }: output 1 → +1, 0 → −1
function checkPoints(points, w, b): PointCheck[]; // { total, prediction, correct }
function neuronTable(w, b): TruthTable;           // what a sgn neuron computes on the four inputs
function separatingLine(points): SeparatingLine | null; // { w, b, margin }; exact for two inputs; isLinearlySeparable(table)

// perceptron.ts — the learning rule (slide 6)
function trainPerceptron({ examples, w, b, alpha, maxEpochs? }): PerceptronRun; // MIN_ALPHA = 0.001, MAX_ALPHA = 10,
//   DEFAULT_MAX_EPOCHS = 30, MAX_EPOCHS = 200
// PerceptronRun: { steps, epochs /* { epoch, mistakes, first, last, w, b } */, stop: 'converged' | 'cycle' | 'limit',
//   repeats /* the epoch a cycle returns to */, w, b, alpha, diagnostics }
// PerceptronStep: { epoch, example, x, y, w, b, total, prediction, error /* −2 | 0 | 2 */, wAfter, bAfter }

// network.ts — layers and the forward pass (slides 7–9)
interface Layer { weights: number[][] /* [neuron][input] */; biases: number[]; activation: ActivationId; names?: string[] }
interface Network { inputs: number; inputNames?: string[]; layers: Layer[] } // XOR_NETWORK: slide 9, 2-2-1 sigmoid
function forward(net, x, { round?: number | null } = {}): ForwardTrace; // round: 2 = the slide
// ForwardTrace: { input, layers: NeuronTrace[][] /* { layer, index, name, inputs, weights, bias, products,
//   total, output, passed (rounded) } */, output }
function roundTo(v, digits) /* halves away from zero */, neuronName(net, l, i) /* H1, H1.1, O, O1 */, inputName(net, i);
function withActivation(net, a), layerSizes(net) /* [2, 2, 1] */, collapseLinear(net) /* { weights, biases } | null */;
function parameterCount(sizes) /* { weights, biases, terms }: [3, 4, 4, 1] → 32, 9 */, checkNetwork(net, limit = 1000);
function parseLayerSizes(text): { sizes: number[] | null; diagnostics }; // MAX_LAYERS = 8, MAX_LAYER_SIZE = 12

// softmax.ts — scores to probabilities, cross-entropy (slides 11–13)
const MAX_CLASSES = 10, SCORE_LIMIT = 50, MIN_TEMPERATURE = 0.1, MAX_TEMPERATURE = 10, SLIDE_SCORES; // Cat 2, Dog 1, Truck −1
function softmax(scores, temperature = 1): SoftmaxResult; // { rows: { score, scaled, exp, probability }[], total, temperature, argmax }
function crossEntropy(p) /* −ln p; ∞ at p = 0 */: number; function checkSoftmax(scores, temperature): Diagnostic[];

// datasets.ts — two-input training data and the points text (§3.14)
type DatasetId = 'xor' | 'and' | 'or' | 'blobs' | 'xor-blobs' | 'circle' | 'spiral' | 'three-blobs';
interface DataPoint { x: [number, number]; label: number } // Dataset { points, classes }
const DATASET_IDS, DATASETS /* { id, name, description, random } */; function isDatasetId(v), makeDataset(id, seed = 1) /* 3 decimals */;
function parsePointsText(text): { dataset: Dataset | null; diagnostics }; // MAX_POINTS = 300, MAX_DATA_CLASSES = 6,
//   COORD_LIMIT = 100; formatPointsText(points), highlightPointsText(text)

// train.ts — backpropagation and mini-batch gradient descent (slides 13–16)
interface MlpShape { inputs: number; hidden: readonly number[]; classes: number; activation: ActivationId }
type MlpParams = MlpLayer[] /* { weights, biases } */; function layerWidths(shape), paramCount(shape), initParams(shape, seed);
function forwardMlp(shape, params, x): MlpForward; // { totals, outputs, probs }
function backwardMlp(shape, params, x, label): MlpBackward; // + loss, deltas (∂loss/∂total), weightGrads, biasGrads
function lossOf(totals, label), predict(shape, params, x), predictClass(…), evaluateMlp(shape, params, points);
function trainMlp(shape, points, { alpha, batchSize, epochs, seed }): TrainingRun; // checkTraining, frameEpochs(epochs, max = 200)
// TrainingRun: { shape, losses, accuracies /* [0] before training */, frames: { epoch, params, loss, accuracy }[],
//   batchSize, updatesPerEpoch, epochs, stopped: 'diverged' | 'budget' | null, diagnostics }
const MAX_TRAIN_EPOCHS = 5000, MAX_HIDDEN_LAYERS = 3, MAX_HIDDEN_WIDTH = 8, MIN_LEARNING_RATE = 0.0001,
	MAX_LEARNING_RATE = 100, TRAIN_BUDGET = 1e7 /* epochs × examples × parameters */, MAX_FRAMES = 200;

// gradient.ts — gradient descent on loss = w² (slide 14), SGD counts (slide 16)
const SLIDE_START = -2.5, SLIDE_ALPHA = 0.15, SLIDE_STEPS = 5, MAX_STEPS = 100, MAX_START = 10, MAX_ALPHA_1D = 2, CRAWL_ALPHA = 0.05;
function lossW2(w), gradientW2(w): number; function gradientDescent1D(start, alpha, steps): DescentPoint[]; // { step, w, loss, gradient }
function descentBehavior(alpha): DescentBehavior; // 'stuck' | 'crawls' | 'converges' | 'one-step' | 'oscillates' | 'bounces' | 'diverges'
function sgdCounts(examples, batchSize, epochs): SgdCounts; // { updatesPerEpoch, lastBatch, totalUpdates, examplesSeen }; checkDescent

// format.ts — numbers as the slides print them, with a true minus sign
function formatNumber(v, maxDecimals = 3), formatFixed(v, decimals = 2), formatSlide(v, maxDecimals = 3) /* 1.0 */, factor(t) /* (−5.2) */;
function formatSign(v) /* +1 | −1 */, formatScientific(v, digits = 3) /* 9.54 × 10⁻⁷ */, superscript(n), formatVector(v): string;

// random.ts — seededRandom (mulberry32), gaussian (Box–Muller), uniform(rand, lo, hi), shuffled (Fisher–Yates)
```

`neural/index.ts` re-exports every module; the tools, their routes and the drills import only `$lib/theory/neural`.
`datasets.ts` imports `HighlightToken` from `$lib/components/ui/types`; `activation.ts` and `boolean.ts` import `Citation` from `$lib/lectures`.

### 4.13 Large language models (`theory/llm/`)

```ts
// softmax.ts — softmax with temperature, cross-entropy (slides 30, 34, 65)
const MIN_TEMPERATURE = 0.05, MAX_TEMPERATURE = 10;
function softmaxDetail(scores, T = 1): SoftmaxDetail; // { scaled, exps, total, probs }; −∞ → 0; stable; T ≤ 0 throws
function softmax(scores, T = 1), withTemperature(probs, T) /* scores = ln p: p^(1/T) renormalized */: number[];
function argmax(values) /* first of ties; −1 if empty */, crossEntropy(p) /* −ln p; ∞ at 0 */: number;

// decoding.ts — greedy, sampling, top-k, top-p (slides 33–35, 65)
type DecodingMethod = 'greedy' | 'sampling' | 'top-k' | 'top-p'; interface DecodingSettings { method; temperature; k; p }
const DECODING_METHODS, DEFAULT_DECODING /* greedy, T 1, k 3, p 0.9 */, TOP_P_EPSILON = 1e-9, MAX_SAMPLES = 10_000;
function isRandomMethod(m) /* all but greedy */, rankOrder(probs) /* highest first, ties in listed order */;
function decide(probs, settings): Decision;       // probs normalized first; a non-positive sum throws
// Decision: { base, adjusted /* after T */, order, rank, cumulative, kept, keptCount, final /* renormalized */, k, settings }
function pick(decision, u): number;                // first kept token (rank order) whose cumulative final > u
function drawIntervals(decision) /* [from, to) or null */, sampleCounts(decision, seed, n), temperatureTable(scores, Ts);

// distribution-text.ts — the distribution text (§3.15)
type DistributionKind = 'probabilities' | 'scores'; const DISTRIBUTION_KINDS;
const MAX_TOKENS = 12, MAX_SCORE = 50, MAX_DISTRIBUTION_CHARS = 2000, MAX_TOKEN_LENGTH = 24;
function parseDistribution(text, kind): { entries: DistributionEntry[] | null; probs: number[] | null; diagnostics };
function formatDistribution(entries, dp = 2): string; function highlightDistribution(text): HighlightToken[];

// toy-model.ts — the toy model and predict, pick, append (slides 4–6, 36, 53)
interface ToyEntry { context; next: { token; p }[]; slide?; fromSlide? }
const TOY_MODEL, TOY_PROMPTS /* { id, text, slide } */, ICL_ZERO, ICL_ONE, ICL_FEW, OTHER = 'other', END = '.', MAX_GENERATED = 8;
function predict(context): ToyEntry | null; function toyPrompt(id); function appendToken(text, token); // no space before . , ! ? ; :
function generate(prompt, { ...DecodingSettings, seed, maxTokens }): GenerationResult;
// { prompt, steps: start | predict | pick | append | stop, tokens, text, reason: 'limit' | 'end' | 'other' | 'no-entry' }

// text.ts — word tokens, training pairs (slide 8), rules of thumb (slide 11)
const MAX_WORDS_CHARS = 300, MAX_WORDS = 40, CHARS_PER_TOKEN = 4, WORDS_PER_100_TOKENS = 75;
function splitWords(text) /* { text, start, end }[] */, readWords(text) /* + capping warnings */, joinWords(tokens);
function trainingPairs(tokens) /* n tokens → n − 1 { context, target } */, estimateTokens(text) /* slide 11 */;

// bpe.ts — byte-pair encoding (slide 10)
type TieRule = 'older' | 'first' | 'alphabetical'; type Naming = 'letters' | 'joined'; const TIE_RULES, NAMINGS;
const SPACE_MARK = '·', MAX_BPE_CHARS = 400, MAX_TOKENIZE_CHARS = 400, MAX_MERGES = 30;
function learnBpe(text, { merges, tie = 'older', naming = 'letters' }): BpeResult;
// BpeResult: { text, naming, tie, initial, steps, finalCounts, vocabulary, stop: 'merges' | 'no-repeats' | 'names' | 'empty', diagnostics }
// BpeStep: { step, before, counts /* best first */, best, tied, token, added, after, replaced }
// VocabEntry { id, name, text, parts, step }; PairCount { left, right, count, first, text }
function tokenizeBpe(text, result, merges?): { tokens; words; diagnostics }; // TokenPiece { id | null, name, text, start, end }
function splitWordsForBpe(text), countPairs(words, textOf), applyMerge(words, left, right, id), wordsAfter(result, n);
function wordsText(result, words) /* "ZabdZabac" */, pairLabel(result, pair), mergeLabel(result, step) /* "aa → Z" */;

// embeddings.ts — slides 12–14 (illustrative numbers)
const SLIDE_12_EMBEDDINGS, GPT2_VOCABULARY = 50_257, GPT2_WIDTH = 768, SLIDE_13_POINTS, SLIDE_13_CLUSTERS, SLIDE_13_RADII;
function embeddingWeights(vocabulary, width) /* V × d */, distance(a, b), nearest(word, points?) /* ties in list order */;
const POSITION_SENTENCES, POSITION_TOKENS, POSITION_VECTORS; // invented 2-D vectors
function modelInputs(words, tokens?, positions?): ModelInputRow[]; // { token, position, embedding, positionVector, input }
function addVectors(a, b), sameVectors(a, b) /* the same bag of vectors */;

// attention.ts — one query (slides 17–18), causal mask (slide 20), matrix form (slide 64)
interface AttentionWord { word; key; value; masked? } interface AttentionInput { query; words }
function attend(input, { scale = false }): AttentionResult;
// { dk, scale, divisor, dots, scores /* −∞ when masked */, exps, total, weights, contributions, output }
function attentionSteps(input, result): AttentionStep[]; // start, score ×n, scale?, mask?, exp, weights, mix ×n, output
function progressAt(input, result, steps, i): AttentionProgress; function causalMask(n): boolean[][]; // j ≤ i
function attentionMatrix(Q, K, V, { scale?, causal = true }): MatrixResult; // { n, divisor, scores, weights, outputs }
function toyVectors(token) /* invented 2-D { q, k, v } from its text */, dot(a, b), weightedSum(weights, vectors);

// attention-text.ts — the attention text (§3.15)
const MAX_ATTENTION_WORDS = 8, MAX_DIMENSION = 4, MAX_COMPONENT = 10, MAX_ATTENTION_CHARS = 2000;
function parseAttention(text): { input: AttentionInput | null; diagnostics }; function formatAttention(input): string;
function highlightAttention(text): HighlightToken[];

// transformer.ts — GPT sizes (slides 26–28, 66)
interface GptConfig { name; vocabulary; width; context; blocks } const GPT2_SMALL, GPT_FAMILY /* slide 28 */;
function parameterCounts(c): ParameterCounts;     // embeddings, attention 4d² and feed-forward 8d² per block, total, share
function feedForwardWidths(d): [number, number, number]; // d, 4d, d

// format.ts — fixed(x, dp), trim(x, maxDp = 3), vector(v, dp?) "[0.91, 0.33]", large(x, dp = 2) "1.4 × 10⁶⁵",
//   count(n) "50,257", millions(n) "38.6 million" (Unicode minus, ∞); random.ts — seededRandom(seed) (mulberry32), draws(seed, n)
```

`llm/index.ts` re-exports every module; the tools, their routes and the drills import only
`$lib/theory/llm`. `distribution-text.ts` and `attention-text.ts` import the `HighlightToken` type
from `$lib/components/ui/types`.

### 4.14 Markov decision processes and reinforcement learning (`theory/rl/`)

```ts
// mdp.ts — finite MDPs (slides 9, 18–19, 22): states and actions by index; ties go to the first action
interface Outcome { to: number; probability: number; move: string; stay: boolean } // the intended move or a slip
interface Mdp { states: string[]; actions: string[]; exits: (number | null)[] /* exit values */;
	outcomes: Outcome[][][] /* [s][a]; [] for exits */; stepReward: number; gamma: number; start: number }
type Values = readonly number[]; type Policy = readonly (number | null)[]; const TIE_TOLERANCE = 1e-6;
function backup(mdp, values, s): StateBackup; // { state, actions: { action, terms, value }[], best, value }
function actionValue(mdp, values, s, a) /* Σ P(s′|s,a)[R + γV(s′)] */, bellmanUpdate(mdp, values) /* one sweep */;
function isExit, ordinaryStates, initialValues, argmaxAll(values, tolerance?), greedyActions, greedyPolicy,
	samePolicy, policyDifferences, maxChange, canReachExit, nextStates(mdp, s, a): Map<number, number>;

// gridworld.ts — grid worlds and grid text (slides 7–9; §3.16)
type GridAction = 'Up' | 'Down' | 'Left' | 'Right'; type Cell = { kind: 'open' | 'wall' } | { kind: 'exit'; value };
interface GridWorld { columns; rows; cells: Cell[] /* row by row from the top-left */; start }
interface GridSettings { stepReward; gamma; forward } interface GridMdp extends Mdp { world; cellOf; stateOf }
const GRID_ACTIONS /* tie order */, ARROWS, SLIPS, FOUR_BY_THREE_TEXT, FOUR_BY_THREE, FOUR_BY_THREE_SETTINGS,
	MAX_COLUMNS = 8, MAX_ROWS = 8, MAX_EXIT_VALUE = 100, MAX_GRID_TEXT = 600;
function parseGridWorld(text): { world: GridWorld | null; diagnostics }; function formatGridWorld(world): string;
function highlightGridWorld(text): HighlightToken[]; function gridMdp(world, settings): GridMdp; // states skip walls
function squareName(world, cell) /* "(3,1)" */, placeName(mdp, s) /* "+1" */, formatExitValue(v), columnOf, rowOf,
	cellAt(world, column, row) /* −1 outside */, moveFrom(world, cell, action) /* bumps stay put */;

// value-iteration.ts — slide 19; policy.ts — policy evaluation and iteration (slides 13–14, 24)
const DEFAULT_TOLERANCE = 1e-9, MAX_SWEEPS = 3000, DIVERGING_SWEEPS = 100, MAX_ROUNDS = 50;
function valueIteration(mdp, { tolerance?, maxSweeps?, initial? } = {}): ValueIterationResult;
// { sweeps: { index, values, change, changedMost, policy }[], converged, tolerance, policyStableFrom, diagnostics }
function convergenceWarnings(mdp): { diagnostics; diverges }; function finalValues(result), finalPolicy(result);
function evaluatePolicy(mdp, policy) /* exact; ±∞ if γ = 1 and it may never exit */, actionValues(mdp, values) /* Qπ */;
function policyIteration(mdp, initial, { maxRounds? } = {}): PolicyIterationResult;
// { rounds: { index, policy, values, q, changes, next }[], converged, diagnostics }
function improvePolicy(mdp, policy, q): { changes; next }; // PolicyChange { state, from, to, fromValue, toValue }
function formatPolicy(mdp, policy), parsePolicy(mdp, text) /* null if it does not fit */, reachesExit, properStates,
	solveLinear(a, b) /* Gaussian elimination; null when singular */;

// corridor.ts, game-show.ts, discount.ts, plan.ts, random.ts — slides 8, 12, 15–16, 20
interface CorridorSpec { squares; goal; stepReward; gamma } // SLIDE_CORRIDOR: 3, 10, 0, 0.9
const CORRIDOR_ACTIONS = ['Left', 'Right'], MIN_CORRIDOR = 1, MAX_CORRIDOR = 8; function corridorMdp(spec), corridorNames(n);
const SLIDE_GAME_SHOW /* { prize, p }[] */, MAX_QUESTIONS = 8, MAX_PRIZE = 10_000_000, MAX_REWARDS = 50;
function solveGameShow(questions): GameShowSolution; // { rows /* last question first */, total, value, diagnostics }
function discountWeight(gamma, k) /* γᵏ */, foreverTotal(gamma) /* 1/(1 − γ) */, discountedReturn(rewards, gamma);
function parseRewards(text): { rewards: number[] | null; diagnostics }; function allIntended(forward, moves);
function planDistribution(mdp, start, actions), seededRandom(seed) /* mulberry32 */, pick(probabilities, u);

// q-learning.ts — Q-learning and SARSA (slides 30–32, 62)
type UpdateRule = 'q-learning' | 'sarsa'; type AlphaSchedule = 'constant' | 'visits'; // visits: α = 1/N(s, a)
type ActionChoice = 'explore' | 'greedy' | 'tie' | 'fixed';
const MAX_EPISODES = 2000, MAX_EPISODE_STEPS = 500, DEFAULT_EPISODE_STEPS = 100, MAX_STEPS = 20_000;
function runQLearning(mdp, { alpha, alphaSchedule?, epsilon, episodes, seed, rule?, fixedAction?, maxEpisodeSteps?,
	maxSteps?, initialQ? }): QLearningRun; // { steps, episodes, final, truncated, options, diagnostics }
// QStep { index, episode, t, state, action, choice, move, next, reward, terminal, nextAction, old, nextValue,
//   target, tdError, alpha, value }; EpisodeInfo { index, first, last, exit, total }
function qUpdate(old, reward, nextValue, alpha, gamma): { target; tdError; value };
function replayExperiences(mdp, experiences, { alpha, initial? }): { steps; final };
// GivenExperience { state, action, next, move?, reward? }; one that does not fit the MDP throws RangeError
function qTableAt(mdp, run, upTo): { q; visits }; function episodeAt(run, index): EpisodeInfo | undefined;
function initialQ(mdp, q0 = 0), stateValue(mdp, q, s), valuesFromQ(mdp, q), policyFromQ(mdp, q);
function epsilonGreedyActionProbabilities(values, epsilon): number[]; // ε/n each, 1 − ε shared by exact ties
// bandit.ts — slot machines (slide 30)
interface Machine { name; average; plays } // SLIDE_MACHINES: A 0.40/20, B 0.55/3, C 0.30/2; MAX_BANDIT_PLAYS = 1000
function bestMachines(machines), epsilonGreedyProbabilities(machines, epsilon): number[];
function simulateBandit(machines, chances, { epsilon, plays, seed }): BanditRun; // { plays, machines, total, counts }

// policy-gradient.ts, preferences.ts — RL for language models (slides 37–52, 64–66); natural logs
function baselineAdvantage(G, b), tdAdvantage(r, gamma, vNext, v), pushDirection(A) /* 'up' | 'down' | 'none' */;
function ppoClip(ratio, advantage, epsilon): ClipPoint; // { ratio, unclipped, clipped, objective, flat }
function ppoCurve(advantage, epsilon, from = 0.4, to = 1.8, step = 0.05): ClipPoint[]; function clip(x, lo, hi);
function groupAdvantages(scores, spread = 'population' | 'sample'): { mean, std, centered, advantages, allEqual };
function sigmoid(x), negLogSigmoid(x), preferenceProbability(rA, rB), preferenceLoss(rChosen, rRejected);
function rlhfObjective(reward, kl, beta) /* reward − β·KL */, klDivergence(p, q) /* both normalized first */;
function dpoLoss({ beta, chosen: { policy, reference }, rejected }): DpoResult;
// DpoResult { chosenReward, rejectedReward, margin, probability, loss }
function overOptimization(x): { proxy; quality }; const QUALITY_PEAK = 1.6 / 0.56; // slide 47's illustrative curves
```

`rl/index.ts` re-exports all thirteen modules; the tools, their routes and the drills import only
`$lib/theory/rl`. `gridworld.ts` imports the `HighlightToken` type from `$lib/components/ui/types`.

### 4.15 Clustering (`theory/clustering/`)

```ts
// vector.ts — points, the distances of slide 23, means and medoids
type Vector = readonly number[]; type Metric = 'euclidean' | 'manhattan'; const METRICS, METRIC_NAMES;
function euclidean(a, b), manhattan(a, b), distance(a, b, metric?), squaredDistance(a, b, metric?): number;
function meanOf(points, members?): Vector;           // throws on an empty set
function medoidOf(points, members, metric?): number; // least total distance; −1 when empty
function sameVector(a, b): boolean; // random.ts: MAX_SEED = 99_999, seededRandom(seed) (mulberry32)

// text.ts — the points text format (§3.17)
interface PointsText { points: Vector[]; names: (string | null)[]; centroids: Vector[];
	xLabel: string | null; yLabel: string | null; matrix: number[][] | null } // full, symmetric
function parsePointsText(text, { centroids?, matrix?, maxPoints?, maxCentroids? } = {}):
	{ data: PointsText | null; diagnostics: Diagnostic[] };
function formatPointsText(data, { decimals?, matrixDecimals? /* 2 */, comment? } = {}): string;
function highlightPointsText(text), parseNumber(text), coordText(v), pointName(names, i), pointTag(names, i);
const MAX_POINTS = 500, MAX_CENTROIDS = 10, MAX_COORD = 1e6, MAX_NAME = 20, MAX_LABEL = 40, MAX_TEXT = 40_000;

// kmeans.ts — basic K-means (slide 17) with a step trace
type InitMethod = 'manual' | 'random' | 'kmeans++'; type StopRule = 'unchanged' | 'one-percent';
type EmptyClusterRule = 'keep' | 'farthest' | 'highest-sse'; type StopReason = StopRule | 'limit';
const INIT_METHODS, STOP_RULES, EMPTY_RULES, MAX_K = 10, MAX_ITERATIONS = 100, ONE_PERCENT = 0.01;
// KMeansSettings: { k, init, centroids? (manual), seed? (1) } & KMeansOptions { metric?, stop?, empty?,
//   maxIterations? (≤ 10 000), record? (default true) }
function runKMeans(points, settings): KMeansResult;  // seed or init steps, then kMeans
function kMeans(points, initial, options?): KMeansResult; // lines 2–5
// KMeansResult: { steps, initial, centroids, assignment, sizes, sse, clusterSse, iterations, reason,
//   history /* iteration, sseAssign, sseUpdate, changed, maxMove */, diagnostics }
// KMeansStep: seed { pick, point, draw, weights (D(x)²), total, probability, chosen, centroids }
//   | init { method, points, centroids } | assign { iteration, centroids, assignment, previous,
//   changed, sizes, sse, clusterSse } | update { …, moved, empty: EmptyFix[] } | stop { reason, … }
function kMeansPlusPlus(points, k, seed, metric?): SeedStep[]; function randomPoints(n, k, seed): number[];
function seedWeights(points, chosen, metric?), assignPoints(points, centroids, metric?): number[];
function closestCentroid(p, centroids, metric), clusterSizes(assignment, k), clusterMembers(assignment, k);
function clusterSse(points, assignment, centroids, metric?), sse(…), settingsDiagnostics(points, settings);

// evaluate.ts — silhouette (slide 51), elbow (slide 50), choosing k (KChoice { k, sse, silhouette, seed })
const SLIDE_50_SSE = [16535, 6850, 1843, 647, 584, 527, 475, 424];    // k = 1 … 8
function silhouette(points, assignment, metric?): SilhouetteResult; // points { a, b, s, … }, clusters, mean
function silhouetteValue(a, b), elbowIndex(values), elbowRatios(values);
function chooseK(points, { kMax? /* 8 */, runs? /* 10 */, metric?, stop?, empty? }): KChoice[];

// scaling.ts — slide 24
type Scaling = 'none' | 'z-score' | 'min-max'; const SCALINGS; interface FeatureScale { center; spread }
function scaleFeatures(points, scaling): { points; scales; constant /* features with spread 0 */ };
function featureScales(points, scaling), applyScales(p, scales), unscale(p, scales);

// hierarchical.ts — agglomerative clustering (slide 34) with a step trace
type Linkage = 'min' | 'max' | 'average' | 'centroid' | 'ward'; const LINKAGES, LINKAGE_NAMES;
const MAX_HIER_POINTS = 30; function linkageUsesCoordinates(l): boolean; // centroid, ward
function agglomerate({ distances, points } /* HierInput; either may be null */, linkage): HierResult;
// HierResult: { linkage, n, clusters /* points 0 … n−1, then one per merge */, merges, steps, root,
//   order /* dendrogram leaves */, base /* point-to-point matrix */, diagnostics }
// HCluster { id, members, left, right, height, formed }; Merge { step, left, right, cluster, height, ties }
// HierStep { kind /* init, merge, update, done */, merge, active, matrix, updates?: EntryUpdate[] }
// EntryUpdate { other, value, parts /* MIN, MAX: the two old entries; average: every pair */ }
function hierDiagnostics(input, linkage), clusterProximity(linkage, a, b, base, points?);
function crossDistances(a, b, base), euclideanMatrix(points), wardIncrease(na, ca, nb, cb);
function leafOrder(clusters, root), cutClusters(result, k), cutAssignment(result, k);
function cutRange(result, k): [number, number] | null; // null: no single height gives k clusters
function shortNames(names): string[]; function clusterLabel(members, short, max?): string; // "{3,6}"

// dbscan.ts — DBSCAN (slide 46) with a step trace; kDistances sorts largest first (slide 47)
type PointKind = 'core' | 'border' | 'noise'; const MIN_PTS_MAX = 50;
function dbscan(points, { eps, minPts, metric? }): DbscanResult;
// { eps, minPts, neighbors, kinds, cluster /* null: noise */, clusters, via, links, steps }
// DbscanStep: count { point, neighbors, core } | label { point, label, via }
//   | cluster { cluster, core, links } | attach { point, cluster, via } | done { clusters, noise }
function epsNeighbors(points, i, eps, metric?), withinEps(d, eps), kDistances(points, k, metric?);

// lecture-data.ts — SLIDE_18_POINTS (150), _CROSSES, _INITIAL, _PANELS, _SIZES; TWENTY_NAMES, _POINTS,
//   _GROUPINGS (7–8); SIX_NAMES, _POINTS, _DISTANCES (41, printed); DBSCAN_NAMES, _POINTS, DBSCAN_EPS = 1,
//   DBSCAN_MIN_PTS = 4 (46); SILHOUETTE_I, _OWN, _NEAREST, _FARTHER; SLIDE_51 = { a: 1.05, b: 2.55, s: 0.59 }
```

`clustering/index.ts` re-exports every module (each settings union also has an
`is…` guard: `isMetric`, `isInitMethod`, `isStopRule`, `isEmptyClusterRule`,
`isScaling`, `isLinkage`; `StopReason` and `PointKind` have none); the
tools and drills import only `$lib/theory/clustering`. `text.ts` imports the
`HighlightToken` type from `$lib/components/ui/types`.

## 5. UI contracts

### 5.1 Tool pages

Every tool page renders inside `ToolPage` (`$lib/components/ui/ToolPage.svelte`,
props `tool`, `actions?` snippet next to "Copy link", `shareable?`) with its
`ToolMeta` from `$lib/tools/catalog/<slug>` (its `summary` may use the inline
markup of §5.4; the meta description gets `plainText`, and
`tools/registry.spec.ts` checks every summary), and keeps its user-editable
state in the URL hash through `$lib/url-state` so the "Copy link" button
reproduces the exact view:

```ts
let state = $state({ graph: '…', strategy: 'astar' }); // JSON-serializable
syncToHash(() => state, { onLoad: (v) => Object.assign(state, v), validate }); // delay? (default 250)
```

- The hash is `v1.` plus lz-string compressed JSON (`encode`/`decode`).
  Anything else (plain anchors, other versions, corrupt text) decodes to
  null, and `validate` rejects values of the wrong shape; either way the page
  keeps its current state.
- The hash is read on mount and on `hashchange`, and written (debounced, hash
  only, no history entry) when the state changes; an untouched page keeps a
  clean URL. If an in-page anchor replaces the hash, the state is put back.
  `CopyLinkButton` calls `flushHash()` before copying. One `syncToHash` per
  page, called during component initialisation.
- Each tool's `state.ts` holds its hash state: the shape, a default, a
  validator passed as `validate` (`isSavedSearchState` and the like: every
  field optional except what a link must carry, each checked for type and
  range), and a `complete…` function that fills in the defaults. The saved
  state accepts the tool's `LinkStates` shape (§5.2).
- Prerendering: share links like `/search#v1.…` appear in page content, and
  the prerenderer would report `v1.…` as a missing element id. The
  `prerender.handleMissingId` hook in `vite.config.ts` ignores ids starting
  with `v1.`; any other missing anchor fails the build.

Link to a tool with `toolHref(slug)` from `$lib/site`.

### 5.2 Cross-tool links

`$lib/tools/links.ts` lists the state each tool accepts in its URL hash.
Build a link with `toolLink('search', { graph })`; it returns `null` when the
target tool is not registered, so hide the link in that case (prerendering
fails on links to pages that do not exist). A tool's own saved state must
accept its `LinkStates` shape (extra fields are allowed).

```ts
interface LinkStates {
	search: {
		graph: string; // graph text (formatGraphText)
		strategy?: StrategyId;
		mode?: RepeatMode;
		weight?: number; // weighted A* α
		depthLimit?: number; // DLS limit, or the largest IDS limit
		goalTest?: 'expand' | 'generate';
	};
	heuristics: { graph: string };
	strategies: { graph?: string; mode?: RepeatMode };
	'state-spaces': { problem?: 'vacuum' | 'romania' | 'puzzle' | 'robot'; squares?: number };
	'eight-puzzle': { start: string; goal?: string }; // nine digits, 0 = blank
	grid: {
		grid: string; // grid text (encodeGrid)
		algorithm?: GridAlgorithm; // 'bfs' | 'dfs' | 'ucs' | 'greedy' | 'astar' | 'wastar'
		compare?: GridAlgorithm | null;
		diagonal?: boolean;
		heuristic?: GridHeuristic;
		weight?: number;
	};
	environments: { preset?: string };
	vacuum: {
		program?: 'reflex' | 'reflex-state' | 'random' | 'table';
		initial?: string; // vacuum state name, e.g. "A DD"
		measure?: 'clean-squares' | 'clean-minus-moves';
	};
	approaches: { approach?: ApproachId };
	history: { era?: string | null };
	minimax: { tree: string; algorithm?: 'minimax' | 'alphabeta' }; // tree: game tree text
	'tic-tac-toe': { board?: string }; // nine characters X / O / . row by row
	rbfs: { graph?: string }; // graph text with h values
	lisp: { code?: string; exercise?: string }; // editor code, or an exercise id to open
}
```

The tools of the second half of the course (constraint satisfaction through
reinforcement learning) all accept `{ preset }`, a preset id from the tool's
`presets.ts`, and the fields below, documented next to their types in
`links.ts`:

| Tool                      | Fields besides `preset`                                                                                                                                           |
| ------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `csp`                     | `problem`, `text`, `assignment`                                                                                                                                   |
| `backtracking`            | `text`, `variableOrdering`, `valueOrdering`, `inference`, `first`, `step`                                                                                         |
| `arc-consistency`         | `text`, `algorithm`, `arcs`, `revisit`, `split`                                                                                                                   |
| `csp-structure`           | `mode`, `text`, `root`, `cutset`                                                                                                                                  |
| `min-conflicts`           | `board`, `mode`, `seed`, `columns`                                                                                                                                |
| `probability`             | `table`, `tab`                                                                                                                                                    |
| `bayes-rule`              | `h`, `e`, `prior`, `likelihood`, `falseAlarm`                                                                                                                     |
| `naive-bayes`             | `source`, `corpus`, `k`, `message`                                                                                                                                |
| `bayes-net`               | `network`, `tab`, `xs`, `ys`, `given`                                                                                                                             |
| `classifiers`             | `tab`, `data`, `query`, `k`, `tie`, `w`, `b`                                                                                                                      |
| `evaluation`              | `tab`, `records`, `matrixMode`, `counts`, `folds`, `n`, `split`, `shuffle`                                                                                        |
| `overfitting`             | `tab`, `family`, `noise`, `seed`                                                                                                                                  |
| `k-means`                 | `points`, `k`, `init`, `seed`, `metric`, `scaling`, `step`                                                                                                        |
| `hierarchical-clustering` | `points`, `linkage`, `k`, `step`                                                                                                                                  |
| `dbscan`                  | `points`, `eps`, `minPts`, `metric`                                                                                                                               |
| `decision-tree`           | `view`, `data`, `tree`, `algorithm`, `measure`                                                                                                                    |
| `ensembles`               | `view`, `n`, `eps`, `data`                                                                                                                                        |
| `random-forest`           | `view`, `data`, `trees`, `m`, `bootstrap`, `seed`                                                                                                                 |
| `neuron`                  | `x`, `w`, `b`, `activation`, `table`, `lineW1`, `lineW2`, `lineB`                                                                                                 |
| `neural-network`          | `tab`, `weights`, `names`, `scores`, `temperature`, `correct`, `dataset`, `points`                                                                                |
| `gradient-descent`        | `start`, `alpha`, `steps`, `examples`, `batch`, `epochs`                                                                                                          |
| `tokenizer`               | `text`, `merges`, `tie`, `naming`, `input`, `count`                                                                                                               |
| `decoding`                | `dist`, `kind`, `method`, `temperature`, `k`, `p`, `seed`, `prompt`, `maxTokens`, `pairs`                                                                         |
| `attention`               | `input`, `scale`, `sentence`, `row`, `view`, `scores`                                                                                                             |
| `mdp`                     | `world`, `stepReward`, `gamma`, `forward`, `algorithm`, `policy`, `step`, `square`, `corridorSquares`, `corridorGoal`, `corridorGamma`, `corridorReward`, `panel` |
| `q-learning`              | `problem`, `world`, `stepReward`, `gamma`, `forward`, `corridorSquares`, `corridorGoal`, `corridorGamma`, `behavior`, `alpha`, `epsilon`, `episodes`, `seed`      |
| `rlhf`                    | `scores`                                                                                                                                                          |

Text fields use the formats of §3.10–§3.17 (for example `bayes-net`'s
`network` is network text, `decision-tree`'s `data` is data text). The review
pages link only through these states, and the final page's spec checks that
every link on its sheet goes to a registered tool and that every preset it
names exists.

### 5.3 Search components (`$lib/components/search/`)

- `StateGraph.svelte` draws a `WeightedGraph` per §3.2. Nodes without
  positions are placed by `layoutGraph`. Zoom with the buttons, Ctrl/⌘ +
  wheel, a pinch, or (focused) `+`/`-`; pan by dragging or with the arrow
  keys; "fit" or `0` refits. The view refits when the graph changes, not when
  only the highlight does. Props:
  - `graph`, `start?`, `goals?`, `heuristic?` (h by state name, drawn next to
    each state);
  - `highlight?: GraphHighlight`, state names by status: `current`,
    `frontier`, `explored`, `path` (states in order; the edges between them
    are highlighted), `dropped`, `cutoff`; `graphHighlightAt` builds it from a
    search step;
  - `nodeShape?` (`'circle'` or `'square'`), `showCosts?` (default true),
    `height?` (default 420), `autoHeight?` (default true: shrink to the
    graph's height on narrow screens), `legend?`, `class?`;
  - `onnodeclick?(id)` makes states focusable buttons; `selected?` draws a
    selection ring;
  - `edgeLabel?(edge, index)`: a label per edge instead of the cost (`null`
    for none); every edge is then drawn separately. `loopSide?(edge, index)`
    puts a self-loop on the `'top'`, `'right'`, `'bottom'` or `'left'`;
  - `nodeBox?: { width, height }` draws states as boxes, and the
    `nodePicture?` snippet draws inside each one (it receives a `NodeFrame`:
    `id`, `x`, `y`, `width`, `height` in px);
  - `ariaLabel?` (default: a generated summary); `describeNode?(id, words)`
    replaces a state's accessible name (default: name, h, and the status
    words such as "being expanded"); `statusText?` gives the page's own words
    per legend key, e.g. `{ dropped: 'Overestimates h*' }`, used in the legend
    and, lower-cased, in the states' names.
- `SearchTree.svelte` draws the search tree of a `SearchResult` up to a step,
  per §3.2. Positions are stable (the step's iteration is laid out once with
  `tree-layout.ts`), nodes created after `step` are hidden, and only the
  current IDS iteration is drawn. Props: `result`, `step`, `annotation?`
  (`'none'`, `'g'`, `'h'`, `'f'`, `'fgh'`; default
  `defaultAnnotation(strategy)`), `showCosts?`, `maxNodes?` (default 600, the
  first nodes by id), `goals?` (state keys drawn with a goal outline),
  `label?(node)`, `ariaLabel?`, `maxHeight?` (default 560), `legend?`,
  `class?`.
- `FrontierView.svelte` shows the frontier after a step in pop order with
  priorities (`priorityLabel`), the queue name (§3.1), and the explored set.
  Props: `result`, `step`, `label?(node)`, `maxChips?` (default 60, then
  "+N more"), `showExplored?` (default: graph search), `level?` (heading
  level, default 3), `class?`.
- `StatusLegend.svelte`: `items` (legend keys from `graphLegend` or
  `treeLegend`), `shape?` (`'circle'`, `'square'`, `'pill'`), `labels?`
  (caption overrides), `class?`.
- `describe.ts`: `describeStep(result, index, opts?)` (§3.3),
  `describeResult(result, opts?)`, `strategyName`, `strategyShort`,
  `queueName`, `prioritySymbol`, `priorityLabel`, `priorityPhrase`,
  `annotationText`, `defaultAnnotation`, `formatNumber` (up to two decimals,
  `∞`), `formatCount`. `opts.label` overrides node names.
- `tree-view.ts`: what the components show at a step. `clampStep`,
  `iterationAt`, `iterationNodes`, `frontierOrder` (pop order, rebuilt when
  no snapshot was recorded), `exploredAfter`, `labelsByKey`, `currentNode`,
  `solutionPathAt`, `statusesAt` (`TreeNodeStatus`: `current`, `goal`,
  `frontier`, `expanded`, `cutoff`, `dropped`, `replaced`, `generated`),
  `countStatuses`, and `graphHighlightAt(result, step)`.
- `legend.ts`: `LegendKey`, `LEGEND_ORDER`, `LEGEND_TEXT`, `graphLegend`,
  `treeLegend`, `GraphHighlight`, `GRAPH_STATUS_WORDS`, `statusWord`.
- `tree-layout.ts`: tidy-tree layout (Buchheim, Jünger and Leipert),
  `layoutTree(nodes, rootId, opts)` with `opts.width(id)` and optional gaps
  and row height; returns `{ pos, width, height, depth }`. Iterative and
  linear. `tree-scene.ts`, `graph-scene.ts` and `geometry.ts` compute the
  drawings in pixels so the components only render.

Every helper module has a spec. `index.ts` exports the components,
`describe.ts`, `tree-layout.ts`, `tree-view.ts`, `legend.ts`, and the types
`LoopSide`, `NodeFrame`, `NodeShape`.

### 5.4 UI kit (`$lib/components/ui/`)

`Button`, `IconButton`, `Toggle`, `SegmentedControl`, `Tabs`, `Panel`,
`Callout`, `Badge`, `Kbd`, `Select`, `NumberField`, `TextField`, `CodeEditor`
(monospace textarea with line numbers, highlighting, and diagnostic markers),
`ProblemStatus` (announces `summarizeDiagnostics` output), `StepControls` +
`Stepper` class (`stepper.svelte.ts`; `stepperKeys` attachment: ←/→ step,
Home/End, Space play/pause), `PresetMenu` (grouped `Preset<T>`s with
citations), `CitationTag`, `CopyLinkButton`, `ToolPage`, `Disclosure`
(answers to slide questions), `Icon` (see its list for names). Tones
(`toneStyle`, `Tone`): `active`, `accept`, `reject`, `info`, `explored`,
`heuristic`, `muted`, `accent`, or a number for the categorical palette
`--tok-0…5`. `index.ts` exports the components, the stepper, the tone
helpers and the shared types (`Preset`, `Tone`, `HighlightToken`, `Size`).

`RichText` renders prose that carries the inline markup of `rich-text.ts`, so
text in `.ts` modules stays plain strings: `**bold**`, `` `code` ``
(identifiers such as `max_depth`, and formulas), `X_{ij}` subscripts and
`e^{z}` superscripts. Marks nest only inward (bold may hold code, code may
hold sub- and superscripts, those may hold each other). A bare `_` or `^` is
shown as typed, so notation is never written raw in text that reaches the
page: use the markup, Unicode sub- and superscripts where every character
exists (`xᵢ`, `bᵈ`), or `<sub>`/`<sup>` in a template. Where markup cannot go
(attributes, `<option>` labels, SVG text) use Unicode, words, or
`plainText(text)`, which drops the marks. `richProblems(text)` lists marks
left open and notation typed raw (with `{ code: true }`, for preformatted
text, only sub- and superscripts); specs use it to keep text clean.
`exponentMarkup(text)` turns the plain-text exponents of older strings
(`b^(d/2)`, `b^⌈d/2⌉`) into the markup. Marks nested more than eight deep are
read as text. `CitationTag` has a `quiet` form (small plain text that follows
a sentence instead of a pill) and a `slideOnly` form ("slide 12", with the
deck title kept for screen readers) for cards whose deck is named once.

### 5.5 Game trees (`$lib/components/games/`)

- `GameTree.svelte` draws a `GameTree` per §3.9 from a per-step
  `display: GameTreeDisplay` — `status` per node, `labels` (value or `≥`/`≤`
  bound beside each node), `current`, `bounds` (α and β of the call being
  processed), `emphasis` (an edge just returned from or chosen), `cut`
  (children whose edges were pruned), and `best` (the root's best child).
  Other props: `order` (multi-player trees: squares in each player's color and
  colored tuples), `actions` (edge labels), `ariaLabel`, `maxHeight`,
  `legend`. Zoom and fit; level labels stay visible while the tree scrolls.
- `game-tree-scene.ts` (layout), `summary.ts` (legend and text summary), and
  `types.ts` are pure and tested.

### 5.6 Review pages (`$lib/components/review/`)

The midterm and final review pages share one page component; each page
supplies its sheet, its `<svelte:head>`, and snippets. A card shows little
and opens on request: the key points and the links into the tools are always
visible, and everything else sits in a `Fold`.

- `types.ts`: a sheet is `ReviewSection<I>[]` (`id`, `number`, `title`,
  `items`); an item (`ReviewItem<P, E>`) has `id` (also the checklist key and
  element id), `letter`, `title` (the sheet's own wording), optional `short`
  (the card's heading and the navigation entry; the title is then shown under
  it in small type), `facts: Fact[]` (the key points: text + optional
  citation), `details?: Fact[]` (examples, numbers, secondary points),
  optional `extra: E` (the page renders it), `examples: ToolExample[]`
  (`{ slug, state, label, note? }`, typed by `LinkStates`),
  `questions?: SlideQuestion[]` (question, answer, citation), `practice?: P`,
  and `note?`. `PointGroup` (`label`, `weight` as the sheet gives it,
  `sections`) groups sections into parts of the exam; `TableRow`/`Term` serve
  `ReviewTable`/`TermList`. All of this text may use the inline markup (§5.4).
- `ReviewPage.svelte` (generic over the item type): props `title`, `lede`,
  `sections`, `groups`, `groupsLabel`, `storageKey`, `questionsLabel`, and
  snippets `intro`, `extra(item)`, `practice(item)` plus
  `practiceTitle(item)`. It renders the overall progress with the progress
  per part in a disclosure, "Next unchecked topic", "Hide checked topics",
  "Show all details" (opens every fold that follows it), "Clear check marks"
  (confirmed with "Clear" or "Keep"), the topic navigation (side column on
  wide screens, a disclosure on narrow ones), and a `TopicCard` per item.
  Checking a topic off moves focus to the next card's heading (or to the
  section's "all done" line). On reload or back/forward it scrolls back to
  the card that was at the top (`sessionStorage`, `<key>:anchor`), since
  folds opened from the stored settings change the page height.
- `TopicCard.svelte`, top to bottom: heading, the sheet's wording, the
  card's main lecture deck, and the check-off box; the key points; folds for
  "More detail" and the page's extra content; "In the tools" links (dropped
  when `toolLink` returns `null`); folds for the questions (each answer in a
  `Disclosure`, rendered when opened) and the practice drill. Prose is capped
  at 68 characters a line; citations use the quiet form, and the slide-only
  form when they cite the card's main deck. `citations.ts` (pure, tested)
  picks that deck (`mainDeck`, `cardDeck`) and the one citation a whole
  table shares (`sharedCitation`), which the table then shows once.
- `Fold.svelte`: a row with a label and, at its end, a count or kind ("8
  terms", "table", "pseudocode"). Text content is rendered while the fold is
  closed, so find-in-page reaches it; the practice fold renders when first
  opened and does not follow "Show all details". The page's setting reaches
  the folds through context (`setReviewView`).
- `TermList`, `ReviewTable`, `CodeBlock`: glossaries, comparison tables
  (rows become blocks when the table's own width is under 720px, a container
  query), and preformatted text (scroll shadows mark hidden overflow);
  `CodeBlock` with `scripts` reads sub- and superscripts only. The midterm's
  extra content (environment types, strategy tables, glossary, Lisp forms)
  sits in folds the same way.
- `checklist.ts` (pure, tested) reads and writes `{ v: 1, checked,
hideChecked, showDetails }`, ignoring unknown ids (`showDetails` is absent
  in older data and reads as false); `checklist.svelte.ts` (`Checklist`)
  keeps it in `localStorage` under the page's key and follows `storage`
  events from other tabs.
- The final sheet keeps a reading budget, checked per section by
  `final/sections/readability.spec.ts` (`LIMITS`; lengths without markup):
  2–6 key points per item, each opening with a bold lead of at most 40
  characters and at most 190 characters long (section mean at most 150); at
  most 8 details of at most 230; answers at most 280; glossary meanings at
  most 190; table cells at most 150; a heading of at most 34; bold only for
  leads; no raw `_` or `^`; section and topic titles in plain text. A
  table's `caption` and a worked example's `label` are short names; remarks
  on sources go in their `note`. Drill titles are plain text and their
  descriptions pass `richProblems` (`final/practice/index.spec.ts`).
- Drills grade answers with the engines (feedback in an `aria-live` callout)
  and keep no URL state. All but the midterm's `PropertiesQuiz` (one fixed
  strategy table; "Show answers" fills it in) draw a problem from a seed
  ("New problem" moves to the next seed) and show the worked answer on
  "Show answer", with citations on the final page. Of the midterm drills,
  `SearchDrill` and `GameDrill` take the strategy or focus they drill as a
  prop. Final drills need no props (`AttentionDrill` has an optional
  `scale`), give one feedback line per part without the answer, mark wrong
  fields (`aria-invalid`, except the CSP and probability drills, which only
  outline them), and link to the tool opened on the same problem (the
  parameter-count drill only for Boolean networks); they are listed in
  `final/practice/index.ts`, and the final `sheet.spec.ts` checks that every
  drill is used once and that every link on the sheet names a registered
  tool and, when it names a preset, one that exists.

## 6. Quality bar

- `npm run lint`, `npm run check`, `npm test`, `npm run build` all pass (CI
  runs them on every pull request).
- Engine: unit tests for every exported function, including golden tests that
  reproduce the slide artifacts exactly. Logic in components lives in pure
  `.ts` modules with tests; a fixed bug gets a failing test first.
- UI: works at 360 px wide and on desktop, in light and dark themes, with
  keyboard only. No console errors or warnings.
- Prerendering: every route must prerender (no `window`/`document`/
  `localStorage` access at module top level; read the URL hash in
  `onMount`/`$effect`).
- Browser storage: the only data the site stores is the theme
  (`cmsc450-theme`) and the review checklists (`cmsc450-midterm-checklist`,
  `cmsc450-final-checklist`, each `{ v: 1, checked, hideChecked,
showDetails }`), plus, for the current tab only (`sessionStorage`), the
  card at the top of each review page (`<checklist key>:anchor`). All are
  read in `onMount` (the theme also by the inline script in `app.html`, before
  first paint) and wrapped in `try`/`catch`; missing or corrupt data
  reads as the default.
- URL state: "Copy link" reproduces the view, reloading restores it, and
  hashes that fail `validate` (garbage, old shapes) are ignored without
  errors.
- Heavy computation never freezes the page: 8-puzzle solvers run in a Web
  Worker (`eight-puzzle/solver.worker.ts`); every other search runs under a
  node budget (`maxExpansions`/`maxNodes`), and typed input is capped
  (`MAX_STATES`, `MAX_EDGES`, `MAX_GRID_SIDE`). A run is recomputed when its
  inputs change, not per step.
