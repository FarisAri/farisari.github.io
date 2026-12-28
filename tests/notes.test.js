import { readFileSync } from 'node:fs';
import assert from 'node:assert/strict';
import test from 'node:test';
import { readNotes } from '../scripts/notes.js';

const notes = readNotes(readFileSync(new URL('../src/lab/notes.md', import.meta.url), 'utf8'));

test('every demo on the Lab page has its math', () => {
	const lab = readFileSync(new URL('../src/lab/Lab.jsx', import.meta.url), 'utf8');
	const demos = [...lab.matchAll(/\['(\w+)', [A-Z]\w+, /g)].map((m) => m[1]);
	assert.ok(demos.length >= 8);
	assert.deepEqual(Object.keys(notes).sort(), demos.sort());
});

test('formulas become MathML, and no LaTeX is left behind', () => {
	for (const html of Object.values(notes)) {
		assert.match(html, /<div class="formula"><math/);
		assert.doesNotMatch(html, /\$|\\[a-z]|annotation/);
	}
});

test('a mistake in the LaTeX stops the build', () => {
	assert.throws(() => readNotes('# x\n\n$\\frac{1$'));
});

test('text around the formulas is escaped', () => {
	assert.equal(readNotes('# x\n\n1 < 2 & 3').x, '<p>1 &lt; 2 &amp; 3</p>');
});
