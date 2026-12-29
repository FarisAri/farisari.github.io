import { useEffect, useMemo, useRef, useState } from 'react';
import { Chess as Rules } from 'chess.js';
import Board from './Board';
import DamagedLink from './DamagedLink';
import Replay from './Replay';
import { PIECES, moveInWords } from './chess-data';
import { gameToText, textToGame } from './play-link';
import { shareLink } from './share';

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

// The game is kept until the tab is closed, so a visitor can look at another page and come back to it.
const STORAGE = 'chess-play';
function savedGame() {
	try {
		const { mine, moves } = JSON.parse(sessionStorage.getItem(STORAGE));
		const game = new Rules();
		moves.forEach((san) => game.move(san));
		return { mine: mine === 'b' ? 'b' : 'w', moves };
	} catch { return { mine: 'w', moves: [] }; }
}

// Which computer opponent the visitor chose, for this visit and the next.
const LEVEL = 'chess-level';

// A game shared by link: /chess#play=...
const linkedGame = () => {
	const [name, text] = window.location.hash.slice(1).split('=');
	return name === 'play' && text ? textToGame(text) : null;
};

// The last few moves in writing: "12. Nf3 Nc6 13. d4".
const SHOWN = 6;
const written = (moves) => moves.slice(-SHOWN - (moves.length % 2)).map((san, i, list) => {
	const n = moves.length - list.length + i;
	return n % 2 ? san : `${n / 2 + 1}.\u00a0${san}`;
}).join(' ');

