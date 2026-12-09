import { describe, expect, it } from 'vitest';
import { plainText, richProblems } from '$lib/components/ui/rich-text';
import { tools } from './registry';

describe('tool catalog', () => {
	it('writes titles in plain text and summaries in the markup', () => {
		expect(tools.length).toBeGreaterThan(0);
		for (const tool of tools) {
			expect(plainText(tool.title), tool.slug).toBe(tool.title);
			expect(richProblems(tool.summary), `${tool.slug}: “${tool.summary}”`).toEqual([]);
		}
	});
});
