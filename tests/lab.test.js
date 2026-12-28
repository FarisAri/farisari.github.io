import assert from 'node:assert/strict';
import test from 'node:test';
import { OPERATIONS, alu, chain, dft, eigen, kruskal, resample } from '../src/lab/math.js';

const close = (a, b, within = 1e-9) => assert.ok(Math.abs(a - b) <= within, `${a} is not ${b}`);

// Repeatable "random" numbers, so a failure can be looked at again.
function random(seed) {
	let s = seed;
	return () => { s = (s * 16807) % 2147483647; return s / 2147483647; };
}

test('all the circles together go through every point', () => {
	const next = random(1);
	const points = resample(Array.from({ length: 40 }, () => [next(), next()]), 128);
	const circles = dft(points);
	points.forEach(([x, y], k) => {
		const pen = chain(circles, 127, k / 128).at(-1);
		close(pen[0], x);
		close(pen[1], y);
	});
});

test('the ALU matches ordinary arithmetic for every input', () => {
	const signed = (x) => (x > 127 ? x - 256 : x);
	const outside = (x) => x > 127 || x < -128;
	const expected = {
		ADD: (a, b) => (a + b) & 255, SUB: (a, b) => (a - b) & 255, MUL: (a, b) => (a * b) & 255, MOD: (a, b) => (b ? a % b : 0),
		AND: (a, b) => a & b, OR: (a, b) => a | b, XOR: (a, b) => a ^ b,
		SHL: (a, b) => (a * 2 ** b) % 256, SHR: (a, b) => Math.floor(a / 2 ** b),
	};
	let wrong = 0;
	for (let a = 0; a < 256; a++) for (let b = 0; b < 256; b++) for (const [op] of OPERATIONS) {
		const { result, flags } = alu(op, a, b);
		if (result !== expected[op](a, b)) wrong++;
		if (flags.error !== (op === 'MOD' && b === 0)) wrong++;
		if (op === 'ADD' && (flags.carry !== a + b > 255 || flags.overflow !== outside(signed(a) + signed(b)))) wrong++;
		if (op === 'SUB' && (flags.borrow !== a < b || flags.overflow !== outside(signed(a) - signed(b)))) wrong++;
		if (op === 'MUL' && flags.carry !== a * b > 255) wrong++;
	}
	assert.equal(wrong, 0);
});

test('Kruskal finds a tree as short as the one Prim finds', () => {
	const next = random(2);
	for (let round = 0; round < 60; round++) {
		const points = Array.from({ length: 2 + (round % 25) }, () => [next() * 600, next() * 300]);
		const reached = [points[0]];
		const left = points.slice(1);
		let shortest = 0;
		while (left.length) {
			const distance = left.map((p) => Math.min(...reached.map((q) => Math.hypot(p[0] - q[0], p[1] - q[1]))));
			const i = distance.indexOf(Math.min(...distance));
			shortest += distance[i];
			reached.push(...left.splice(i, 1));
		}
		const tree = kruskal(points).filter((s) => s.taken);
		assert.equal(tree.length, points.length - 1);
		close(tree.reduce((sum, s) => sum + s.length, 0), shortest, 1e-6);
	}
});

test('eigenvectors keep their direction and are scaled by the eigenvalue', () => {
	const kinds = new Set();
	const entries = [-2, -1, -0.5, 0, 0.3, 1, 2];
	for (const a of entries) for (const b of entries) for (const c of entries) for (const d of entries) {
		const { kind, values, vectors } = eigen([a, b, c, d]);
		kinds.add(kind);
		if (kind === 'complex') {
			close(2 * values[0], a + d);
			close(values[0] ** 2 + values[1] ** 2, a * d - b * c);
		}
		if (kind === 'two') {
			close(values[0] + values[1], a + d);
			close(values[0] * values[1], a * d - b * c);
		}
		vectors.forEach(([x, y], i) => {
			close(Math.hypot(x, y), 1);
			close(a * x + b * y, values[i] * x, 1e-6);
			close(c * x + d * y, values[i] * y, 1e-6);
		});
	}
	assert.deepEqual([...kinds].sort(), ['all', 'complex', 'one', 'two']);
	assert.equal(eigen([1, 1, 0, 1]).kind, 'one');
	assert.equal(eigen([3, 0, 0, 3]).kind, 'all');
});
