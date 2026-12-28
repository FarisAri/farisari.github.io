import { useEffect, useMemo, useState } from 'react';
import { kruskal } from './math';
import { useNarrow } from '../narrow';

const W = 640, H = 360, EDGE = 24, MOST = 40;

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
	const add = (e) => {
		if (points.length >= MOST) return;
		const b = e.currentTarget.getBoundingClientRect();
		const p = [((e.clientX - b.left) / b.width) * width, ((e.clientY - b.top) / b.height) * height];
		if (points.every((q) => Math.hypot(p[0] - q[0], p[1] - q[1]) > 12)) change([...saved, narrow ? [p[1] / SHORTER, p[0]] : p]);
	};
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
			<svg className="mst" viewBox={`0 0 ${width} ${height}`} role="img" aria-label="Points being connected by the shortest possible tree" onClick={add}>
				{seen.filter((s) => !s.taken).map((s) => (
					<line key={`${s.a}-${s.b}`} className={`skipped ${s === last && !finished ? 'now' : ''}`} x1={points[s.a][0]} y1={points[s.a][1]} x2={points[s.b][0]} y2={points[s.b][1]} />
				))}
				{tree.map((s) => (
					<line key={`${s.a}-${s.b}`} className="taken" x1={points[s.a][0]} y1={points[s.a][1]} x2={points[s.b][0]} y2={points[s.b][1]} />
				))}
				{points.map(([x, y], i) => <circle key={i} cx={x} cy={y} r="7" />)}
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
