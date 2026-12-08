/**
 * Examples from the Probability Review, Bayesian Inference and Naïve Bayes,
 * and Bayesian Networks decks, as text the tools parse. Numbers that are not
 * on the slides are marked as such where they are defined.
 */
import type { GivenModel } from './naive-bayes';

// ---------------------------------------------------------------------------
// Joint distributions (Probability Review)
// ---------------------------------------------------------------------------

/** P(Cavity, Toothache), Probability Review slides 14, 17, 20–22. */
export const CAVITY_TOOTHACHE = `# P(Cavity, Toothache)
Cavity  Toothache  P
false   false      0.8
false   true       0.1
true    false      0.05
true    true       0.05
`;

/**
 * P(Toothache, Catch, Cavity) for slides 28–29. The slides give no numbers;
 * these are the dentist table of Artificial Intelligence: A Modern Approach,
 * in which Toothache and Catch are conditionally independent given Cavity.
 */
export const DENTIST = `# P(Toothache, Catch, Cavity): the textbook's dentist table
Toothache  Catch  Cavity  P
false      false  false   0.576
false      false  true    0.008
false      true   false   0.144
false      true   true    0.072
true       false  false   0.064
true       false  true    0.012
true       true   false   0.016
true       true   true    0.108
`;

/**
 * P(Toothache, Weather) with Toothache independent of Weather (slide 26):
 * each entry is P(Toothache) P(Weather), with P(Toothache) from slide 20 and
 * P(Weather) = 0.6, 0.29, 0.1, 0.01 chosen for this site (the deck gives no
 * weather numbers). Weather's domain is slide 10's.
 */
export const TOOTHACHE_WEATHER = `# P(Toothache, Weather) = P(Toothache) P(Weather)
Toothache  Weather  P
false      Sunny    0.51
false      Cloudy   0.2465
false      Rainy    0.085
false      Snow     0.0085
true       Sunny    0.09
true       Cloudy   0.0435
true       Rainy    0.015
true       Snow     0.0015
`;

/** Two fair dice (slides 10–11's D as two variables); fair dice are this site's assumption. */
export const TWO_DICE =
	'# Two fair dice: D = (Die1, Die2)\nDie1  Die2  P\n' +
	[1, 2, 3, 4, 5, 6]
		.flatMap((a) => [1, 2, 3, 4, 5, 6].map((b) => `${a}     ${b}     1/36`))
		.join('\n') +
	'\n';

// ---------------------------------------------------------------------------
// Bayes' rule problems (Bayesian Inference and Naïve Bayes)
// ---------------------------------------------------------------------------

export interface BayesProblemText {
	/** Hypothesis and evidence names: P(h | e). */
	h: string;
	e: string;
	/** Typed probabilities: P(h), P(e | h), P(e | ¬h). */
	prior: string;
	likelihood: string;
	falseAlarm: string;
}

/** Marie's wedding (slides 3–6): rain 5 days a year, forecasts right 90%, wrong 10%. */
export const WEDDING: BayesProblemText = {
	h: 'rain',
	e: 'predict',
	prior: '5/365',
	likelihood: '0.9',
	falseAlarm: '0.1'
};

/** The same with the slide's rounded prior 0.014 (slide 6's intermediate numbers). */
export const WEDDING_ROUNDED: BayesProblemText = { ...WEDDING, prior: '0.014' };

/** The screening test (slide 7). */
export const SCREENING: BayesProblemText = {
	h: 'cancer',
	e: 'positive',
	prior: '0.01',
	likelihood: '0.8',
	falseAlarm: '0.096'
};

/**
 * The neutrino detector (slide 8): it lies when two dice both come up six.
 * The slide leaves the prior ε symbolic; 1/1000 is this site's choice.
 */
export const NOVA: BayesProblemText = {
	h: 'nova',
	e: 'yes',
	prior: '1/1000',
	likelihood: '35/36',
	falseAlarm: '1/36'
};

