import { useEffect, useMemo, useRef, useState } from 'react';
import { Chess as Rules } from 'chess.js';
import Board from './Board';
import External from './External';
import { analysisLink, gameHash, gameToPgn, lead, moveInWords } from './chess-data';
import content from './content';
import { gameToText } from './play-link';
import { copyText, shareLink } from './share';

// Plays a finished game back on a board. Loaded only when the Chess page needs it.
// Every position of the game, starting with the first: { board, from, to, san, words, lead }.
function positions({ moves, white }) {
	const game = new Rules();
	const list = [{ board: game.board(), lead: 0 }];
	for (const san of moves.split(' ')) {
		const move = game.move(san);
		const board = game.board();
		list.push({ board, from: move.from, to: move.to, san, words: moveInWords(move), lead: lead(board, white) });
	}
	return list;
}

// A bar for every move: up when I have more pieces, down when I have fewer. Pressing one goes to that move.
const TALL = 24;
function Leads({ list, at, onPick }) {
	const n = list.length;
	const most = Math.max(5, ...list.map((p) => Math.abs(p.lead)));
	const pick = (e) => {
		const b = e.currentTarget.getBoundingClientRect();
		onPick(Math.min(n - 1, Math.floor(((e.clientX - b.left) / b.width) * n)));
	};
	return (
		<svg className="leads" viewBox={`0 0 ${n} ${2 * TALL}`} preserveAspectRatio="none" aria-hidden="true" onClick={pick}>
			<rect className="now" x={at} y="0" width="1" height={2 * TALL} />
			{list.map((p, i) => {
				const tall = (Math.abs(p.lead) / most) * TALL;
				return p.lead ? <rect key={i} className={p.lead > 0 ? 'ahead' : 'behind'} x={i} y={p.lead > 0 ? TALL - tall : TALL} width="1.02" height={tall} /> : null;
			})}
			<line x1="0" x2={n} y1={TALL} y2={TALL} vectorEffect="non-scaling-stroke" />
		</svg>
	);
}

// Asks the small engine which move changed the game most. "tell" gets { done } while it looks, and then { found } or { failed }.
function lookForTurn(sans, loser, tell) {
	const worker = new Worker(new URL('./chess-engine/worker.js', import.meta.url), { type: 'module' });
	const end = (answer) => { worker.terminate(); tell(answer); };
	worker.onerror = () => end({ failed: true });
	worker.onmessage = ({ data }) => { if (data.done !== undefined) tell(data); else end(data); };
	worker.postMessage({ review: sans, loser });
	return () => worker.terminate();
}

// "14… Bh7", for the move that comes after the first n - 1.
const numbered = (n, san) => `${Math.ceil(n / 2)}${n % 2 ? '.' : '…'}\u00a0${san}`;

