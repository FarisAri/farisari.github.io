// Loads games from the public chess.com API (https://www.chess.com/news/view/published-data-api)
// in the visitor's browser, so the Chess page updates on its own.

const API = 'https://api.chess.com/pub/player/';

const DRAWS = ['agreed', 'repetition', 'stalemate', 'insufficient', '50move', 'timevsinsufficient'];
const REASONS = {
	checkmated: 'checkmate', resigned: 'resignation', timeout: 'time', abandoned: 'abandonment',
	agreed: 'agreement', repetition: 'repetition', stalemate: 'stalemate', insufficient: 'insufficient material',
	'50move': '50-move rule', timevsinsufficient: 'time vs. insufficient material',
};

// "https://www.chess.com/openings/Queens-Gambit-Declined-3.Nc3-Nf6" -> "Queen's Gambit".
// Variations are left out, so that games in the same opening are counted together.
export function openingName(eco) {
	const slug = (eco || '').split('/openings/')[1];
	if (!slug || slug === 'Undefined') return null;
	const name = decodeURIComponent(slug).replace(/-?\d+\..*$/, '');
	const family = name.match(/^.*?-(Defense|Opening|Game|Gambit|Attack|System)(?=-|$)/);
	return (family ? family[0] : name)
		.replace('Caro-Kann', 'Caro\u2013Kann').replace('Nimzowitsch-Larsen', 'Nimzowitsch\u2013Larsen')
		.replace(/-/g, ' ')
		.replace(/\b(King|Queen|Bishop|Bird|Petrov|Philidor|Alekhine)s\b/g, '$1\u2019s')
		.trim() || null;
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
const cacheKey = (me) => `chess-v1-${me}`;
function readCache(me) {
	try { return JSON.parse(localStorage.getItem(cacheKey(me))) || {}; } catch { return {}; }
}
function writeCache(me, months) {
	try { localStorage.setItem(cacheKey(me), JSON.stringify(months)); } catch { /* full or blocked: load again next time */ }
}

export async function loadGames(username) {
	const me = username.toLowerCase();
	const { archives } = await fetchJSON(`${API}${me}/games/archives`);
	const cache = readCache(me);
	const done = {};
	const games = [];
	// One at a time: chess.com allows any number of requests in a row, but may refuse parallel ones.
	for (const url of archives) {
		let month = cache[url];
		if (!month) {
			const data = await fetchJSON(url);
			month = (data.games || []).filter((g) => g.rules === 'chess' && g.end_time).map((g) => summarize(g, me));
		}
		if (isOver(url)) done[url] = month;
		games.push(...month);
	}
	writeCache(me, done);
	return games.sort((a, b) => a.time - b.time);
}
