import { readFileSync } from 'node:fs';
import assert from 'node:assert/strict';
import test from 'node:test';
import { Chess } from 'chess.js';
import { afterwards, analysisLink, endings, findGames, gameHash, gameToPgn, parseGameHash, parsePuzzleHash, puzzleHash, lead, loadGames, moveInWords, moveText, numbered, openingName, usualStart } from '../src/chess-data.js';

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
		if (url === '/chess-games.json') return { ok: false, status: 404 }; // no copy on the site
		asked.push(url);
		if (broken && url === month(2)) return { ok: false, status: 429 };
		return { ok: true, json: async () => (url.endsWith('archives') ? { archives: [1, 2, 3, 4, 5].map(month) } : { games: [game(Number(url.at(-1)))] }) };
	};
	await assert.rejects(loadGames('Someone'), /429/);

	broken = false;
	asked = [];
	const progress = [];
	const { games, asOf } = await loadGames('Someone', (done, all) => progress.push(`${done}/${all}`));
	assert.deepEqual(asked.map((url) => url.split('/').at(-1)), ['archives', '02']);
	assert.deepEqual(games.map((g) => g.url), ['game1', 'game2', 'game3', 'game4', 'game5']);
	assert.equal(progress.at(-1), '5/5');
	assert.equal(games[0].outcome, 'win');
	assert.equal(asOf, null);
});

test("the site's own copy of the games saves requests, and stands in for chess.com", async () => {
	const month = (n) => `https://api.chess.com/pub/player/someone/games/2026/0${n}`;
	const saved = Date.UTC(2026, 2, 10); // March 10: January and February are complete, March isn't
	const copy = { player: 'someone', saved, months: { [month(1)]: [{ time: 1, url: 'a' }], [month(2)]: [{ time: 2, url: 'b' }], [month(3)]: [{ time: 3, url: 'c' }] } };
	const fresh = (n) => ({ rules: 'chess', time_class: 'rapid', end_time: n, url: `live${n}`, pgn: '', white: { username: 'Someone', rating: 1, result: 'win' }, black: { username: 'O', rating: 1, result: 'resigned' } });
	globalThis.localStorage = { getItem: () => null, setItem: () => {}, removeItem: () => {} };
	let asked = [], down = () => false;
	globalThis.fetch = async (url) => {
		if (url === '/chess-games.json') return { ok: true, json: async () => copy };
		asked.push(url.split('/').at(-1));
		if (down(url)) throw new TypeError('Failed to fetch');
		return { ok: true, json: async () => (url.endsWith('archives') ? { archives: [1, 2, 3, 4].map(month) } : { games: [fresh(Number(url.at(-1)))] }) };
	};

	let result = await loadGames('Someone');
	assert.deepEqual(asked, ['archives', '03', '04']); // only what the copy can't know
	assert.deepEqual(result.games.map((g) => g.url), ['a', 'b', 'live3', 'live4']);
	assert.equal(result.asOf, null);

	down = () => true;
	result = await loadGames('Someone');
	assert.deepEqual(result.games.map((g) => g.url), ['a', 'b', 'c']);
	assert.equal(result.asOf, saved);

	// A new month that can't be loaded doesn't take the rest down with it.
	down = (url) => url === month(4);
	const early = [];
	result = await loadGames('Someone', undefined, (games) => early.push(games.map((g) => g.url)));
	assert.deepEqual(result.games.map((g) => g.url), ['a', 'b', 'live3']);
	assert.equal(result.asOf, saved);
	assert.deepEqual(early, [['a', 'b', 'c']]);
	down = () => true;

	// Another player's games are never shown.
	await assert.rejects(loadGames('SomeoneElse'), /Failed to fetch/);
});

test('the copy on the site is readable and belongs to the right account', () => {
	const copy = JSON.parse(readFileSync(new URL('../public/chess-games.json', import.meta.url), 'utf8'));
	const games = Object.values(copy.months).flat();
	assert.match(readFileSync(new URL('../src/content.js', import.meta.url), 'utf8').toLowerCase(), new RegExp(`username: "${copy.player}"`));
	assert.ok(games.length > 1000);
	assert.ok(games.every((g) => g.time && g.url && ['win', 'loss', 'draw'].includes(g.outcome)));
});

