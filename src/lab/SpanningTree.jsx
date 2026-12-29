import { useEffect, useMemo, useRef, useState } from 'react';
import { kruskal, prim } from './math';
import Share from './Share';
import { useNarrow } from '../narrow';

const W = 640, H = 360, EDGE = 24;
export const MOST = 40;
const STEP = 12; // how far an arrow key moves the crosshair
const ARROWS = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] };
const REACH = 18; // how close to a point still counts as on it, which is easier to hit than the point itself

// The same starting points for everyone, so the published page matches what the browser draws first.
const START = [[70, 80], [150, 210], [95, 300], [230, 70], [260, 170], [215, 300], [340, 110], [335, 250], [420, 50], [440, 190], [410, 315], [520, 110], [560, 230], [590, 60], [530, 320]];

export const LIMITS = [[0, W], [0, H]];
const lines = (n, kind = '') => `${n} ${kind}line${n === 1 ? '' : 's'}`;
const inPairs = (numbers) => numbers.flatMap((x, i) => (i % 2 ? [] : [[x, numbers[i + 1]]]));

// On a phone the board stands on its end, and is a bit shorter so that it fits on the screen.
const SHORTER = 0.75;

function randomPoints(n = 18) {
	const points = [];
	for (let tries = 0; points.length < n && tries < 2000; tries++) {
		const p = [EDGE + Math.random() * (W - 2 * EDGE), EDGE + Math.random() * (H - 2 * EDGE)];
		if (points.every((q) => Math.hypot(p[0] - q[0], p[1] - q[1]) > 48)) points.push(p);
	}
	return points;
}

