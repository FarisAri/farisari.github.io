import { useMemo, useState } from 'react';
import { Chess as Rules } from 'chess.js';
import Board from './Board';
import External from './External';
import { changeList, useSavedList } from './saved-list';

// Puzzles from real games: the position just before a checkmate. Any checkmate counts as
// solved, not only the one that was played.

// The puzzles this visitor has solved, by the time of the game. Kept in the browser.
const STORAGE = 'chess-puzzles-solved';

const PIECES = { p: 'pawn', n: 'knight', b: 'bishop', r: 'rook', q: 'queen', k: 'king' };

// A random puzzle that isn't solved yet, or any other one once they all are.
const pick = (list, solved, not) => {
	const others = list.filter((g) => g !== not);
	const fresh = others.filter((g) => !solved.includes(g.time));
	const from = fresh.length ? fresh : others;
	return from.length ? from[Math.floor(Math.random() * from.length)] : list[0];
};

function setUp(game) {
	const moves = game.moves.split(' ');
	const rules = new Rules();
	moves.slice(0, -1).forEach((san) => rules.move(san));
	return { fen: rules.fen(), answer: moves[moves.length - 1] };
}

export default function Puzzle({ games }) {
	const solved = useSavedList(STORAGE);
	const [game, setGame] = useState(() => pick(games, solved));
	const { fen, answer } = useMemo(() => setUp(game), [game]);
	const [from, setFrom] = useState(null);
	const [result, setResult] = useState(null); // { san, mate, shown, from, to, board }
	const [hint, setHint] = useState('');
	const count = games.filter((g) => solved.includes(g.time)).length;

	const rules = useMemo(() => new Rules(fen), [fen]);
	const done = result?.mate;
	const movable = useMemo(() => rules.moves({ verbose: true }).map((m) => m.from), [rules]);
	const legal = from && !done ? rules.moves({ square: from, verbose: true }) : [];

	// Plays a move on a copy of the position.
	const attempt = (move) => {
		const after = new Rules(fen);
		const played = after.move(move);
		return { san: played.san, from: played.from, to: played.to, mate: after.isCheckmate(), board: after.board() };
	};
	const onPick = (square) => {
		if (done) return;
		const options = legal.filter((m) => m.to === square);
		if (options.length === 0) {
			const piece = rules.get(square);
			setFrom(piece && piece.color === rules.turn() && square !== from ? square : null);
			return;
		}
		// A pawn reaching the last row can become four things. Use one that mates, if any.
		const tries = options.map((m) => attempt(m.san));
		const best = tries.find((t) => t.mate) || tries[0];
		setResult(best);
		setFrom(null);
		if (best.mate) changeList(STORAGE, (old) => (old.includes(game.time) ? old : [...old, game.time]));
	};
	const onGrab = (square) => {
		if (done || rules.get(square)?.color !== rules.turn()) return false;
		setFrom(square);
		return true;
	};
	const next = () => { setGame(pick(games, solved, game)); setFrom(null); setResult(null); setHint(''); };
	// Picks up the piece that gives the checkmate, which also shows where it can go.
	const giveHint = () => {
		const { from: square } = attempt(answer);
		setHint(`Look at the ${PIECES[rules.get(square).type]} on ${square}.`);
		setFrom(square);
		setResult(null);
	};
	const show = () => { setResult({ ...attempt(answer), shown: true }); setFrom(null); };

	const same = result?.san === answer;
	return (
		<div className="replay">
			<Board white={game.white} board={done ? result.board : rules.board()} onPick={onPick} onGrab={onGrab}
				last={done ? { from: result.from, to: result.to, ply: 1 } : null}
				check={done ? (game.white ? 'b' : 'w') : rules.inCheck() ? rules.turn() : null}
				label={`Puzzle board, ${game.white ? 'White' : 'Black'} to move`}
				marked={done ? [result.from, result.to] : [from]} targets={legal.map((m) => m.to)} movable={done ? [] : movable} />
			<div className="puzzle-side">
				<p>I had checkmate in one move here, playing {game.white ? 'White' : 'Black'} against <b>{game.opponent}</b> ({game.opponentRating}). Can you find it?</p>
				<p className="puzzle-result" role="status">
					{!result ? hint || 'Choose a piece and then its square, or drag it there.' : null}
					{result && !done ? <><b className="outcome loss">{result.san}</b> isn't checkmate. Try again.</> : null}
					{done && result.shown ? <>I played <b className="outcome win">{answer}</b>.</> : null}
					{done && !result.shown ? <><b className="outcome win">{result.san}</b> Checkmate! {same ? 'That\u2019s the move I played.' : `I played ${answer}, but yours works too.`}</> : null}
				</p>
				<div className="buttons">
					<button type="button" className={`button${done ? ' filled' : ''}`} onClick={next}>Next puzzle</button>
					{done ? null : <button type="button" className="button" onClick={giveHint}>Hint</button>}
					{done ? null : <button type="button" className="button" onClick={show}>Show me</button>}
				</div>
				<p className="muted small-text">
					{count === games.length ? <>You solved all {count} puzzles! <button type="button" className="link-button" onClick={() => changeList(STORAGE, () => [])}>Start over</button> · </>
						: count ? `You solved ${count} of ${games.length} puzzles, all from my games. ` : `${games.length} puzzles, all from my games. `}<External href={game.url}>See this game on chess.com</External>
				</p>
			</div>
		</div>
	);
}
