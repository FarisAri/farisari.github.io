import assert from 'node:assert/strict';
import test from 'node:test';
import { checkContent } from '../scripts/check-content.js';

const site = () => ({
	content: {
		links: { github: 'https://github.com/a' },
		home: { featured: { to: '/lab' }, nowUntil: '2027-06-30' },
		about: { paragraphs: ['Text', ['More ', { text: 'chess', to: '/lab#mst' }]] },
		coursework: {
			demos: { 'A 1': '/lab#mst' },
			terms: [
				{ title: 'Fall 2026 🍂', courses: [['A 1', 'One'], ['B 1', 'Other']] },
				{ title: 'Winter 2027 ❄️', courses: [['A 2', 'Two', '/notes.pdf']] },
				{ title: 'Spring 2027 🍃', courses: [['A 3', 'Three']] },
			],
			map: { builds: { 'A 2': ['A 1'], 'A 3': ['A 2'] }, rows: [['A 1', 'A 2', 'A 3']] },
		},
		reading: { sections: [{ books: [{ title: 'Book', link: 'https://b.org' }] }] },
		resume: { sections: [{ entries: [{ title: 'Job' }] }] },
		projects: [],
	},
	pages: [{ name: 'Lab', path: '/lab' }, { name: 'Sketches', path: '/sketches', hidden: true }],
	html: { '/lab': '<section id="mst">' },
	exists: (file) => file === '/notes.pdf',
});
const check = (change) => { const s = site(); change?.(s.content, s); return checkContent(s); };

test('a site without slips passes', () => {
	assert.deepEqual(check(), { problems: [], notes: [] });
});

test('slips are found and explained', () => {
	const cases = [
		[(c) => { c.home.featured.to = '/lap'; }, /no page "\/lap"/],
		[(c) => { c.coursework.demos['A 1'] = '/lab#mts'; }, /A 1.*nothing called "mts"/],
		[(c) => { c.links.github = 'github.com/a'; }, /https:\/\//],
		[(c) => { c.coursework.terms[1].title = 'Winter 27'; }, /"Winter 27"/],
		[(c) => { c.coursework.terms.reverse(); }, /out of order/],
		[(c) => { c.home.nowUntil = 'June 2027'; }, /nowUntil/],
		[(c, s) => { s.pages[0].image = '/none.png'; }, /none\.png/],
	];
	for (const [change, message] of cases) {
		const { problems } = check(change);
		assert.ok(problems.length > 0 && message.test(problems[0]), `${message}: ${problems}`);
	}
});

test('what does no harm is only a note', () => {
	const hidden = check((c) => { c.home.featured.to = '/sketches'; c.coursework.map.builds['A 2'] = ['A1']; c.reading.sections[0].books[0].course = 'B1'; });
	assert.deepEqual(hidden.problems, []);
	assert.match(hidden.notes[0], /hidden/);
	assert.match(hidden.notes[1], /"Book" names "B1", which isn't in any term/);
	assert.match(hidden.notes[2], /"A1", which isn't in any term/);
	const { problems, notes } = check((c) => { c.coursework.map.builds['A 3'] = ['A 1', 'A 2']; });
	assert.deepEqual(problems, []);
	assert.match(notes[0], /from A 1 to A 3 runs behind A 2/);
});
