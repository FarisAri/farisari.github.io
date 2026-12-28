import assert from 'node:assert/strict';
import test from 'node:test';
import { average, countdown, format, groups, inspectionPenalty, inWords, leftOut, place, scramble, stickers, turn } from '../src/cube.js';

const net = (moves) => stickers(moves.split(' ').filter(Boolean).map((m) => m.replace("'", '\u2019')))
	.map((s) => `${s.face}${s.row}${s.col}${s.color}`).sort().join(' ');
const repeat = (moves, n) => Array(n).fill(moves).join(' ');
const solved = net('');

test('known move sequences bring the cube back to solved', () => {
	for (const face of 'UDRLFB') {
		assert.equal(net(`${face} ${face}'`), solved);
		assert.equal(net(`${face}2 ${face}2`), solved);
		assert.notEqual(net(`${face} ${face}`), solved);
	}
	assert.equal(net(repeat("R U R' U'", 6)), solved);
	assert.notEqual(net(repeat("R U R' U'", 3)), solved);
	assert.equal(net(repeat("R U R' U R U2 R'", 6)), solved);
	assert.equal(net(repeat("R U R' U' R' F R2 U' R' U' R U R' F'", 2)), solved);
	assert.equal(net(repeat('R U', 105)), solved);
});

test('scrambles are 20 moves with none wasted', () => {
	for (let i = 0; i < 200; i++) {
		const moves = scramble();
		assert.equal(moves.length, 20);
		moves.slice(1).forEach((m, k) => assert.notEqual(m[0], moves[k][0]));
	}
});

test('averages drop the best and worst, and count penalties', () => {
	const solves = [10, 11, 12, 13, 14].map((s) => ({ ms: s * 1000 }));
	assert.equal(average(solves, 5), 12000);
	assert.equal(average(solves, 12), null);
	assert.equal(average([...solves.slice(0, 4), { ms: 9000, penalty: 'DNF' }], 5), 12000);
	assert.equal(average([...solves.slice(0, 3), { ms: 1, penalty: 'DNF' }, { ms: 1, penalty: 'DNF' }], 5), Infinity);
	assert.equal(average([...solves.slice(0, 4), { ms: 10500, penalty: '+2' }], 5), (11000 + 12000 + 12500) / 3);
	assert.equal(format(61230), '1:01.23');
	assert.equal(format(9999), '9.99');
	assert.equal(format(Infinity), 'DNF');
});

test('the solves an average leaves out', () => {
	const solves = (...times) => times.map((s) => (s === 'DNF' ? { ms: 1, penalty: 'DNF' } : { ms: s * 1000 }));
	assert.deepEqual([...leftOut(solves(12, 10, 11, 14, 13))], [1, 3]);
	assert.deepEqual([...leftOut(solves(12, 'DNF', 11, 10, 'DNF'))], [3, 4]);
	assert.deepEqual([...leftOut(solves(10, 10, 10, 10, 10))], [0, 4]);
	const many = solves(...Array.from({ length: 100 }, (_, i) => 10 + ((i * 37) % 100)));
	const kept = many.filter((_, i) => !leftOut(many).has(i)).map((solve) => solve.ms);
	assert.equal(kept.length, 90);
	assert.ok(Math.abs(kept.reduce((a, b) => a + b, 0) / 90 - average(many, 100)) < 1e-6);
});

test('the 3D cube turns a layer to exactly where the move leaves it', () => {
	const rotate = (p, axis, angle) => {
		const [i, j] = [[1, 2], [2, 0], [0, 1]][axis];
		const q = [...p];
		q[i] = p[i] * Math.cos(angle) - p[j] * Math.sin(angle);
		q[j] = p[i] * Math.sin(angle) + p[j] * Math.cos(angle);
		return q.map(Math.round);
	};
	const key = ({ color, position, normal }) => [color, ...position, ...normal].map((x) => x || 0).join();
	for (const face of 'UDRLFB') for (const end of ['', '\u2019', '2']) {
		const { axis, side, angle } = turn(face + end);
		const turned = place(['R', 'U', 'F2']).map((s) => (s.position[axis] === side
			? { ...s, position: rotate(s.position, axis, angle), normal: rotate(s.normal, axis, angle) } : s));
		assert.deepEqual(turned.map(key).sort(), place(['R', 'U', 'F2', face + end]).map(key).sort());
	}
});

test('inspection follows the competition rules', () => {
	assert.equal(inspectionPenalty(14999), undefined);
	assert.equal(inspectionPenalty(15000), '+2');
	assert.equal(inspectionPenalty(16999), '+2');
	assert.equal(inspectionPenalty(17000), 'DNF');
	assert.deepEqual([0, 1, 1000, 14500, 14999, 16000, 18000].map(countdown), ['15', '15', '14', '1', '1', '+2', 'DNF']);
});

test('moves in words', () => {
	assert.equal(inWords('R'), 'right side, clockwise');
	assert.equal(inWords('U\u2019'), 'top side, counterclockwise');
	assert.equal(inWords('B2'), 'back side, half turn');
	for (const move of scramble()) assert.match(inWords(move), /^(top|bottom|front|back|right|left) side, (clockwise|counterclockwise|half turn)$/);
});

test('groups of solves show how times change', () => {
	const solves = Array.from({ length: 103 }, (_, i) => ({ ms: 20000 - 100 * i, at: i }));
	const list = groups(solves, 50);
	assert.equal(list.length, 34); // the one left over joins the first group
	assert.deepEqual([list[0].start, list[0].end, list[1].start], [0, 3, 4]);
	assert.deepEqual(groups(solves, 50, 10).map(({ start }) => start), [0, 13, 23, 33, 43, 53, 63, 73, 83, 93]);
	assert.equal(list.at(-1).end, 102);
	assert.deepEqual(groups(solves.slice(0, 5), 1), [{ start: 0, end: 4, low: 19700, middle: 19800, high: 19900 }]);
	assert.equal(groups([{ ms: 9000, penalty: 'DNF' }], 1)[0].middle, null);
	assert.equal(groups([{ ms: 9000, penalty: 'DNF' }, { ms: 9000, penalty: '+2' }], 1)[0].middle, 11000);
});
