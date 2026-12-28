import { useMemo } from 'react';
import { Chess as Rules } from 'chess.js';
import Board from './Board';
import { numbered } from './chess-data';

// A small picture of the board after the first moves of an opening. Loaded only when one is chosen.
export default function OpeningBoard({ moves, white }) {
	const board = useMemo(() => {
		const game = new Rules();
		moves.forEach((san) => game.move(san));
		return game.board();
	}, [moves]);
	return <Board board={board} white={white} label={`The board after ${numbered(moves)}`} />;
}
