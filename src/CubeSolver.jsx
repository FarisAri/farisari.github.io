import { useEffect, useRef, useState } from 'react';
import Cube3D from './Cube3D';
import useArrowKeys from './arrow-keys';
import content from './content';
import { COLORS } from './cube';
import { ORDER, lettersAfter, problem } from './cube-solver';
import { useNarrow } from './narrow';

const NAMES = { U: 'White', D: 'Yellow', F: 'Green', B: 'Blue', R: 'Red', L: 'Orange' };
const SIDES = { U: 'Top', D: 'Bottom', F: 'Front', B: 'Back', R: 'Right', L: 'Left' };
const PLACE = { U: [3, 0], L: [0, 3], F: [3, 3], R: [6, 3], B: [9, 3], D: [3, 6] }; // column and row in the unfolded picture
// On a phone the back goes below the bottom instead, which makes room for bigger stickers. It is upside down there,
// as it is on a real cube that is tilted away until the back comes up.
const NARROW_PLACE = { ...PLACE, B: [3, 9] };
const middle = (i) => i % 9 === 4;
// Only the middles, which never move.
const EMPTY = Array.from({ length: 54 }, (_, i) => (middle(i) ? ORDER[Math.floor(i / 9)] : null));
const opposite = (move) => (move[1] === '2' ? move : move.length > 1 ? move[0] : `${move}\u2019`);

export default function CubeSolver({ scramble }) {
	const [letters, setLetters] = useState(EMPTY);
	const [brush, setBrush] = useState('U');
	const [answer, setAnswer] = useState(null); // { letters, solution }
	const [failed, setFailed] = useState(false);
	const worker = useRef(null);
	const narrow = useNarrow();
	const place = narrow ? NARROW_PLACE : PLACE;
	const arrowKeys = useArrowKeys();
	const painting = useRef(null); // what a drag puts on the stickers it crosses

	const text = letters.join('');
	const started = text.length > 6;
	const full = text.length === 54;
	const wrong = full ? problem(text) : null;
	const solution = answer?.letters === text ? answer.solution : null;

	useEffect(() => () => worker.current?.terminate(), []);
	// The solver takes a moment to get ready, so it starts with the first sticker.
	useEffect(() => {
		if (!started) return;
		if (!worker.current) {
			worker.current = new Worker(new URL('./cube-solver-worker.js', import.meta.url), { type: 'module' });
			worker.current.onmessage = ({ data }) => setAnswer(data);
			worker.current.onerror = () => setFailed(true);
			worker.current.postMessage(null);
		}
		if (full && !wrong) worker.current.postMessage(text);
	}, [started, text]);

	const paint = (i, color) => { if (!middle(i)) setLetters((old) => old.map((c, k) => (k === i ? color : c))); };
	const press = (i) => {
		painting.current = letters[i] === brush ? null : brush;
		paint(i, painting.current);
	};
	// Typing the first letter of a color puts it on a sticker and goes to the next one.
	const typed = (e, i) => {
		const color = Object.keys(NAMES).find((c) => NAMES[c][0].toLowerCase() === e.key.toLowerCase());
		if (e.ctrlKey || e.metaKey || e.altKey || (!color && e.key !== 'Backspace')) return;
		e.preventDefault();
		paint(i, color || null);
		if (color) setBrush(color);
		const all = [...arrowKeys.ref.current.querySelectorAll('button')];
		all[all.indexOf(e.currentTarget) + (color ? 1 : -1)]?.focus();
	};

	const left = 54 - text.length;
	return (
		<section className="panel cube-solver" id="solver">
			<h2>{content.cube.solver.title}</h2>
			<p className="muted">{content.cube.solver.text}</p>
			<div className="cube-side">
				<div>
					<div className="brushes" role="group" aria-label="Color to paint with">
						{Object.keys(NAMES).map((c) => (
							<button key={c} type="button" aria-pressed={c === brush} onClick={() => setBrush(c)}>
								<i style={{ background: COLORS[c] }} />{NAMES[c]}<span className="muted">{Math.max(0, 9 - letters.filter((x) => x === c).length)}<span className="visually-hidden"> left</span></span>
							</button>
						))}
					</div>
					<div className="paint-net" role="group" aria-label="The cube, unfolded" data-keys="Arrow keys move, and a color’s first letter paints" {...arrowKeys}>
						{[...ORDER].map((face, f) => (
							<div key={face} role="group" aria-label={SIDES[face]} style={{ gridColumn: `${place[face][0] + 1} / span 3`, gridRow: `${place[face][1] + 1} / span 3` }}>
								{letters.slice(f * 9, f * 9 + 9).map((_, k) => {
									const i = f * 9 + (narrow && face === 'B' ? 8 - k : k);
									const c = letters[i];
									const style = c ? { background: COLORS[c] } : undefined;
									if (middle(i)) return <span key={k} style={style} />;
									return (
										<button key={k} type="button" style={style} className={wrong?.stickers.includes(i) ? 'wrong' : ''}
											aria-label={`${SIDES[face]}, row ${Math.floor(k / 3) + 1}, column ${(k % 3) + 1}: ${c ? NAMES[c].toLowerCase() : 'empty'}`}
											onPointerDown={(e) => { if (e.pointerType === 'mouse' && e.button === 0) press(i); }}
											onPointerEnter={(e) => { if (e.pointerType === 'mouse' && e.buttons === 1 && painting.current !== undefined) paint(i, painting.current); }}
											onClick={(e) => { if (e.detail === 0 || e.nativeEvent.pointerType !== 'mouse') press(i); }}
											onKeyDown={(e) => typed(e, i)} />
									);
								})}
							</div>
						))}
						{narrow ? <p className="muted">Tilt the top away from you to see the bottom, then once more to see the back.</p> : null}
					</div>
					<div className="buttons">
						<button type="button" className="button small" disabled={!scramble} onClick={() => setLetters([...lettersAfter(scramble)])}>Use the scramble above</button>
						<button type="button" className="button small" disabled={!started} onClick={() => setLetters(EMPTY)}>Clear</button>
					</div>
				</div>
				<div>
					<p role="status">
						{failed ? 'The solver couldn’t start in this browser.'
							: !full ? (started ? `${left} sticker${left === 1 ? '' : 's'} to go.` : 'Pick a color, then paint the stickers.')
								: wrong ? <><b>Check the stickers.</b> {wrong.text}</>
									: !solution ? 'Solving…'
										: solution.length ? <b>Solved in {solution.length} move{solution.length === 1 ? '' : 's'}.</b> : 'This cube is already solved.'}
					</p>
					{solution?.length ? (
						<>
							<p className="solution">{solution.join(' ')}</p>
							<Cube3D key={text} setup={[...solution].reverse().map(opposite)} moves={solution} solving />
							<p className="muted small-text">Keep white on top and green in front. R means a quarter turn of the right side, clockwise as you face it. R’ goes the other way, and R2 is a half turn. The other letters are the left, up, down, front, and back sides.</p>
						</>
					) : null}
				</div>
			</div>
		</section>
	);
}
