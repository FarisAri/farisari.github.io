// What the search box looks through: every page, and the parts of the pages that have an address.
import { courseHash, courseMap } from './course-map.js';
import { ALSO, nearestPage, typos } from './nearest-page.js';

// Parts of the Chess and Cube pages: [name, address, a line about it, other words for it].
export const PARTS = [
	['Watch a game', '/chess#watch', 'My chess games, move by move', 'replay turning point latest best win lichess pgn'],
	['Find the checkmate', '/chess#puzzles', 'Chess puzzles from my own games', 'mate in one two moves tactics'],
	['Play against my moves', '/chess#play', 'A chess game against the moves I play', 'computer opponent engine easy bot ai'],
	['Find a game', '/chess#find', 'My chess games by opponent or opening', 'username chess.com'],
	['Chess rating', '/chess#rating', 'How my rating changed', 'elo rapid blitz bullet chart'],
	['How my games go', '/chess#endings', 'My chess results by length, by ending, and after a win or a loss', 'end checkmate resignation time draw stalemate longest quickest win streak tilt next'],
	['Chess openings', '/chess#openings', 'The openings I play most', 'scandinavian italian vienna gambit sicilian slav defense'],
	['Your own scramble', '/cube#moves', 'Type cube moves, see them in 3D and share them', 'algorithm algorithms alg algs notation type'],
	['Solve your cube', '/cube#solver', 'Paint in your cube and get a solution', "rubik's rubiks solver"],
];

// What else people may call things, for what the text on the site doesn't say itself.
export const MORE = {
	'/': 'email address location contact info source code',
	'/coursework': 'classes schedule term quarter upcoming next math',
	'/about': 'photo picture who biography',
	'/resume': 'pdf download job jobs career employment hire hiring internship degree education',
	'/resume#oregon-state-university': 'osu college school degree major study studies studying graduate graduates graduation gpa clubs nsbe',
	'/cube': 'speedcube speedcuber speedcubing times rubik rubix 3x3 stopwatch clock csTimer average of 5 12 ao5 ao12 personal best record pb scrambler',
	'/chess': 'eudoxusOne chess.com',
	'/geometry': 'gaussian manifold 3D',
	'/chess#find': 'sicilian caro kann french eudoxusOne',
	'/lab#fourier': 'drawing transform series fft dft epicycles frequency signals dsp',
	'/lab#sampling': 'sampling aliasing nyquist audio frequency signals dsp wave',
	'/lab#matrix': 'matrices determinant eigenvalue eigenvalues eigenvector eigenvectors linear algebra transformation rotation shear reflection multiplication inverse invertible singular',
	'/lab#field': 'curl divergence vector calculus flow pendulum whirlpool saddle van der pol slope ode odes differential equations phase portrait',
	'/lab#circuit': 'resonance oscillation oscillator damping damped ohm ohms law resistor capacitor inductor electronics voltage current amps differential equations step response',
	'/lab#alu': 'binary adder add addition subtraction signed unsigned twos complement overflow verilog processor cpu logic hardware hexadecimal',
	'/lab#mst': 'mst kruskal prim greedy graph theory network algorithms',
	'/lab#routing': 'routing router shortest path graph theory network internet algorithms ospf',
	'/curvature-cabinet/#curvature=torus': 'donut doughnut',
	'/curvature-cabinet/#curvature=mobius': 'moebius',
};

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
			{ course: true, title: `${code}: ${name}`, about: `Course, ${term.title.split(' ').slice(0, 2).join(' ')}`, to: `/coursework${onMap.has(code) ? courseHash(code) : ''}`, words: [code, ...(code.startsWith('MTH') ? [code.replace('MTH', 'MATH')] : [])].flatMap((c) => [c, c.replace(' ', '')]).join(' ') }))),
		...reading.sections.flatMap((section) => section.books.map((book) => (
			{ title: book.title, about: `Reading list${book.author ? `, by ${book.author}` : ''}`, to: '/reading', words: `${section.title} ${book.course || ''}` }))),
		...resume.sections.flatMap((section) => section.entries.map((entry) => (
			{ title: entry.title, about: ['Resume', entry.org || entry.place].filter(Boolean).join(', '), to: `/resume#${slug(entry.title)}`, words: [section.title, entry.note, ...(entry.points || [])].join(' ') }))),
		{ title: 'Skills', about: 'Resume', to: '/resume#skills', words: `${resume.skills.flat().join(' ')} programming coding software` },
	];
	const paths = new Set(shown.map((page) => page.path));
	const more = { ...MORE, '/about': `${MORE['/about']} ${content.about.paragraphs.flat().map((piece) => piece.text || piece).join('')} ${content.about.imageAlt} machine learning artificial intelligence` };
	return entries.filter((e) => e.out || paths.has(e.to.split('#')[0]))
		.map((e) => ({ ...e, look: [e.title, e.about, `${e.words} ${e.course ? '' : more[e.to] || ''}`].map((text) => ` ${plain(text)} `) }));
}

