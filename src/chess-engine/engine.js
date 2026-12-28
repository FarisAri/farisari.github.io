// A small chess engine: the rules, a simple judgement of a position, and a search a few moves ahead.
// Squares are numbered 0 to 127, sixteen to a row, so "square & 136" is zero only on the board.
// Pieces are 1 to 6 (pawn, knight, bishop, rook, queen, king), negative for Black.

const [PAWN, KNIGHT, BISHOP, ROOK, QUEEN, KING] = [1, 2, 3, 4, 5, 6];
const LETTERS = ' pnbrqk';
const STRAIGHT = [-16, 16, -1, 1], DIAGONAL = [-17, -15, 15, 17];
const JUMPS = [-33, -31, -18, -14, 14, 18, 31, 33];
const STEPS = { [KNIGHT]: JUMPS, [BISHOP]: DIAGONAL, [ROOK]: STRAIGHT, [QUEEN]: [...STRAIGHT, ...DIAGONAL], [KING]: [...STRAIGHT, ...DIAGONAL] };
const START = 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1';

export const squareName = (s) => 'abcdefgh'[s & 7] + (8 - (s >> 4));
const squareNumber = (name) => (8 - Number(name[1])) * 16 + 'abcdefgh'.indexOf(name[0]);

// Castling rights, one bit each: K, Q, k, q. A move from or to one of these squares ends them.
const RIGHTS = { K: 1, Q: 2, k: 4, q: 8 };
const LOST = { 112: 2, 116: 3, 119: 1, 0: 8, 4: 12, 7: 4 };

export function position(fen = START) {
	const [rows, turn, castling, passing] = fen.split(' ');
	const board = new Int8Array(128);
	rows.split('/').forEach((row, r) => {
		let c = 0;
		for (const letter of row) {
			if (letter >= '1' && letter <= '8') { c += Number(letter); continue; }
			const piece = LETTERS.indexOf(letter.toLowerCase());
			board[r * 16 + c++] = letter === letter.toLowerCase() ? -piece : piece;
		}
	});
	return {
		board,
		turn: turn === 'w' ? 1 : -1,
		castling: [...castling].reduce((sum, x) => sum | (RIGHTS[x] || 0), 0),
		passing: passing === '-' ? -1 : squareNumber(passing), // the square a pawn just jumped over
		kings: { 1: board.indexOf(KING), '-1': board.indexOf(-KING) },
	};
}

// Tells positions apart for the list of known moves and for repetitions.
export const key = (p) => `${p.board.filter((_, s) => !(s & 136)).join('')}${p.turn}${p.castling}`;

function attacked(p, square, by) {
	const { board } = p;
	for (const d of [-1, 1]) if (!((square + by * 16 + d) & 136) && board[square + by * 16 + d] === by * PAWN) return true;
	for (const d of JUMPS) if (!((square + d) & 136) && board[square + d] === by * KNIGHT) return true;
	for (const [directions, slider] of [[STRAIGHT, ROOK], [DIAGONAL, BISHOP]]) {
		for (const d of directions) {
			let s = square + d;
			if (!(s & 136) && board[s] === by * KING) return true;
			while (!(s & 136) && !board[s]) s += d;
			if (!(s & 136) && (board[s] === by * slider || board[s] === by * QUEEN)) return true;
		}
	}
	return false;
}

export const inCheck = (p) => attacked(p, p.kings[p.turn], -p.turn);