// "start" is the move to open at, counted for both sides. "yours" is for a game that the visitor played.
export default function Replay({ game, start = 0, yours = false }) {
	const list = useMemo(() => {
		try { return positions(game); } catch { return null; }
	}, [game]);
	const end = list ? list.length - 1 : 0;
	const [at, setAt] = useState(Math.min(start, end));
	const [note, setNote] = useState('');
	const [turned, setTurned] = useState(false); // the board shows the side of the other player
	const [playing, setPlaying] = useState(false);
	const moveList = useRef(null);
	const [turning, setTurning] = useState(null); // what the engine has said so far
	const stopLooking = useRef(null);
	const turnNote = useRef(null);
	const place = useRef(null); // where the replay is now, for an answer that comes later
	place.current = playing ? 'playing' : at;
	useEffect(() => () => stopLooking.current?.(), []);

	useEffect(() => {
		if (!playing) return undefined;
		if (at >= end) { setPlaying(false); return undefined; }
		const t = setTimeout(() => setAt(at + 1), 800);
		return () => clearTimeout(t);
	}, [playing, at, end]);

	// Keep the current move in view, scrolling only the list and not the page.
	useEffect(() => {
		const box = moveList.current;
		const current = box?.querySelector('[aria-current]');
		if (current) box.scrollTop = current.offsetTop - box.clientHeight / 2;
		else if (box) box.scrollTop = 0;
		// The keyboard focus stays on the current move.
		if (box?.contains(document.activeElement)) box.querySelector('[tabindex="0"]').focus({ preventScroll: true });
	}, [at]);

	if (!list) return <p className="muted">This game can't be replayed here. <External href={game.url}>View it on chess.com</External></p>;

	const go = (n) => { setNote(''); setPlaying(false); setAt(Math.max(0, Math.min(end, n))); };
	const play = () => {
		setNote('');
		if (!playing && at >= end) setAt(0);
		setPlaying(!playing);
	};
	const onKeyDown = (e) => {
		if (e.ctrlKey || e.metaKey || e.altKey) return; // Alt and an arrow is Back in the browser
		const inList = moveList.current.contains(e.target);
		const next = { ...(inList && { ArrowUp: at - 2, ArrowDown: at + 2 }), ArrowLeft: at - 1, ArrowRight: at + 1, Home: 0, End: end }[e.key];
		if (next === undefined) return;
		e.preventDefault();
		go(next);
	};

	const { board, from, to, san, words, lead: ahead } = list[at];
	const moveName = (n) => numbered(n, list[n].san);
	const pgn = () => {
		const rules = new Rules();
		game.moves.split(' ').forEach((move) => rules.move(move));
		return gameToPgn(game, content.chess.username, rules.isCheckmate() ? 'wb'[(end + 1) % 2] : rules.isDraw() ? 'draw' : null);
	};
	// Takes the game over against the computer, from the side at the bottom of the board. Play.jsx reads the address.
	const playOn = () => {
		window.location.hash = `play=${gameToText({ mine: game.white !== turned ? 'w' : 'b', moves: game.moves.split(' ').slice(0, at) })}`;
		const board = document.getElementById('play');
		board.scrollIntoView();
		board.focus({ preventScroll: true });
	};
	const findTurn = () => {
		const sans = game.moves.split(' ');
		// A game that a visitor played here only says who lost when it ended with checkmate.
		const lost = game.outcome ? { win: false, loss: true }[game.outcome] : undefined;
		const loser = sans[end - 1].endsWith('#') ? 'wb'[end % 2] : lost === undefined ? undefined : lost === game.white ? 'w' : 'b';
		const asked = place.current;
		setTurning({ done: 0 });
		turnNote.current.focus({ preventScroll: true }); // the button that was pressed is gone
		stopLooking.current = lookForTurn(sans, loser, (answer) => {
			if (!answer.found) { setTurning(answer); return; }
			const { ply, better, reply } = answer.found;
			const rules = new Rules();
			sans.slice(0, ply - 1).forEach((move) => rules.move(move));
			const best = rules.move(better).san;
			rules.undo();
			rules.move(sans[ply - 1]);
			setTurning({ ply, better: numbered(ply, best), reply: reply && numbered(ply + 1, rules.move(reply).san) });
			if (place.current === asked) go(ply); // not when the visitor has gone on with the game
		});
	};

	return (
		<div className="replay" onKeyDown={onKeyDown}>
			<div>
				<Board board={board} white={game.white !== turned} marked={[from, to]} last={at ? { from, to, ply: at } : null} check={/[+#]$/.test(san) ? 'wb'[at % 2] : null} label={at ? `Position after ${moveName(at)}` : 'Starting position'} />
				<div className="replay-controls" role="group" aria-label="Replay">
					<button type="button" onClick={() => go(0)} disabled={at === 0} aria-label="First move">⏮&#xFE0E;</button>
					<button type="button" onClick={() => go(at - 1)} disabled={at === 0} aria-label="Previous move">◀&#xFE0E;</button>
					<button type="button" className="replay-play" onClick={play}>{playing ? 'Pause' : 'Play'}</button>
					<button type="button" onClick={() => go(at + 1)} disabled={at === end} aria-label="Next move">▶&#xFE0E;</button>
					<button type="button" onClick={() => go(end)} disabled={at === end} aria-label="Last move">⏭&#xFE0E;</button>
				</div>
				<p className="replay-words">{words || 'Press Play, or choose a move.'}</p>
				<Leads list={list} at={at} onPick={go} />
				<p className="muted small-text">{ahead === 0 ? 'Even in pieces.' : `${yours ? 'You’re' : 'I’m'} ${ahead > 0 ? 'ahead' : 'behind'} by ${Math.abs(ahead)} in pieces.`} A pawn counts as 1, a knight or bishop 3, a rook 5, and a queen 9.</p>
				<div className="turning small-text" role="status" tabIndex={-1} ref={turnNote}>
					{!turning ? (end > 1 ? <button type="button" className="link-button" onClick={findTurn}>Find the turning point</button> : null)
						: turning.failed ? 'The computer couldn’t start in this browser.'
							: turning.done !== undefined ? <>Looking through the game… <span aria-hidden="true">{Math.round(turning.done * 100)}%</span></>
								: turning.ply ? <>The turning point was <button type="button" className="link-button" translate="no" onClick={() => go(turning.ply)}>{moveName(turning.ply)}</button>{turning.reply ? <>, which allows <span translate="no">{turning.reply}</span></> : ''}. <span translate="no">{turning.better}</span> was better. <span className="muted">That’s from the small engine on this page, which can be wrong.</span></>
									: 'No single move turned this game, as far as the small engine on this page can see.'}
				</div>
				<p className="small-text link-row">
					<button type="button" className="link-button" aria-pressed={turned} onClick={() => setTurned(!turned)}>Turn the board around</button>
					{game.url && at && !san.endsWith('#') ? <button type="button" className="link-button" onClick={playOn}>Play on from here</button> : null}
					{game.url ? <button type="button" className="link-button" onClick={async () => setNote(await shareLink(gameHash(game.url, at)))}>{at ? 'Share this moment' : 'Share this game'}</button> : null}
					<button type="button" className="link-button" onClick={async () => setNote(await copyText(pgn()))} title="As PGN, the text that chess programs open">Copy the moves</button>
					<External href={analysisLink(game)}>Analyze on Lichess</External>
					<span className="muted" role="status">{note}</span>
				</p>
				<p className="visually-hidden" role="status">{!playing && san ? `${moveName(at)}. ${words}` : ''}</p>
			</div>
			<ol ref={moveList} className="moves" translate="no" aria-label="Moves">
				{Array.from({ length: Math.ceil(end / 2) }, (_, i) => (
					<li key={i}>
						<span className="muted">{i + 1}.</span>
						{[2 * i + 1, 2 * i + 2].filter((n) => n <= end).map((n) => (
							<button key={n} type="button" tabIndex={n === (at || 1) ? 0 : -1} aria-current={n === at ? 'step' : undefined} onClick={() => go(n)}>{list[n].san}</button>
						))}
					</li>
				))}
			</ol>
		</div>
	);
}
