// A 3x3 cube: scrambles, the picture of a scrambled cube, and averages.

export const COLORS = { U: '#ffffff', D: '#ffd83d', F: '#1fa34a', B: '#2166d1', R: '#d5312c', L: '#ff8a1f' };

const FACES = 'UDRLFB';
const AXIS = { U: 1, D: 1, R: 0, L: 0, F: 2, B: 2 };

// 20 random moves, never turning the same face twice in a row, or going back to a face
// after only its opposite was turned (R L R is the same as R2 L).
export function scramble(random = Math.random) {
	const moves = [];
	while (moves.length < 20) {
		const face = FACES[Math.floor(random() * 6)];
		const last = moves[moves.length - 1]?.[0];
		const before = moves[moves.length - 2]?.[0];
		if (face === last || (face === before && AXIS[face] === AXIS[last])) continue;
		moves.push(face + ['', '\u2019', '2'][Math.floor(random() * 3)]);
	}
	return moves;
}

// Directions: x is right, y is up, z is toward you. Each turn is a clockwise quarter turn,
// seen from the positive end of its axis.
const QUARTER = [
	([x, y, z]) => [x, z, -y],
	([x, y, z]) => [-z, y, x],
	([x, y, z]) => [y, -x, z],
];
const NORMALS = { U: [0, 1, 0], D: [0, -1, 0], R: [1, 0, 0], L: [-1, 0, 0], F: [0, 0, 1], B: [0, 0, -1] };
// Column and row of a sticker on its face, in the unfolded picture.
const CELL = {
	U: ([x, , z]) => [x + 1, z + 1],
	D: ([x, , z]) => [x + 1, 1 - z],
	F: ([x, y]) => [x + 1, 1 - y],
	B: ([x, y]) => [1 - x, 1 - y],
	R: ([, y, z]) => [1 - z, 1 - y],
	L: ([, y, z]) => [z + 1, 1 - y],
};

// A move for people who don't know the letters, such as "right side, counterclockwise".
const SIDES = { U: 'top', D: 'bottom', F: 'front', B: 'back', R: 'right', L: 'left' };
export const inWords = (move) => `${SIDES[move[0]]} side, ${move.endsWith('2') ? 'half turn' : move.length > 1 ? 'counterclockwise' : 'clockwise'}`;

// Which layer a move turns, and by how much: { axis, side, angle }. A clockwise turn is a negative
// angle around an axis pointing out of the face.
export function turn(move) {
	const axis = AXIS[move[0]];
	const side = NORMALS[move[0]][axis];
	const amount = move[1] === '2' ? 2 : move.length > 1 ? -1 : 1;
	return { axis, side, angle: (-Math.PI / 2) * amount * side };
}

// Where the 54 stickers are in space after the given moves: { color, position, normal }.
export function place(moves) {
	const all = [];
	for (const [color, n] of Object.entries(NORMALS)) {
		for (const a of [-1, 0, 1]) for (const b of [-1, 0, 1]) {
			const axis = n.findIndex((c) => c !== 0);
			const position = [a, b];
			position.splice(axis, 0, n[axis]);
			all.push({ color, position, normal: n });
		}
	}
	for (const move of moves) {
		const { axis, side } = turn(move);
		const quarters = move[1] === '2' ? 2 : (move.length > 1) === (side > 0) ? 3 : 1;
		for (const s of all) {
			if (s.position[axis] !== side) continue;
			for (let i = 0; i < quarters; i++) {
				s.position = QUARTER[axis](s.position);
				s.normal = QUARTER[axis](s.normal);
			}
		}
	}
	return all;
}

// The same stickers in the unfolded picture: { color, face, col, row }, where color is the face it came from.
export function stickers(moves) {
	return place(moves).map(({ color, position, normal }) => {
		const [face] = Object.entries(NORMALS).find(([, n]) => n.every((c, i) => c === normal[i] || c + normal[i] === 0 && c === 0));
		const [col, row] = CELL[face](position);
		return { color, face, col, row };
	});
}