// Words that say nothing about what is being looked for, so "when does he graduate" is a search for "graduate".
const FILLER = new Set('a an the of for to in on at is are was were do does did can what whats which when where how he him she they them his her their you your my faris fariss ari aris know and or with about you i me it'.split(' '));
const wordsOf = (typed) => {
	const words = plain(typed).split(' ').filter(Boolean);
	const telling = words.filter((word) => !FILLER.has(word));
	return telling.length ? telling : words;
};

// The same words, with each one that is nowhere on the site changed to the nearest one that is. Returns nothing when
// there is nothing to change, or nothing near. Course numbers stay as they are, since another number is another course.
export function correct(entries, typed) {
	const all = entries.map(({ look }) => look.join('')).join('');
	const known = [...new Set(all.split(' ').flatMap((word) => [word, word.replace(/s$/, '')]))].filter((word) => word.length > 3 && !/\d/.test(word));
	const words = wordsOf(typed);
	const fixed = words.map((word) => {
		if (word.length < 4 || /\d/.test(word) || all.includes(` ${word}`)) return word;
		const room = word.length < 8 ? 1 : 2;
		const near = known.filter((other) => other[0] === word[0] && Math.abs(other.length - word.length) <= room)
			.map((other) => [other, typos(word, other)]).filter(([, off]) => off <= room).sort((a, b) => a[1] - b[1]);
		return near[0]?.[0] || word;
	});
	return fixed.join(' ') === words.join(' ') ? null : fixed.join(' ');
}

// How well a word fits an entry: best as a whole word in its title, and not at all with 0.
const fit = ({ look: [title, about, rest] }, word) => (title.includes(` ${word} `) ? 5 : title.includes(` ${word}`) ? 4 : about.includes(` ${word}`) ? 2 : rest.includes(` ${word}`) ? 1 : 0);

// The entries that have every word typed, or the start of one, with the best first.
export function search(entries, typed) {
	const words = wordsOf(typed);
	if (!words.length) return [];
	return entries
		.map((entry) => {
			const points = words.map((word) => fit(entry, word));
			const whole = entry.look[0].startsWith(` ${plain(typed)}`) ? 2 : 0;
			return { entry, score: points.includes(0) ? 0 : points.reduce((a, b) => a + b, whole) };
		})
		.filter(({ score }) => score)
		.sort((a, b) => b.score - a.score)
		.map(({ entry }) => entry);
}

// For when no entry has every word: the entries that have some of them, and which words those are. A word that few entries
// have says more than one that is everywhere, so "circuit simulator" leads to the circuit.
export function nearly(entries, typed, most = 4) {
	// The start of a short word is in too many others: "bot" is not about a bottle.
	const has = (entry, word) => (word.length > 4 || entry.look.some((text) => text.includes(` ${word} `) || text.includes(` ${word}s `)) ? fit(entry, word) : 0);
	const words = [...new Set(wordsOf(typed).map((word) => (word.length > 3 ? word.replace(/(?<=ss)es$|(?<!s)s$/, '') : word)))];
	const known = words.map((word) => [word, entries.filter((entry) => has(entry, word)).length]).filter(([word, n]) => n && word.length > 1);
	const found = entries
		.map((entry) => ({ entry, score: known.reduce((sum, [word, n]) => sum + Math.log(1 + entries.length / n) * Math.sqrt(has(entry, word)), 0) }))
		.filter(({ score }) => score)
		.sort((a, b) => b.score - a.score)
		.filter(({ score }, i, [best]) => score > best.score / 2)
		.slice(0, most)
		.map(({ entry }) => entry);
	return { found, words: known.map(([word]) => word).filter((word) => found.some((entry) => has(entry, word))) };
}

const NOISE = ['faris', 'ari', 'my', 'index', 'html', 'htm', 'php', 'page', 'pages', 'www', 'the', 'and', 'en', 'home', 'main'];

// What a wrong address was probably meant for, best first: the page with a name like it, then what the search finds for
// the words in it, so "/lab/fourier" leads to the drawing demo and "/mth-341" to the course.
export function suggest(entries, pathname, pages, most = 3) {
	let path = pathname;
	try { path = decodeURIComponent(pathname); } catch { /* not a valid address, so taken as it is */ }
	// "/blog/myChessGames.html" -> ["blog", "my chess games"]
	const parts = path.split('/').map((part) => plain(part.replace(/([a-z])([A-Z])/g, '$1 $2').replace(/\.[a-z]{2,5}$/i, '')).split(' ').filter((word) => word.length > 1 && !NOISE.includes(word)).join(' ')).filter(Boolean);
	const look = (words) => {
		const found = search(entries, words);
		if (found.length) return found;
		const other = correct(entries, words);
		return other ? search(entries, other) : [];
	};
	// All of the address if anything fits it, or else its last part, which says the most.
	const all = look(parts.join(' '));
	const found = all.length || parts.length < 2 ? all : look(parts.at(-1));
	const page = nearestPage(pathname, pages);
	const first = page && entries.find((entry) => entry.to === page.path);
	// After the best of them, only what has one of the words in its name, or the list says little.
	const words = parts.join(' ').split(' ');
	const named = found.filter(({ look: [title] }, i) => !i || words.some((word) => title.includes(` ${word}`)));
	return [...new Set([first, ...named].filter(Boolean))].slice(0, most);
}
