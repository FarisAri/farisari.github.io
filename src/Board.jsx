import { useEffect, useLayoutEffect, useRef, useState } from 'react';

// A chess board seen from either side. With onPick it can be played on, by mouse, touch or arrow keys.
// Pieces can also be dragged: onGrab(square) selects a piece and says if it may move.
// Fingers can only drag from the squares in "movable". A swipe from any other square scrolls the page.
// "check" is the color of a king in check, or of one that was checkmated.
// "last" is the move that led here: { from, to, ply }. When ply goes up by one, the piece slides into place.
// "choice" asks what a pawn becomes: { square, color, pick, cancel }, where pick gets a letter from BECOMES.
// Pieces: "Chessnut" by Alexis Luengas (Apache License 2.0), see static/pieces.
const PIECES = import.meta.glob('./static/pieces/*.svg', { eager: true, query: '?url', import: 'default' });
const SLIDE = 180; // milliseconds
const NAMES = { p: 'pawn', n: 'knight', b: 'bishop', r: 'rook', q: 'queen', k: 'king' };
const BECOMES = ['q', 'n', 'r', 'b'];

// The four pieces a pawn can become, over the squares below the one it reaches.
function Choice({ color, column, pick, cancel }) {
	const box = useRef(null);
	useEffect(() => { box.current.firstChild.focus({ preventScroll: true }); }, []);
	const onKeyDown = (e) => {
		e.stopPropagation();
		if (e.key === 'Escape') { cancel(); return; }
		const step = { ArrowDown: 1, ArrowRight: 1, ArrowUp: -1, ArrowLeft: -1 }[e.key];
		if (!step) return;
		e.preventDefault();
		const all = [...box.current.children];
		all[(all.indexOf(document.activeElement) + step + all.length) % all.length].focus();
	};
	return (
		<div ref={box} className="choice" role="group" aria-label="What the pawn becomes" style={{ left: `${column * 12.5}%` }} onKeyDown={onKeyDown}>
			{BECOMES.map((type) => (
				<button key={type} type="button" aria-label={NAMES[type]} title={NAMES[type]} onClick={() => pick(type)}><img src={PIECES[`./static/pieces/${color}${type.toUpperCase()}.svg`]} alt="" draggable="false" /></button>
			))}
		</div>
	);
}

