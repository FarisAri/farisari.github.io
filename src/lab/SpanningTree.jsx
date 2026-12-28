import { useEffect, useMemo, useRef, useState } from 'react';
import { kruskal } from './math';
import { useNarrow } from '../narrow';

const W = 640, H = 360, EDGE = 24, MOST = 40;
const REACH = 18; // how close to a point still counts as on it, which is easier to hit than the point itself

// The same starting points for everyone, so the published page matches what the browser draws first.
const START = [[70, 80], [150, 210], [95, 300], [230, 70], [260, 170], [215, 300], [340, 110], [335, 250], [420, 50], [440, 190], [410, 315], [520, 110], [560, 230], [590, 60], [530, 320]];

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
	const points = useMemo(() => (narrow ? saved.map(([x, y]) => [y, x * SHORTER]) : saved), [saved, narrow]);
	const [width, height] = narrow ? [H, W * SHORTER] : [W, H];
	const [at, setAt] = useState(0); // how many steps have been taken
	const [playing, setPlaying] = useState(false);
	const steps = useMemo(() => kruskal(points), [points]);
	const finished = at >= steps.length;

	useEffect(() => {
		if (!playing) return undefined;
		if (finished) { setPlaying(false); return undefined; }
		const t = setTimeout(() => setAt(at + 1), steps[at].taken ? 380 : 220);
		return () => clearTimeout(t);
	}, [playing, finished, at, steps]);

	const change = (next) => { setSaved(next); setAt(0); setPlaying(false); };
	// A finished tree stays finished while its points change, so it can be seen following them.
	const adjust = (next) => { change(next); if (at && finished) setAt(Infinity); };
	const board = useRef(null);
	const held = useRef(null); // the point under the finger or mouse: { i, dx, dy, x, y, moved }
	const [moving, setMoving] = useState(false);
	const placeOf = (e) => {
		const b = board.current.getBoundingClientRect();
		return [((e.clientX - b.left) / b.width) * width, ((e.clientY - b.top) / b.height) * height];
	};
	const save = ([x, y]) => (narrow ? [y / SHORTER, x] : [x, y]);
	const down = (e) => {
		held.current = null;
		if (e.button || !e.isPrimary) return;
		const [x, y] = placeOf(e);
		const far = points.map((q) => Math.hypot(x - q[0], y - q[1]));
		const i = far.indexOf(Math.min(...far));
		if (i < 0 || far[i] > REACH) return;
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
		const inside = (value, most) => Math.max(EDGE / 2, Math.min(most - EDGE / 2, value));
		const p = save([inside(x + h.dx, width), inside(y + h.dy, height)]);
		adjust(saved.map((q, i) => (i === h.i ? p : q)));
	};
	const letGo = () => { if (held.current) held.current.done = true; setMoving(false); };
	// A tap takes away the point under it, or adds one where there is none.
	const tap = (e) => {
		const h = held.current;
		held.current = null;
		if (h?.moved) return;
		if (h) adjust(saved.filter((_, i) => i !== h.i));
		else if (points.length < MOST) adjust([...saved, save(placeOf(e))]);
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
	const last = seen[seen.length - 1];
	const length = Math.round(tree.reduce((sum, s) => sum + s.length, 0));
	const status = points.length < 2 ? 'Add at least two points.'
		: at === 0 ? `${points.length} points, ${(points.length * (points.length - 1)) / 2} possible lines.`
			: finished ? `Done: ${tree.length} lines, ${length} long in total. ${seen.length - tree.length} skipped.`
				: last.taken ? `Took it. ${tree.length} of ${points.length - 1} lines.` : 'Skipped: it would close a loop.';

	return (
		<>
			<svg ref={board} className={`mst${moving ? ' moving' : ''}`} viewBox={`0 0 ${width} ${height}`} role="img" aria-label="Points being connected by the shortest possible tree"
				onPointerDown={down} onPointerMove={move} onPointerUp={letGo} onPointerCancel={letGo} onClick={tap}>
				{seen.filter((s) => !s.taken).map((s) => (
					<line key={`${s.a}-${s.b}`} className={`skipped ${s === last && !finished ? 'now' : ''}`} x1={points[s.a][0]} y1={points[s.a][1]} x2={points[s.b][0]} y2={points[s.b][1]} />
				))}
				{tree.map((s) => (
					<line key={`${s.a}-${s.b}`} className="taken" x1={points[s.a][0]} y1={points[s.a][1]} x2={points[s.b][0]} y2={points[s.b][1]} />
				))}
				{points.map(([x, y], i) => <circle key={i} cx={x} cy={y} r="7" />)}
				{points.map(([x, y], i) => <circle key={i} className="reach" cx={x} cy={y} r={REACH} />)}
			</svg>
			<div className="lab-controls">
				<p role="status">{playing ? <span aria-hidden="true">{status}</span> : status}</p>
				<div className="buttons">
					<button type="button" className="button filled" onClick={play} disabled={points.length < 2}>{playing ? 'Pause' : at && !finished ? 'Continue' : finished && at ? 'Again' : 'Run'}</button>
					<button type="button" className="button" onClick={() => { setPlaying(false); setAt(at + 1); }} disabled={finished}>Step</button>
					<button type="button" className="button" onClick={() => change(randomPoints())}>New points</button>
					<button type="button" className="button" onClick={() => change([])}>Clear</button>
				</div>
			</div>
		</>
	);
}
