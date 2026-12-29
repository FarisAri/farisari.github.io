import { useEffect, useRef, useState } from 'react';
import { keep, kept } from './kept';
import { chain, dft, drawingToText, missedBy, resample, textToDrawing } from './math';
import { shareLink } from '../share';

const POINTS = 256;
const LOOP = 9000; // one lap, in milliseconds
const MAX = 100; // most circles the slider offers

// The outline of the letter pi, drawn in one stroke. Coordinates run from -1 to 1, y down.
const PI = [
	[-0.95, -0.42], [-0.72, -0.72], [-0.45, -0.8], [0.95, -0.8], [0.95, -0.52], [0.48, -0.52], [0.44, 0.35], [0.5, 0.56], [0.64, 0.58], [0.78, 0.48],
	[0.84, 0.56], [0.68, 0.78], [0.44, 0.82], [0.24, 0.72], [0.17, 0.45], [0.2, -0.52], [-0.24, -0.52], [-0.3, 0.1], [-0.42, 0.55], [-0.58, 0.8],
	[-0.8, 0.78], [-0.82, 0.6], [-0.64, 0.38], [-0.54, 0], [-0.5, -0.52], [-0.66, -0.5], [-0.84, -0.36],
];

const HEART = Array.from({ length: 90 }, (_, i) => {
	const a = (i / 90) * 2 * Math.PI;
	return [0.95 * Math.sin(a) ** 3, -0.06 * (13 * Math.cos(a) - 5 * Math.cos(2 * a) - 2 * Math.cos(3 * a) - Math.cos(4 * a)) - 0.12];
});
const STAR = Array.from({ length: 10 }, (_, i) => {
	const a = (i / 10) * 2 * Math.PI, r = i % 2 ? 0.4 : 1;
	return [r * Math.sin(a), 0.08 - r * Math.cos(a)];
});
const BOLT = [[0.2, -1], [-0.6, 0.15], [-0.08, 0.15], [-0.25, 1], [0.6, -0.25], [0.08, -0.25]];
const SHAPES = [['π', PI], ['Heart', HEART], ['Star', STAR], ['Bolt', BOLT]];

// A path with its points and its circles.
const split = (path) => {
	const points = resample(path, POINTS);
	return { path, points, circles: dft(points) };
};

// How far the circles are from the shape, in words.
const howClose = (missed) => (missed < 0.005 ? 'The circles match the shape almost exactly.'
	: `The circles miss the shape by about ${Math.round(missed * 100)}% of its size.`);

// A shared drawing travels in the address, after "#fourier=".
const fromAddress = () => {
	const [name, text] = window.location.hash.slice(1).split('=');
	return name === 'fourier' && text ? textToDrawing(text) : null;
};
// What the visitor left here: { count, name, mine }.
const left = () => {
	try {
		const { count, name, mine } = JSON.parse(kept('fourier'));
		const drawn = Array.isArray(mine) && mine.length > 1 && mine.flat().every(Number.isFinite) ? mine : null;
		return { count: Math.min(MAX, Math.max(1, Math.round(count))) || 40, mine: drawn, path: SHAPES.find(([shape]) => shape === name)?.[1] || drawn || PI };
	} catch { return null; }
};
const toAddress = (hash) => window.history.replaceState(window.history.state, '', window.location.pathname + window.location.search + hash);