test('the lead in pieces is counted for either side', () => {
	const game = new Chess();
	assert.equal(lead(game.board(), true), 0);
	for (const move of ['e4', 'd5', 'exd5', 'Qxd5', 'Nc3', 'Qe5+', 'Be2', 'Qxe2+']) game.move(move);
	assert.equal(lead(game.board(), true), -3);
	game.move('Qxe2');
	assert.equal(lead(game.board(), true), 6);
	assert.equal(lead(game.board(), false), -6);
});

test('a shared link names a game and a move', () => {
	assert.equal(gameHash('https://www.chess.com/game/live/123', 0), '#watch=123');
	assert.deepEqual(parseGameHash(gameHash('https://www.chess.com/game/live/123', 20)), { id: '123', ply: 20 });
	assert.deepEqual(parseGameHash('#watch=123'), { id: '123', ply: 0 });
	for (const hash of ['', '#watch', '#watch=', '#watch=abc', '#watch=1-x', '#play']) assert.equal(parseGameHash(hash), null);
});

test('a link to a puzzle names its game and length', () => {
	const url = 'https://www.chess.com/game/live/123';
	assert.deepEqual(parsePuzzleHash(puzzleHash(url, 1)), { id: '123', length: 1 });
	assert.deepEqual(parsePuzzleHash(puzzleHash(url, 2)), { id: '123', length: 2 });
	for (const hash of ['', '#puzzles', '#puzzles=', '#puzzles=abc', '#puzzles=1-3', '#watch=1']) assert.equal(parsePuzzleHash(hash), null);
});

test('games are found by opponent or opening, newest first', () => {
	const games = [
		{ opponent: 'Some_One', opening: 'R\u00e9ti Opening' },
		{ opponent: 'other', opening: 'Queen\u2019s Gambit' },
		{ opponent: 'someone-else', opening: 'Caro\u2013Kann Defense' },
		{ opponent: 'x', opening: null },
	];
	const find = (words) => findGames(games, words).map((g) => games.indexOf(g));
	assert.deepEqual(find('some'), [2, 0]);
	assert.deepEqual(find(' RETI '), [0]);
	assert.deepEqual(find("queen's gam"), [1]);
	assert.deepEqual(find('caro-kann'), [2]);
	assert.deepEqual(find('  '), []);
});

test('moves in plain words', () => {
	const say = (fen, san) => moveInWords(new Chess(fen).move(san));
	assert.equal(say(undefined, 'Nf3'), 'White’s knight goes to f3.');
	assert.equal(say('rnbqkbnr/ppp1pppp/8/3p4/4P3/8/PPPP1PPP/RNBQKBNR w KQkq - 0 2', 'exd5'), 'White’s pawn takes the pawn on d5.');
	assert.equal(say('4k3/8/8/3pP3/8/8/8/4K3 w - d6 0 2', 'exd6'), 'White’s pawn takes the pawn on d5 in passing, and lands on d6.');
	assert.equal(say('r3k3/8/8/8/8/8/8/4K3 b q - 0 1', 'O-O-O'), 'Black castles, moving the king and a rook together.');
	assert.equal(say('1n2k3/P7/8/8/8/8/8/4K3 w - - 0 1', 'axb8=Q+'), 'White’s pawn takes the knight on b8 and becomes a queen. Check.');
	assert.equal(say('rnbqkbnr/pppp1ppp/8/4p3/6P1/5P2/PPPPP2P/RNBQKBNR b KQkq - 0 2', 'Qh4#'), 'Black’s queen goes to h4. Checkmate.');
	// Every move of every game that the site keeps has a sentence.
	const { months } = JSON.parse(readFileSync(new URL('../public/chess-games.json', import.meta.url)));
	for (const { moves } of Object.values(months).flat().slice(-150)) {
		const game = new Chess();
		for (const san of moves.split(' ').filter(Boolean)) assert.match(moveInWords(game.move(san)), /^(White|Black)(’s [a-z]+ (goes to|takes the [a-z]+ on) [a-h][1-8]| castles)[^]*\.$/);
	}
});

