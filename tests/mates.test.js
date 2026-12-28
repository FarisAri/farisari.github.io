import assert from 'node:assert/strict';
import fs from 'node:fs';
import test from 'node:test';
import { Chess } from 'chess.js';
import { beforeEnd, endsInTwo, escape, mateInOne } from '../src/mates.js';

test('finds checkmate in one', () => {
	assert.equal(mateInOne(new Chess('6k1/5ppp/8/8/8/8/8/R5K1 w - - 0 1')), 'Ra8#');
	assert.equal(mateInOne(new Chess()), null);
});

test('tells whether checkmate in two can be stopped', () => {
	// Two rooks against a king: one takes away a row, the other gives checkmate.
	const ladder = new Chess('7k/8/8/8/8/8/R7/1R4K1 w - - 0 1');
	assert.equal(escape(ladder, 'Ra7'), null);
	assert.notEqual(escape(ladder, 'Ra6'), null);
	assert.equal(escape(new Chess('7k/8/8/6Q1/8/8/8/K7 w - - 0 1'), 'Qg6'), 'stalemate');
});

test('some of the saved games end with a checkmate in two', () => {
	const { months } = JSON.parse(fs.readFileSync(new URL('../public/chess-games.json', import.meta.url), 'utf8'));
	const mates = Object.values(months).flat().filter((g) => g.outcome === 'win' && g.reason === 'checkmate' && g.moves).slice(0, 30);
	const found = mates.filter(endsInTwo);
	assert.ok(found.length > 0);
	for (const game of found) {
		const { rules, rest } = beforeEnd(game, 3);
		rules.move(rest[0]);
		for (const reply of rules.moves()) { rules.move(reply); assert.ok(mateInOne(rules)); rules.undo(); }
	}
});