// Whether the cube looks solved after the given moves: every side has one color.
export const isSolved = (moves) => {
	const seen = {};
	return stickers(moves).every(({ face, color }) => (seen[face] ??= color) === color);
};

// Competitions give 15 seconds to look at the cube. Starting at 15.00 or later adds 2 seconds, and from 17.00
// the solve doesn't count. https://www.worldcubeassociation.org/regulations/#A4d
export const INSPECTION = 15000;
export const inspectionPenalty = (ms) => (ms >= INSPECTION + 2000 ? 'DNF' : ms >= INSPECTION ? '+2' : undefined);
// What the timer shows while looking: 15 counting down to 1, then the penalty.
export const countdown = (ms) => inspectionPenalty(ms) || String(Math.max(1, Math.ceil((INSPECTION - ms) / 1000)));

// Time of a solve in milliseconds; a DNF ("did not finish") counts as slower than anything.
export const total = (solve) => (solve.penalty === 'DNF' ? Infinity : solve.ms + (solve.penalty === '+2' ? 2000 : 0));

// Average of the last n solves, without the best and the worst, as in competitions. An average of 100
// leaves out the best and the worst five. null if there aren't enough solves yet.
export function average(solves, n) {
	if (solves.length < n) return null;
	const cut = Math.ceil(n / 20);
	const times = solves.slice(-n).map(total).sort((a, b) => a - b).slice(cut, -cut);
	return times.reduce((sum, t) => sum + t, 0) / times.length;
}

// Which of the solves an average leaves out, as a set of their places in the list.
export function leftOut(solves) {
	const cut = Math.ceil(solves.length / 20);
	const order = solves.map(total).map((t, i) => [t, i]).sort(([a, i], [b, j]) => (a === b ? i - j : a - b)).map(([, i]) => i);
	return new Set([...order.slice(0, cut), ...order.slice(-cut)]);
}

// The latest and the best average of n: { now, best, bestEnd, isNew }. bestEnd is the place of the last solve in
// the best one. isNew tells whether the last solve made the best one, beating an earlier average.
export function averages(solves, n) {
	const all = [];
	for (let end = n; end <= solves.length; end++) all.push(average(solves.slice(end - n, end), n));
	if (!all.length) return { now: null, best: null, bestEnd: null, isNew: false };
	const now = all[all.length - 1], before = all.slice(0, -1).reduce((a, b) => Math.min(a, b), Infinity);
	const best = Math.min(now, before);
	return { now, best, bestEnd: all.indexOf(best) + n - 1, isNew: all.length > 1 && now < before };
}

// The solves in groups of the same size, oldest first, to see how the times change over years: at most "most" groups,
// of at least "least" solves. Each has the places of its first and last solve, the middle time, and where the middle
// half of the times starts and ends. DNFs aren't counted, and a group with nothing else has null times. The size of
// the first group can differ, because it takes what is left over.
export function groups(solves, most, least = 1) {
	const size = Math.max(least, Math.ceil(solves.length / most));
	const list = [];
	for (let start, end = solves.length; end > 0; end = start) {
		start = end - size < size / 2 ? 0 : end - size;
		const times = solves.slice(start, end).map(total).filter(Number.isFinite).sort((a, b) => a - b);
		const part = (share) => {
			if (!times.length) return null;
			const at = share * (times.length - 1), below = Math.floor(at);
			return times[below] + (at - below) * (times[Math.ceil(at)] - times[below]);
		};
		list.unshift({ start, end: end - 1, low: part(0.25), middle: part(0.5), high: part(0.75) });
	}
	return list;
}

export function format(ms) {
	if (ms == null) return '–';
	if (ms === Infinity) return 'DNF';
	const hundredths = Math.floor(ms / 10 + 1e-6);
	const minutes = Math.floor(hundredths / 6000);
	const seconds = ((hundredths % 6000) / 100).toFixed(2);
	return minutes ? `${minutes}:${seconds.padStart(5, '0')}` : seconds;
}
