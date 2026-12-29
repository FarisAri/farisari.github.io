// Loads games from the public chess.com API (https://www.chess.com/news/view/published-data-api)
// in the visitor's browser, so the Chess page updates on its own.

const API = 'https://api.chess.com/pub/player/';
const COPY = '/chess-games.json';

const DRAWS = ['agreed', 'repetition', 'stalemate', 'insufficient', '50move', 'timevsinsufficient'];
const REASONS = {
	checkmated: 'checkmate', resigned: 'resignation', timeout: 'time', abandoned: 'abandonment',
	agreed: 'agreement', repetition: 'repetition', stalemate: 'stalemate', insufficient: 'insufficient material',
	'50move': '50-move rule', timevsinsufficient: 'time vs. insufficient material',
};

// Links leave out apostrophes, accents and hyphens inside names.
const SPELLING = [
	[/\b(King|Queen|Bishop|Bird|Owen|Petrov|Philidor|Alekhine)s\b/g, '$1\u2019s'],
	['Van t Kruijs', 'Van \u2019t Kruijs'],
	['Caro Kann', 'Caro\u2013Kann'],
	['Nimzowitsch Larsen', 'Nimzowitsch\u2013Larsen'],
	['Nimzo Indian', 'Nimzo-Indian'],
	['Semi Slav', 'Semi-Slav'],
	['Reti', 'R\u00e9ti'],
	['Grunfeld', 'Gr\u00fcnfeld'],
];

// "https://www.chess.com/openings/Queens-Gambit-Declined-3.Nc3-Nf6" -> "Queen's Gambit".
// Variations are left out, so that games in the same opening are counted together.
export function openingName(eco) {
	const slug = (eco || '').split('/openings/')[1];
	if (!slug || slug === 'Undefined') return null;
	const name = decodeURIComponent(slug).replace(/(\.{3}|-\d+\.).*$/, '');
	const family = name.match(/^.*?-(Defense|Opening|Game|Gambit|Attack|System)(?=-|$)/);
	return SPELLING.reduce((text, [from, to]) => text.replace(from, to), (family ? family[0] : name).replace(/-/g, ' '))
		.trim() || null;
}

// How far ahead one side is in pieces, counted the usual way: a pawn is 1, a knight or a bishop 3,
// a rook 5 and a queen 9. "board" is what chess.js gives.
const WORTH = { p: 1, n: 3, b: 3, r: 5, q: 9, k: 0 };
export const lead = (board, white) => board.flat().reduce((sum, piece) => sum + (piece ? WORTH[piece.type] * ((piece.color === 'w') === white ? 1 : -1) : 0), 0);

// A move for people who don't read chess notation, such as "White’s knight takes the pawn on e5. Check."
// "move" is what chess.js gives.
export const PIECES = { p: 'pawn', n: 'knight', b: 'bishop', r: 'rook', q: 'queen', k: 'king' };
export function moveInWords({ color, piece, from, to, captured, promotion, flags, san }) {
	const side = color === 'w' ? 'White' : 'Black';
	const mine = `${side}\u2019s ${PIECES[piece]}`;
	const text = /[kq]/.test(flags) ? `${side} castles, moving the king and a rook together`
		// A pawn taken in passing isn't on the square that the other one lands on.
		: flags.includes('e') ? `${mine} takes the pawn on ${to[0]}${from[1]} in passing, and lands on ${to}`
			: captured ? `${mine} takes the ${PIECES[captured]} on ${to}` : `${mine} goes to ${to}`;
	return `${text}${promotion ? ` and becomes a ${PIECES[promotion]}` : ''}.${san.endsWith('#') ? ' Checkmate.' : san.endsWith('+') ? ' Check.' : ''}`;
}