export default function Play({ games }) {
	const [saved] = useState(savedGame);
	const [mine, setMine] = useState(saved.mine); // the visitor's side
	const [moves, setMoves] = useState(saved.moves);
	const [looking, setLooking] = useState(null); // true while looking back, false after coming back from it
	const [from, setFrom] = useState(null);
	const [promoting, setPromoting] = useState(null); // the four moves to choose from when a pawn gets to the last row
	const [answer, setAnswer] = useState(null); // the last reply: { san, times }
	const [failed, setFailed] = useState(false);
	const [lastGame, setLastGame] = useState(null); // the game that a new one replaced: { mine, moves }
	const [linked, setLinked] = useState(null); // the moves of a game from a link, until one is made here
	const [easy, setEasy] = useState(() => { try { return localStorage.getItem(LEVEL) === 'easy'; } catch { return false; } });
	const [note, setNote] = useState('');
	const [hint, setHint] = useState(null); // what the computer would do for the visitor: { move, whole }, or { looking } until it knows
	const newGame = useRef(null);
	const worker = useRef(null);
	const asked = useRef(0);

	const rules = useMemo(() => {
		const game = new Rules();
		moves.forEach((san) => game.move(san));
		return game;
	}, [moves]);
	const over = ending(rules, mine);
	const myTurn = rules.turn() === mine;
	const movable = useMemo(() => (myTurn && !over ? rules.moves({ verbose: true }).map((m) => m.from) : []), [rules, myTurn, over]);
	const last = moves.length ? rules.history({ verbose: true }).at(-1) : null;
	const legal = from && myTurn && !over ? rules.moves({ square: from, verbose: true }) : [];

	useEffect(() => () => worker.current?.terminate(), []);
	useEffect(() => {
		try { sessionStorage.setItem(STORAGE, JSON.stringify({ mine, moves })); } catch { /* the game just isn't kept */ }
	}, [mine, moves]);

	const startWorker = () => {
		if (worker.current) return;
		worker.current = new Worker(new URL('./chess-engine/worker.js', import.meta.url), { type: 'module' });
		worker.current.onerror = () => setFailed(true);
		worker.current.postMessage({ games: games.map(({ white, moves: played }) => ({ white, moves: played })) });
	};

	// Ask for a reply whenever it is the computer's turn.
	useEffect(() => {
		if (myTurn || over || failed) return undefined;
		startWorker();
		const id = ++asked.current;
		const start = performance.now();
		let timer;
		worker.current.onmessage = ({ data }) => {
			if (data.id !== asked.current) return; // an answer to a move that was taken back
			timer = setTimeout(() => {
				const { san } = new Rules(rules.fen()).move(data);
				setAnswer({ san, times: data.times });
				setMoves([...moves, san]);
			}, Math.max(0, PAUSE - (performance.now() - start)));
		};
		worker.current.postMessage({ id, moves, easy });
		return () => { asked.current++; clearTimeout(timer); };
	}, [moves, mine, failed]); // eslint-disable-line

	const onPick = (square) => {
		if (!myTurn || over) return;
		setPromoting(null);
		const options = legal.filter((m) => m.to === square);
		if (options.length === 0) {
			const piece = rules.get(square);
			setFrom(piece && piece.color === mine && square !== from ? square : null);
			return;
		}
		setFrom(null);
		if (options.length > 1) setPromoting(options);
		else setMoves([...moves, options[0].san]);
	};
	const promote = (type) => {
		setMoves([...moves, promoting.find((m) => m.promotion === type).san]);
		setPromoting(null);
	};
	const onGrab = (square) => {
		if (!myTurn || over || rules.get(square)?.color !== mine) return false;
		setPromoting(null);
		setFrom(square);
		return true;
	};
	const begin = (side, played) => { setMine(side); setMoves(played); setFrom(null); setPromoting(null); setAnswer(null); setLinked(null); };
	// One move, which may be the computer's, isn't worth going back to.
	const restart = (side) => { if (moves.length > 1) setLastGame({ mine, moves }); begin(side, []); };
	const goBack = () => {
		begin(lastGame.mine, lastGame.moves);
		setLastGame(null);
		setTimeout(() => newGame.current?.focus()); // the button that was pressed is gone
	};
	const open = useRef(null);
	open.current = () => {
		const game = linkedGame();
		if (!game) return;
		// The link has done its work. Without it, loading the page again goes on with the game as it is by then.
		window.history.replaceState(window.history.state, '', '#play');
		setLooking(null);
		if (game.mine === mine && game.moves.join() === moves.join()) return;
		if (moves.length > 1 && moves !== linked) setLastGame({ mine, moves }); // not one that they only looked at
		begin(game.mine, game.moves);
		setLinked(game.moves);
	};
	useEffect(() => {
		const read = () => open.current();
		read();
		window.addEventListener('hashchange', read);
		return () => window.removeEventListener('hashchange', read);
	}, []);
	useEffect(() => {
		setNote('');
		setHint(null);
		return () => { asked.current++; }; // a hint that is still on its way is for the old position
	}, [moves]);
	// The first hint picks up the piece, which also shows where it can go. The second tells the whole move.
	const giveHint = () => {
		if (hint?.looking) return;
		setPromoting(null);
		if (hint?.move) {
			setFrom(hint.move.from);
			setHint({ move: hint.move, whole: true });
			return;
		}
		startWorker();
		setHint({ looking: true });
		const id = ++asked.current;
		worker.current.onmessage = ({ data }) => {
			if (data.id !== asked.current) return;
			const move = new Rules(rules.fen()).move(data);
			setHint({ move });
			setFrom(move.from);
		};
		worker.current.postMessage({ id, moves, hint: true });
	};
	const chooseLevel = (value) => {
		setEasy(value);
		try { localStorage.setItem(LEVEL, value ? 'easy' : 'normal'); } catch { /* kept until the page is closed */ }
	};
	const takeBack = () => {
		// Back to the visitor's own last turn.
		setMoves(moves.slice(0, myTurn ? -2 : -1));
		setFrom(null);
		setPromoting(null);
		setAnswer(null);
	};

	const advice = !hint || !myTurn || over || failed ? null
		: hint.looking ? 'Looking for a good move…'
			: hint.whole ? <>The computer would play <b translate="no">{hint.move.san}</b>. {moveInWords(hint.move)}</>
				: `Look at the ${PIECES[hint.move.piece]} on ${hint.move.from}.`;
	const comment = answer && (answer.times
		? <><b translate="no">{answer.san}</b>. {answer.times === 1 ? 'I played this here once.' : `I've played this here ${answer.times} times.`}</>
		: <><b translate="no">{answer.san}</b>. I've never had this position, so the computer picked that.</>);

	if (looking) {
		return (
			<>
				<div className="buttons look-back"><button type="button" className="button filled" autoFocus onClick={() => setLooking(false)}>Back to {over ? 'the board' : 'your game'}</button></div>
				<Replay game={{ moves: moves.join(' '), white: mine === 'w' }} start={moves.length} yours />
			</>
		);
	}
	return (
		<>
			<DamagedLink name="play" what="the game" good={textToGame} />
			<div className="replay">
				<Board white={mine === 'w'} board={rules.board()} onPick={onPick} onGrab={onGrab} label={`Your game, you are ${mine === 'w' ? 'White' : 'Black'}`}
					last={last ? { from: last.from, to: last.to, ply: moves.length } : null}
					check={rules.inCheck() ? rules.turn() : null}
					choice={promoting ? { square: promoting[0].to, color: mine, pick: promote, cancel: () => setPromoting(null) } : null}
					marked={promoting ? [promoting[0].from] : advice && hint.whole && from === hint.move.from ? [from, hint.move.to] : from ? [from] : last ? [last.from, last.to] : []} targets={legal.map((m) => m.to)} movable={movable} />
				<div className="puzzle-side">
					<p>The answers come from my own games for as long as possible. After that, a computer opponent takes over, which you can make easier.</p>
					{moves === linked ? <p role="status">You’re {mine === 'w' ? 'White' : 'Black'}. {over ? 'Look back to see how the game went.' : 'Play on from here, or look back to see how the game went.'}</p> : null}
					<div className="play-status" role="status">
						{comment && (myTurn || over) ? <p>{comment}</p> : null}
						<p>
							{failed ? 'The computer opponent couldn\u2019t start in this browser.' : over ? <b>{over}</b>
								: !myTurn ? 'Thinking…' : promoting ? 'What should the pawn become?' : advice || (rules.inCheck() ? 'Check! Your move.' : moves.length < 2 ? 'Your move. Choose a piece and then its square, or drag it there.' : 'Your move.')}
						</p>
					</div>
					{moves.length ? <p className="muted">{moves.length > SHOWN + (moves.length % 2) ? '… ' : ''}<span translate="no">{written(moves)}</span></p> : null}
					<div className="buttons">
						<button ref={newGame} type="button" className={`button${over ? ' filled' : ''}`} onClick={() => restart(mine)} disabled={!moves.length}>New game</button>
						<button type="button" className="button" onClick={takeBack} disabled={moves.length < (mine === 'w' ? 1 : 2)}>Take back</button>
						<button type="button" className="button" autoFocus={looking === false} onClick={() => setLooking(true)} disabled={!moves.length}>Look back</button>
						<button type="button" className="button" onClick={giveHint} disabled={!myTurn || !!over || failed}>{hint?.move ? 'Show the move' : 'Hint'}</button>
					</div>
					<div className="segmented" role="group" aria-label="Your side">
						{[['w', 'Play White'], ['b', 'Play Black']].map(([side, label]) => (
							<button key={side} type="button" aria-pressed={mine === side} onClick={() => { if (side !== mine) restart(side); }}>{label}</button>
						))}
					</div>
					<div className="segmented" role="group" aria-label="Computer opponent">
						{[[false, 'Normal computer'], [true, 'Easy computer']].map(([value, label]) => (
							<button key={label} type="button" aria-pressed={easy === value} onClick={() => chooseLevel(value)}>{label}</button>
						))}
					</div>
					{moves.length > 1 ? <p className="small-text"><button type="button" className="link-button" onClick={async () => setNote(await shareLink(`#play=${gameToText({ mine, moves })}`))}>Share this game</button> <span className="muted" role="status">{note}</span></p> : null}
					{lastGame && (moves.length < 2 || moves === linked) ? <p className="small-text"><button type="button" className="link-button" onClick={goBack}>Go back to your last game</button></p> : null}
				</div>
			</div>
		</>
	);
}
