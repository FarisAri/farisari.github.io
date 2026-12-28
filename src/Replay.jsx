import { useEffect, useMemo, useRef, useState } from 'react';
import { Chess as Rules } from 'chess.js';
import External from './External';

// Plays a finished game back on a board. Loaded only when the Chess page needs it.
// Pieces: "Chessnut" by Alexis Luengas (Apache License 2.0), see static/pieces.
const PIECES = import.meta.glob('./static/pieces/*.svg', { eager: true, query: '?url', import: 'default' });
const NAMES = { p: 'pawn', n: 'knight', b: 'bishop', r: 'rook', q: 'queen', k: 'king' };

// Every position of the game, starting with the first: { board, from, to, san }.
function positions(moves) {
	const game = new Rules();
	const list = [{ board: game.board() }];
	for (const san of moves.split(' ')) {
		const { from, to } = game.move(san);
		list.push({ board: game.board(), from, to, san });
	}
	return list;
}

export default function Replay({ game }) {
	const list = useMemo(() => {
		try { return positions(game.moves); } catch { return null; }
	}, [game]);
	const end = list ? list.length - 1 : 0;
	const [at, setAt] = useState(0);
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
	}, [at]);

	if (!list) return <p className="muted">This game can't be replayed here. <External href={game.url}>View it on chess.com</External></p>;

	const go = (n) => { setPlaying(false); setAt(Math.max(0, Math.min(end, n))); };
	const play = () => {
		if (!playing && at >= end) setAt(0);
		setPlaying(!playing);
	};
	const onKeyDown = (e) => {
		const next = { ArrowLeft: at - 1, ArrowRight: at + 1, Home: 0, End: end }[e.key];
		if (next === undefined) return;
		e.preventDefault();
		go(next);
	};

	const { board, from, to, san } = list[at];
	// Shown from Faris's side of the board.
	const rows = game.white ? board : board.slice().reverse().map((row) => row.slice().reverse());
	const squareName = (r, c) => (game.white ? 'abcdefgh'[c] + (8 - r) : 'abcdefgh'[7 - c] + (r + 1));
	const moveName = (n) => `${Math.ceil(n / 2)}${n % 2 ? '.' : '…'} ${list[n].san}`;

	return (
		<div className="replay" onKeyDown={onKeyDown}>
			<div>
				<div className="board" role="img" aria-label={at ? `Position after ${moveName(at)}` : 'Starting position'}>
					{rows.map((row, r) => row.map((piece, c) => {
						const name = squareName(r, c);
						return (
							<div key={name} className={`square ${(r + c) % 2 ? 'dark' : ''} ${name === from || name === to ? 'moved' : ''}`}>
								{piece ? <img src={PIECES[`./static/pieces/${piece.color}${piece.type.toUpperCase()}.svg`]} alt={`${piece.color === 'w' ? 'White' : 'Black'} ${NAMES[piece.type]}`} /> : null}
								{c === 0 ? <span className="rank">{name[1]}</span> : null}
								{r === 7 ? <span className="file">{name[0]}</span> : null}
							</div>
						);
					}))}
				</div>
				<div className="replay-controls" role="group" aria-label="Replay">
					<button type="button" onClick={() => go(0)} disabled={at === 0} aria-label="First move">⏮&#xFE0E;</button>
					<button type="button" onClick={() => go(at - 1)} disabled={at === 0} aria-label="Previous move">◀&#xFE0E;</button>
					<button type="button" className="replay-play" onClick={play}>{playing ? 'Pause' : 'Play'}</button>
					<button type="button" onClick={() => go(at + 1)} disabled={at === end} aria-label="Next move">▶&#xFE0E;</button>
					<button type="button" onClick={() => go(end)} disabled={at === end} aria-label="Last move">⏭&#xFE0E;</button>
				</div>
				<p className="visually-hidden" role="status">{!playing && san ? moveName(at) : ''}</p>
			</div>
			<ol ref={moveList} className="moves" aria-label="Moves">
				{Array.from({ length: Math.ceil(end / 2) }, (_, i) => (
					<li key={i}>
						<span className="muted">{i + 1}.</span>
						{[2 * i + 1, 2 * i + 2].filter((n) => n <= end).map((n) => (
							<button key={n} type="button" aria-current={n === at ? 'step' : undefined} onClick={() => go(n)}>{list[n].san}</button>
						))}
					</li>
				))}
			</ol>
		</div>
	);
}