export default function SpanningTree() {
	const narrow = useNarrow();
	const [saved, setSaved] = useState(START); // as they are on a wide screen
	const [own, setOwn] = useState(false); // whether the visitor has changed the points
	const [replaced, setReplaced] = useState(null); // the points that one press took away, for Undo: { old, now }
	const points = useMemo(() => (narrow ? saved.map(([x, y]) => [y, x * SHORTER]) : saved), [saved, narrow]);
	const [width, height] = narrow ? [H, W * SHORTER] : [W, H];
	const [at, setAt] = useState(0); // how many steps have been taken
	const [playing, setPlaying] = useState(false);
	const [growing, setGrowing] = useState(false); // Prim's algorithm instead of Kruskal's
	const steps = useMemo(() => (growing ? prim : kruskal)(points), [points, growing]);
	const finished = at >= steps.length;

	useEffect(() => {
		if (!playing) return undefined;
		if (finished) { setPlaying(false); return undefined; }
		const t = setTimeout(() => setAt(at + 1), steps[at].taken ? 380 : 220);
		return () => clearTimeout(t);
	}, [playing, finished, at, steps]);

	const change = (next, isOwn = false) => { setSaved(next); setOwn(isOwn); setAt(0); setPlaying(false); };
	// Random points are easy to get again, so only the visitor's own can come back.
	const replace = (next) => { setReplaced(own ? { old: saved, now: next } : null); change(next); };
	const canUndo = replaced?.now === saved; // until a point is added, moved or removed
	// A finished tree stays finished while its points change, so it can be seen following them.
	const adjust = (next) => { change(next, true); if (at && finished) setAt(Infinity); };
	const board = useRef(null);
	const held = useRef(null); // the point under the finger or mouse: { i, dx, dy, x, y, moved }
	const [moving, setMoving] = useState(false);
	const placeOf = (e) => {
		const b = board.current.getBoundingClientRect();
		return [((e.clientX - b.left) / b.width) * width, ((e.clientY - b.top) / b.height) * height];
	};
	const save = ([x, y]) => (narrow ? [y / SHORTER, x] : [x, y]);
	const inside = (value, most) => Math.max(EDGE / 2, Math.min(most - EDGE / 2, value));
	const keepIn = ([x, y]) => [inside(x, width), inside(y, height)];
	// The point within reach of a place, or -1.
	const pointAt = ([x, y]) => {
		const far = points.map((q) => Math.hypot(x - q[0], y - q[1]));
		const i = far.indexOf(Math.min(...far));
		return far[i] <= REACH ? i : -1;
	};
	const put = (i, place) => adjust(saved.map((q, k) => (k === i ? save(place) : q)));
	const down = (e) => {
		held.current = null;
		setCarried(-1);
		if (e.button || !e.isPrimary) return;
		const [x, y] = placeOf(e);
		const i = pointAt([x, y]);
		if (i < 0) return;
		held.current = { i, dx: points[i][0] - x, dy: points[i][1] - y, x: e.clientX, y: e.clientY };
		board.current.setPointerCapture(e.pointerId);
	};
	const move = (e) => {
		const h = held.current;
		if (!h || h.done || !e.isPrimary) return;
		if (!h.moved && Math.hypot(e.clientX - h.x, e.clientY - h.y) < 5) return;
		h.moved = true;
		setMoving(true);
		const [x, y] = placeOf(e);
		put(h.i, keepIn([x + h.dx, y + h.dy]));
	};
	const letGo = () => { if (held.current) held.current.done = true; setMoving(false); };
	// A tap takes away the point under it, or adds one where there is none.
	const tap = (e) => {
		const h = held.current;
		held.current = null;
		if (h?.moved) return;
		addOrRemove(h ? h.i : -1, placeOf(e));
	};
	const addOrRemove = (i, place) => {
		if (i >= 0) adjust(saved.filter((_, k) => k !== i));
		else if (points.length < MOST) adjust([...saved, save(place)]);
	};

	// The same with the keyboard: the arrow keys move a crosshair, and a point it has picked up.
	const [aim, setAim] = useState([W / 2, H / 2]); // as it is on a wide screen, like the points
	const [carried, setCarried] = useState(-1);
	const cross = narrow ? [aim[1], aim[0] * SHORTER] : aim;
	const under = pointAt(cross);
	const onKeyDown = (e) => {
		if (e.ctrlKey || e.metaKey || e.altKey) return;
		const arrow = ARROWS[e.key];
		if (!arrow && e.key !== ' ' && e.key !== 'Enter') return;
		e.preventDefault();
		if (arrow) {
			const place = keepIn(cross.map((value, d) => value + arrow[d] * STEP));
			setAim(save(place));
			if (carried >= 0) put(carried, place);
		} else if (e.repeat) return;
		else if (carried >= 0) setCarried(-1);
		else if (e.key === ' ') addOrRemove(under, cross);
		else if (under >= 0) {
			setCarried(under);
			setAim(saved[under]);
		}
	};
	// Moving a point must not scroll the page too.
	useEffect(() => {
		const el = board.current;
		const stay = (e) => { if (held.current && !held.current.done) e.preventDefault(); };
		el.addEventListener('touchmove', stay, { passive: false });
		return () => el.removeEventListener('touchmove', stay);
	}, []);
	const play = () => {
		if (finished) setAt(0);
		setPlaying(!playing);
	};

	const seen = steps.slice(0, at);
	const tree = seen.filter((s) => s.taken);
	// Prim's tree starts as the first point.
	const joined = growing ? new Set([0, ...tree.map((s) => s.b)]) : null;
	const choose = (next) => { setGrowing(next); setPlaying(false); setAt(at && finished ? Infinity : 0); };
	const last = seen[seen.length - 1];
	const length = Math.round(tree.reduce((sum, s) => sum + s.length, 0));
	const status = points.length < 2 ? 'Add at least two points.'
		: at === 0 ? growing ? 'The tree starts at the filled point.' : `${points.length} points, ${lines((points.length * (points.length - 1)) / 2, 'possible ')}.`
			: finished ? `Done: ${lines(tree.length)}, ${length} long in total${growing ? ', as short as Kruskal’s' : `. ${seen.length - tree.length} skipped`}.`
				: growing ? `Added the nearest point. ${tree.length} of ${lines(points.length - 1)}.`
				: last.taken ? `Took it. ${tree.length} of ${lines(points.length - 1)}.` : 'Skipped: it would close a loop.';

	return (
		<>
			<div className="mst-box" data-keys="Arrow keys move, Space adds or removes, Enter picks up">
				<svg ref={board} className={`mst${moving ? ' moving' : ''}`} viewBox={`0 0 ${width} ${height}`} role="application" tabIndex={0} aria-label="Points being connected by the shortest possible tree" aria-describedby="mst-keys"
					onKeyDown={onKeyDown} onBlur={() => setCarried(-1)} onPointerDown={down} onPointerMove={move} onPointerUp={letGo} onPointerCancel={letGo} onClick={tap}>
					{seen.filter((s) => !s.taken).map((s) => (
						<line key={`${s.a}-${s.b}`} className={`skipped ${s === last && !finished ? 'now' : ''}`} x1={points[s.a][0]} y1={points[s.a][1]} x2={points[s.b][0]} y2={points[s.b][1]} />
					))}
					{tree.map((s) => (
						<line key={`${s.a}-${s.b}`} className="taken" x1={points[s.a][0]} y1={points[s.a][1]} x2={points[s.b][0]} y2={points[s.b][1]} />
					))}
					{points.map(([x, y], i) => <circle key={i} className={joined && !joined.has(i) ? 'apart' : undefined} cx={x} cy={y} r="7" />)}
					{points.map(([x, y], i) => <circle key={i} className="reach" cx={x} cy={y} r={REACH} />)}
					<g className={`cross${carried >= 0 ? ' carrying' : ''}`} transform={`translate(${cross[0]} ${cross[1]})`}>
						<circle r="14" />
						<path d="M-22,0H-9M9,0H22M0,-22V-9M0,9V22" />
					</g>
				</svg>
				<span id="mst-keys" className="visually-hidden">Arrow keys move a crosshair. Space adds a point there, or removes the one under it. Enter picks a point up, and puts it down again.</span>
				<span className="visually-hidden" role="status">{carried >= 0 ? 'Picked up a point.' : under >= 0 ? 'On a point.' : ''}</span>
			</div>
			<div className="segmented lab-switch" role="group" aria-label="Algorithm">
				<button type="button" aria-pressed={!growing} onClick={() => choose(false)}>Kruskal’s</button>
				<button type="button" aria-pressed={growing} onClick={() => choose(true)}>Prim’s</button>
			</div>
			<div className="lab-controls">
				<p role="status">{playing ? <span aria-hidden="true">{status}</span> : status}</p>
				<div className="buttons">
					<button type="button" className="button filled" onClick={play} disabled={points.length < 2}>{playing ? 'Pause' : at && !finished ? 'Continue' : finished && at ? 'Again' : 'Run'}</button>
					<button type="button" className="button" onClick={() => { setPlaying(false); setAt(at + 1); }} disabled={finished}>Step</button>
					<button type="button" className="button" onClick={() => replace(randomPoints())}>New points</button>
					<button type="button" className="button" onClick={() => { if (canUndo) change(replaced.old, true); else replace([]); }} disabled={!saved.length && !canUndo}>{canUndo ? 'Undo' : 'Clear'}</button>
				</div>
			</div>
			<Share what="these points" name="mst" numbers={saved.flat().map(Math.round)} limits={LIMITS} most={2 * MOST} onOpen={(numbers) => change(inPairs(numbers), true)} />
		</>
	);
}