export default function Fourier() {
	const canvas = useRef(null);
	const [count, setCount] = useState(40);
	const [playing, setPlaying] = useState(false);
	const [drawing, setDrawing] = useState(() => split(PI));
	const [mine, setMine] = useState(null); // your own drawing, or the one from a link
	const [note, setNote] = useState('');
	const live = useRef({ ...drawing, t: 0.62, stroke: null });
	live.current.count = count;
	live.current.playing = playing;

	const load = (path) => {
		const next = split(path);
		Object.assign(live.current, next);
		live.current.t = live.current.playing ? 0 : 0.999; // all of it, when nothing moves
		setDrawing(next);
		setNote('');
	};
	const loadMine = (path) => {
		load(path);
		setMine(path);
	};
	const share = async () => {
		const hash = `#fourier=${drawingToText(live.current.path)}`;
		toAddress(hash);
		setNote(await shareLink(hash));
	};

	useEffect(() => {
		const el = canvas.current;
		const ctx = el.getContext('2d');
		const state = live.current;
		const open = () => {
			const shared = fromAddress();
			if (shared) {
				loadMine(shared);
				el.closest('section').scrollIntoView();
			}
			return shared;
		};
		const before = open() ? null : left();
		if (before) {
			load(before.path);
			setMine(before.mine);
			setCount(before.count);
		}
		let frame = 0, last = 0, visible = true;

		const paint = () => {
			const w = el.clientWidth, h = el.clientHeight, scale = Math.min(w, h) * 0.42;
			const css = getComputedStyle(el);
			const accent = css.getPropertyValue('--accent'), muted = css.getPropertyValue('--muted'), other = css.getPropertyValue('--loss');
			const put = ([x, y]) => [w / 2 + x * scale, h / 2 + y * scale];
			const line = (points, close) => {
				ctx.beginPath();
				points.forEach((p, i) => (i ? ctx.lineTo(...put(p)) : ctx.moveTo(...put(p))));
				if (close) ctx.closePath();
				ctx.stroke();
			};
			ctx.clearRect(0, 0, w, h);
			ctx.lineJoin = ctx.lineCap = 'round';
			if (state.stroke) {
				ctx.strokeStyle = accent;
				ctx.lineWidth = 3;
				line(state.stroke);
				return;
			}
			const pen = (t) => chain(state.circles, state.count, t).at(-1);
			const steps = 400;
			// The curve only changes with the drawing or the number of circles, not from frame to frame.
			if (state.curveOf !== state.circles || state.curveCount !== state.count) {
				state.curve = Array.from({ length: steps }, (_, i) => pen(i / steps));
				state.curveOf = state.circles;
				state.curveCount = state.count;
			}
			const { curve } = state;
			// The shape itself, dashed, to compare with.
			ctx.strokeStyle = other;
			ctx.lineWidth = 1.5;
			ctx.setLineDash([5, 5]);
			line(state.points, true);
			ctx.setLineDash([]);
			// The whole curve faintly, then the part drawn so far.
			ctx.strokeStyle = muted;
			ctx.globalAlpha = 0.3;
			ctx.lineWidth = 1.5;
			line(curve, true);
			ctx.globalAlpha = 1;
			ctx.strokeStyle = accent;
			ctx.lineWidth = 3;
			line([...curve.slice(0, Math.floor(state.t * steps) + 1), pen(state.t)]);
			// The circles, each riding on the one before.
			const joints = chain(state.circles, state.count, state.t);
			ctx.strokeStyle = muted;
			ctx.lineWidth = 1;
			for (let i = 1; i < joints.length; i++) {
				const radius = state.circles[i].size * scale;
				if (radius < 1) continue;
				ctx.globalAlpha = 0.45;
				ctx.beginPath();
				ctx.arc(...put(joints[i - 1]), radius, 0, 2 * Math.PI);
				ctx.stroke();
			}
			ctx.globalAlpha = 0.9;
			line(joints);
			ctx.globalAlpha = 1;
			ctx.beginPath();
			ctx.arc(...put(joints.at(-1)), 5, 0, 2 * Math.PI);
			ctx.fillStyle = accent;
			ctx.fill();
		};
		const tick = (now) => {
			frame = 0;
			state.t = (state.t + Math.min(50, now - last) / LOOP) % 1;
			last = now;
			paint();
			run();
		};
		const run = () => {
			if (!frame && state.playing && visible && !state.stroke) {
				if (!last) last = performance.now();
				frame = requestAnimationFrame(tick);
			}
		};
		state.refresh = () => { last = 0; paint(); run(); };

		const resize = new ResizeObserver(() => {
			const ratio = Math.min(2, window.devicePixelRatio || 1);
			el.width = el.clientWidth * ratio;
			el.height = el.clientHeight * ratio;
			ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
			paint();
		});
		resize.observe(el);
		const watch = new IntersectionObserver(([entry]) => { visible = entry.isIntersecting; last = 0; run(); });
		watch.observe(el);
		// Redraw in the new colors when the theme changes.
		const theme = new MutationObserver(paint);
		theme.observe(document.documentElement, { attributeFilter: ['data-theme'] });

		const at = (e) => {
			const b = el.getBoundingClientRect(), scale = Math.min(b.width, b.height) * 0.42;
			return [(e.clientX - b.left - b.width / 2) / scale, (e.clientY - b.top - b.height / 2) / scale];
		};
		const down = (e) => {
			if (e.button) return;
			el.setPointerCapture(e.pointerId);
			state.stroke = [at(e)];
		};
		const move = (e) => {
			if (!state.stroke) return;
			state.stroke.push(at(e));
			paint();
		};
		const up = () => {
			const stroke = state.stroke;
			state.stroke = null;
			if (!stroke) return;
			// Ignore a tap or a tiny mark.
			const size = Math.max(...[0, 1].map((d) => Math.max(...stroke.map((p) => p[d])) - Math.min(...stroke.map((p) => p[d]))));
			if (size > 0.15) {
				loadMine(stroke);
				toAddress('');
			}
			state.refresh();
		};
		el.addEventListener('pointerdown', down);
		el.addEventListener('pointermove', move);
		el.addEventListener('pointerup', up);
		el.addEventListener('pointercancel', up);

		const link = () => { if (open()) state.refresh(); };
		window.addEventListener('hashchange', link);

		setPlaying(!window.matchMedia('(prefers-reduced-motion: reduce)').matches);
		return () => {
			cancelAnimationFrame(frame);
			state.playing = false;
			window.removeEventListener('hashchange', link);
			resize.disconnect();
			watch.disconnect();
			theme.disconnect();
			el.removeEventListener('pointerdown', down);
			el.removeEventListener('pointermove', move);
			el.removeEventListener('pointerup', up);
			el.removeEventListener('pointercancel', up);
		};
	}, []);

	useEffect(() => { live.current.refresh(); }, [playing, count]);

	const began = useRef(drawing);
	useEffect(() => {
		if (drawing === began.current && count === 40) return; // untouched
		began.current = null;
		const name = SHAPES.find(([, path]) => path === drawing.path)?.[0];
		keep('fourier', JSON.stringify({ count, name, mine: mine && resample(mine, POINTS).map((p) => p.map((x) => Math.round(x * 1000) / 1000)) }));
	}, [drawing, mine, count]);

	const shapes = mine ? [...SHAPES, ['Drawing', mine]] : SHAPES;
	const pick = (path) => { load(path); toAddress(''); live.current.refresh(); };

	return (
		<>
			<div className="filters" role="group" aria-label="Shapes">
				{shapes.map(([name, path]) => <button key={name} type="button" aria-pressed={path === drawing.path} onClick={() => pick(path)}>{name}</button>)}
			</div>
			<canvas ref={canvas} className="fourier" role="img" aria-label="Circles riding on circles, tracing a shape. Draw on it to use your own." />
			<div className="legend sampling-legend" aria-hidden="true"><span><i className="tone" />The shape</span><span><i className="heard" />What the circles draw</span></div>
			<div className="lab-controls">
				<label className="slider">
					<span>Circles: <b>{count}</b></span>
					<input type="range" min="1" max={MAX} value={count} onChange={(e) => setCount(Number(e.target.value))} />
				</label>
				<div className="buttons">
					<button type="button" className="button" onClick={() => setPlaying(!playing)}>{playing ? 'Pause' : 'Play'}</button>
					{drawing.path === mine ? <button type="button" className="button" onClick={share}>Share drawing</button> : null}
				</div>
				<p className="lab-note">{howClose(missedBy(drawing.circles, count, drawing.points))}</p>
				<p className="muted lab-note" role="status">{note}</p>
			</div>
		</>
	);
}
