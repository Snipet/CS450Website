# CMSC450 AI Tools

Interactive, browser-only tools for CMSC450 (artificial intelligence): definitions and history
of AI, rational agents and task environments, search problems, uninformed and informed search,
adversarial search in games, a Lisp evaluator, constraint satisfaction, probability and Bayesian
networks, machine learning (classifiers, evaluation, clustering), decision trees and ensembles,
neural networks, large language models, Markov decision processes, and reinforcement learning.

The site is a fully static [SvelteKit](https://svelte.dev/docs/kit) (Svelte 5) app, prerendered
with `@sveltejs/adapter-static` and deployed to Cloudflare Pages through its GitHub integration.

## Tools

| Topic                             | Tool (route)                                              | What it does                                                                                                                                                    |
| --------------------------------- | --------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Introduction                      | Approaches to AI (`/approaches`)                          | The four definitions of AI, the Winograd schema questions, and a board that sorts AI applications into the approaches.                                          |
| Introduction                      | AI history (`/history`)                                   | The eras of AI from 1943 to the present on one timeline, with the AI winters and dated events from the lecture.                                                 |
| Rational agents                   | Vacuum-cleaner agent (`/vacuum`)                          | Runs the reflex vacuum agent and other agent programs step by step, scores them, and compares their average scores.                                             |
| Rational agents                   | Task environments (`/environments`)                       | Compares environments along the seven environment types, with PEAS descriptions and the matching course methods.                                                |
| Solving problems by searching     | State spaces (`/state-spaces`)                            | The example problems as search problems: state spaces, successor functions, and a BFS or UCS grown from the start.                                              |
| Solving problems by searching     | Tree and graph search (`/search`)                         | Runs BFS, DFS, DLS, IDS, UCS, greedy, A\*, and weighted A\* on a graph step by step, with the tree and the frontier.                                            |
| Solving problems by searching     | Comparing search strategies (`/strategies`)               | The properties table of the slides, BFS, DFS, IDS, UCS, greedy, A\*, and weighted A\* side by side on one problem, and node counts.                             |
| Informed search                   | Heuristics (`/heuristics`)                                | Checks a heuristic against h\*(n), every edge for consistency, dominance and max, and the paths A\* returns with it.                                            |
| Informed search                   | 8-puzzle (`/eight-puzzle`)                                | Slides tiles, computes h1 and h2, checks solvability, and solves any board with BFS, IDS, greedy, A\*, and weighted A\*.                                        |
| Informed search                   | Path finding on a grid (`/grid`)                          | Runs BFS, DFS, UCS, greedy, A\*, and weighted A\* on a grid with drawn walls, one expansion at a time or side by side.                                          |
| Informed search                   | Recursive best-first search (`/rbfs`)                     | RBFS step by step on a graph: the recursion with each call's f_limit and backed-up f values, the pseudocode line, and counts next to A\*.                       |
| Games                             | Minimax and alpha-beta pruning (`/minimax`)               | Minimax values on a game tree, alpha-beta search step by step with α, β, and pruning, move ordering, depth cutoffs, and multi-player back-up.                   |
| Games                             | Tic-tac-toe (`/tic-tac-toe`)                              | Plays against minimax, alpha-beta, or depth-limited search; shows every move's minimax value, the game tree, node counts, and a weighted evaluation function.   |
| Lisp                              | Lisp evaluator (`/lisp`)                                  | Evaluates a Common Lisp subset with TRACE-style call traces and checks exercises: predicting what expressions return and writing basic functions.               |
| Constraint satisfaction           | Constraint satisfaction problems (`/csp`)                 | Map coloring, n-queens, cryptarithmetic, Sudoku, scheduling, and a crossword as CSPs; checks an edited assignment and counts the solutions.                     |
| Constraint satisfaction           | Backtracking search for CSPs (`/backtracking`)            | Steps through RECURSIVE-BACKTRACKING with MRV, degree, LCV, forward checking, or MAC: the search tree, the domains after each assignment, and counts.           |
| Constraint satisfaction           | Arc consistency (`/arc-consistency`)                      | Traces arc consistency on a constraint network (arcs ⟨X, c⟩, TDA, domain splitting) or as AC-3 (arcs X → Y), with the values each arc deletes.                  |
| Constraint satisfaction           | CSP structure (`/csp-structure`)                          | Runs the tree-structured CSP algorithm (backward removal, forward assignment) and cutset conditioning, with the running time of each.                           |
| Constraint satisfaction           | Min-conflicts local search (`/min-conflicts`)             | Runs min-conflicts on n-queens: each square's conflicts, the conflicted column chosen and its new row, h after each move, and local minima.                     |
| Uncertainty and Bayesian networks | Probability distributions (`/probability`)                | Marginals, conditional distributions by select and renormalize, event probabilities, the chain rule, and independence checks on an editable joint table.        |
| Uncertainty and Bayesian networks | Bayes’ rule (`/bayes-rule`)                               | Bayes' rule step by step as on the slides: the evidence by the law of total probability, the posterior, a probability tree, and natural frequencies.            |
| Uncertainty and Bayesian networks | Naïve Bayes (`/naive-bayes`)                              | Trains a bag-of-words classifier with add-k smoothing, or takes slide 26's spam parameters, and classifies a message word by word with products and logs.       |
| Uncertainty and Bayesian networks | Bayesian networks (`/bayes-net`)                          | Draws a network with its CPTs; independence by active and blocked paths, parameter counts, the joint product, inference by enumeration, and variable orderings. |
| Machine learning                  | Nearest neighbors and linear classifiers (`/classifiers`) | Classifies a point with k-NN step by step (neighbors, vote, regions), draws sgn(w · x + b) with its errors, and computes class scores W x + b.                  |
| Machine learning                  | Evaluating classifiers (`/evaluation`)                    | Splits data into training, validation, and test sets, steps through the experimentation cycle, k-fold CV, and grid search, and tallies confusion matrices.      |
| Machine learning                  | Overfitting and underfitting (`/overfitting`)             | Training and validation error at each complexity of a tree, k-NN, or polynomial; a line vs. 1-NN given more data; and the mammal trees M1 and M2.               |
| Machine learning                  | k-means clustering (`/k-means`)                           | Runs k-means step by step with manual, random, or k-means++ initial centroids, scaling, and empty-cluster rules, and compares k by elbow and silhouette.        |
| Machine learning                  | Hierarchical clustering (`/hierarchical-clustering`)      | Merges clusters step by step under MIN, MAX, group average, centroid, or Ward linkage, with the updated proximity matrix, the dendrogram, and its cut.          |
| Machine learning                  | DBSCAN (`/dbscan`)                                        | Labels points as core, border, or noise for Eps and MinPts, links core points into clusters step by step, and plots sorted k-distances for choosing Eps.        |
| Decision trees and ensembles      | Decision trees (`/decision-tree`)                         | Builds trees with ID3 or Hunt’s algorithm step by step with gain tables, classifies records, lists rules, prunes on validation data, draws decision regions.    |
| Decision trees and ensembles      | Ensemble methods (`/ensembles`)                           | Computes the error of a majority vote and steps through bagging and AdaBoost with decision stumps on the slides’ data: samples, weights, ε, α, and the votes.   |
| Decision trees and ensembles      | Random forests (`/random-forest`)                         | Grows a forest tree by tree on bootstrap samples with m random features per split, votes on records, and plots test and out-of-bag error against trees and m.   |
| Neural networks                   | A single neuron (`/neuron`)                               | Computes a neuron's output through sgn, sigmoid, or ReLU, checks a line against a two-input Boolean function, and steps through the perceptron rule.            |
| Neural networks                   | Neural networks (`/neural-network`)                       | Runs the slide 9 XOR network neuron by neuron, plots activations and their slopes, computes softmax and cross-entropy, and trains with backpropagation.         |
| Neural networks                   | Gradient descent (`/gradient-descent`)                    | Steps through gradient descent on loss = w² for any learning rate, from crawling to diverging, and counts the weight updates per epoch for a batch size.        |
| Large language models             | Next-token prediction and decoding (`/decoding`)          | Runs predict, pick, append on a toy next-token model, picks tokens by greedy, sampling, temperature, top-k or top-p, and computes the cross-entropy loss.       |
| Large language models             | Tokens and byte-pair encoding (`/tokenizer`)              | Traces byte-pair encoding merge by merge with pair counts and ties, tokenizes new text with the learned merges, and shows embeddings and position vectors.      |
| Large language models             | Attention and the transformer block (`/attention`)        | Computes attention for one query step by step (with or without √d_k) and the causal-mask matrix of a sentence; lays out the transformer block and GPT sizes.    |
| MDPs                              | Markov decision processes (`/mdp`)                        | Runs value iteration on the 4×3 world sweep by sweep with any square's Bellman backup, policy iteration, step-reward policies, the corridor and the game show.  |
| Reinforcement learning            | Q-learning (`/q-learning`)                                | Steps through Q-learning and SARSA one experience at a time on the corridor and the 4×3 world with seeded ε-greedy moves, and ε-greedy slot machines.           |
| Reinforcement learning            | Reinforcement learning for language models (`/rlhf`)      | Maps an LLM answer onto an RL episode and computes the reward model, reward − β·KL, advantages, PPO clipping, GRPO, and the DPO loss on the slides' numbers.    |

Reference pages: notation and conventions (`/notation`); lectures (`/lectures`), which lists
each deck with the tools that cite it and the slides they cite; the midterm review
(`/midterm`), which goes through the review sheet topic by topic with the facts from the
slides, links into the tools, practice problems graded by the engines (expansion orders,
admissibility and consistency, minimax and alpha-beta, the strategy table), and a checklist
saved in the browser's localStorage; and the final review (`/final`), the same for the final
review sheet, with practice problems for arc consistency, ordering heuristics, Bayes' rule,
independence in Bayesian networks, parameter counts, confusion matrices, cross-validation,
k-means, agglomerative clustering, ID3, ensemble votes, neurons, softmax, decoding, attention,
value iteration, and Q-learning. A review card shows a few short key points; further detail,
glossaries, tables, worked examples, questions, and practice open on request. Each tool is
registered by a file in `src/lib/tools/catalog/`.

## Development

```sh
npm install
npm run dev          # local dev server
npm run check        # svelte-check / TypeScript
npm run lint         # prettier --check + eslint
npm run format       # fix Prettier issues
npm test             # vitest unit tests
npm run build        # static build into ./build
npm run preview      # serve the production build locally
```

Node 22 or later (`.nvmrc`). Read [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md) before changing
code: it defines the notation, the engine API, the UI contracts, and the quality bar.

## Workflow and deployment

- Work happens on feature branches (`feat/…`, `fix/…`, `chore/…`, `docs/…`) and lands on `main`
  through pull requests (squash merge).
- CI (`.github/workflows/ci.yml`) runs lint, type-check, unit tests, and a production build on
  every pull request and on pushes to `main`.
- Cloudflare Pages is connected to this repository: every push runs `npm run build` and
  publishes `build/`. `main` goes to production; other branches get preview URLs, which
  Cloudflare posts on their pull requests. There are no deploy scripts. Setup and settings are
  in [docs/DEPLOYMENT.md](docs/DEPLOYMENT.md).

## Project layout

```
src/
  app.css                 design tokens (light/dark), base styles
  lib/
    site.ts               site metadata and navigation
    lectures.ts           lecture decks and citations
    url-state.ts          share-link state in the URL hash
    theory/               engine: search, graphs, 8-puzzle, grids, agents, games, Lisp, CSPs,
                          probability, learning, clustering, trees, neural nets, LLMs, RL
                          (pure TS + tests)
    components/           layout, UI kit, search and game-tree visualizations, review pages
    tools/                tool registry, catalog, cross-tool links, tool-specific code
  routes/                 home, notation, lectures, midterm and final review, one page per tool
                          (all prerendered)
static/                   _headers (Cloudflare Pages response headers), robots.txt
docs/                     architecture and deployment notes
vite.config.ts            SvelteKit and Vitest configuration
```
