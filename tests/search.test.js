import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import pages from '../src/pages.json' with { type: 'json' };
import { correct, MODELS, MORE, nearly, PARTS, search, searchEntries, slug, suggest } from '../src/search.js';

// The real text, without the pictures.
const source = readFileSync(new URL('../src/content.js', import.meta.url), 'utf8').replace(/^import (\w+) from .*$/gm, "const $1 = '';");
const { default: content } = await import(`data:text/javascript,${encodeURIComponent(source)}`);
const entries = searchEntries(content, pages);
const first = (typed) => search(entries, typed)[0]?.to;

test('the search finds pages, demos, courses, books and the resume', () => {
	assert.equal(first('chess'), '/chess');
	assert.equal(first('cv'), '/resume');
	assert.equal(first('email'), '/');
	assert.equal(first('mth341'), '/coursework#course=MTH-341');
	assert.equal(first('MTH 341'), '/coursework#course=MTH-341');
	assert.equal(first('halal'), '/coursework'); // not on the map, so there is no part of the page to go to
	assert.equal(first('spanning'), '/lab#mst');
	assert.equal(first('Fourier'), '/lab#fourier');
	assert.equal(first('puzzle'), '/chess#puzzles');
	assert.equal(first('geodesic'), '/curvature-cabinet/#geodesics');
	assert.equal(first('klein bottle'), '/curvature-cabinet/#curvature=klein');
	assert.equal(first('mobius'), '/curvature-cabinet/#curvature=mobius');
	assert.equal(first('Treil'), '/reading');
	assert.equal(first('python'), '/resume#skills');
	assert.equal(first('rover'), '/resume#semiconductor-and-robotics-manufacturing-program');
	assert.deepEqual(search(entries, ' '), []);
	assert.deepEqual(search(entries, 'chess zebra'), []);
});

test('hidden pages stay hidden', () => {
	assert.ok(!entries.some((e) => /projects|sketches/.test(e.to)));
	assert.deepEqual(search(entries, 'Kallikore'), []);
});

test('the parts of pages are there', () => {
	const code = ['Chess', 'CubeSolver', 'OwnMoves'].map((name) => readFileSync(new URL(`../src/${name}.jsx`, import.meta.url), 'utf8')).join();
	PARTS.forEach(([, to]) => assert.ok(code.includes(`id="${to.split('#')[1]}"`), to));
	const ids = content.resume.sections.flatMap((s) => s.entries.map((e) => slug(e.title)));
	assert.equal(new Set(ids).size, ids.length);
});

test('the models are the ones in Curvature Cabinet, and it has what its addresses need', () => {
	const app = readFileSync(new URL('../public/curvature-cabinet/index.html', import.meta.url), 'utf8');
	const inApp = (list) => Object.fromEntries([...app.split(`const ${list} = {`)[1].split('\n};')[0].matchAll(/^ {2}(\w+): \{ name:'([^']*)'/gm)].map(([, key, name]) => [key, name]));
	assert.deepEqual(MODELS, { curvature: inApp('SURFACES'), curves: inApp('CURVES') });
	assert.match(app, /window\.cabinet = \{ S, [^}]*\bgo, mode\b/);
	['id="c-params"', "id:'par-'+n", 'id="shelf"', 'id="tries"', 'class="tools"', 'data-k="${k}"'].forEach((part) => assert.ok(app.includes(part), part));
});

test('other words for things find them', () => {
	const to = { curl: 'field', divergence: 'field', pendulum: 'field', eigenvalues: 'matrix', determinant: 'matrix', nyquist: 'sampling', fft: 'fourier', resonance: 'circuit', 'twos complement': 'alu', 'shortest path': 'routing' };
	Object.entries(to).forEach(([typed, demo]) => assert.equal(first(typed), `/lab#${demo}`, typed));
	assert.equal(first('basketball'), '/about');
	assert.equal(first('job'), '/resume');
	const addresses = entries.map((e) => e.to);
	Object.keys(MORE).forEach((address) => assert.ok(addresses.includes(address), address));
});

test('questions and everyday names find what they are about', () => {
	const to = {
		'math 254': '/coursework#course=MTH-254', math254: '/coursework#course=MTH-254', 'when does he graduate': '/resume#oregon-state-university', languages: '/resume#skills',
		'what languages does he know?': '/resume#skills', 'who is Faris': '/about', "Faris's resume": '/resume', 'how to contact him': '/', routing: '/lab#routing', 'slope field': '/lab#field', "Ohm's law": '/lab#circuit',
		'average of 5': '/cube', 'how my games end': '/chess#endings', 'after a loss': '/chess#endings',
	};
	Object.entries(to).forEach(([typed, address]) => assert.equal(first(typed), address, typed));
	assert.ok(search(entries, 'how').length); // a word that is left out only next to others
});

test('when nothing has every word, the closest results show', () => {
	const near = (typed) => [nearly(entries, typed).found[0]?.to, nearly(entries, typed).words];
	assert.deepEqual(near('circuit simulator'), ['/lab#circuit', ['circuit']]);
	assert.deepEqual(near('vector field simulator'), ['/lab#field', ['vector', 'field']]);
	assert.deepEqual(near('chess zebra'), ['/chess', ['chess']]);
	assert.deepEqual(near('bot zebra'), ['/chess#play', ['bot']]); // not the Klein bottle
	assert.deepEqual(near('kallikore zebra'), [undefined, []]);
	assert.ok(nearly(entries, 'math zebra').found.length <= 4);
	const lead = { 'upcoming classes': '/coursework', 'math courses': '/coursework', 'chess bot': '/chess#play', 'source code': '/' };
	Object.entries(lead).forEach(([typed, address]) => assert.equal(first(typed), address, typed));
	assert.equal(search(entries, 'upcoming classes').length, 1);
});

test('a typing mistake is corrected, but not a course number', () => {
	const meant = { fourrier: 'fourier', diferential: 'differential', dijkstar: 'dijkstra', 'linaer algebra': 'linear algebra', eigenvaleus: 'eigenvalues' };
	Object.entries(meant).forEach(([typed, right]) => {
		assert.equal(correct(entries, typed), right);
		assert.ok(search(entries, right).length, right);
	});
	['mth 999', 'fourier', 'fou', 'zebra', '', 'xyz'].forEach((typed) => assert.equal(correct(entries, typed), null, typed));
});

test('a wrong address leads to what its words name', () => {
	const shown = pages.filter((page) => !page.hidden);
	const meant = (address) => suggest(entries, address, shown).map(({ to }) => to);
	for (const [from, to] of [
		['/abuot', '/about'], ['/about.php', '/about'], ['/en/about', '/about'], ['/faris-resume.pdf', '/resume'], ['/fourier', '/lab#fourier'], ['/myChessOpenings', '/chess#openings'],
		['/MTH-341', '/coursework#course=MTH-341'], ['/torus', '/curvature-cabinet/#curvature=torus'], ['/blog/dijkstra', '/lab#routing'],
	]) assert.equal(meant(from)[0], to, from);
	assert.deepEqual(meant('/lab/alu'), ['/lab', '/lab#alu']);
	assert.ok(meant('/games').length <= 3);
	for (const far of ['/nope', '/wp-admin', '/sketches', '/constructor', '/%', '/index.php', '/a/b/c']) assert.deepEqual(meant(far), [], far);
});
