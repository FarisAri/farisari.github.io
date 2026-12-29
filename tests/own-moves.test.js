import assert from 'node:assert/strict';
import test from 'node:test';
import { parseRaceHash, raceHash } from '../src/race.js';
import { isSolved } from '../src/cube.js';
import { MOST, readMoves } from '../src/own-moves.js';

const read = (text) => readMoves(text).moves?.join(' ');

test('moves are read however they are typed', () => {
	assert.equal(read("R U R' U'"), 'R U R’ U’');
	assert.equal(read('RUR’U’'), 'R U R’ U’');
	assert.equal(read('  R2 ,U2\nF`  B′ '), 'R2 U2 F’ B’');
	assert.equal(read("R2' U'2 F3 L3'"), 'R2 U2 F’ L'); // R3 is the same as R’
	assert.equal(read("(R U R' U')2 F"), 'R U R’ U’ R U R’ U’ F');
	assert.equal(read("(R U) x 2 (F)"), 'R U R U F');
});

test('what can’t be read is named, and nothing is guessed', () => {
	for (const [text, word] of [['R M2 U', 'M2'], ['R q', 'q'], ['R4', 'R4'], ['R22', 'R22'], ["R''", 'R’’'], ['Rw U', 'Rw'], ['(R U', '(R'], ["(R U)'", '’'], ['x R', 'x'], ['r U', 'r'], ['__proto__', '__proto__']]) {
		const { moves, problem } = readMoves(text);
		assert.equal(moves, undefined, text);
		assert.ok(problem.includes(`“${word}”`), `${text}: ${problem}`);
	}
	for (const text of ['', '   ', '()', ' , ']) assert.match(readMoves(text).problem, /first/);
});

test('long lists stop at what fits in a link', () => {
	const most = readMoves(`(R U)${MOST / 2}`).moves;
	assert.equal(most.length, MOST);
	assert.equal(parseRaceHash(raceHash(most.join(' '), Infinity)).scramble, most.join(' '));
	assert.match(readMoves('(R)81').problem, /too long/);
	assert.match(readMoves('(R U)999999999').problem, /too long/);
});

test('some moves bring the cube back to solved', () => {
	assert.ok(isSolved([]));
	assert.ok(isSolved(readMoves("(R U R' U')6").moves));
	assert.ok(!isSolved(readMoves("(R U R' U')5").moves));
});
