// Runs the engine away from the page, so that the page never freezes while it thinks.
import { turningPoint, key, make, position, readMove, recall, rememberMoves, squareName, think } from './engine';

let book = new Map();
const inSquares = (move) => move && { from: squareName(move.from), to: squareName(move.to), promotion: ' pnbrqk'[move.promotion].trim() || undefined };
// The easy opponent looks only one move ahead, and is often wrong about that.
const EASY = { depth: 1, slip: 700 };

onmessage = ({ data }) => {
	if (data.games) { book = rememberMoves(data.games); return; }
	if (data.review) {
		const found = turningPoint(data.review, data.loser, (done) => postMessage({ done }));
		postMessage({ found: found && { ply: found.ply, better: inSquares(found.better), reply: inSquares(found.reply) } });
		return;
	}
	const p = position();
	const seen = new Set();
	for (const san of data.moves) {
		seen.add(key(p));
		make(p, readMove(p, san));
	}
	const known = data.hint ? null : recall(book, p);
	const move = known?.move || think(p, { seen, ...(data.easy ? EASY : {}) });
	postMessage({ id: data.id, ...inSquares(move), times: known?.times || 0 });
};
