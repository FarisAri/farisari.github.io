import { useEffect, useRef, useState } from 'react';
import { chain, dft, drawingToText, resample, textToDrawing } from './math';

const POINTS = 256;
const LOOP = 9000; // one lap, in milliseconds
const MAX = 100; // most circles the slider offers

// The outline of the letter pi, drawn in one stroke. Coordinates run from -1 to 1, y down.
const PI = [
	[-0.95, -0.42], [-0.72, -0.72], [-0.45, -0.8], [0.95, -0.8], [0.95, -0.52], [0.48, -0.52], [0.44, 0.35], [0.5, 0.56], [0.64, 0.58], [0.78, 0.48],
	[0.84, 0.56], [0.68, 0.78], [0.44, 0.82], [0.24, 0.72], [0.17, 0.45], [0.2, -0.52], [-0.24, -0.52], [-0.3, 0.1], [-0.42, 0.55], [-0.58, 0.8],
	[-0.8, 0.78], [-0.82, 0.6], [-0.64, 0.38], [-0.54, 0], [-0.5, -0.52], [-0.66, -0.5], [-0.84, -0.36],
];

// A shared drawing travels in the address, after "#fourier=".
const fromAddress = () => {
	const [name, text] = window.location.hash.slice(1).split('=');
	return name === 'fourier' && text ? textToDrawing(text) : null;
};
const toAddress = (hash) => window.history.replaceState(window.history.state, '', window.location.pathname + window.location.search + hash);

export default function Fourier() {
	const canvas = useRef(null);
	const [count, setCount] = useState(40);
	const [playing, setPlaying] = useState(false);
	const [custom, setCustom] = useState(false);
	const [note, setNote] = useState('');
	const live = useRef({ circles: null, t: 0.62, stroke: null });
	live.current.count = count;
	live.current.playing = playing;

	const load = (path) => {
		live.current.path = path;
		live.current.circles = dft(resample(path, POINTS));
		live.current.t = live.current.playing ? 0 : 0.999; // all of it, when nothing moves
		setCustom(path !== PI);
		setNote('');
	};
	const share = async () => {
		toAddress(`#fourier=${drawingToText(live.current.path)}`);
		const url = window.location.href;
		try {
			// Phones have a share menu. Elsewhere, copying is quicker.
			if (navigator.share && window.matchMedia('(pointer: coarse)').matches) await navigator.share({ url });
			else {
				await navigator.clipboard.writeText(url);
				setNote('Link copied.');
			}
		} catch (error) {
			if (error.name !== 'AbortError') setNote('The link is in the address bar.');
		}
	};

	useEffect(() => {
		const el = canvas.current;
		const ctx = el.getContext('2d');
		const state = live.current;
		const open = () => {
			const shared = fromAddress();
			if (shared) {
				load(shared);
				el.closest('section').scrollIntoView();
			}
			return shared;
		};
		if (!open() && !state.circles) state.circles = dft(resample(PI, POINTS));
		let frame = 0, last = 0, visible = true;

		const paint = () => {
			const w = el.clientWidth, h = el.clientHeight, scale = Math.min(w, h) * 0.42;
			const css = getComputedStyle(el);
			const accent = css.getPropertyValue('--accent'), muted = css.getPropertyValue('--muted');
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
				load(stroke);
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

	return (
		<>
			<canvas ref={canvas} className="fourier" role="img" aria-label="Circles riding on circles, tracing a shape. Draw on it to use your own." />
			<div className="lab-controls">
				<label className="slider">
					<span>Circles: <b>{count}</b></span>
					<input type="range" min="1" max={MAX} value={count} onChange={(e) => setCount(Number(e.target.value))} />
				</label>
				<div className="buttons">
					<button type="button" className="button" onClick={() => setPlaying(!playing)}>{playing ? 'Pause' : 'Play'}</button>
					{custom ? <button type="button" className="button" onClick={share}>Share drawing</button> : null}
					{custom ? <button type="button" className="button" onClick={() => { load(PI); toAddress(''); live.current.refresh(); }}>Back to π</button> : null}
				</div>
				<p className="muted lab-note" role="status">{note}</p>
			</div>
		</>
	);
}
