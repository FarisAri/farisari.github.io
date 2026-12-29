import { useEffect, useRef, useState } from 'react';
import { COLORS, inWords, isSolved, place, turn } from './cube';

const DISTANCE = 11; // from the eye to the middle of the cube, which is 3 wide
const SPEED = 330; // milliseconds for one move
const SLOW = 900; // the same, when following along with a real cube
const PLASTIC = '#1b1720';

// Turns a point around the x, y or z axis.
function rotate(p, axis, angle) {
	const i = (axis + 1) % 3, j = (axis + 2) % 3;
	const c = Math.cos(angle), s = Math.sin(angle);
	const q = [...p];
	q[i] = p[i] * c - p[j] * s;
	q[j] = p[i] * s + p[j] * c;
	return q;
}

const project = ([x, y, z]) => {
	const k = 100 * (DISTANCE / (DISTANCE - z));
	return [x * k, -y * k];
};

// A square on the side of a box that faces along "axis", at "level", or null if it faces away.
function square(axis, side, level, [a0, a1], [b0, b1], move, fill, stroke, key) {
	const a = (axis + 1) % 3, b = (axis + 2) % 3;
	const points = [[a0, b0], [a1, b0], [a1, b1], [a0, b1]].map(([u, v]) => {
		const p = [0, 0, 0];
		p[axis] = level; p[a] = u; p[b] = v;
		return project(move(p));
	});
	const [p, q, r] = points;
	const facing = ((q[0] - p[0]) * (r[1] - q[1]) - (q[1] - p[1]) * (r[0] - q[0])) * side < 0;
	return facing ? <polygon key={key} points={points.map((c) => c.map((x) => x.toFixed(1)).join()).join(' ')} fill={fill} stroke={stroke} strokeWidth="7" strokeLinejoin="round" /> : null;
}

// One box of the cube: all of it, a turning layer, or the two layers that stay. Boxes have no dents,
// so drawing the sides that face the eye is enough.
function box(name, stickers, axis, from, to, move) {
	const range = [[-1.5, 1.5], [-1.5, 1.5], [-1.5, 1.5]];
	range[axis] = [from, to];
	const sides = [0, 1, 2].flatMap((d) => [-1, 1].map((side) => (
		square(d, side, range[d][side > 0 ? 1 : 0], range[(d + 1) % 3], range[(d + 2) % 3], move, PLASTIC, PLASTIC, `${name}${d}${side}`)
	)));
	const faces = stickers.map(({ color, position, normal }, i) => {
		const d = normal.findIndex((x) => x !== 0);
		const around = (x) => [x - 0.38, x + 0.38];
		return square(d, normal[d], normal[d] * 1.5, around(position[(d + 1) % 3]), around(position[(d + 2) % 3]), move, COLORS[color], COLORS[color], `${name}s${i}`);
	});
	return [...sides, ...faces];
}

function draw(setup, moves, at, view) {
	const done = Math.floor(at);
	const stickers = place([...setup, ...moves.slice(0, done)]);
	const look = (p) => rotate(rotate(p, 1, view.spin), 0, view.tilt);
	if (at === done) return box('cube', stickers, 0, -1.5, 1.5, look);
	const { axis, side, angle } = turn(moves[done]);
	const t = at - done;
	const now = angle * t * t * (3 - 2 * t);
	const layer = stickers.filter((s) => s.position[axis] === side);
	const rest = stickers.filter((s) => s.position[axis] !== side);
	const parts = [
		box('rest', rest, axis, side > 0 ? -1.5 : -0.5, side > 0 ? 0.5 : 1.5, look),
		box('layer', layer, axis, side > 0 ? 0.5 : -1.5, side > 0 ? 1.5 : -0.5, (p) => look(rotate(p, axis, now))),
	];
	// The cut between the two boxes is flat, so whichever one is on the eye's side of it goes on top.
	const eye = rotate(rotate([0, 0, DISTANCE], 0, -view.tilt), 1, -view.spin);
	return eye[axis] * side > 0.5 ? parts : parts.reverse();
}

