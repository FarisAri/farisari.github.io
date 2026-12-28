import assert from 'node:assert/strict';
import test from 'node:test';
import { scramble } from '../src/cube.js';
import { lettersAfter, opposite, problem, randomCube, randomScramble, solve } from '../src/cube-solver.js';

const SOLVED = lettersAfter([]);

function random(seed) {
	let s = seed;
	return () => { s = (s * 16807) % 2147483647; return s / 2147483647; };
}
const swap = (letters, ...pairs) => {
	const out = [...letters];
	for (const [a, b] of pairs) [out[a], out[b]] = [out[b], out[a]];
	return out.join('');
};

test('the solved cube is written face by face', () => {
	assert.equal(SOLVED, [...'URFDLB'].map((f) => f.repeat(9)).join(''));
	assert.equal(problem(SOLVED), null);
	assert.deepEqual(solve(SOLVED), []);
});

test('every scramble is solved, in 22 moves or fewer', () => {
	const next = random(11);
	for (let i = 0; i < 60; i++) {
		const moves = scramble(next);
		const letters = lettersAfter(moves);
		assert.equal(problem(letters), null);
		const solution = solve(letters, 50);
		assert.ok(solution.length <= 22, `${solution.length} moves`);
		assert.equal(lettersAfter([...moves, ...solution]), SOLVED, moves.join(' '));
	}
});

test('easy cubes and a famous hard one', () => {
	for (const face of 'UDRLFB') for (const amount of ['', '2', '\u2019']) assert.equal(solve(lettersAfter([face + amount])).length, 1);
	// The superflip: every edge flipped where it is. No cube is farther from solved.
	const flip = 'U R2 F B R B2 R U2 L B2 R U’ D’ R2 F R’ L B2 U2 F2'.split(' ');
	const solution = solve(lettersAfter(flip), 200);
	assert.ok(solution.length >= 20);
	assert.equal(lettersAfter([...flip, ...solution]), SOLVED);
});

test('cubes that can’t be solved are explained', () => {
	// U9 R1 F3 are the stickers of one corner; U8 F2 and U6 R2 of two edges.
	const [U9, R1, F3, U8, F2, U6, R2] = [8, 9, 20, 7, 19, 5, 10];
	assert.match(problem(swap(SOLVED, [U9, R1], [R1, F3])).text, /corner is twisted/);
	assert.match(problem(swap(SOLVED, [U8, F2])).text, /edge is flipped/);
	assert.match(problem(swap(SOLVED, [F2, R2])).text, /two pieces are swapped/);
	assert.deepEqual(problem(swap(SOLVED, [U9, R1])).stickers, [U9, R1, F3]);
	assert.match(problem(swap(SOLVED, [0, 30])).text, /corner/);
	const twice = [...SOLVED];
	twice[R2] = 'F';
	assert.match(problem(twice.join('')).text, /twice/);
	assert.deepEqual(problem(twice.join('')).stickers.sort((a, b) => a - b), [U6, U8, R2, F2].sort((a, b) => a - b));
});

test('random cubes can all be solved, and use every place of every piece', () => {
	const next = random(5);
	const cubes = Array.from({ length: 400 }, () => randomCube(next));
	cubes.forEach((cube) => assert.equal(problem(cube), null));
	assert.equal(new Set(cubes).size, 400);
	// Every corner and edge sticker gets all six colors, and the middles never move.
	for (let i = 0; i < 54; i++) assert.equal(new Set(cubes.map((cube) => cube[i])).size, i % 9 === 4 ? 1 : 6);
});

test('a random scramble leads to the random cube it was made for', () => {
	for (let seed = 1; seed <= 10; seed++) {
		const moves = randomScramble(random(seed), 20);
		assert.equal(lettersAfter(moves), randomCube(random(seed)));
		assert.ok(moves.length <= 22);
		moves.forEach((move, i) => assert.notEqual(move[0], moves[i - 1]?.[0]));
	}
	assert.deepEqual(['R', 'R\u2019', 'R2'].map(opposite), ['R\u2019', 'R', 'R2']);
});
