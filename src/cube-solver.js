// Solves any 3x3 cube in about 20 moves with Kociemba's two-phase algorithm. The first phase brings
// the cube to a state that needs only U, D and half turns; the second finishes it with those.
// https://kociemba.org/twophase.htm

import { stickers } from './cube.js';

// A cube is written as 54 letters, naming the face each sticker belongs to: U, then R, F, D, L and B,
// each from left to right and top to bottom, as in the unfolded picture.
export const ORDER = 'URFDLB';
const at = (name) => ORDER.indexOf(name[0]) * 9 + Number(name[1]) - 1;
const CORNERS = ['U9 R1 F3', 'U7 F1 L3', 'U1 L1 B3', 'U3 B1 R3', 'D3 F9 R7', 'D1 L9 F7', 'D7 B9 L7', 'D9 R9 B7'].map((c) => c.split(' ').map(at));
const EDGES = ['U6 R2', 'U8 F2', 'U4 L2', 'U2 B2', 'D6 R8', 'D2 F8', 'D4 L8', 'D8 B8', 'F6 R4', 'F4 L6', 'B6 L4', 'B4 R6'].map((e) => e.split(' ').map(at));
const home = (places) => places.map((p) => p.map((i) => ORDER[Math.floor(i / 9)]));
const CORNER_COLORS = home(CORNERS), EDGE_COLORS = home(EDGES);

export function lettersAfter(moves) {
	const letters = Array(54);
	for (const { color, face, col, row } of stickers(moves)) letters[ORDER.indexOf(face) * 9 + row * 3 + col] = color;
	return letters.join('');
}

// Which piece is in each place, and how it is turned: { corners, twists, edges, flips }.
// A place holding stickers no piece has gets -1.
function pieces(letters) {
	const read = (places, colors) => {
		const which = [], turned = [];
		for (const place of places) {
			const seen = place.map((i) => letters[i]);
			const n = seen.length;
			let piece = -1, by = 0;
			for (let t = 0; t < n && piece < 0; t++) {
				piece = colors.findIndex((c) => c.every((color, k) => color === seen[(k + t) % n]));
				by = t;
			}
			which.push(piece);
			turned.push(by);
		}
		return [which, turned];
	};
	const [corners, twists] = read(CORNERS, CORNER_COLORS);
	const [edges, flips] = read(EDGES, EDGE_COLORS);
	return { corners, twists, edges, flips };
}

const sum = (list) => list.reduce((a, b) => a + b, 0);
const odd = (order) => order.reduce((n, a, i) => n + order.slice(i + 1).filter((b) => b < a).length, 0) % 2;

// What is wrong with a fully colored cube, as { text, stickers } with the places to look at, or null if it can be solved.
export function problem(letters) {
	const { corners, twists, edges, flips } = pieces(letters);
	for (const [which, places, name] of [[corners, CORNERS, 'corner'], [edges, EDGES, 'edge']]) {
		const wrong = which.indexOf(-1);
		if (wrong >= 0) return { text: `No ${name} piece has these colors together.`, stickers: places[wrong] };
		const twice = which.findIndex((p, i) => which.indexOf(p) !== i);
		if (twice >= 0) return { text: `This ${name} piece is on the cube twice.`, stickers: [...places[which.indexOf(which[twice])], ...places[twice]] };
	}
	if (sum(twists) % 3) return { text: 'Every sticker could be right, but then one corner is twisted in place, and turning the sides can’t fix that.', stickers: [] };
	if (sum(flips) % 2) return { text: 'Every sticker could be right, but then one edge is flipped in place, and turning the sides can’t fix that.', stickers: [] };
	if (odd(corners) !== odd(edges)) return { text: 'Every sticker could be right, but then two pieces are swapped, and turning the sides can’t fix that.', stickers: [] };
	return null;
}

// ---------- Moves on pieces ----------

const MOVES = [...ORDER].flatMap((face) => ['', '2', '\u2019'].map((amount) => face + amount));
const TURNS = MOVES.map((move) => pieces(lettersAfter([move])));
const GENTLE = MOVES.map((move, i) => i).filter((i) => /^[UD]|2/.test(MOVES[i])); // the moves of the second phase

