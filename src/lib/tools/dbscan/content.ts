/**
 * Statements and questions from the Clustering deck's DBSCAN slides (45–48),
 * each with the slide it comes from.
 */
import type { Citation } from '$lib/lectures';

export interface NoteSection {
	id: string;
	title: string;
	cite: Citation;
	points: readonly string[];
	preset?: { id: string; label: string };
}

export const NOTES: readonly NoteSection[] = [
	{
		id: 'dbscan',
		title: 'DBSCAN',
		cite: { deck: 'clustering', slide: 46 },
		points: [
			'Two parameters: a radius Eps and a count MinPts.',
			'Core: at least MinPts points (itself included) within Eps. Border: not core, but within Eps of a core point. Noise: neither core nor border.',
			'Link core points within Eps; each connected group is a cluster. Attach border points; discard noise.'
		],
		preset: { id: 'slide-46', label: 'Core, border and noise' }
	},
	{
		id: 'strengths',
		title: 'Strengths',
		cite: { deck: 'clustering', slide: 47 },
		points: [
			'Arbitrary-shaped (contiguous) clusters.',
			'The number of clusters is not fixed in advance.',
			'It labels noise: a partial clustering.'
		],
		preset: { id: 'moons', label: 'Two moons (illustrative)' }
	},
	{
		id: 'weaknesses',
		title: 'Weaknesses',
		cite: { deck: 'clustering', slide: 47 },
		points: [
			'Clusters of very different densities.',
			'Sensitive to Eps and MinPts.',
			'High-dimensional data.'
		],
		preset: { id: 'densities', label: 'Different densities (illustrative)' }
	},
	{
		id: 'choose-eps',
		title: 'Choosing Eps',
		cite: { deck: 'clustering', slide: 47 },
		points: [
			'Choose Eps from the knee of a sorted k-NN distance plot; the sorted k-distance plot above draws one for the current MinPts.'
		]
	}
];

export interface Question {
	id: string;
	question: string;
	answer: string;
	cite: Citation;
	presets?: readonly { id: string; label: string }[];
}

export const QUESTIONS: readonly Question[] = [
	{
		id: 'eps',
		question: 'Change Eps a little at a time: when do clusters merge or fragment?',
		answer:
			'The slides leave it open. Raising Eps links more core points, so clusters merge; lowering it leaves fewer core points and fewer links, so clusters fragment and more points become noise.',
		cite: { deck: 'clustering', slide: 48 },
		presets: [
			{ id: 'slide-46-eps-08', label: 'A smaller Eps' },
			{ id: 'densities', label: 'Different densities' }
		]
	},
	{
		id: 'no-eps',
		question: 'Find a dataset where no single Eps works well. Why?',
		answer:
			'Slide 47 lists clusters of very different densities as a weakness: an Eps small enough for the dense cluster makes the sparse one noise, and one large enough for the sparse cluster can merge it with its neighbors.',
		cite: { deck: 'clustering', slide: [47, 48] },
		presets: [{ id: 'densities', label: 'Different densities' }]
	}
];
