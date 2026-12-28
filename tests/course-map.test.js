import test from 'node:test';
import assert from 'node:assert/strict';
import { codeFromHash, courseHash, courseMap, reach } from '../src/course-map.js';

const terms = [
	{ title: 'Fall 1', courses: [['A 1', 'One'], ['B 1', 'Other'], ['Z 9', 'Alone']] },
	{ title: 'Winter 1', courses: [['A 2', 'Two'], ['A 3', 'Same term']] },
	{ title: 'Spring 1', courses: [['A 4', 'Four'], ['A 5', 'Five']] },
];
const builds = { 'A 2': ['A 1'], 'A 3': ['A 2', 'B 1'], 'A 4': ['A 2'], 'A 5': ['A 3', 'Q 0'] };
const map = courseMap({ terms, builds, rows: [['A 1', 'A 2', 'A 4'], ['B 1']] });

test('courses that nothing connects to, unknown ones and links within a term are left out', () => {
	assert.deepEqual(map.courses.map((c) => c.code), ['A 1', 'B 1', 'A 2', 'A 3', 'A 4', 'A 5']);
	assert.deepEqual(map.links.map(([a, b]) => `${a.code}>${b.code}`), ['A 1>A 2', 'B 1>A 3', 'A 2>A 4', 'A 3>A 5']);
	assert.deepEqual(map.columns, ['Fall 1', 'Winter 1', 'Spring 1']);
});

test('every course gets its own place, near the ones it builds on', () => {
	assert.equal(new Set(map.courses.map((c) => `${c.x},${c.y}`)).size, map.courses.length);
	assert.deepEqual(map.courses.map((c) => c.y), [0, 1, 0, 1, 0, 1]);
	assert.equal(map.rows, 2);
});

test('reach follows the links all the way', () => {
	assert.deepEqual([...reach('A 1', map.links, true)], ['A 2', 'A 4']);
	assert.deepEqual([...reach('A 5', map.links, false)], ['A 3', 'B 1']);
});

test('a course survives being put in the address, and nothing else gets in', () => {
	map.courses.forEach(({ code }) => assert.equal(codeFromHash(courseHash(code), map.courses), code));
	['', '#', '#math', '#course', '#course=', '#course=Z-9', '#course=A-1-'].forEach((hash) => assert.equal(codeFromHash(hash, map.courses), null));
});