// The address of a game after "/chess", opening at one of its moves: "#watch=123456-20".
export const gameHash = (url, ply) => `#watch=${url.split('/').pop()}${ply ? `-${ply}` : ''}`;
export function parseGameHash(hash) {
	const [, id, ply] = hash.match(/^#watch=(\d+)(?:-(\d+))?$/) || [];
	return id ? { id, ply: Number(ply || 0) } : null;
}

// The same for a puzzle from the end of a game: "#puzzles=123456", or "#puzzles=123456-2" for one of two moves.
export const puzzleHash = (url, length) => `#puzzles=${url.split('/').pop()}${length === 2 ? '-2' : ''}`;
export function parsePuzzleHash(hash) {
	const [, id, two] = hash.match(/^#puzzles=(\d+)(-2)?$/) || [];
	return id ? { id, length: two ? 2 : 1 } : null;
}

// The games whose opponent or opening has these words in it, newest first. Accents, apostrophes and
// capitals don't matter.
const plain = (text) => (text || '').normalize('NFD').replace(/[\u0300-\u036f'\u2019]/g, '').replace(/[-\u2013]/g, ' ').toLowerCase().trim();
export function findGames(games, words) {
	const looked = plain(words);
	if (!looked) return [];
	return games.filter((g) => plain(g.opponent).includes(looked) || plain(g.opening).includes(looked)).reverse();
}

// How these games usually start: the first moves that at least half of them have in common, and how many do.
export function usualStart(games, most = 10) {
	let same = games.map((g) => g.moves.split(' '));
	const moves = [];
	while (moves.length < most) {
		const next = {};
		for (const game of same) if (game[moves.length]) (next[game[moves.length]] ||= []).push(game);
		const [san, having] = Object.entries(next).reduce((best, one) => (one[1].length > best[1].length ? one : best), ['', []]);
		if (!san || having.length * 2 < games.length) break;
		moves.push(san);
		same = having;
	}
	return { moves, count: same.length };
}

// How long a game was, counted the way chess players do: a move of White and the answer to it are one.
export const moveCount = (game) => Math.ceil(game.moves.split(' ').length / 2);

// The games grouped by how long they took and by how they ended, as [name, games], without empty groups.
// Also the longest game, and the quickest one won by checkmate.
const LENGTHS = [['Up to 19 moves', 19], ['20 to 29 moves', 29], ['30 to 39 moves', 39], ['40 to 49 moves', 49], ['50 moves or more', Infinity]];
const WAYS = { checkmate: 'Checkmate', resignation: 'Resignation', time: 'Time ran out', abandonment: 'Someone left' };
export function endings(games) {
	const played = games.filter((g) => g.moves);
	const group = (names, nameOf) => names.map((name) => [name, played.filter((g) => nameOf(g) === name)]).filter(([, list]) => list.length);
	const first = (list, better) => list.reduce((best, g) => (!best || better(moveCount(g), moveCount(best)) ? g : best), null);
	return {
		lengths: group(LENGTHS.map(([name]) => name), (g) => LENGTHS.find(([, most]) => moveCount(g) <= most)[0]),
		ways: group([...Object.values(WAYS), 'Draw'], (g) => (g.outcome === 'draw' ? 'Draw' : WAYS[g.reason])),
		longest: first(played, (a, b) => a > b),
		quickest: first(played.filter((g) => g.outcome === 'win' && g.reason === 'checkmate'), (a, b) => a < b),
	};
}

// The games by how the one before went, as [name, games], without empty groups. "games" is from the oldest to the newest.
// A game counts as right after another when it ended within an hour of it. Otherwise there was a break.
const BEFORE = { win: 'After a win', draw: 'After a draw', loss: 'After a loss' };
const BREAK = 'After a break';
export function afterwards(games) {
	const nameOf = (g, i) => (i && g.time - games[i - 1].time <= 36e5 ? BEFORE[games[i - 1].outcome] : BREAK);
	const groups = [...Object.values(BEFORE), BREAK].map((name) => [name, []]);
	games.forEach((g, i) => groups.find(([name]) => name === nameOf(g, i))[1].push(g));
	// How often I win after a win and after a loss, in percent, once there are enough games to say.
	const [afterWin, afterLoss] = [groups[0][1], groups[2][1]].map((list) => (list.length < 30 ? null : Math.round((100 * list.filter((g) => g.outcome === 'win').length) / list.length)));
	return { groups: groups.filter(([, list]) => list.length), afterWin, afterLoss };
}

// Moves with their numbers, such as "1. e4 d5 2. exd5". The space after a number never breaks.
export const numbered = (moves) => moves.map((san, i) => (i % 2 ? san : `${i / 2 + 1}.\u00a0${san}`)).join(' ');

// The moves alone, such as "e4 e5 Nf3", without the clock times, move numbers and result.
export function moveText(pgn) {
	return (pgn || '').split('\n\n').slice(1).join(' ')
		.replace(/\{[^}]*\}/g, '')
		.replace(/\d+\.+/g, '')
		.replace(/(1-0|0-1|1\/2-1\/2|\*)\s*$/, '')
		.trim().replace(/\s+/g, ' ');
}

// A game as PGN, the text that chess programs open. "me" is my name on chess.com. A game that a visitor played here has
// no opponent, and "over" says how it ended: 'w', 'b', 'draw', or nothing when it is still going.
export function gameToPgn(game, me, over) {
	const { moves, white, opponent, rating, opponentRating, time, outcome, url } = game;
	const won = opponent ? { win: white ? 'w' : 'b', loss: white ? 'b' : 'w', draw: 'draw' }[outcome] : over;
	const result = { w: '1-0', b: '0-1', draw: '1/2-1/2' }[won] || '*';
	const sides = opponent ? [[me, rating], [opponent, opponentRating]] : [['Visitor'], ['Computer']];
	const [first, second] = white ? sides : [...sides].reverse();
	const tags = [
		['Event', opponent ? 'Live Chess' : 'Casual game'], ['Site', url || 'https://farisari.github.io/chess'],
		['Date', time ? new Date(time).toISOString().slice(0, 10).replaceAll('-', '.') : '????.??.??'], ['Round', '-'],
		['White', first[0]], ['Black', second[0]], ['Result', result],
		...(opponent ? [['WhiteElo', first[1]], ['BlackElo', second[1]]] : []),
	];
	const text = moves.split(' ').map((san, i) => (i % 2 ? san : `${i / 2 + 1}. ${san}`)).join(' ');
	return `${tags.map(([name, value]) => `[${name} "${String(value ?? '?').replace(/["\\]/g, '\\$&')}"]`).join('\n')}\n\n${text} ${result}\n`;
}

// The game on the analysis board of lichess.org, seen from the same side.
export const analysisLink = ({ moves, white }) => `https://lichess.org/analysis/pgn/${moves.replace(/[+#]/g, '').replace(/ /g, '_')}${white ? '' : '?color=black'}`;

// Keeps only what the page shows. A full month of games from chess.com can be several megabytes.
function summarize(g, me) {
	const white = g.white.username.toLowerCase() === me;
	const mine = white ? g.white : g.black;
	const opponent = white ? g.black : g.white;
	const outcome = mine.result === 'win' ? 'win' : DRAWS.includes(mine.result) ? 'draw' : 'loss';
	return {
		time: g.end_time * 1000,
		url: g.url,
		type: g.time_class,
		white,
		rating: mine.rating,
		opponent: opponent.username,
		opponentRating: opponent.rating,
		outcome,
		reason: REASONS[outcome === 'win' ? opponent.result : mine.result] || '',
		opening: openingName(g.eco),
		moves: moveText(g.pgn),
	};
}

// Tries a second time after a short wait, since chess.com sometimes turns away a quick run of requests.
async function fetchJSON(url, retries = 1, limit) {
	try {
		const r = await fetch(url, limit ? { signal: AbortSignal.timeout(limit) } : undefined);
		if (!r.ok) throw new Error(`${r.status} ${url}`);
		return await r.json();
	} catch (e) {
		if (retries === 0 || e.name === 'TimeoutError') throw e;
		await new Promise((resolve) => setTimeout(resolve, 1500));
		return fetchJSON(url, retries - 1, limit);
	}
}

// A month's games can't change once it is over. Waits two more days, because chess.com's own
// copy can lag by up to a day.
function isOver(url, now = Date.now()) {
	const [year, month] = url.split('/').slice(-2).map(Number);
	return now > Date.UTC(year, month, 3);
}

// Months that are over are remembered in the visitor's browser, so coming back is fast.
// If summarize() or openingName() changes, change the version here and run "npm run games".
const cacheKey = (me) => `chess-v2-${me}`;
function readCache(me) {
	try { return JSON.parse(localStorage.getItem(cacheKey(me))) || {}; } catch { return {}; }
}
function writeCache(me, months) {
	try { localStorage.removeItem(`chess-v1-${me}`); localStorage.setItem(cacheKey(me), JSON.stringify(months)); } catch { /* full or blocked: load again next time */ }
}

// This site's own copy of the games, made by scripts/games.js. With it, only new months have to come from
// chess.com, and there is something to show when chess.com turns a visitor away.
async function readCopy(me) {
	try {
		const started = globalThis.chessCopy; // by the page itself, see scripts/prerender.js
		delete globalThis.chessCopy;
		const copy = await started || await fetchJSON(COPY, 0);
		return copy.player === me ? copy : null;
	} catch { return null; }
}

export async function fetchMonth(url, me) {
	const data = await fetchJSON(url);
	return (data.games || []).filter((g) => g.rules === 'chess' && g.end_time).map((g) => summarize(g, me));
}

// The addresses of every month with games, oldest first.
export const fetchMonths = async (me) => (await fetchJSON(`${API}${me}/games/archives`, 1, 6000)).archives;

const byTime = (a, b) => a.time - b.time;

// Gives { games, asOf }. asOf is normally null; if chess.com couldn't be reached, it is the time of the
// site's own copy, which was used instead. onProgress(done, all) is called as each month arrives, and
// onCopy(games) as soon as the copy is here, so that there is something to show while chess.com answers.
// If a month can't be loaded and there is no copy, this fails, but the months that did load are
// remembered, so trying again only asks for the rest.
export async function loadGames(username, onProgress = () => {}, onCopy = () => {}) {
	const me = username.toLowerCase();
	const copying = readCopy(me);
	copying.then((copy) => { if (copy) onCopy(Object.values(copy.months).flat().sort(byTime)); });
	let archives;
	let asOf = null;
	const fromCopy = async (error, url) => {
		const copy = await copying;
		if (!copy) throw error;
		asOf = copy.saved;
		return url ? copy.months[url] || [] : Object.keys(copy.months);
	};
	try { archives = await fetchMonths(me); } catch (error) { archives = await fromCopy(error); }
	const copy = await copying;
	const cache = readCache(me);
	const done = {};
	const games = [];
	// Three at a time, to be quick without running into chess.com's limit on parallel requests.
	let next = 0, finished = 0;
	const worker = async () => {
		while (next < archives.length) {
			const url = archives[next++];
			// A month in the copy is complete if it was over when the copy was made.
			let month = isOver(url, copy?.saved || 0) ? copy.months[url] : null;
			if (!month) {
				month = cache[url];
				if (!month) {
					try { month = await fetchMonth(url, me); } catch (error) { month = await fromCopy(error, url); }
				}
				if (isOver(url) && !asOf) done[url] = month;
			}
			games.push(...month);
			onProgress(++finished, archives.length);
		}
	};
	const results = await Promise.allSettled([worker(), worker(), worker()]);
	writeCache(me, { ...cache, ...done });
	const failed = results.find((r) => r.status === 'rejected');
	if (failed) throw failed.reason;
	return { games: games.sort(byTime), asOf };
}
