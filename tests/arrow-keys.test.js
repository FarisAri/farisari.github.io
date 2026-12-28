import test from 'node:test';
import assert from 'node:assert/strict';
import { neighbor } from '../src/arrow-keys.js';

const box = (left, top, width = 10, height = 10) => ({ left, top, width, height });
const KEYS = ['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown'];

test('arrow keys go to the closest box that way, over a gap', () => {
	// One face of the cube: the middle can't be painted.
	const face = [0, 1, 2, 3, 5, 6, 7, 8].map((k) => box((k % 3) * 12, Math.floor(k / 3) * 12));
	assert.equal(neighbor(face, 0, 'ArrowRight'), 1);
	assert.equal(neighbor(face, 3, 'ArrowRight'), 4);
	assert.equal(neighbor(face, 1, 'ArrowDown'), 6);
	assert.equal(neighbor(face, 0, 'ArrowLeft'), -1);
	assert.equal(neighbor(face, 0, 'ArrowUp'), -1);
});

test('in a list, right at the end of a line goes to the next line', () => {
	const lines = [box(0, 0), box(12, 0), box(0, 12), box(12, 12)];
	assert.equal(neighbor(lines, 1, 'ArrowRight', true), 2);
	assert.equal(neighbor(lines, 2, 'ArrowLeft', true), 1);
	assert.equal(neighbor(lines, 0, 'ArrowLeft', true), -1);
	assert.equal(neighbor(lines, 3, 'ArrowRight', true), -1);
	assert.equal(neighbor(lines, 1, 'ArrowDown', true), 3);
});

test('every sticker of the unfolded cube can be reached', () => {
	const net = [];
	for (const [x, y] of [[3, 0], [6, 3], [3, 3], [3, 6], [0, 3], [9, 3]])
		for (let k = 0; k < 9; k += 1) if (k !== 4) net.push(box((x + (k % 3)) * 12, (y + Math.floor(k / 3)) * 12));
	const seen = new Set([0]);
	for (const i of seen) for (const key of KEYS) { const n = neighbor(net, i, key); if (n >= 0) seen.add(n); }
	assert.equal(seen.size, 48);
});
