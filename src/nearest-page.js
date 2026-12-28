// Works out which page a wrong address was probably meant for.
import pages from './pages.json' with { type: 'json' };

const shown = pages.filter((page) => !page.hidden);

// Words that other sites use for the same pages.
export const ALSO = {
	cv: '/resume', experience: '/resume', skills: '/resume', work: '/resume',
	courses: '/coursework', classes: '/coursework',
	demos: '/lab', labs: '/lab',
	books: '/reading',
	games: '/chess', puzzles: '/chess',
	timer: '/cube', rubiks: '/cube', cubing: '/cube', speedcubing: '/cube',
	curvature: '/geometry', cabinet: '/geometry', surfaces: '/geometry',
	bio: '/about', me: '/about', contact: '/',
};

// How many letters to add, drop, change or swap with a neighbor to turn one word into the other.
export const typos = (a, b) => {
	const rows = [Array.from({ length: b.length + 1 }, (_, j) => j)];
	for (let i = 1; i <= a.length; i++) {
		rows[i] = [i];
		for (let j = 1; j <= b.length; j++) {
			rows[i][j] = Math.min(rows[i - 1][j] + 1, rows[i][j - 1] + 1, rows[i - 1][j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
			if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) rows[i][j] = Math.min(rows[i][j], rows[i - 2][j - 2] + 1);
		}
	}
	return rows[a.length][b.length];
};

const clean = (pathname) => {
	let path = pathname;
	try { path = decodeURIComponent(pathname); } catch { /* not a valid address, so taken as it is */ }
	return path.toLowerCase().replace(/\.html?$/, '').replace(/[\s.,;:!?)\]>'"]+$/, '').replace(/^\/index$/, '/').replace(/(.)\/+$/, '$1');
};

// The page that an address names apart from its capitals, or a slash, ".html" or stray mark at the end, such as "/Chess" or "/cube).".
// Nothing when the address is already right.
export const samePage = (pathname, list = shown) => {
	const path = clean(pathname);
	if (path === pathname) return undefined;
	return list.find((page) => page.path === path);
};

// The page to suggest for any other wrong address, or nothing when none is close.
export const nearestPage = (pathname, list = shown) => {
	const word = clean(pathname).split('/').find(Boolean)?.replace(/[^a-z0-9]/g, '');
	if (!word) return undefined;
	const also = Object.hasOwn(ALSO, word) ? ALSO[word] : null;
	if (also) return list.find((page) => page.path === also);
	const [best] = list.filter((page) => page.path !== '/')
		.map((page) => {
			const name = page.path.slice(1);
			const starts = word.length >= 3 && (name.startsWith(word) || word.startsWith(name));
			return { page, off: starts ? 0 : typos(word, name), room: Math.max(1, Math.floor(name.length / 3)) };
		})
		.filter(({ off, room }) => off <= room)
		.sort((a, b) => a.off - b.off);
	return best?.page;
};