/**
 * Diagnostic from causal probability (slide 2's example) with the numbers of
 * Probability Review slides 20–21: P(cavity) = 0.1, P(toothache | cavity) =
 * 0.5, P(toothache | ¬cavity) = 1/9 (printed 0.111). The posterior is 1/3.
 */
export const CAVITY: BayesProblemText = {
	h: 'cavity',
	e: 'toothache',
	prior: '0.1',
	likelihood: '0.5',
	falseAlarm: '1/9'
};

/**
 * Burglary from the alarm (Bayesian Networks slide 6) with the slide 19 CPTs:
 * P(a | b) = .95 × .002 + .94 × .998 = 0.94002 and P(a | ¬b) = .29 × .002 +
 * .001 × .998 = 0.001578 (Earthquake summed out; computed, not on a slide).
 */
export const BURGLARY_ALARM: BayesProblemText = {
	h: 'b',
	e: 'a',
	prior: '0.001',
	likelihood: '0.94002',
	falseAlarm: '0.001578'
};

// ---------------------------------------------------------------------------
// Naïve Bayes (Bayesian Inference and Naïve Bayes)
// ---------------------------------------------------------------------------

/**
 * Slide 26's parameters: the priors spam 0.33, ¬spam 0.67 (the slide's text
 * box) and the eight most probable words of each class (the lists end in
 * "...": they are not complete distributions).
 */
export const SPAM_PARAMETERS: GivenModel = {
	kind: 'given',
	classes: [
		{
			name: 'spam',
			prior: 0.33,
			likelihoods: new Map([
				['the', 0.0156],
				['to', 0.0153],
				['and', 0.0115],
				['of', 0.0095],
				['you', 0.0093],
				['a', 0.0086],
				['with', 0.008],
				['from', 0.0075]
			])
		},
		{
			name: '¬spam',
			prior: 0.67,
			likelihoods: new Map([
				['the', 0.021],
				['to', 0.0133],
				['of', 0.0119],
				['2002', 0.011],
				['with', 0.0108],
				['from', 0.0107],
				['and', 0.0105],
				['a', 0.01]
			])
		}
	]
};

/** The three messages of slides 9, 15 and 17 (two spam, one not), as training text. */
export const SLIDE_MESSAGES = `# The messages of slides 9, 15 and 17, one per line: class: text
spam: Dear Sir. First, I must solicit your confidence in this transaction, this is by virture of its nature as being utterly confidencial and top secret.
spam: TO BE REMOVED FROM FUTURE MAILINGS, SIMPLY REPLY TO THIS MESSAGE AND PUT "REMOVE" IN THE SUBJECT. 99 MILLION EMAIL ADDRESSES FOR ONLY $99
¬spam: Ok, Iknow this is blatantly OT but I'm beginning to go insane. Had an old Dell Dimension XPS sitting in the corner and decided to put it to use, I know it was working pre being stuck in the corner, but when I plugged it in, hit the power nothing happened.
`;

// ---------------------------------------------------------------------------
// Bayesian networks (Bayesian Networks deck)
// ---------------------------------------------------------------------------

/** The burglar alarm network with the slide 19 CPTs, drawn as on slide 19. */
export const BURGLARY_NET = `# Burglar alarm: the slide 19 CPTs
Burglary (B): .001
Earthquake (E): .002
Alarm (A) | Burglary, Earthquake: .95 .94 .29 .001
JohnCalls (J) | Alarm: .90 .05
MaryCalls (M) | Alarm: .70 .01
at: Burglary 0 0
at: Earthquake 2.2 0
at: Alarm 1.1 1
at: JohnCalls 0 2
at: MaryCalls 2.3 2
`;

/** The network of ordering M, J, A, B, E (slides 25–33), drawn as on slide 32. */
export const MJABE_NET = `# The network for the ordering M, J, A, B, E (structure only)
MaryCalls (M)
JohnCalls (J) | MaryCalls
Alarm (A) | MaryCalls, JohnCalls
Burglary (B) | Alarm
Earthquake (E) | Alarm, Burglary
at: MaryCalls 0 0
at: JohnCalls 1.6 0.6
at: Alarm 0.9 1.4
at: Burglary 0 2.4
at: Earthquake 1.5 3
`;