const apply = (cube, turn) => ({
	corners: turn.corners.map((p) => cube.corners[p]),
	twists: turn.corners.map((p, i) => (cube.twists[p] + turn.twists[i]) % 3),
	edges: turn.edges.map((p) => cube.edges[p]),
	flips: turn.edges.map((p, i) => (cube.flips[p] + turn.flips[i]) % 2),
});

// ---------- Numbers that stand for part of a cube ----------

function rank(order) {
	let n = 0;
	for (let i = 0; i < order.length; i++) {
		n *= order.length - i;
		for (let j = i + 1; j < order.length; j++) if (order[j] < order[i]) n++;
	}
	return n;
}
function unrank(n, size) {
	const digits = [];
	for (let i = 1; i <= size; i++) { digits.unshift(n % i); n = Math.floor(n / i); }
	const left = Array.from({ length: size }, (_, i) => i);
	return digits.map((d) => left.splice(d, 1)[0]);
}

const digits = (n, base, size) => {
	const out = [];
	for (let i = 0; i < size; i++) { out.unshift(n % base); n = Math.floor(n / base); }
	return [...out, (base - (sum(out) % base)) % base];
};
const number = (list, base) => list.slice(0, -1).reduce((n, d) => n * base + d, 0);

// The places of the four edges that belong between the top and the bottom, whatever their order.
const mask = (edges) => edges.reduce((m, e, i) => (e >= 8 ? m | (1 << i) : m), 0);
const MASKS = [];
for (let m = 0; m < 4096; m++) if (sum(digits(m, 2, 12).slice(0, 12)) === 4) MASKS.push(m);
const MASK_AT = new Int16Array(4096);
MASKS.forEach((m, i) => { MASK_AT[m] = i; });

// The table of where every move takes each number. "turned" gives the number after one move.
function moveTable(size, moves, turned) {
	const table = new Uint16Array(size * 18);
	for (let n = 0; n < size; n++) {
		const after = turned(n);
		for (const m of moves) table[n * 18 + m] = after(TURNS[m]);
	}
	return table;
}

// The fewest moves that bring each pair of numbers home, found by working outward from there.
function distances(sizeA, tableA, homeA, sizeB, tableB, homeB, moves) {
	const table = new Int8Array(sizeA * sizeB).fill(-1);
	const queue = new Int32Array(sizeA * sizeB);
	queue[0] = homeA * sizeB + homeB;
	table[queue[0]] = 0;
	for (let head = 0, tail = 1; head < tail; head++) {
		const here = queue[head];
		const a = Math.floor(here / sizeB) * 18, b = (here % sizeB) * 18;
		for (const m of moves) {
			const next = tableA[a + m] * sizeB + tableB[b + m];
			if (table[next] < 0) { table[next] = table[here] + 1; queue[tail++] = next; }
		}
	}
	return table;
}

let tables = null;
export function prepare() {
	if (tables) return tables;
	const all = MOVES.map((_, i) => i);
	const twist = moveTable(2187, all, (n) => { const t = digits(n, 3, 7); return (turn) => number(turn.corners.map((p, i) => (t[p] + turn.twists[i]) % 3), 3); });
	const flip = moveTable(2048, all, (n) => { const f = digits(n, 2, 11); return (turn) => number(turn.edges.map((p, i) => (f[p] + turn.flips[i]) % 2), 2); });
	const middle = moveTable(495, all, (n) => (turn) => MASK_AT[turn.edges.reduce((m, p, i) => ((MASKS[n] >> p) & 1 ? m | (1 << i) : m), 0)]);
	const corner = moveTable(40320, GENTLE, (n) => { const c = unrank(n, 8); return (turn) => rank(turn.corners.map((p) => c[p])); });
	const edge = moveTable(40320, GENTLE, (n) => { const e = unrank(n, 8); return (turn) => rank(turn.edges.slice(0, 8).map((p) => e[p])); });
	const slice = moveTable(24, GENTLE, (n) => { const s = unrank(n, 4); return (turn) => rank(turn.edges.slice(8).map((p) => s[p - 8])); });
	const home = MASK_AT[0b111100000000];
	tables = {
		twist, flip, middle, corner, edge, slice, home,
		twistFar: distances(2187, twist, 0, 495, middle, home, all),
		flipFar: distances(2048, flip, 0, 495, middle, home, all),
		cornerFar: distances(40320, corner, 0, 24, slice, 0, GENTLE),
		edgeFar: distances(40320, edge, 0, 24, slice, 0, GENTLE),
	};
	return tables;
}

