// Finds checkmates that can't be stopped, for the puzzles on the Chess page. "rules" is a chess.js game.
import { Chess as Rules } from 'chess.js';

// A move that gives checkmate at once, or null.
export const mateInOne = (rules) => rules.moves().find((san) => san.endsWith('#')) || null;

// What the other side can do about a move that should lead to checkmate on the next one: a reply after which
// there is none, 'stalemate' when the game just ends, or null when nothing helps.
export function escape(rules, san) {
	const after = new Rules(rules.fen());
	after.move(san);
	if (after.isCheckmate()) return null;
	if (after.isGameOver()) return 'stalemate';
	return after.moves().find((reply) => {
		after.move(reply);
		const safe = !mateInOne(after);
		after.undo();
		return safe;
	}) || null;
}

// The position some moves before the end of a game, and the moves that were left.
export function beforeEnd(game, count) {
	const moves = game.moves.split(' ');
	const rules = new Rules();
	moves.slice(0, -count).forEach((san) => rules.move(san));
	return { rules, rest: moves.slice(-count) };
}

// Whether a game won by checkmate ended with one in two moves that couldn't be stopped, and that wasn't
// there a move earlier than it had to be.
export function endsInTwo(game) {
	if (game.moves.split(' ').length < 3) return false;
	const { rules, rest } = beforeEnd(game, 3);
	return !mateInOne(rules) && !escape(rules, rest[0]);
}
