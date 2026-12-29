import { useEffect, useRef, useState } from 'react';
import { LONGEST, formula, ownField } from './formula';
import { FIELDS, numbersToText, textToNumbers } from './math';
import Share from './Share';

const CROWD = 900; // square pixels for each particle
const TAIL = 8, SHADES = 4; // how many places on its path each particle remembers, and in how many shades they fade
const GAP = 0.055; // seconds between those places
const ACROSS = 7, DOWN = 4.6; // the part of the plane that always fits
const EDGE = [3, 2]; // how far the sliders can move the wheel
const LIMITS = [[0, FIELDS.length], ...EDGE.map((edge) => [-edge, edge])]; // for a link: the field, and where the wheel is
const OWN = FIELDS.length; // the number of the field that the visitor writes

// A link has the visitor's two formulas after the numbers: "6,1.2,0.8,-y%2F2,x".
const fieldToText = ([number, x, y, typed]) => [numbersToText([number, x, y]), ...(number === OWN ? typed.map(encodeURIComponent) : [])].join();
export function textToField(text) {
	const parts = text.split(',');
	const numbers = textToNumbers(parts.slice(0, 3).join(), LIMITS);
	if (!numbers || parts.length !== (numbers[0] === OWN ? 5 : 3)) return null;
	try {
		const typed = parts.slice(3).map(decodeURIComponent);
		if (typed.length) ownField(typed);
		return [...numbers, typed];
	} catch { return null; }
}
const show = (x) => (Math.abs(x) < 0.005 ? '0' : String(Number(x.toFixed(2))).replace('-', '−'));