// ---------- The search ----------

// Never the same face twice in a row, and opposite faces only in one order.
const allowed = (move, last) => {
	const face = Math.floor(move / 3), before = Math.floor(last / 3);
	return last < 0 || (face !== before && face + 3 !== before);
};

// A short list of moves that solves the cube. It keeps looking for a shorter one for "patience"
// milliseconds, and longer if it has nothing within 22 moves by then, which is rare.
export function solve(letters, patience = 400) {
	const T = prepare();
	const start = pieces(letters);
	if (letters === lettersAfter([])) return [];
	const path = [];
	const deadline = performance.now() + patience;
	let best = null, checks = 0, done = false;

	const second = (corner, edge, slice, left, last) => {
		if (Math.max(T.cornerFar[corner * 24 + slice], T.edgeFar[edge * 24 + slice]) > left) return false;
		if (left === 0) return true;
		for (const m of GENTLE) {
			if (!allowed(m, last)) continue;
			path.push(m);
			if (second(T.corner[corner * 18 + m], T.edge[edge * 18 + m], T.slice[slice * 18 + m], left - 1, m)) return true;
			path.pop();
		}
		return false;
	};

	const finish = () => {
		const depth = path.length;
		const cube = path.reduce((c, m) => apply(c, TURNS[m]), start);
		const corner = rank(cube.corners), edge = rank(cube.edges.slice(0, 8)), slice = rank(cube.edges.slice(8));
		const most = Math.min(best ? best.length - 1 - depth : 18, best ? 10 : 18);
		for (let left = 0; left <= most; left++) {
			if (!second(corner, edge, slice, left, depth ? path[depth - 1] : -1)) continue;
			best = [...path];
			path.length = depth;
			return;
		}
	};

	const first = (twist, flip, middle, left, last) => {
		if (Math.max(T.twistFar[twist * 495 + middle], T.flipFar[flip * 495 + middle]) > left) return;
		if (left === 0) { finish(); return; }
		if (best?.length <= 22 && (++checks & 1023) === 0 && performance.now() > deadline) done = true;
		for (let m = 0; m < 18 && !done; m++) {
			if (!allowed(m, last)) continue;
			path.push(m);
			first(T.twist[twist * 18 + m], T.flip[flip * 18 + m], T.middle[middle * 18 + m], left - 1, m);
			path.pop();
		}
	};
	const twist = number(start.twists, 3), flip = number(start.flips, 2), middle = MASK_AT[mask(start.edges)];
	for (let depth = 0; !done && (!best || depth < best.length); depth++) first(twist, flip, middle, depth, -1);
	return best.map((m) => MOVES[m]);
}

// ---------- Scrambles ----------

const shuffled = (size, random) => {
	const list = Array.from({ length: size }, (_, i) => i);
	for (let i = size - 1; i > 0; i--) {
		const j = Math.floor(random() * (i + 1));
		[list[i], list[j]] = [list[j], list[i]];
	}
	return list;
};

// The 54 letters of a random cube, with each of the 43 quintillion that can be solved equally likely.
export function randomCube(random = Math.random) {
	const corners = shuffled(8, random), edges = shuffled(12, random);
	if (odd(corners) !== odd(edges)) [edges[0], edges[1]] = [edges[1], edges[0]];
	const twists = digits(Math.floor(random() * 2187), 3, 7), flips = digits(Math.floor(random() * 2048), 2, 11);
	const letters = [...ORDER].flatMap((face) => Array(9).fill(face));
	const paint = (places, colors, which, turned) => places.forEach((place, i) => place.forEach((_, k) => {
		letters[place[(k + turned[i]) % place.length]] = colors[which[i]][k];
	}));
	paint(CORNERS, CORNER_COLORS, corners, twists);
	paint(EDGES, EDGE_COLORS, edges, flips);
	return letters.join('');
}

export const opposite = (move) => (move[1] === '2' ? move : move.length > 1 ? move[0] : `${move}\u2019`);

// Moves that lead to a random cube, as in competitions: the way to solve it, backwards.
// https://www.worldcubeassociation.org/regulations/#4b3
export function randomScramble(random = Math.random, patience = 250) {
	return solve(randomCube(random), patience).reverse().map(opposite);
}
