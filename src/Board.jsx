import { useState } from 'react';

// A chess board seen from either side. With onPick it can be played on, by mouse, touch or arrow keys.
// Pieces: "Chessnut" by Alexis Luengas (Apache License 2.0), see static/pieces.
const PIECES = import.meta.glob('./static/pieces/*.svg', { eager: true, query: '?url', import: 'default' });
const NAMES = { p: 'pawn', n: 'knight', b: 'bishop', r: 'rook', q: 'queen', k: 'king' };

export default function Board({ board, white, label, marked = [], targets = [], onPick }) {
	const rows = white ? board : board.slice().reverse().map((row) => row.slice().reverse());
	const squareName = (r, c) => (white ? 'abcdefgh'[c] + (8 - r) : 'abcdefgh'[7 - c] + (r + 1));
	const [focus, setFocus] = useState([7, 4]); // the one square that Tab stops at

	const onKeyDown = (e) => {
		const move = { ArrowLeft: [0, -1], ArrowRight: [0, 1], ArrowUp: [-1, 0], ArrowDown: [1, 0] }[e.key];
		if (!move) return;
		e.preventDefault();
		const next = [0, 1].map((i) => Math.max(0, Math.min(7, focus[i] + move[i])));
		setFocus(next);
		e.currentTarget.children[next[0] * 8 + next[1]].focus();
	};

	return (
		<div className="board" role={onPick ? 'group' : 'img'} aria-label={label} onKeyDown={onPick ? onKeyDown : undefined}>
			{rows.map((row, r) => row.map((piece, c) => {
				const name = squareName(r, c);
				const pieceName = piece ? `${piece.color === 'w' ? 'white' : 'black'} ${NAMES[piece.type]}` : '';
				const target = targets.includes(name);
				const className = `square${(r + c) % 2 ? ' dark' : ''}${marked.includes(name) ? ' moved' : ''}${target ? ' target' : ''}`;
				const contents = (
					<>
						{piece ? <img src={PIECES[`./static/pieces/${piece.color}${piece.type.toUpperCase()}.svg`]} alt="" draggable="false" /> : null}
						{c === 0 ? <span className="rank" aria-hidden="true">{name[1]}</span> : null}
						{r === 7 ? <span className="file" aria-hidden="true">{name[0]}</span> : null}
					</>
				);
				return onPick ? (
					<button key={name} type="button" className={className} onClick={() => { setFocus([r, c]); onPick(name); }}
						tabIndex={focus[0] === r && focus[1] === c ? 0 : -1}
						aria-label={[name, pieceName, target && 'can move here'].filter(Boolean).join(', ')}>{contents}</button>
				) : <div key={name} className={className}>{contents}</div>;
			}))}
		</div>
	);
}
