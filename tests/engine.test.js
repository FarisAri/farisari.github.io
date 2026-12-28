import assert from 'node:assert/strict';
import test from 'node:test';
import { Chess } from 'chess.js';
import { turningPoint, key, legalMoves, make, position, readMove, recall, rememberMoves, squareName, think, unmake } from '../src/chess-engine/engine.js';

function count(p, depth) {
	const moves = legalMoves(p);
	if (depth === 1) return moves.length;
	return moves.reduce((sum, m) => {
		const before = make(p, m);
		const n = count(p, depth - 1);
		unmake(p, m, before);
		return sum + n;
	}, 0);
}

// Published counts of all possible move sequences: https://www.chessprogramming.org/Perft_Results
test('the rules allow exactly the right number of moves', () => {
	for (const [fen, depth, expected] of [
		[undefined, 4, 197281],
		['r3k2r/p1ppqpb1/bn2pnp1/3PN3/1p2P3/2N2Q1p/PPPBBPPP/R3K2R w KQkq - 0 1', 3, 97862],
		['8/2p5/3p4/KP5r/1R3p1k/8/4P1P1/8 w - - 0 1', 4, 43238],
		['r3k2r/Pppp1ppp/1b3nbN/nP6/BBP1P3/q4N2/Pp1P2PP/R2Q1RK1 w kq - 0 1', 3, 9467],
		['rnbq1k1r/pp1Pbppp/2p5/8/2B5/8/PPP1NnPP/RNBQK2R w KQ - 1 8', 3, 62379],
	]) {
		const p = position(fen);
		const before = key(p);
		assert.equal(count(p, depth), expected);
		assert.equal(key(p), before);
	}
});

const play = (fen, options) => {
	const m = think(position(fen), options);
	return squareName(m.from) + squareName(m.to);
};

test('it finds checkmates and takes free pieces', () => {
	assert.equal(play('6k1/5ppp/8/8/8/8/8/R6K w - - 0 1', { depth: 2, time: 5000 }), 'a1a8');
	assert.equal(play('7k/8/8/8/8/1r6/r7/7K b - - 0 1', { depth: 2, time: 5000 }), 'b3b1');
	assert.equal(play('4k3/8/8/3q4/8/4N3/8/4K3 w - - 0 1', { depth: 3, time: 5000 }), 'e3d5');
	// Mate in two, with either king move: Kb6 and then Rh8, or Kc7 and then Ra1.
	assert.ok(['c6b6', 'c6c7'].includes(play('k7/8/2K5/8/8/8/8/7R w - - 0 1', { depth: 5, time: 5000 })));
	assert.equal(think(position('7k/5Q2/6K1/8/8/8/8/8 b - - 0 1')), null); // stalemate
});

test('the easy opponent misjudges moves, but not a checkmate', () => {
	const easy = { depth: 1, slip: 700, time: 5000 };
	const fen = '4k3/8/8/3q4/8/4N3/8/4K3 w - - 0 1'; // a free queen on d5
	assert.equal(play(fen, { ...easy, random: () => 0 }), 'e3d5');
	let n = 0;
	assert.notEqual(play('4k3/8/8/3p4/8/4N3/8/4K3 w - - 0 1', { ...easy, random: () => (n++ ? 0.9 : 0) }), 'e3d5'); // a free pawn, which it can miss
	for (let i = 0; i < 20; i++) assert.equal(play('6k1/5ppp/8/8/8/8/8/R6K w - - 0 1', easy), 'a1a8');
});

test('it only makes legal moves, in whole games against itself', () => {
	for (let n = 0; n < 3; n++) {
		const game = new Chess();
		const p = position();
		for (let i = 0; i < 100 && !game.isGameOver(); i++) {
			const legal = legalMoves(p);
			assert.equal(legal.length, game.moves().length);
			const m = i < 6 ? legal[(i * 7 + n * 5) % legal.length] : think(p, { depth: 2, time: 5000 });
			game.move({ from: squareName(m.from), to: squareName(m.to), promotion: ' pnbrqk'[m.promotion].trim() || undefined });
			make(p, m);
		}
	}
});

test('it finds the move that turned the game', () => {
	const done = [];
	const found = turningPoint('e4 e5 Nf3 Nc6 Bc4 Nd4 Nxd4 exd4 O-O d6 d3 Qh4 Nd2 Bg4 Nf3 Qh5 Qe1 Bxf3 gxf3 Qxf3 Qe2 Qxe2'.split(' '), undefined, (x) => done.push(x));
	assert.ok(found);
	assert.ok(done.every((x, i) => x >= 0 && x < 1 && (!i || x >= done[i - 1])));
	const mate = turningPoint('f3 e5 g4 Qh4#'.split(' ')); // the fool's mate
	assert.equal(mate.ply, 3);
	assert.equal(turningPoint('f3 e5 g4 Qh4#'.split(' '), 'b'), null); // Black did nothing wrong
	assert.equal(squareName(mate.reply.to), 'h4');
	assert.equal(turningPoint('e4 e5 Nf3 Nc6'.split(' ')), null);
});

test('it remembers what was played in a position', () => {
	const book = rememberMoves([
		{ white: false, moves: 'e4 c5 Nf3 d6' },
		{ white: false, moves: 'e4 c5' },
		{ white: false, moves: 'e4 e5' },
		{ white: true, moves: 'd4 d5 c4' },
	]);
	const p = position();
	assert.deepEqual(book.get(key(p)), { d4: 1 });
	make(p, readMove(p, 'e4'));
	assert.deepEqual(book.get(key(p)), { c5: 2, e5: 1 });
	assert.equal(recall(book, p, () => 0.5).times, 2);
	assert.equal(squareName(recall(book, p, () => 0.9).move.to), 'e5');
	make(p, readMove(p, 'a6'));
	assert.equal(recall(book, p), null);
});
