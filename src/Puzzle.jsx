import { useEffect, useMemo, useState } from 'react';
import { Chess as Rules } from 'chess.js';
import Board from './Board';
import External from './External';
import { PIECES, parsePuzzleHash, puzzleHash } from './chess-data';
import { beforeEnd, endsInTwo, escape, mateInOne } from './mates';
import { changeList, useSavedList } from './saved-list';
import { shareLink } from './share';

// Puzzles from real games: the position one or two moves before a checkmate. Any way to checkmate counts as
// solved, not only the one that was played.

// The puzzles this visitor has solved, by the time of the game. Kept in the browser, one list for each length.
const STORAGE = { 1: 'chess-puzzles-solved', 2: 'chess-puzzles-solved-in-two' };
const PAUSE = 700; // before the other side answers, in milliseconds

// A random puzzle that isn't solved yet, or any other one once they all are. Whether a game ends with a
// checkmate in two is only worked out here, as looking through all of them would take seconds.
const pick = (list, length, solved, not) => {
	const mixed = list.filter((g) => g !== not).map((g) => [Math.random() + (solved.includes(g.time) ? 1 : 0), g]).sort((a, b) => a[0] - b[0]).map(([, g]) => g);
	return mixed.find((g) => length === 1 || endsInTwo(g)) || not || list[0];
};

