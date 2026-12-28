// What the search box looks through: every page, and the parts of the pages that have an address.
import { courseHash, courseMap } from './course-map.js';
import { ALSO } from './nearest-page.js';

// Parts of the Chess and Cube pages: [name, address, a line about it, other words for it].
export const PARTS = [
	['Watch a game', '/chess#watch', 'My chess games, move by move', 'replay turning point latest best win'],
	['Find the checkmate', '/chess#puzzles', 'Chess puzzles from my own games', 'mate in one two moves tactics'],
	['Play against my moves', '/chess#play', 'A chess game against the moves I play', 'computer opponent engine easy'],
	['Find a game', '/chess#find', 'My chess games by opponent or opening', 'username chess.com'],
	['Chess rating', '/chess#rating', 'How my rating changed', 'elo rapid blitz bullet chart'],
	['How my games end', '/chess#endings', 'My chess results by length and ending', 'checkmate resignation time draw stalemate longest quickest win'],
	['Chess openings', '/chess#openings', 'The openings I play most', 'scandinavian italian vienna gambit'],
	['Solve your cube', '/cube#solver', 'Paint in your cube and get a solution', "rubik's rubiks solver"],
];

// The models of Curvature Cabinet, by the names the app uses for them in an address (scripts/cabinet-extras.html).
export const MODELS = {
	curvature: {
		torus: 'Torus', sphere: 'Sphere', ellipsoid: 'Ellipsoid', quadric: 'Dome to saddle', bend: 'Catenoid and helicoid', paper: 'Rolled paper',
		enneper: 'Enneper surface', monkey: 'Monkey saddle', eggbox: 'Egg box', pseudosphere: 'Pseudosphere', dini: 'Dini\u2019s surface',
		breather: 'Breather surface', kuen: 'Kuen\u2019s surface', mobius: 'M\u00f6bius strip', klein: 'Klein bottle', boy: 'Boy\u2019s surface',
		flamm: 'Flamm\u2019s paraboloid', shell: 'Seashell',
	},
	curves: {
		trefoil: 'Trefoil knot', helix: 'Helix', torusknot: 'Torus knot', eight: 'Figure-eight knot', viviani: 'Viviani\u2019s curve',
		seam: 'Tennis-ball seam', loxodrome: 'Loxodrome', cubic: 'Twisted cubic', spiral: 'Euler spiral', waves: 'From curvature and torsion',
	},
};

// "8-Bit ALU" -> "8-bit-alu"
export const slug = (text) => plain(text).replace(/ /g, '-');

const plain = (text) => text.normalize('NFD').replace(/[\u0300-\u036f'\u2019]/g, '').toLowerCase().replace(/[^a-z0-9+#]+/g, ' ').trim();

// Everything there is to find, as { title, about, to, words }. An address on another site, or of the app on the
// Geometry page, has "out" set.
export function searchEntries(content, pages) {
	const { lab, coursework, geometry, reading, resume } = content;
	const shown = pages.filter((page) => !page.hidden);
	const onMap = new Set(coursework.map ? courseMap({ ...coursework.map, terms: coursework.terms }).courses.map((c) => c.code) : []);
	const also = (path) => Object.keys(ALSO).filter((word) => ALSO[word] === path).join(' ');
	const coursesOf = (to) => Object.keys(coursework.demos).filter((code) => coursework.demos[code] === to);
	const entries = [
		...shown.map(({ name, path, title }) => ({ title: name, about: content.home.notes[path] || (path === '/' ? 'Email, GitHub, and LinkedIn' : title), to: path, words: `${title} ${also(path)}` })),
		...Object.entries(lab).filter(([, demo]) => demo.title).map(([key, demo]) => {
			const courses = coursesOf(`/lab#${key}`).join(', ') || demo.course;
			return { title: demo.title, about: `Lab demo${courses ? ` for ${courses}` : ''}`, to: `/lab#${key}`, words: demo.text };
		}),
		...PARTS.map(([title, to, about, words]) => ({ title, about, to, words })),
		...geometry.parts.map(([name, part, text]) => ({ title: name, about: text, to: `${geometry.app}#${part}`, out: true, words: geometry.title })),
		...Object.entries(MODELS).flatMap(([part, models]) => Object.entries(models).map(([key, name]) => (
			{ title: name, about: `3D ${part === 'curves' ? 'curve' : 'surface'} in ${geometry.title}`, to: `${geometry.app}#${part}=${key}`, out: true, words: '' }))),
		...[...coursework.terms].reverse().flatMap((term) => term.courses.map(([code, name]) => (
			{ title: `${code}: ${name}`, about: `Course, ${term.title.split(' ').slice(0, 2).join(' ')}`, to: `/coursework${onMap.has(code) ? courseHash(code) : ''}`, words: code.replace(' ', '') }))),
		...reading.sections.flatMap((section) => section.books.map((book) => (
			{ title: book.title, about: `Reading list${book.author ? `, by ${book.author}` : ''}`, to: '/reading', words: section.title }))),
		...resume.sections.flatMap((section) => section.entries.map((entry) => (
			{ title: entry.title, about: ['Resume', entry.org || entry.place].filter(Boolean).join(', '), to: `/resume#${slug(entry.title)}`, words: [section.title, entry.note, ...(entry.points || [])].join(' ') }))),
		{ title: 'Skills', about: 'Resume', to: '/resume#skills', words: resume.skills.map(([, list]) => list).join(' ') },
	];
	const paths = new Set(shown.map((page) => page.path));
	return entries.filter((e) => e.out || paths.has(e.to.split('#')[0]))
		.map((e) => ({ ...e, look: [e.title, e.about, e.words].map((text) => ` ${plain(text)} `) }));
}

// The entries that have every word typed, or the start of one, with the best first.
export function search(entries, typed) {
	const words = plain(typed).split(' ').filter(Boolean);
	if (!words.length) return [];
	return entries
		.map((entry) => {
			const [title, about, rest] = entry.look;
			const points = words.map((word) => (title.includes(` ${word} `) ? 5 : title.includes(` ${word}`) ? 4 : about.includes(` ${word}`) ? 2 : rest.includes(` ${word}`) ? 1 : 0));
			const whole = title.startsWith(` ${words.join(' ')}`) ? 2 : 0;
			return { entry, score: points.includes(0) ? 0 : points.reduce((a, b) => a + b, whole) };
		})
		.filter(({ score }) => score)
		.sort((a, b) => b.score - a.score)
		.map(({ entry }) => entry);
}
