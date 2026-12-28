import assert from 'node:assert/strict';
import test from 'node:test';
import { Chess } from 'chess.js';
import { moveText, openingName } from '../src/chess-data.js';

const link = (slug) => openingName(`https://www.chess.com/openings/${slug}`);

test('opening names are readable and leave out variations', () => {
	assert.equal(link('Queens-Gambit-Declined-3.Nc3-Nf6'), 'Queen’s Gambit');
	assert.equal(link('Caro-Kann-Defense-Advance-Variation'), 'Caro–Kann Defense');
	assert.equal(link('Italian-Game...4.d3'), 'Italian Game');
	assert.equal(link('Undefined'), null);
	assert.equal(openingName(undefined), null);
});

test('moves are read without clocks, numbers or the result', () => {
	const pgn = '[Event "Live Chess"]\n[Result "0-1"]\n\n1. f3 {[%clk 0:09:58]} 1... e5 {[%clk 0:09:55.1]} 2. g4 {[%clk 0:09:50]} 2... Qh4# {[%clk 0:09:49]} 0-1\n';
	const moves = moveText(pgn);
	assert.equal(moves, 'f3 e5 g4 Qh4#');
	const game = new Chess();
	moves.split(' ').forEach((m) => game.move(m));
	assert.ok(game.isCheckmate());
	assert.equal(moveText(undefined), '');
});