/** Slide 3: Weather on its own; Cavity → Toothache, Cavity → Catch. */
export const DENTIST_NET = `# Slide 3
Weather
Cavity
Toothache | Cavity
Catch | Cavity
at: Weather 0 0
at: Cavity 2 0
at: Toothache 1.4 1
at: Catch 2.6 1
`;

/** Slide 4: independent coin flips (four of the X1 … Xn). */
export const COINS_NET = `# Slide 4: independent coin flips
X1
X2
X3
X4
at: X1 0 0
at: X2 1 0
at: X3 2 0
at: X4 3 0
`;

/** Slide 5: the naïve Bayes document model (three of the words W1 … Wn). */
export const NAIVE_BAYES_NET = `# Slide 5: document class X and words W1 … Wn
X
W1 | X
W2 | X
W3 | X
at: X 1 0
at: W1 0 1
at: W2 1 1
at: W3 2 1
`;

/** Slide 21: causal chain X → Y → Z (X: Low pressure, Y: Rain, Z: Traffic). */
export const CHAIN_NET = `# Slide 21: X: Low pressure, Y: Rain, Z: Traffic
X
Y | X
Z | Y
at: X 0 0
at: Y 1 0
at: Z 2 0
`;

/** Slide 22, left: common cause X ← Y → Z (Y: Project due, X: Newsgroup busy, Z: Lab full). */
export const COMMON_CAUSE_NET = `# Slide 22: Y: Project due, X: Newsgroup busy, Z: Lab full
Y
X | Y
Z | Y
at: Y 1 0
at: X 0 1
at: Z 2 1
`;

/** Slide 22, right: common effect X → Y ← Z (X: Raining, Z: Ballgame, Y: Traffic). */
export const COMMON_EFFECT_NET = `# Slide 22: X: Raining, Z: Ballgame, Y: Traffic
X
Z
Y | X, Z
at: X 0 0
at: Z 2 0
at: Y 1 1
`;

/** Slide 34: car diagnosis (structure only; the slide gives no CPTs). */
export const CAR_NET = `# Slide 34: car diagnosis (structure only)
"battery age"
"alternator broken"
"fanbelt broken"
"battery dead" | "battery age"
"no charging" | "alternator broken", "fanbelt broken"
"battery meter" | "battery dead"
"battery flat" | "battery dead", "no charging"
"no oil"
"no gas"
"fuel line blocked"
"starter broken"
lights | "battery flat"
"oil light" | "battery flat", "no oil"
"gas gauge" | "battery flat", "no gas"
"car won't start" | "battery flat", "no oil", "no gas", "fuel line blocked", "starter broken"
dipstick | "no oil"
at: "battery age" 0.3 0
at: "alternator broken" 1.6 0
at: "fanbelt broken" 2.7 0
at: "battery dead" 0.6 1
at: "no charging" 2 1
at: "battery meter" 0.4 2
at: "battery flat" 1.5 2
at: "no oil" 2.6 2
at: "no gas" 3.6 2
at: "fuel line blocked" 4.6 2
at: "starter broken" 5.6 2
at: lights 0.4 3
at: "oil light" 1.6 3
at: "gas gauge" 2.7 3
at: "car won't start" 3.8 3
at: dipstick 5 3
`;

/** Roles of the car network's nodes (slide 34's colors). */
export type CarRole = 'observation' | 'fix' | 'evidence' | 'hidden';

export const CAR_ROLES: Readonly<Record<string, CarRole>> = {
	'battery age': 'evidence',
	'alternator broken': 'fix',
	'fanbelt broken': 'fix',
	'battery dead': 'fix',
	'no charging': 'hidden',
	'battery meter': 'evidence',
	'battery flat': 'hidden',
	'no oil': 'fix',
	'no gas': 'fix',
	'fuel line blocked': 'fix',
	'starter broken': 'fix',
	lights: 'evidence',
	'oil light': 'evidence',
	'gas gauge': 'evidence',
	"car won't start": 'observation',
	dipstick: 'evidence'
};
