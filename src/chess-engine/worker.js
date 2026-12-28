// Runs the engine away from the page, so that the page never freezes while it thinks.
import { key, make, position, readMove, recall, rememberMoves, squareName, think } from './engine';

let book = new Map();
// The easy opponent looks only one move ahead, and is often wrong about that.
const EASY = { depth: 1, slip: 700 };

onmessage = ({ data }) => {
	if (data.games) { book = rememberMoves(data.games); return; }
	const p = position();
	const seen = new Set();
	for (const san of data.moves) {
		seen.add(key(p));
		make(p, readMove(p, san));
	}
	const known = recall(book, p);
	const move = known?.move || think(p, { seen, ...(data.easy ? EASY : {}) });
	postMessage({ id: data.id, from: squareName(move.from), to: squareName(move.to), promotion: ' pnbrqk'[move.promotion].trim() || undefined, times: known?.times || 0 });
};
