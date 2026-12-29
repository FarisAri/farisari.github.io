import assert from 'node:assert/strict';
import test from 'node:test';
import { FIELDS, OPERATIONS, alias, alu, chain, dft, drawingToText, eigen, inverse, kruskal, missedBy, numbersToText, prim, resample, rlc, shortestPaths, signed8, textToDrawing, textToNumbers, toBits } from '../src/lab/math.js';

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

test('the circles left out say how far the pen is from the shape', () => {
	const next = random(3);
	const points = resample(Array.from({ length: 20 }, () => [4 * next(), next()]), 128);
	const circles = dft(points);
	const width = Math.max(...points.map((p) => p[0])) - Math.min(...points.map((p) => p[0]));
	[1, 5, 40, 127].forEach((count) => {
		const squares = points.map(([x, y], k) => {
			const pen = chain(circles, count, k / 128).at(-1);
			return (pen[0] - x) ** 2 + (pen[1] - y) ** 2;
		});
		close(missedBy(circles, count, points), Math.sqrt(squares.reduce((a, b) => a + b) / 128) / width);
	});
});

test('numbers survive being put in a link, and nothing else gets in', () => {
	const limits = [[0, 10], [-4, 4]];
	assert.deepEqual(textToNumbers(numbersToText([3, -0.1 - 0.2]), limits), [3, -0.3]);
	assert.deepEqual(textToNumbers('1,2,3,-4', limits, 6), [1, 2, 3, -4]);
	['', '1', '1,2,3', '11,2', '1,-5', '1,2,3,4', '1,x', '1,2,', '1,1e9', 'NaN,1'].forEach((text) => assert.equal(textToNumbers(text, limits), null));
});

test('a drawing survives being put in a link', () => {
	const next = random(5);
	const path = Array.from({ length: 30 }, () => [3 * next() - 2, next()]);
	const text = drawingToText(path);
	assert.match(text, /^[\w-]{288}$/);
	const points = resample(path, 96), again = textToDrawing(text);
	// The same shape, moved and scaled to run from -1 to 1.
	const middle = [0, 1].map((d) => (Math.min(...points.map((p) => p[d])) + Math.max(...points.map((p) => p[d]))) / 2);
	const half = (Math.max(...points.map((p) => p[0])) - Math.min(...points.map((p) => p[0]))) / 2;
	again.forEach((p, i) => p.forEach((v, d) => close(v, (points[i][d] - middle[d]) / half, 0.0021)));
	assert.deepEqual([Math.min(...again.map((p) => p[0])), Math.max(...again.map((p) => p[0]))], [-1, 1]);
	assert.equal(drawingToText(again).length, 288);
	for (const bad of ['', 'abc', `${text}A`, text.replace(/^./, '%'), 'A'.repeat(288)]) assert.equal(textToDrawing(bad), null);
});

