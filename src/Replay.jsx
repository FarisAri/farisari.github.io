import { useEffect, useMemo, useRef, useState } from 'react';
import { Chess as Rules } from 'chess.js';
import Board from './Board';
import External from './External';
import { gameHash, lead, moveInWords } from './chess-data';
import { shareLink } from './share';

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

// "start" is the move to open at, counted for both sides. "yours" is for a game that the visitor played.
export default function Replay({ game, start = 0, yours = false }) {
	const list = useMemo(() => {
		try { return positions(game); } catch { return null; }
	}, [game]);
	const end = list ? list.length - 1 : 0;
	const [at, setAt] = useState(Math.min(start, end));
	const [note, setNote] = useState('');
	const [playing, setPlaying] = useState(false);
	const moveList = useRef(null);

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
	const moveName = (n) => `${Math.ceil(n / 2)}${n % 2 ? '.' : '…'} ${list[n].san}`;

	return (
		<div className="replay" onKeyDown={onKeyDown}>
			<div>
				<Board board={board} white={game.white} marked={[from, to]} last={at ? { from, to, ply: at } : null} check={/[+#]$/.test(san) ? 'wb'[at % 2] : null} label={at ? `Position after ${moveName(at)}` : 'Starting position'} />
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
				{game.url ? (
					<p className="small-text"><button type="button" className="link-button" onClick={async () => setNote(await shareLink(gameHash(game.url, at)))}>{at ? 'Share this moment' : 'Share this game'}</button> <span className="muted" role="status">{note}</span></p>
				) : null}
				<p className="visually-hidden" role="status">{!playing && san ? `${moveName(at)}. ${words}` : ''}</p>
			</div>
			<ol ref={moveList} className="moves" aria-label="Moves">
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