export default function Puzzle({ games, onWatch }) {
	const solvedLists = { 1: useSavedList(STORAGE[1]), 2: useSavedList(STORAGE[2]) };
	const [puzzle, setPuzzle] = useState(() => ({ length: 1, game: pick(games, 1, solvedLists[1]) }));
	const { length, game } = puzzle;
	const solved = solvedLists[length];
	const { start, rest } = useMemo(() => {
		const { rules, rest: left } = beforeEnd(game, length * 2 - 1);
		return { start: rules.fen(), rest: left };
	}, [game, length]);
	const [line, setLine] = useState([]); // in a puzzle of two moves, the first one and the answer to it
	const [from, setFrom] = useState(null);
	const [result, setResult] = useState(null); // { san, mate, shown, reply, from, to, board }
	const [showing, setShowing] = useState(false); // whether the answer is being played out
	const [hint, setHint] = useState('');
	const [wanted, setWanted] = useState(() => parsePuzzleHash(window.location.hash)); // the puzzle a shared link asks for, until it is found
	const [note, setNote] = useState('');
	const count = games.filter((g) => solved.includes(g.time)).length;

	const rules = useMemo(() => {
		const position = new Rules(start);
		line.forEach((san) => position.move(san));
		return position;
	}, [start, line]);
	const done = result?.mate;
	const myTurn = line.length % 2 === 0;
	const canMove = myTurn && !done && !showing;
	const finishing = line.length === length * 2 - 2; // the move to find now is the checkmate itself
	const movable = useMemo(() => (canMove ? rules.moves({ verbose: true }).map((m) => m.from) : []), [rules, canMove]);
	const legal = from && canMove ? rules.moves({ square: from, verbose: true }) : [];
	const last = line.length ? rules.history({ verbose: true }).at(-1) : null;
	const asPlayed = line.every((san, i) => san === rest[i]);
	const answer = asPlayed ? rest[line.length] : null;

	// Plays a move on a copy of the position.
	const attempt = (move) => {
		const after = new Rules(rules.fen());
		const played = after.move(move);
		return { san: played.san, from: played.from, to: played.to, mate: after.isCheckmate(), board: after.board() };
	};
	const best = () => answer || mateInOne(rules);

	// The other side's turn, or the next move of the answer.
	useEffect(() => {
		if (done || (myTurn && !showing)) return undefined;
		const timer = setTimeout(() => {
			if (!myTurn) setLine([...line, answer || rules.moves()[0]]);
			else if (finishing) setResult({ ...attempt(best()), shown: true });
			else setLine([...line, best()]);
		}, line.length ? PAUSE : 0);
		return () => clearTimeout(timer);
	}, [line, showing, done]); // eslint-disable-line

	const onPick = (square) => {
		if (!canMove) return;
		const options = legal.filter((m) => m.to === square);
		if (options.length === 0) {
			const piece = rules.get(square);
			setFrom(piece && piece.color === rules.turn() && square !== from ? square : null);
			return;
		}
		setFrom(null);
		setHint('');
		// A pawn reaching the last row can become four things. Use one that works, if any.
		if (finishing) {
			const tries = options.map((m) => attempt(m.san));
			const played = tries.find((t) => t.mate) || tries[0];
			setResult(played);
			if (played.mate) changeList(STORAGE[length], (old) => (old.includes(game.time) ? old : [...old, game.time]));
			return;
		}
		const tries = options.map((m) => ({ san: m.san, reply: escape(rules, m.san) }));
		const played = tries.find((t) => !t.reply) || tries[0];
		if (played.reply) setResult(played);
		else { setResult(null); setLine([...line, played.san]); }
	};
	const onGrab = (square) => {
		if (!canMove || rules.get(square)?.color !== rules.turn()) return false;
		setFrom(square);
		return true;
	};
	const reset = () => { setLine([]); setFrom(null); setResult(null); setShowing(false); setHint(''); setNote(''); };
	const next = (size = length) => { setWanted(null); setPuzzle({ length: size, game: pick(games, size, solvedLists[size], size === length ? game : null) }); reset(); };
	useEffect(() => {
		const read = () => setWanted(parsePuzzleHash(window.location.hash));
		window.addEventListener('hashchange', read);
		return () => window.removeEventListener('hashchange', read);
	}, []);
	// Looks again when newer games arrive, since the link may be to one of those.
	useEffect(() => {
		const linked = wanted && games.find((g) => g.url?.endsWith(`/${wanted.id}`));
		if (!linked) return;
		setPuzzle({ length: wanted.length === 2 && endsInTwo(linked) ? 2 : 1, game: linked });
		reset();
		setWanted(null);
	}, [wanted, games]);

	// Picks up the piece to move, which also shows where it can go.
	const giveHint = () => {
		const { from: square } = attempt(best());
		setHint(`Look at the ${PIECES[rules.get(square).type]} on ${square}.`);
		setFrom(square);
		setResult(null);
	};
	const show = () => { setResult(null); setFrom(null); setHint(''); setShowing(true); };

	const me = game.white ? 'White' : 'Black', them = game.white ? 'Black' : 'White';
	const same = asPlayed && result?.san === answer;
	const played = `${rest[0]}${rest.length > 1 ? `, and after ${rest[1]}, ${rest[2]}` : ''}`;
	const task = !canMove ? (line.length ? `${line.at(-1)}…` : '')
		: line.length ? <><b className="outcome win">{line[0]}</b> works. {them} answers {line[1]}. Now finish it.</>
			: length === 2 ? 'Find the first move.' : 'Choose a piece and then its square, or drag it there.';
	return (
		<div className="replay">
			<Board white={game.white} board={done ? result.board : rules.board()} onPick={onPick} onGrab={onGrab}
				last={done ? { from: result.from, to: result.to, ply: line.length + 1 } : last ? { from: last.from, to: last.to, ply: line.length } : null}
				check={done ? (game.white ? 'b' : 'w') : rules.inCheck() ? rules.turn() : null}
				label={`Puzzle board, ${me} to move`}
				marked={done ? [result.from, result.to] : from ? [from] : last ? [last.from, last.to] : []} targets={legal.map((m) => m.to)} movable={movable} />
			<div className="puzzle-side">
				<div className="segmented" role="group" aria-label="Length of the puzzle">
					{[[1, 'One move'], [2, 'Two moves']].map(([size, label]) => (
						<button key={size} type="button" aria-pressed={length === size} onClick={() => { if (size !== length) next(size); }}>{label}</button>
					))}
				</div>
				<p>
					{length === 1 ? 'I had checkmate in one move here' : 'I had checkmate in two moves here, whatever the answer'}, playing {me} against <b>{game.opponent}</b> ({game.opponentRating}). Can you find it?
				</p>
				<p className="puzzle-result" role="status">
					{!result ? hint || task : null}
					{result && !done && !result.reply ? <><b className="outcome loss" translate="no">{result.san}</b> isn't checkmate. Try again.</> : null}
					{result?.reply === 'stalemate' ? <><b className="outcome loss" translate="no">{result.san}</b> leaves {them} without a move, which is a draw. Try again.</> : null}
					{result?.reply && result.reply !== 'stalemate' ? <><b className="outcome loss" translate="no">{result.san}</b> lets {them} get away with {result.reply}. Try again.</> : null}
					{done && result.shown ? <>{asPlayed ? 'I played' : 'One way is'} <b className="outcome win" translate="no">{asPlayed ? played : result.san}</b>.</> : null}
					{done && !result.shown ? <><b className="outcome win" translate="no">{result.san}</b> Checkmate! {same ? (length === 1 ? 'That\u2019s the move I played.' : 'That\u2019s how I played it.') : `I played ${played}, but yours works too.`}</> : null}
				</p>
				<div className="buttons">
					<button type="button" className={`button${done ? ' filled' : ''}`} onClick={() => next()}>Next puzzle</button>
					{done ? null : <button type="button" className="button" onClick={giveHint} disabled={!canMove}>Hint</button>}
					{done ? null : <button type="button" className="button" onClick={show} disabled={!canMove}>Show me</button>}
				</div>
				<p className="muted small-text">
					{length === 1 && count === games.length ? <>You solved all {count} puzzles! <button type="button" className="link-button" onClick={() => changeList(STORAGE[1], () => [])}>Start over</button> · </>
						: length === 2 ? (count ? `You solved ${count} of these, all from my games. ` : 'All from my games. ')
							: count ? `You solved ${count} of ${games.length} puzzles, all from my games. ` : `${games.length} puzzles, all from my games. `}<External href={game.url}>See this game on chess.com</External>
				</p>
				{game.url ? <p className="small-text link-row"><button type="button" className="link-button" onClick={async () => setNote(await shareLink(puzzleHash(game.url, length)))}>Share this puzzle</button>{done ? <button type="button" className="link-button" onClick={() => onWatch(game, game.moves.split(' ').length - rest.length)}>See this moment in the game</button> : null}<span className="muted" role="status">{note}</span></p> : null}
			</div>
		</div>
	);
}
