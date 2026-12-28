import test from 'node:test';
import assert from 'node:assert/strict';

// A stand-in for the browser's storage, shared by two "tabs", each with its own copy of the module.
const kept = new Map();
let full = false;
globalThis.localStorage = {
	getItem: (key) => kept.get(key) ?? null,
	setItem: (key, value) => { if (full) throw new Error('full'); kept.set(key, value); },
};
const [one, two] = await Promise.all(['one', 'two'].map((tab) => import(`../src/saved-list.js?${tab}`)));
const add = (item) => (old) => [...old, item];
const saved = () => JSON.parse(kept.get('list'));

test('two tabs add to the same list', () => {
	one.changeList('list', add(1));
	two.changeList('list', add(2));
	one.changeList('list', add(3));
	assert.deepEqual(saved(), [1, 2, 3]);
});

test('a list the browser would not save goes on until the page is closed', () => {
	full = true;
	one.changeList('list', add(4));
	one.changeList('list', add(5));
	assert.deepEqual(saved(), [1, 2, 3]);
	full = false;
	one.changeList('list', add(6));
	assert.deepEqual(saved(), [1, 2, 3, 4, 5, 6]);
});

test('something other than a list counts as nothing saved', () => {
	for (const bad of ['{"a":1}', 'nonsense', 'null']) {
		kept.set('list', bad);
		one.changeList('list', add(1));
		assert.deepEqual(saved(), [1]);
	}
});
