import test from 'node:test';
import assert from 'node:assert/strict';
import { courseMap, reach } from '../src/course-map.js';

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

// A line that runs behind a course looks as if it stops there.
test('no line on the Coursework page runs behind another course', async () => {
	const source = (await import('node:fs')).readFileSync(new URL('../src/content.js', import.meta.url), 'utf8');
	const content = new Function(`${source.replace(/^import (\w+) from .*$/gm, 'const $1 = null;').replace(/^export default/m, 'return')}`)();
	const { courses, links } = courseMap({ ...content.coursework.map, terms: content.coursework.terms });
	assert.ok(courses.length > 10);
	for (const [a, b] of links) {
		for (const c of courses.filter((course) => course.x > a.x && course.x < b.x)) {
			const t = (c.x - a.x) / (b.x - a.x);
			const y = a.y + (b.y - a.y) * t * t * (3 - 2 * t);
			assert.ok(Math.abs(y - c.y) > 0.45, `the line from ${a.code} to ${b.code} runs behind ${c.code}; move one of them to another row`);
		}
	}
});