// Every move that follows how the pieces move, before checking that the king is safe.
function candidates(p, capturesOnly) {
	const { board, turn } = p;
	const moves = [];
	const add = (from, to, extra) => moves.push({ from, to, piece: board[from], taken: board[to], promotion: 0, ...extra });
	const pawn = (from, to, extra) => {
		if (to >> 4 === (turn > 0 ? 0 : 7)) for (const promotion of [QUEEN, KNIGHT, ROOK, BISHOP]) add(from, to, { promotion });
		else add(from, to, extra);
	};
	for (let from = 0; from < 128; from++) {
		if (from & 136) { from += 7; continue; }
		const piece = board[from] * turn;
		if (piece <= 0) continue;
		if (piece === PAWN) {
			const one = from - 16 * turn;
			if (!board[one] && (!capturesOnly || one >> 4 === (turn > 0 ? 0 : 7))) {
				pawn(from, one);
				const two = one - 16 * turn;
				if (!capturesOnly && from >> 4 === (turn > 0 ? 6 : 1) && !board[two]) add(from, two, { jump: true });
			}
			for (const d of [-1, 1]) {
				const to = one + d;
				if (to & 136) continue;
				if (board[to] * turn < 0) pawn(from, to);
				else if (to === p.passing) add(from, to, { taken: -turn * PAWN, passing: true });
			}
			continue;
		}
		for (const d of STEPS[piece]) {
			for (let to = from + d; !(to & 136); to += d) {
				const other = board[to] * turn;
				if (other > 0) break;
				if (other < 0 || !capturesOnly) add(from, to);
				if (other < 0 || piece === KNIGHT || piece === KING) break;
			}
		}
		if (piece === KING && !capturesOnly) {
			const [short, long] = turn > 0 ? [1, 2] : [4, 8];
			const safe = (s) => !attacked(p, s, -turn);
			if (p.castling & short && !board[from + 1] && !board[from + 2] && safe(from) && safe(from + 1)) add(from, from + 2, { castle: [from + 3, from + 1] });
			if (p.castling & long && !board[from - 1] && !board[from - 2] && !board[from - 3] && safe(from) && safe(from - 1)) add(from, from - 2, { castle: [from - 4, from - 1] });
		}
	}
	return moves;
}

// Makes the move and returns what is needed to take it back.
export function make(p, m) {
	const { board, turn } = p;
	const before = { castling: p.castling, passing: p.passing };
	board[m.to] = m.promotion ? m.promotion * turn : m.piece;
	board[m.from] = 0;
	if (m.passing) board[m.to + 16 * turn] = 0;
	if (m.castle) { board[m.castle[1]] = board[m.castle[0]]; board[m.castle[0]] = 0; }
	if (m.piece === KING * turn) p.kings[turn] = m.to;
	p.castling &= ~((LOST[m.from] || 0) | (LOST[m.to] || 0));
	p.passing = m.jump ? (m.from + m.to) / 2 : -1;
	p.turn = -turn;
	return before;
}

export function unmake(p, m, before) {
	const { board } = p;
	p.turn = -p.turn;
	board[m.from] = m.piece;
	board[m.to] = m.passing ? 0 : m.taken;
	if (m.passing) board[m.to + 16 * p.turn] = m.taken;
	if (m.castle) { board[m.castle[0]] = board[m.castle[1]]; board[m.castle[1]] = 0; }
	if (m.piece === KING * p.turn) p.kings[p.turn] = m.from;
	p.castling = before.castling;
	p.passing = before.passing;
}

export function legalMoves(p) {
	return candidates(p).filter((m) => {
		const before = make(p, m);
		const safe = !attacked(p, p.kings[-p.turn], p.turn);
		unmake(p, m, before);
		return safe;
	});
}