test('how games with an opening usually start', () => {
	const played = (...list) => list.map((moves) => ({ moves }));
	assert.deepEqual(usualStart(played('e4 d5 exd5 Qxd5', 'e4 d5 exd5 Nf6', 'e4 d5 e5')), { moves: ['e4', 'd5', 'exd5'], count: 2 });
	assert.deepEqual(usualStart(played('e4 e5')), { moves: ['e4', 'e5'], count: 1 });
	assert.deepEqual(usualStart(played('e4', 'd4', 'c4')), { moves: [], count: 3 });
	assert.deepEqual(usualStart([]), { moves: [], count: 0 });
	assert.equal(usualStart(played('a a a a a a a a a a a a')).moves.length, 10);
	assert.equal(numbered(['e4', 'd5', 'exd5']), '1.\u00a0e4 d5 2.\u00a0exd5');
});

test('games are grouped by their length and their ending', () => {
	const game = (outcome, reason, count) => ({ outcome, reason, moves: Array(count).fill('e4').join(' ') });
	const [mate, quick, long, drawn, left] = [game('win', 'checkmate', 39), game('win', 'checkmate', 13), game('loss', 'time', 98), game('draw', 'stalemate', 97), { outcome: 'win', reason: 'abandonment', moves: '' }];
	const { lengths, ways, longest, quickest } = endings([mate, quick, long, drawn, left]);
	assert.deepEqual(lengths, [['Up to 19 moves', [quick]], ['20 to 29 moves', [mate]], ['40 to 49 moves', [long, drawn]]]);
	assert.deepEqual(ways, [['Checkmate', [mate, quick]], ['Time ran out', [long]], ['Draw', [drawn]]]);
	assert.equal(longest, long);
	assert.equal(quickest, quick);
	assert.equal(endings([]).longest, null);
});

test('games are grouped by how the one before went', () => {
	const minutes = (...list) => list.map(([at, outcome]) => ({ time: at * 60000, outcome }));
	const [a, b, c, d, e] = minutes([0, 'win'], [20, 'loss'], [80, 'draw'], [90, 'win'], [151, 'win']);
	const { groups, afterWin, afterLoss } = afterwards([a, b, c, d, e]);
	assert.deepEqual(groups, [['After a win', [b]], ['After a draw', [d]], ['After a loss', [c]], ['After a break', [a, e]]]);
	assert.deepEqual([afterWin, afterLoss], [null, null]); // too few games to say
	const many = afterwards(minutes(...Array.from({ length: 121 }, (_, i) => [i, i % 4 < 2 ? 'win' : 'loss']))); // two wins, two losses, and so on
	assert.deepEqual([many.afterWin, many.afterLoss], [50, 50]);
	assert.deepEqual(afterwards([]).groups, []);
});

test('a game can be taken to other chess programs', () => {
	const game = { moves: 'f3 e5 g4 Qh4#', white: false, opponent: 'a_b', rating: 700, opponentRating: 650, time: Date.UTC(2026, 0, 5), outcome: 'win', url: 'https://www.chess.com/game/live/1' };
	const read = new Chess();
	read.loadPgn(gameToPgn(game, 'me'));
	assert.equal(read.history().join(' '), game.moves);
	const { White, Black, Result, Date: day, WhiteElo } = read.getHeaders();
	assert.deepEqual([White, Black, Result, day, WhiteElo], ['a_b', 'me', '0-1', '2026.01.05', '650']);
	const own = gameToPgn({ moves: 'e4 e5 Nf3', white: true });
	assert.match(own, /\[White "Visitor"\]\n\[Black "Computer"\]\n\[Result "\*"\]\n\n1\. e4 e5 2\. Nf3 \*\n$/);
	assert.match(gameToPgn({ moves: 'f3 e5 g4 Qh4#', white: true }, 'me', 'b'), / 0-1\n$/);
	assert.equal(analysisLink(game), 'https://lichess.org/analysis/pgn/f3_e5_g4_Qh4?color=black');
	assert.equal(analysisLink({ moves: 'e4 e5', white: true }), 'https://lichess.org/analysis/pgn/e4_e5');

	const { months } = JSON.parse(readFileSync(new URL('../public/chess-games.json', import.meta.url), 'utf8'));
	for (const saved of Object.values(months).flat().filter((g) => g.moves).slice(-60)) {
		const again = new Chess();
		again.loadPgn(gameToPgn(saved, 'me'));
		assert.equal(again.history().join(' '), saved.moves);
		assert.ok(analysisLink(saved).length < 5000); // as much as Lichess reads
	}
});
