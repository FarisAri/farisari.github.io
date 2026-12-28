import { Chess as Rules } from 'chess.js';

// A game against the computer as text for a link: the visitor's side, then two letters for each move, for the
// squares it goes from and to. A promotion also has a dot and the new piece: "wMc0k" is 1. e4 e5, playing White.
const LETTERS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_';
const FILES = 'abcdefgh';
const letter = (square) => LETTERS[FILES.indexOf(square[0]) + 8 * (square[1] - 1)];
const square = (char) => { const n = LETTERS.indexOf(char); return FILES[n % 8] + (Math.floor(n / 8) + 1); };

export function gameToText({ mine, moves }) {
	const rules = new Rules();
	return mine + moves.map((san) => {
		const { from, to, promotion } = rules.move(san);
		return letter(from) + letter(to) + (promotion ? `.${promotion}` : '');
	}).join('');
}

// The game again, or null if the text isn't one that can be played.
export function textToGame(text) {
	if (!/^[wb]([\w-]{2}(\.[nbrq])?){1,600}$/.test(text)) return null;
	try {
		const rules = new Rules();
		for (const [move] of text.slice(1).matchAll(/[\w-]{2}(\.[nbrq])?/g)) rules.move({ from: square(move[0]), to: square(move[1]), promotion: move[3] });
		return { mine: text[0], moves: rules.history() };
	} catch { return null; }
}
