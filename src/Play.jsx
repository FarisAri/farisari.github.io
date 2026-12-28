import { useEffect, useMemo, useRef, useState } from 'react';
import { Chess as Rules } from 'chess.js';
import Board from './Board';

// A game against the moves from my own games, with a small engine (src/chess-engine) taking over
// once a position is new.

const PAUSE = 450; // milliseconds before an answer, so it can be seen happening

function ending(rules, mine) {
	if (rules.isCheckmate()) return rules.turn() === mine ? 'Checkmate. The computer wins.' : 'Checkmate! You win.';
	if (rules.isStalemate()) return 'A draw by stalemate.';
	if (rules.isInsufficientMaterial()) return 'A draw: not enough pieces left to win.';
	if (rules.isThreefoldRepetition()) return 'A draw by repetition.';
	if (rules.isDraw()) return 'A draw by the 50-move rule.';
	return null;
}

export default function Play({ games }) {
	const [mine, setMine] = useState('w'); // the visitor's side
	const [moves, setMoves] = useState([]);
	const [from, setFrom] = useState(null);
	const [answer, setAnswer] = useState(null); // the last reply: { san, times }
	const [failed, setFailed] = useState(false);
	const worker = useRef(null);
	const asked = useRef(0);

	const rules = useMemo(() => {
		const game = new Rules();
		moves.forEach((san) => game.move(san));
		return game;
	}, [moves]);
	const over = ending(rules, mine);
	const myTurn = rules.turn() === mine;
	const last = moves.length ? rules.history({ verbose: true }).at(-1) : null;
	const legal = from && myTurn && !over ? rules.moves({ square: from, verbose: true }) : [];

	useEffect(() => () => worker.current?.terminate(), []);

	// Ask for a reply whenever it is the computer's turn.
	useEffect(() => {
		if (myTurn || over || failed) return undefined;
		if (!worker.current) {
			worker.current = new Worker(new URL('./chess-engine/worker.js', import.meta.url), { type: 'module' });
			worker.current.onerror = () => setFailed(true);
			worker.current.postMessage({ games: games.map(({ white, moves: played }) => ({ white, moves: played })) });
		}
		const id = ++asked.current;
		const start = performance.now();
		let timer;
		worker.current.onmessage = ({ data }) => {
			if (data.id !== id) return; // an answer to a move that was taken back
			timer = setTimeout(() => {
				const { san } = new Rules(rules.fen()).move(data);
				setAnswer({ san, times: data.times });
				setMoves([...moves, san]);
			}, Math.max(0, PAUSE - (performance.now() - start)));
		};
		worker.current.postMessage({ id, moves });
		return () => { asked.current++; clearTimeout(timer); };
	}, [moves, mine, failed]); // eslint-disable-line

	const onPick = (square) => {
		if (!myTurn || over) return;
		const options = legal.filter((m) => m.to === square);
		if (options.length === 0) {
			const piece = rules.get(square);
			setFrom(piece && piece.color === mine && square !== from ? square : null);
			return;
		}
		// A pawn reaching the last row becomes a queen.
		const move = options.find((m) => m.promotion === 'q') || options[0];
		setMoves([...moves, move.san]);
		setFrom(null);
	};
	const onGrab = (square) => {
		if (!myTurn || over || rules.get(square)?.color !== mine) return false;
		setFrom(square);
		return true;
	};
	const restart = (side) => { setMine(side); setMoves([]); setFrom(null); setAnswer(null); };
	const takeBack = () => {
		// Back to the visitor's own last turn.
		setMoves(moves.slice(0, myTurn ? -2 : -1));
		setFrom(null);
		setAnswer(null);
	};

	const comment = answer && (answer.times
		? <><b>{answer.san}</b>. {answer.times === 1 ? 'I played this here once.' : `I've played this here ${answer.times} times.`}</>
		: <><b>{answer.san}</b>. I've never had this position, so the computer picked that.</>);

	return (
		<div className="replay">
			<Board white={mine === 'w'} board={rules.board()} onPick={onPick} onGrab={onGrab} label={`Your game, you are ${mine === 'w' ? 'White' : 'Black'}`}
				last={last ? { from: last.from, to: last.to, ply: moves.length } : null}
				marked={from ? [from] : last ? [last.from, last.to] : []} targets={legal.map((m) => m.to)} />
			<div className="puzzle-side">
				<p>The answers come from my own games for as long as possible. After that, a small computer opponent takes over.</p>
				<div className="play-status" role="status">
					{comment && (myTurn || over) ? <p>{comment}</p> : null}
					<p>
						{failed ? 'The computer opponent couldn\u2019t start in this browser.' : over ? <b>{over}</b>
							: !myTurn ? 'Thinking…' : rules.inCheck() ? 'Check! Your move.' : moves.length < 2 ? 'Your move. Choose a piece and then its square, or drag it with a mouse.' : 'Your move.'}
					</p>
				</div>
				<div className="buttons">
					<button type="button" className={`button${over ? ' filled' : ''}`} onClick={() => restart(mine)} disabled={!moves.length}>New game</button>
					<button type="button" className="button" onClick={takeBack} disabled={moves.length < (mine === 'w' ? 1 : 2)}>Take back</button>
				</div>
				<div className="segmented" role="group" aria-label="Your side">
					{[['w', 'Play White'], ['b', 'Play Black']].map(([side, label]) => (
						<button key={side} type="button" aria-pressed={mine === side} onClick={() => { if (side !== mine) restart(side); }}>{label}</button>
					))}
				</div>
			</div>
		</div>
	);
}