test('a sampled tone comes back as the lowest one with the same samples', () => {
	for (let tone = 200; tone <= 2000; tone += 20) {
		for (let rate = 1000; rate <= 5000; rate += 100) {
			const heard = alias(tone, rate);
			assert.ok(heard >= 0 && heard <= rate / 2);
			if (2 * tone <= rate) assert.equal(heard, tone);
			for (let n = 0; n < 20; n++) {
				const [a, b] = [tone, heard].map((f) => Math.cos((2 * Math.PI * f * n) / rate));
				assert.ok(Math.abs(a - b) < 1e-9, `${tone} Hz at ${rate}`);
			}
		}
	}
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

test('typed numbers become the right bits', () => {
	for (let n = -128; n < 256; n++) {
		const bits = toBits(String(n));
		assert.equal(bits, n < 0 ? n + 256 : n);
		if (n < 128) assert.equal(signed8(bits), n);
	}
	assert.equal(toBits('900'), 255);
	assert.equal(toBits('-900'), 128);
	for (const text of ['', ' ', '-', '1.5', 'x']) assert.equal(toBits(text), null);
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
		// The lengths all differ, so there is only one shortest tree.
		const names = (steps) => steps.map(({ a, b }) => [a, b].sort((x, y) => x - y).join('-')).sort();
		const grown = prim(points);
		assert.deepEqual(names(grown), names(tree));
		const inside = new Set([0]);
		grown.forEach(({ a, b }) => { assert.ok(inside.has(a) && !inside.has(b)); inside.add(b); });
	}
});

test('Prim copes with few points, and with points in the same place', () => {
	assert.deepEqual(prim([]), []);
	assert.deepEqual(prim([[1, 2]]), []);
	assert.equal(prim([[1, 2], [1, 2], [1, 2]]).length, 2);
});

test('the divergence and curl of every field match its slopes', () => {
	const next = random(3), h = 1e-5;
	for (const { at, div, curl } of FIELDS) {
		for (let i = 0; i < 50; i++) {
			const x = 6 * next() - 3, y = 4 * next() - 2;
			const slope = (part, dx, dy) => (at(x + dx, y + dy)[part] - at(x - dx, y - dy)[part]) / (2 * h);
			close(div(x, y), slope(0, h, 0) + slope(1, 0, h), 1e-6);
			close(curl(x, y), slope(1, h, 0) - slope(0, 0, h), 1e-6);
		}
	}
});

test('a matrix and its inverse cancel out', () => {
	const entries = [-2, -0.7, 0, 0.3, 1, 4];
	for (const a of entries) for (const b of entries) for (const c of entries) for (const d of entries) {
		const back = inverse([a, b, c, d]);
		if (Math.abs(a * d - b * c) < 1e-9) { assert.equal(back, null); continue; }
		const [p, q, r, s] = back;
		[a * p + b * r, a * q + b * s, c * p + d * r, c * q + d * s].forEach((x, i) => close(x, [1, 0, 0, 1][i], 1e-9));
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

test('the RLC formulas match solving the circuit step by step', () => {
	const kinds = new Set();
	for (const [R, L, C] of [[10, 0.01, 1e-5], [63.2, 0.01, 1e-5], [200, 0.01, 1e-5], [1, 0.05, 5e-6], [200, 0.001, 1e-4], [6.3, 0.001, 1e-4]]) {
		const circuit = rlc(R, L, C), { critical } = circuit;
		kinds.add(circuit.kind);
		// Charge up from nothing with small Runge-Kutta steps, for a source of 1 V.
		const slope = ([v, i]) => [i / C, (1 - v - R * i) / L];
		const h = Math.min(1 / circuit.natural, L / R) / 40;
		let s = [0, 0], peak = 0, most = 0;
		for (let k = 1; k <= 4000; k++) {
			const k1 = slope(s), k2 = slope(s.map((x, j) => x + (h / 2) * k1[j])), k3 = slope(s.map((x, j) => x + (h / 2) * k2[j])), k4 = slope(s.map((x, j) => x + h * k3[j]));
			s = s.map((x, j) => x + (h / 6) * (k1[j] + 2 * k2[j] + 2 * k3[j] + k4[j]));
			peak = Math.max(peak, s[0]);
			most = Math.max(most, s[1]);
			close(circuit.current(k * h) * critical, s[1] * critical, circuit.kind === 'critical' ? 0.01 : 1e-5);
			// Within 1% of critical damping the page uses the exactly critical curve.
			close(circuit.at(k * h), s[0], circuit.kind === 'critical' ? 0.005 : 1e-5);
		}
		if (circuit.kind === 'under') close(circuit.peak, peak, 1e-3);
		close((circuit.current(circuit.crest) * critical) / (most * critical), 1, 0.01);
	}
	assert.deepEqual([...kinds].sort(), ['critical', 'over', 'under']);
});

test('routes are as cheap as trying every router in between, and add up', () => {
	const next = random(3);
	for (let round = 0; round < 100; round++) {
		const routers = 'ABCDEFGH'.split('');
		const links = [];
		routers.forEach((a, i) => routers.slice(0, i).forEach((b) => { if (next() < 0.35) links.push([a, b, 1 + Math.floor(next() * 9)]); }));
		// Floyd and Warshall's method, which works in a different way.
		const best = Object.fromEntries(routers.map((a) => [a, Object.fromEntries(routers.map((b) => [b, a === b ? 0 : Infinity]))]));
		links.forEach(([a, b, price]) => { best[a][b] = best[b][a] = price; });
		for (const k of routers) for (const a of routers) for (const b of routers) best[a][b] = Math.min(best[a][b], best[a][k] + best[k][b]);

		const { cost, path, steps } = shortestPaths(routers, links, 'A');
		assert.deepEqual(cost, best.A);
		// Routers are finished from the nearest to the farthest, each once, and a finished one never changes.
		assert.deepEqual(steps.map((s) => s.near).sort(), routers.filter((r) => cost[r] < Infinity).sort());
		steps.forEach((s, i) => {
			assert.equal(s.cost[s.near], cost[s.near]);
			if (i) assert.ok(cost[s.near] >= cost[steps[i - 1].near]);
			for (const r of s.cheaper) assert.ok(s.left.includes(r) && s.previous[r] === s.near);
		});
		for (const end of routers) {
			const route = path(end);
			if (cost[end] === Infinity) { assert.deepEqual(route, []); continue; }
			assert.equal(route[0], 'A');
			assert.equal(route.at(-1), end);
			const sum = route.slice(1).reduce((total, r, i) => total + links.find(([a, b]) => (a === r && b === route[i]) || (b === r && a === route[i]))[2], 0);
			assert.equal(sum, cost[end]);
		}
	}
});
