import assert from 'node:assert/strict';
import test from 'node:test';
import { Chess } from 'chess.js';
import { loadGames, moveText, openingName } from '../src/chess-data.js';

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

test('when a month fails to load, trying again asks only for what is missing', async () => {
	const month = (n) => `https://api.chess.com/pub/player/someone/games/2025/0${n}`;
	const game = (n) => ({
		rules: 'chess', time_class: 'rapid', end_time: n * 1000, url: `game${n}`, pgn: '[X "y"]\n\n1. e4 e5 1-0',
		white: { username: 'Someone', rating: 700, result: 'win' }, black: { username: 'Other', rating: 710, result: 'resigned' },
	});
	const store = {};
	globalThis.localStorage = { getItem: (k) => store[k] ?? null, setItem: (k, v) => { store[k] = v; }, removeItem: (k) => { delete store[k]; } };
	let asked = [], broken = true;
	globalThis.fetch = async (url) => {
		asked.push(url);
		if (broken && url === month(2)) return { ok: false, status: 429 };
		return { ok: true, json: async () => (url.endsWith('archives') ? { archives: [1, 2, 3, 4, 5].map(month) } : { games: [game(Number(url.at(-1)))] }) };
	};
	await assert.rejects(loadGames('Someone'), /429/);

	broken = false;
	asked = [];
	const progress = [];
	const games = await loadGames('Someone', (done, all) => progress.push(`${done}/${all}`));
	assert.deepEqual(asked.map((url) => url.split('/').at(-1)), ['archives', '02']);
	assert.deepEqual(games.map((g) => g.url), ['game1', 'game2', 'game3', 'game4', 'game5']);
	assert.equal(progress.at(-1), '5/5');
	assert.equal(games[0].outcome, 'win');
});
