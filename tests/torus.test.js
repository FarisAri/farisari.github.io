import assert from 'node:assert/strict';
import test from 'node:test';
import { R, launch, r, speed, step } from '../src/torus.js';

test('the geodesic keeps its speed and obeys Clairaut’s relation', () => {
	const clairaut = ([, v, du]) => (R + r * Math.cos(v)) ** 2 * du;
	for (const [angle, at] of [[0.3], [1.08], [1.5], [2.5, [1, 2]], [4, [5, 3.1]]]) {
		const start = launch(angle, at);
		let s = start;
		for (let i = 0; i < 5000; i++) s = step(s, 0.035);
		assert.ok(Math.abs(speed(s) - 1) < 1e-5);
		assert.ok(Math.abs(clairaut(s) - clairaut(start)) < 1e-5);
	}
});