export default function Field() {
	const canvas = useRef(null);
	const [chosen, setChosen] = useState(0);
	const [wheel, setWheel] = useState([1.2, 0.8]);
	const [playing, setPlaying] = useState(false);
	const live = useRef({ turned: 0, particles: [] });
	const [typed, setTyped] = useState(null); // the visitor's two formulas
	const [own, setOwn] = useState(null); // the last ones that could be read: { typed, at, div, curl }
	const [wrong, setWrong] = useState(null); // what is wrong with the ones typed now: { which, why }
	const field = FIELDS[chosen] || own;
	const write = (texts) => {
		setTyped(texts);
		for (const which of [0, 1]) {
			try { formula(texts[which]); } catch (error) { setWrong({ which, why: error.message }); return; }
		}
		setWrong(null);
		setOwn({ typed: texts, ...ownField(texts) });
	};
	// Starts with the formulas of the field that is showing.
	const choose = (i) => {
		if (i === OWN && !own) write(FIELDS[chosen].typed);
		setChosen(i);
	};
	Object.assign(live.current, { field, wheel, playing });

	useEffect(() => {
		const el = canvas.current;
		const ctx = el.getContext('2d');
		const state = live.current;
		let frame = 0, last = 0, visible = true, down = false, w = 0, h = 0;

		const scale = () => Math.min(w / ACROSS, h / DOWN);
		const put = ([x, y]) => [w / 2 + x * scale(), h / 2 - y * scale()];
		const born = () => ({ path: [[(Math.random() - 0.5) * (w / scale()), (Math.random() - 0.5) * (h / scale())]], left: 1 + 3 * Math.random() });
		const inside = ([x, y]) => Math.abs(x) * scale() < w / 2 + 20 && Math.abs(y) * scale() < h / 2 + 20;
		// One small step along the field, looking ahead to its middle.
		const along = ([x, y], dt) => {
			const [u, v] = state.field.at(x, y);
			const [um, vm] = state.field.at(x + (u * dt) / 2, y + (v * dt) / 2);
			return [x + um * dt, y + vm * dt];
		};
		const colors = () => { const css = getComputedStyle(el); return ['--accent', '--border', '--loss', '--panel', '--muted'].map((name) => css.getPropertyValue(name)); };

		const drawTails = () => {
			ctx.lineWidth = 1.8;
			for (let shade = 0; shade < SHADES; shade++) {
				ctx.globalAlpha = 0.85 * ((shade + 1) / SHADES) ** 1.5;
				ctx.beginPath();
				for (const { path } of state.particles) {
					// Counted from the head, so a short path is as dark there as a long one.
					const from = Math.max(0, path.length - 1 - (SHADES - shade) * (TAIL / SHADES));
					const to = path.length - 1 - (SHADES - shade - 1) * (TAIL / SHADES);
					for (let i = from; i <= to; i++) (i === from ? ctx.moveTo : ctx.lineTo).call(ctx, ...put(path[i]));
				}
				ctx.stroke();
			}
		};
		// Without motion: paths from evenly spread points, with a dot at the end to show which way they go.
		const drawPaths = () => {
			ctx.globalAlpha = 0.6;
			ctx.lineWidth = 1.4;
			const gap = 0.75;
			for (let x = -Math.floor(w / scale() / 2 / gap) * gap; x < w / scale() / 2; x += gap) {
				for (let y = -Math.floor(h / scale() / 2 / gap) * gap; y < h / scale() / 2; y += gap) {
					let p = [x, y];
					ctx.beginPath();
					ctx.moveTo(...put(p));
					for (let k = 0; k < 25; k++) { p = along(p, 0.02); ctx.lineTo(...put(p)); }
					ctx.stroke();
					ctx.beginPath();
					ctx.arc(...put(p), 2.2, 0, 2 * Math.PI);
					ctx.fill();
				}
			}
		};
		const paint = () => {
			const [accent, border, loss, panel, muted] = colors();
			ctx.clearRect(0, 0, w, h);
			ctx.strokeStyle = border;
			ctx.lineWidth = 1;
			ctx.beginPath();
			ctx.moveTo(0, h / 2); ctx.lineTo(w, h / 2); ctx.moveTo(w / 2, 0); ctx.lineTo(w / 2, h);
			ctx.stroke();
			ctx.strokeStyle = ctx.fillStyle = accent;
			ctx.lineCap = 'round';
			if (state.still) drawPaths(); else drawTails();
			ctx.globalAlpha = 1;
			// A paddle wheel, which turns at half the curl.
			const [x, y] = put(state.wheel), r = 20;
			ctx.fillStyle = panel;
			ctx.strokeStyle = loss;
			ctx.lineWidth = 2.5;
			ctx.beginPath(); ctx.arc(x, y, r, 0, 2 * Math.PI); ctx.fill(); ctx.stroke();
			ctx.beginPath();
			for (let k = 0; k < 4; k++) {
				const a = -state.turned + (k * Math.PI) / 2;
				ctx.moveTo(x, y); ctx.lineTo(x + r * Math.cos(a), y + r * Math.sin(a));
			}
			ctx.stroke();
			ctx.fillStyle = muted;
			ctx.beginPath(); ctx.arc(x + r * 0.7 * Math.cos(state.turned), y - r * 0.7 * Math.sin(state.turned), 4, 0, 2 * Math.PI); ctx.fill();
		};
		const tick = (now) => {
			frame = 0;
			const dt = Math.min(0.05, (now - last) / 1000);
			last = now;
			state.particles.forEach((p, i) => {
				const next = along(p.path.at(-1), dt * 0.7);
				p.since = (p.since || 0) + dt;
				if (p.path.length === 1 || p.since > GAP) {
					p.path.push(next);
					p.since = 0;
				} else p.path[p.path.length - 1] = next;
				if (p.path.length > TAIL + 1) p.path.shift();
				p.left -= dt;
				if (p.left < 0 || !inside(next)) state.particles[i] = born();
			});
			const curl = state.field.curl(...state.wheel);
			if (Number.isFinite(curl)) state.turned = (state.turned + (curl / 2) * dt) % (2 * Math.PI);
			paint();
			run();
		};
		const run = () => {
			if (!frame && state.playing && visible && w) {
				last = performance.now();
				frame = requestAnimationFrame(tick);
			}
		};
		// "fresh" is for a new field, where the old paths don't belong.
		state.refresh = (fresh) => {
			if (!w) return;
			if (fresh) state.particles = Array.from({ length: Math.min(260, Math.round((w * h) / CROWD)) }, born);
			// Paused before anything has moved, there are no tails to show.
			state.still = !state.playing && state.particles[0].path.length === 1;
			paint();
			run();
		};

		const resize = new ResizeObserver(() => {
			w = el.clientWidth; h = el.clientHeight;
			const ratio = Math.min(2, window.devicePixelRatio || 1);
			el.width = w * ratio;
			el.height = h * ratio;
			ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
			state.refresh(true);
		});
		resize.observe(el);
		const watch = new IntersectionObserver(([entry]) => { visible = entry.isIntersecting; run(); });
		watch.observe(el);
		const theme = new MutationObserver(() => state.refresh(true));
		theme.observe(document.documentElement, { attributeFilter: ['data-theme'] });

		const move = (e) => {
			if (!down) return;
			const b = el.getBoundingClientRect();
			const at = [(e.clientX - b.left - w / 2) / scale(), (h / 2 - e.clientY + b.top) / scale()];
			setWheel(at.map((x, d) => Math.round(Math.max(-EDGE[d], Math.min(EDGE[d], x)) * 10) / 10));
		};
		const press = (e) => { if (!e.button) { down = true; el.setPointerCapture(e.pointerId); move(e); } };
		const lift = () => { down = false; };
		el.addEventListener('pointerdown', press);
		el.addEventListener('pointermove', move);
		el.addEventListener('pointerup', lift);
		el.addEventListener('pointercancel', lift);

		setPlaying(!window.matchMedia('(prefers-reduced-motion: reduce)').matches);
		return () => {
			cancelAnimationFrame(frame);
			state.playing = false;
			resize.disconnect();
			watch.disconnect();
			theme.disconnect();
			el.removeEventListener('pointerdown', press);
			el.removeEventListener('pointermove', move);
			el.removeEventListener('pointerup', lift);
			el.removeEventListener('pointercancel', lift);
		};
	}, []);

	useEffect(() => { live.current.refresh(true); }, [chosen, own]);
	useEffect(() => { live.current.refresh(false); }, [playing, wheel]);

	const div = field.div(...wheel), curl = field.curl(...wheel);
	const flat = (x) => Math.abs(x) < 0.005;
	return (
		<>
			<div className="filters" role="group" aria-label="Fields">
				{FIELDS.map(({ name }, i) => <button key={name} type="button" aria-pressed={i === chosen} onClick={() => choose(i)}>{name}</button>)}
				<button type="button" aria-pressed={chosen === OWN} onClick={() => choose(OWN)}>Your own</button>
			</div>
			{chosen === OWN ? (
				<div className="own-field">
					{['Across', 'Up'].map((name, which) => (
						<label key={name}>
							<span>{name}</span>
							<input type="text" value={typed[which]} maxLength={LONGEST} autoComplete="off" autoCapitalize="none" autoCorrect="off" spellCheck="false" translate="no"
								aria-invalid={wrong?.which === which} aria-describedby="own-field-help" onChange={(e) => write(typed.map((old, i) => (i === which ? e.target.value : old)))} />
						</label>
					))}
					<p id="own-field-help" className="small-text" role="status">{wrong ? <><b>{['Across', 'Up'][wrong.which]}:</b> {wrong.why}</> : <span className="muted">How fast a particle moves across and up, from where it is. Such as x^2 - y, or sin(xy).</span>}</p>
				</div>
			) : null}
			<canvas ref={canvas} className="fourier field" role="img" aria-label={`Particles following ${chosen === OWN ? 'your own field' : `the field ${field.name}`}, with a small paddle wheel in it`} />
			<div className="lab-controls">
				<div className="circuit-sliders">
					{['x', 'y'].map((name, d) => (
						<label className="slider" key={name}>
							<span>Wheel {name}: <b>{show(wheel[d])}</b></span>
							<input type="range" min={-EDGE[d]} max={EDGE[d]} step="0.1" value={wheel[d]} onChange={(e) => setWheel(wheel.map((old, k) => (k === d ? Number(e.target.value) : old)))} />
						</label>
					))}
				</div>
				<button type="button" className="button" onClick={() => setPlaying(!playing)}>{playing ? 'Pause' : 'Play'}</button>
			</div>
			<div className="matrix-facts">
				<dl>
					<div><dt>Field</dt><dd>{chosen === OWN ? <span translate="no">F(x, y) = ({own.typed.join(', ').replaceAll('-', '−')})</span> : field.text}</dd></div>
					<div><dt>Divergence at the wheel</dt><dd>{!Number.isFinite(div) ? 'Not defined here.' : <>{show(div)}. {flat(div) ? 'As much flows in as out.' : div > 0 ? 'More flows out than in.' : 'More flows in than out.'}</>}</dd></div>
					<div><dt>Curl at the wheel</dt><dd>{!Number.isFinite(curl) ? 'Not defined here.' : <>{show(curl)}. {flat(curl) ? 'The wheel doesn’t turn.' : `The wheel turns ${curl > 0 ? 'counterclockwise' : 'clockwise'}.`}</>}</dd></div>
				</dl>
			</div>
			<Share what="this field" name="field" numbers={[chosen, ...wheel, own?.typed]} write={fieldToText} read={textToField} onOpen={([number, x, y, texts]) => {
				if (number === OWN) write(texts);
				setChosen(Math.round(number));
				setWheel([x, y].map((x) => Math.round(x * 10) / 10));
			}} />
		</>
	);
}