// Finds the move written as, for example, "Nbd7", "exd5", "O-O" or "e8=Q#".
export function readMove(p, san) {
	const text = san.replace(/[+#]/g, '');
	const legal = legalMoves(p);
	if (text.startsWith('O-O')) return legal.find((m) => m.castle && (m.to > m.from) === (text === 'O-O'));
	const parts = text.match(/^([NBRQK])?([a-h])?([1-8])?x?([a-h][1-8])(?:=([NBRQ]))?$/);
	if (!parts) return undefined;
	const [, letter, file, rank, to, promotion] = parts;
	const kind = (x) => (x ? LETTERS.indexOf(x.toLowerCase()) : 0);
	return legal.find((m) => {
		const from = squareName(m.from);
		return Math.abs(m.piece) === (kind(letter) || PAWN) && squareName(m.to) === to && !m.castle
			&& (!file || from[0] === file) && (!rank || from[1] === rank) && m.promotion === kind(promotion);
	});
}

// ---------- Judging a position ----------

const VALUE = [0, 100, 320, 330, 500, 900, 0];
// How good each square is for each piece, in hundredths of a pawn, seen from White's side: middle
// of the board for the minor pieces, forward for pawns, and a corner for the king until few pieces are left.
const center = (r, c) => 3.5 - Math.max(Math.abs(r - 3.5), Math.abs(c - 3.5));
const SQUARES = [
	null,
	(r, c) => (6 - r) * 6 + (c > 1 && c < 6 ? (6 - r) * 4 : 0) - (r === 6 && (c === 3 || c === 4) ? 15 : 0) + (r === 1 ? 40 : 0),
	(r, c) => center(r, c) * 15 - 25,
	(r, c) => center(r, c) * 8 - (r === 7 ? 14 : 0),
	(r, c) => (r === 1 ? 20 : 0) + (r === 7 && (c === 3 || c === 4) ? 8 : 0),
	(r, c) => center(r, c) * 3,
	(r, c) => (r === 7 ? (c === 6 || c === 2 ? 30 : c === 7 || c === 1 ? 20 : 0) : (r - 7) * 20),
	(r, c) => center(r, c) * 12, // the king once few pieces are left
].map((f) => f && Float64Array.from({ length: 128 }, (_, s) => (s & 136 ? 0 : f(s >> 4, s & 7))));

// From the point of view of the side to move.
function judge(p) {
	let score = 0, pieces = 0;
	for (let s = 0; s < 120; s++) {
		if (s & 136) { s += 7; continue; }
		const x = p.board[s];
		if (!x) continue;
		const kind = Math.abs(x);
		if (kind === KING) continue;
		if (kind !== PAWN) pieces += VALUE[kind];
		score += x > 0 ? VALUE[kind] + SQUARES[kind][s] : -VALUE[kind] - SQUARES[kind][s ^ 112];
	}
	const table = SQUARES[pieces < 2600 ? 7 : KING];
	score += table[p.kings[1]] - table[p.kings[-1] ^ 112];
	return score * p.turn;
}

// ---------- Looking ahead ----------

const MATE = 100000;
class OutOfTime extends Error {}

const promising = (m) => (m.taken ? 10 * VALUE[Math.abs(m.taken)] - VALUE[Math.abs(m.piece)] / 10 : 0) + m.promotion * 900;
const sorted = (moves) => moves.sort((a, b) => promising(b) - promising(a));

// The best move found in the given time: deeper and deeper until it runs out. Gives { move, score }, where the
// score is for the side to move and a pawn is worth 100.
// "seen" holds the keys of earlier positions, so a winning side doesn't go in circles.
// "slip" makes it misjudge every move by up to that much, where a pawn is worth 100.
export function study(p, { time = 700, depth = 12, seen = new Set(), slip = 0, random = Math.random } = {}) {
	const deadline = performance.now() + time;
	let count = 0;

	// Follows only captures, so that it never stops in the middle of a trade.
	const settle = (alpha, beta) => {
		if ((++count & 1023) === 0 && performance.now() > deadline) throw new OutOfTime();
		let best = judge(p);
		if (best >= beta) return best;
		let low = Math.max(alpha, best);
		for (const m of sorted(candidates(p, true))) {
			const before = make(p, m);
			let score = null;
			try {
				if (!attacked(p, p.kings[-p.turn], p.turn)) score = -settle(-beta, -low);
			} finally { unmake(p, m, before); }
			if (score === null) continue;
			if (score > best) best = score;
			if (best >= beta) return best;
			low = Math.max(low, best);
		}
		return best;
	};

	const search = (left, ply, alpha, beta) => {
		const check = inCheck(p);
		if (left <= 0 && !check) return settle(alpha, beta);
		if ((++count & 1023) === 0 && performance.now() > deadline) throw new OutOfTime();
		let best = -Infinity, low = alpha;
		for (const m of sorted(candidates(p))) {
			const before = make(p, m);
			let score = null;
			try {
				if (!attacked(p, p.kings[-p.turn], p.turn)) score = ply > 30 ? -judge(p) : -search(left - 1, ply + 1, -beta, -low);
			} finally { unmake(p, m, before); }
			if (score === null) continue;
			if (score > best) best = score;
			if (best >= beta) return best;
			low = Math.max(low, best);
		}
		if (best === -Infinity) return check ? ply - MATE : 0; // no legal moves
		return best;
	};

	let order = sorted(legalMoves(p));
	if (!order.length) return { move: null, score: inCheck(p) ? -MATE : 0 };
	let choice = order[0], value = judge(p);
	try {
		for (let d = 1; d <= depth; d++) {
			let best = -Infinity;
			const scores = new Map();
			for (const m of order) {
				const before = make(p, m);
				let score;
				try { score = seen.has(key(p)) ? 0 : -search(d - 1, 1, -Infinity, slip ? Infinity : -best); } finally { unmake(p, m, before); }
				if (slip) score += random() * slip;
				scores.set(m, score);
				if (score > best) { best = score; choice = m; value = score; }
			}
			// Stable sort: the best so far goes first, which makes the next, deeper look much faster.
			order = [choice, ...order.filter((m) => m !== choice).sort((a, b) => scores.get(b) - scores.get(a))];
			if (Math.abs(best) > MATE - 100) break;
		}
	} catch (e) {
		if (!(e instanceof OutOfTime)) throw e;
	}
	return { move: choice, score: value };
}

export const think = (p, options) => study(p, options).move;

// ---------- Looking back ----------

// How likely a side is to win from here, from 0 to 1, with the formula behind chess ratings.
const chance = (score) => 1 / (1 + 10 ** (-score / 400));
const BIG = 0.2; // a smaller loss than this doesn't count
const LOOKS = 8; // how many moves get a second, deeper look

// The move that hurt its side's chances the most, as { ply, better, reply }: which move of the game it was, counted
// for both sides, the move that was better, and the best answer to the mistake. Null when no move cost much,
// so losing a queen in a game that is already lost isn't one. When White or Black lost the game ("loser" is
// 'w' or 'b'), it is one of theirs.
// "tell" is called with how much is done, from 0 to 1.
export function turningPoint(moves, loser, tell = () => {}) {
	const p = position();
	const spots = [{ ...p, board: p.board.slice(), kings: { ...p.kings } }];
	for (const san of moves) {
		make(p, readMove(p, san));
		spots.push({ ...p, board: p.board.slice(), kings: { ...p.kings } });
	}
	// A move is judged by the best that could be had before it, and by what was left after it.
	const cost = (before, after) => chance(before.score) - chance(-after.score);
	const steps = spots.length + 2 * LOOKS;
	const quick = spots.map((spot, i) => { tell(i / steps); return study(spot, { depth: 3, time: 100 }); });
	const found = moves.map((_, i) => ({ i, cost: cost(quick[i], quick[i + 1]) }))
		.filter(({ i }) => !loser || 'wb'[i % 2] === loser)
		.sort((a, b) => b.cost - a.cost).slice(0, LOOKS).filter((x) => x.cost > BIG / 2)
		.map(({ i }, n) => {
			tell((spots.length + 2 * n) / steps);
			const before = study(spots[i], { depth: 6, time: 1000 }), after = study(spots[i + 1], { depth: 5, time: 1000 });
			return { ply: i + 1, cost: cost(before, after), better: before.move, reply: after.move };
		})
		.sort((a, b) => b.cost - a.cost)[0];
	return found && found.cost >= BIG ? found : null;
}

// ---------- Known moves ----------

// What one player did in every position of their games: key -> { move: times }.
// Each game is { white, moves }, where white says which side they had.
export function rememberMoves(games) {
	const book = new Map();
	for (const { white, moves } of games) {
		if (!moves) continue;
		const p = position();
		for (const san of moves.split(' ')) {
			const m = readMove(p, san);
			if (!m) break;
			if ((p.turn > 0) === white) {
				const at = key(p);
				if (!book.has(at)) book.set(at, {});
				const known = book.get(at);
				const name = san.replace(/[+#]/g, '');
				known[name] = (known[name] || 0) + 1;
			}
			make(p, m);
		}
	}
	return book;
}

// One of the known moves here, chosen as often as it was played, or null.
export function recall(book, p, random = Math.random) {
	const known = Object.entries(book.get(key(p)) || {});
	let left = random() * known.reduce((sum, [, n]) => sum + n, 0);
	for (const [san, times] of known) {
		left -= times;
		if (left < 0) return { move: readMove(p, san), times };
	}
	return null;
}
