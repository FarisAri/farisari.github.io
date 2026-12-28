// Loads games from the public chess.com API (https://www.chess.com/news/view/published-data-api)
// in the visitor's browser, so the Chess page updates on its own.

const API = 'https://api.chess.com/pub/player/';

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

// The moves alone, such as "e4 e5 Nf3", without the clock times, move numbers and result.
export function moveText(pgn) {
	return (pgn || '').split('\n\n').slice(1).join(' ')
		.replace(/\{[^}]*\}/g, '')
		.replace(/\d+\.+/g, '')
		.replace(/(1-0|0-1|1\/2-1\/2|\*)\s*$/, '')
		.trim().replace(/\s+/g, ' ');
}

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
async function fetchJSON(url, retries = 1) {
	try {
		const r = await fetch(url);
		if (!r.ok) throw new Error(`${r.status} ${url}`);
		return await r.json();
	} catch (e) {
		if (retries === 0) throw e;
		await new Promise((resolve) => setTimeout(resolve, 1500));
		return fetchJSON(url, retries - 1);
	}
}

// A month's games can't change once it is over. Waits two more days, because chess.com's own
// copy can lag by up to a day.
function isOver(url, now = Date.now()) {
	const [year, month] = url.split('/').slice(-2).map(Number);
	return now > Date.UTC(year, month, 3);
}

// Months that are over are remembered in the visitor's browser, so coming back is fast.
// Change the version if summarize() or openingName() changes.
const cacheKey = (me) => `chess-v2-${me}`;
function readCache(me) {
	try { return JSON.parse(localStorage.getItem(cacheKey(me))) || {}; } catch { return {}; }
}
function writeCache(me, months) {
	try { localStorage.removeItem(`chess-v1-${me}`); localStorage.setItem(cacheKey(me), JSON.stringify(months)); } catch { /* full or blocked: load again next time */ }
}

// onProgress(done, all) is called as each month arrives. If a month can't be loaded, this fails, but the
// months that did load are remembered, so trying again only asks for the rest.
export async function loadGames(username, onProgress = () => {}) {
	const me = username.toLowerCase();
	const { archives } = await fetchJSON(`${API}${me}/games/archives`);
	const cache = readCache(me);
	const done = {};
	const games = [];
	// Three at a time, to be quick without running into chess.com's limit on parallel requests.
	let next = 0, finished = 0;
	const worker = async () => {
		while (next < archives.length) {
			const url = archives[next++];
			let month = cache[url];
			if (!month) {
				const data = await fetchJSON(url);
				month = (data.games || []).filter((g) => g.rules === 'chess' && g.end_time).map((g) => summarize(g, me));
			}
			if (isOver(url)) done[url] = month;
			games.push(...month);
			onProgress(++finished, archives.length);
		}
	};
	const results = await Promise.allSettled([worker(), worker(), worker()]);
	writeCache(me, { ...cache, ...done });
	const failed = results.find((r) => r.status === 'rejected');
	if (failed) throw failed.reason;
	return games.sort((a, b) => a.time - b.time);
}