export default function Board({ board, white, label, marked = [], targets = [], movable = [], last, check, choice, onPick, onGrab }) {
	const rows = white ? board : board.slice().reverse().map((row) => row.slice().reverse());
	const squareName = (r, c) => (white ? 'abcdefgh'[c] + (8 - r) : 'abcdefgh'[7 - c] + (r + 1));
	const placeOf = (name) => {
		const c = 'abcdefgh'.indexOf(name[0]), r = 8 - name[1];
		return white ? [r, c] : [7 - r, 7 - c];
	};
	const [focus, setFocus] = useState([7, 4]); // the one square that Tab stops at
	const [over, setOver] = useState(null); // the square a dragged piece would land on
	const box = useRef(null);
	const drag = useRef(null); // { name, x, y, image } while the button is down; image once it has moved
	const ply = useRef(last?.ply || 0);
	const dropped = useRef(null); // where a piece was just dropped, as it needn't slide there

	useLayoutEffect(() => {
		const forward = last && last.ply === ply.current + 1;
		ply.current = last?.ply || 0;
		const landed = dropped.current;
		dropped.current = null;
		if (!forward || landed === last.to || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
		const [r, c] = placeOf(last.to), [r0, c0] = placeOf(last.from);
		const square = box.current.children[r * 8 + c];
		square.animate([{ zIndex: 2 }, { zIndex: 2 }], SLIDE);
		square.querySelector('img')?.animate([{ transform: `translate(${(c0 - c) * 100}%, ${(r0 - r) * 100}%)` }, { transform: 'none' }], { duration: SLIDE, easing: 'ease-out' });
	}, [last?.ply, last?.from, last?.to]); // eslint-disable-line

	// Once a piece is chosen, or not, the keyboard goes on from the square the pawn was sent to.
	const chose = useRef(false);
	useLayoutEffect(() => {
		if (chose.current && !choice && (document.activeElement === document.body || !document.activeElement)) box.current.children[focus[0] * 8 + focus[1]].focus({ preventScroll: true });
		chose.current = Boolean(choice);
	}, [choice]); // eslint-disable-line

	const squareAt = (e) => {
		const b = box.current.getBoundingClientRect();
		const c = Math.floor(((e.clientX - b.left) / b.width) * 8), r = Math.floor(((e.clientY - b.top) / b.height) * 8);
		return c >= 0 && c < 8 && r >= 0 && r < 8 ? squareName(r, c) : null;
	};
	const onPointerDown = (e) => {
		if (e.target.closest('.choice')) { drag.current = null; return; }
		const name = squareAt(e), touch = e.pointerType === 'touch';
		drag.current = e.button === 0 && e.isPrimary && (!touch || movable.includes(name)) ? { name, touch, x: e.clientX, y: e.clientY } : null;
	};
	const onPointerMove = (e) => {
		const d = drag.current;
		if (!d || d.ended || !e.isPrimary) return;
		const x = e.clientX - d.x, y = e.clientY - d.y;
		if (!d.image) {
			if (Math.hypot(x, y) < (d.touch ? 10 : 5)) return;
			if (!onGrab(d.name)) { drag.current = null; return; }
			const [r, c] = placeOf(d.name);
			d.square = box.current.children[r * 8 + c];
			d.image = d.square.querySelector('img');
			d.square.style.zIndex = 2;
			box.current.setPointerCapture(e.pointerId);
		}
		// Under a finger the piece would be hidden, so it is held above it, and larger.
		d.image.style.transform = `translate(${x}px, ${y}px)${d.touch ? ' translateY(-75%) scale(1.5)' : ''}`;
		setOver(squareAt(e));
	};
	const letGo = (e) => {
		if (!e.isPrimary) return;
		const d = drag.current;
		if (!d?.image) { drag.current = null; return; }
		d.image.style.transform = '';
		d.square.style.zIndex = '';
		d.ended = true; // the click that follows is not a tap on a square
		setOver(null);
		const name = e.type === 'pointerup' && squareAt(e);
		if (name && targets.includes(name)) {
			dropped.current = name;
			setFocus(placeOf(name));
			onPick(name);
		}
	};
	const onClickCapture = (e) => {
		if (drag.current?.ended) e.stopPropagation();
		drag.current = null;
	};

	const onKeyDown = (e) => {
		const move = { ArrowLeft: [0, -1], ArrowRight: [0, 1], ArrowUp: [-1, 0], ArrowDown: [1, 0] }[e.key];
		if (!move) return;
		e.preventDefault();
		const next = [0, 1].map((i) => Math.max(0, Math.min(7, focus[i] + move[i])));
		setFocus(next);
		e.currentTarget.children[next[0] * 8 + next[1]].focus();
	};

	return (
		<div ref={box} className={`board${over ? ' dragging' : ''}`} role={onPick ? 'group' : 'img'} aria-label={label}
			{...(onPick ? { onKeyDown, onPointerDown, onPointerMove, onPointerUp: letGo, onPointerCancel: letGo, onClickCapture } : null)}>
			{rows.map((row, r) => row.map((piece, c) => {
				const name = squareName(r, c);
				const pieceName = piece ? `${piece.color === 'w' ? 'white' : 'black'} ${NAMES[piece.type]}` : '';
				const target = targets.includes(name);
				const checked = piece?.type === 'k' && piece.color === check;
				const className = `square${(r + c) % 2 ? ' dark' : ''}${marked.includes(name) ? ' moved' : ''}${checked ? ' check' : ''}${target ? ' target' : ''}${movable.includes(name) ? ' movable' : ''}${target && name === over ? ' over' : ''}`;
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
						aria-label={[name, pieceName, checked && 'in check', target && 'can move here'].filter(Boolean).join(', ')}>{contents}</button>
				) : <div key={name} className={className}>{contents}</div>;
			}))}
			{choice ? <Choice color={choice.color} column={placeOf(choice.square)[1]} pick={choice.pick} cancel={choice.cancel} /> : null}
		</div>
	);
}
