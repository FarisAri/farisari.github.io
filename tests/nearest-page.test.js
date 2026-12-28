import assert from 'node:assert/strict';
import test from 'node:test';
import { nearestPage, samePage, typos } from '../src/nearest-page.js';

test('counts typos, with two swapped letters as one', () => {
	assert.equal(typos('cube', 'cube'), 0);
	assert.equal(typos('chses', 'chess'), 1);
	assert.equal(typos('kitten', 'sitting'), 3);
});

test('an address that only differs in capitals, an ending or a stray mark is the same page', () => {
	for (const [from, to] of [['/Chess', '/chess'], ['/cube.html', '/cube'], ['/index.html', '/'], ['/LAB/', '/lab'], ['/chess/', '/chess'], ['/resume).', '/resume'], ['/about%20', '/about']]) assert.equal(samePage(from)?.path, to, from);
	for (const right of ['/', '/chess']) assert.equal(samePage(right), undefined, right);
	for (const other of ['/nope', '/Projects', '/%']) assert.equal(samePage(other), undefined, other);
});

test('suggests the page a wrong address was probably meant for', () => {
	for (const [from, to] of [['/abuot', '/about'], ['/course', '/coursework'], ['/chses', '/chess'], ['/resme', '/resume'], ['/lab/fourier', '/lab'], ['/cv', '/resume'], ['/geometery', '/geometry'], ['/contact', '/']]) assert.equal(nearestPage(from)?.path, to, from);
	for (const far of ['/', '/nope', '/wp-admin', '/projects', '/sketches', '/constructor', '/%']) assert.equal(nearestPage(far), undefined, far);
});
