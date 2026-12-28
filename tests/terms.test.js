import assert from 'node:assert/strict';
import test from 'node:test';
import { activeTerm, isUntil, termStatus } from '../src/terms.js';

test('terms are past, current or upcoming', () => {
	assert.equal(termStatus('Winter 2027 ❄️', new Date(2026, 11, 28)), 'upcoming');
	assert.equal(termStatus('Winter 2027 ❄️', new Date(2027, 1, 1)), 'current');
	assert.equal(termStatus('Winter 2027 ❄️', new Date(2027, 2, 25, 23)), 'current');
	assert.equal(termStatus('Winter 2027 ❄️', new Date(2027, 2, 26)), 'past');
	assert.equal(termStatus('Transfer credit', new Date()), null);
});

test('between terms, the next one is active', () => {
	const terms = [{ title: 'Fall 2026' }, { title: 'Winter 2027' }, { title: 'Spring 2027' }];
	assert.equal(activeTerm(terms, new Date(2026, 10, 1)).title, 'Fall 2026');
	assert.equal(activeTerm(terms, new Date(2026, 11, 28)).title, 'Winter 2027');
	assert.equal(activeTerm(terms, new Date(2028, 0, 1)), null);
});

test('a line can end on a day', () => {
	assert.equal(isUntil('2027-06-30', new Date(2027, 5, 30, 20)), true);
	assert.equal(isUntil('2027-06-30', new Date(2027, 6, 1)), false);
	assert.equal(isUntil(undefined, new Date(2030, 0, 1)), true);
});