// The cube in 3D. "at" counts the moves made so far, with a fraction in the middle of one.
// It shows a scramble, starting at the end of it. With "solving", it starts from the cube that
// "setup" gives and the moves are the solution, of which "done" are already made. "onMove" hears which move it is at, or null at the start or the end.
const NONE = [];
export default function Cube3D({ moves, setup = NONE, solving = false, done = 0, onMove }) {
	const [at, setAt] = useState(solving ? done : moves.length);
	const [target, setTarget] = useState(at);
	const [view, setView] = useState({ spin: -0.6, tilt: 0.5 });
	const drag = useRef(null);
	const [still, setStill] = useState(false); // for people who ask their device for less motion
	const moving = at !== target;

	useEffect(() => setStill(window.matchMedia('(prefers-reduced-motion: reduce)').matches), []);

	useEffect(() => {
		if (!moving) return undefined;
		const direction = Math.sign(target - at);
		if (still) { // whole moves, without the turning
			const timer = setTimeout(() => setAt(direction > 0 ? Math.floor(at) + 1 : Math.ceil(at) - 1), 500);
			return () => clearTimeout(timer);
		}
		let last = null, frame = 0;
		const tick = (now) => {
			const step = last === null ? 0 : Math.min(50, now - last) / (solving ? SLOW : SPEED);
			last = now;
			setAt((x) => (direction > 0 ? Math.min(target, x + step) : Math.max(target, x - step)));
			frame = requestAnimationFrame(tick);
		};
		frame = requestAnimationFrame(tick);
		return () => cancelAnimationFrame(frame);
	}, [moving, target, still ? at : null]);

	const down = (e) => { drag.current = [e.clientX, e.clientY]; e.currentTarget.setPointerCapture(e.pointerId); };
	const move = (e) => {
		if (!drag.current) return;
		const dx = e.clientX - drag.current[0], dy = e.clientY - drag.current[1];
		drag.current = [e.clientX, e.clientY];
		setView((v) => ({ spin: v.spin + dx * 0.01, tilt: Math.max(-1.5, Math.min(1.5, v.tilt + dy * 0.01)) }));
	};
	const up = () => { drag.current = null; };

	const n = moves.length;
	const forward = target > at;
	const current = moving ? moves[forward ? Math.floor(at) : Math.ceil(at) - 1] : null;
	const run = () => {
		if (moving) setTarget(forward ? Math.ceil(at) : Math.floor(at));
		else if (solving && at === n) { setAt(0); setTarget(0); }
		else setTarget(at === 0 || solving ? n : 0);
	};

	const step = moving ? (forward ? Math.floor(at) : Math.ceil(at) - 1) : at;
	// Someone following along needs the move to do next in a solution, and the one just done in a scramble.
	const shown = moving || solving ? step : step - 1;
	const reported = (at === 0 && !solving) || at === n ? null : shown;
	useEffect(() => { onMove?.(reported); }, [reported]); // eslint-disable-line
	const label = solving
		? at === n ? 'Solved' : `${!moving ? 'Next:' : forward ? 'Turning' : 'Undoing'} ${moves[step]}, move ${step + 1} of ${n}`
		: current ? `${forward ? 'Turning' : 'Undoing'} ${current}, move ${step + 1} of ${n}` : at === 0 ? 'Solved' : at === n ? (isSolved([...setup, ...moves]) ? 'Solved again' : 'Scrambled') : `Did ${moves[shown]}, move ${at} of ${n}`;
	const words = reported === null ? (at === 0 && n && !moving ? 'Press Next to go move by move' : '') : moving && !forward ? '' : inWords(moves[shown]);
	const action = moving ? 'Pause' : solving ? (at === n ? 'Start over' : 'Play') : at === 0 ? 'Scramble it' : 'Solve it';

	return (
		<>
			<svg className="cube-3d" viewBox="-290 -290 580 580" role="img" aria-label={`${solving ? 'Your' : 'The scrambled'} cube in 3D. Drag to turn it.`}
				onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerCancel={up}>
				{draw(setup, moves, at, view)}
			</svg>
			<div className="cube-controls">
				<p>{label} <span className="muted small-text">{words}</span></p>
				<button type="button" className="button small" disabled={at === 0} onClick={() => setTarget(Math.max(0, Math.ceil(at) - 1))}>Back</button>
				<button type="button" className="button small" disabled={!n} onClick={run}>{action}</button>
				<button type="button" className="button small" disabled={at === n} onClick={() => setTarget(Math.min(n, Math.floor(at) + 1))}>Next</button>
			</div>
		</>
	);
}
