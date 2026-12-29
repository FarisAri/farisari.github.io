import { useEffect, useRef, useState } from 'react';
import { eigen, inverse } from './math';
import Share from './Share';
import { useNarrow } from '../narrow';

const W = 640, H = 400, UNIT = 45, MOST = 4;
export const LIMITS = Array.from({ length: 4 }, () => [-MOST, MOST]);
const LINES = Array.from({ length: 41 }, (_, i) => i - 20);
const START = [2, 1, 1, 2];
const SAME = [1, 0, 0, 1]; // leaves everything where it is
const PRESETS = [
	['Stretch', START],
	['Rotate', [0.8, -0.6, 0.6, 0.8]],
	['Shear', [1, 1, 0, 1]],
	['Reflect', [0, 1, 1, 0]],
	['Flatten', [1, 2, 0.5, 1]],
];

const clean = (x) => Math.max(-MOST, Math.min(MOST, Math.round(x * 10) / 10)) || 0;
const show = (x) => String(Math.round(x * 100) / 100 || 0).replace('-', '−');

// The matrix [a b; c d] sends (1, 0) to (a, c) and (0, 1) to (b, d).
const screen = ([a, b, c, d], x, y) => [W / 2 + UNIT * (a * x + b * y), H / 2 - UNIT * (c * x + d * y)];

function Line({ m, from, to, ...rest }) {
	const [x1, y1] = screen(m, ...from);
	const [x2, y2] = screen(m, ...to);
	return <line x1={x1} y1={y1} x2={x2} y2={y2} {...rest} />;
}

const Grid = ({ m, className }) => (
	<g className={className}>
		{LINES.map((k) => <Line key={`x${k}`} m={m} from={[k, -20]} to={[k, 20]} />)}
		{LINES.map((k) => <Line key={`y${k}`} m={m} from={[-20, k]} to={[20, k]} />)}
	</g>
);

function Arrow({ m, tip, name, onDrag }) {
	const group = useRef(null);
	// Keeps the page from scrolling while a finger drags an arrow. React can't do this, because its touch listeners are passive.
	useEffect(() => {
		const stay = (e) => e.preventDefault();
		const element = group.current;
		element.addEventListener('touchstart', stay, { passive: false });
		return () => element.removeEventListener('touchstart', stay);
	}, []);

	const [x, y] = screen(m, ...tip);
	const angle = Math.atan2(y - H / 2, x - W / 2);
	const corner = (turn) => `${x - 16 * Math.cos(angle + turn)},${y - 16 * Math.sin(angle + turn)}`;
	const move = (e) => {
		if (!e.currentTarget.hasPointerCapture(e.pointerId)) return;
		const box = e.currentTarget.ownerSVGElement.getBoundingClientRect();
		const scale = H / box.height / UNIT;
		onDrag((e.clientX - box.left - box.width / 2) * scale, (box.top + box.height / 2 - e.clientY) * scale);
	};
	return (
		<g ref={group} className={`arrow ${name}`} onPointerDown={(e) => e.currentTarget.setPointerCapture(e.pointerId)} onPointerMove={move}>
			<line x1={W / 2} y1={H / 2} x2={x} y2={y} />
			{Math.hypot(x - W / 2, y - H / 2) > 8 ? <polygon points={`${x},${y} ${corner(0.45)} ${corner(-0.45)}`} /> : <circle cx={x} cy={y} r="6" />}
			<circle className="grab" cx={x} cy={y} r="30" />
		</g>
	);
}

// Keeps what is being typed, such as a lone minus sign, until it is a number.
function Entry({ value, onChange, ...rest }) {
	const [draft, setDraft] = useState(null);
	const type = (e) => {
		setDraft(e.target.value);
		if (e.target.value !== '' && Number.isFinite(Number(e.target.value))) onChange(clean(Number(e.target.value)));
	};
	return <input type="number" step="0.1" min={-MOST} max={MOST} value={draft ?? clean(value)} onChange={type} onBlur={() => setDraft(null)} {...rest} />;
}

function area(det) {
	if (Math.abs(det) < 1e-9) return 'Everything lands on one line or point, so this can’t be undone.';
	const size = Math.abs(Math.abs(det) - 1) < 1e-9 ? 'Areas stay the same' : `Areas become ${show(Math.abs(det))} times as big`;
	return `${size}${det < 0 ? ', and the plane is flipped over' : ''}.`;
}

function directions({ kind, values }) {
	const gone = values.some((x) => Math.abs(x) < 1e-9);
	if (kind === 'complex') return `${show(values[0])} ± ${show(values[1])}i. Every direction turns.`;
	if (kind === 'all') return `${show(values[0])}, twice. Every direction ${gone ? 'shrinks to a point' : 'stays on its own line'}.`;
	if (kind === 'one') return `${show(values[0])}, twice. ${gone ? 'The dashed line shrinks to a point.' : 'Only the dashed line stays on itself.'}`;
	return `${show(values[0])} and ${show(values[1])}. ${gone ? 'One dashed line stays on itself, the other shrinks to a point.' : 'Each dashed line stays on itself.'}`;
}

export default function Matrix() {
	const [m, setM] = useState(START);
	const wide = useNarrow() ? H : W; // a phone shows the square in the middle
	const [back, setBack] = useState(0); // how far the picture has been put back with the inverse, from 0 to 1
	const frame = useRef(0);
	useEffect(() => () => cancelAnimationFrame(frame.current), []);

	const set = (next) => { cancelAnimationFrame(frame.current); setBack(0); setM(next); };
	const change = (changes) => set(m.map((x, i) => (i in changes ? clean(changes[i]) : clean(x))));
	// Calls "draw" with numbers from 0 to 1, or only with 1 for people who ask for less motion.
	const animate = (draw) => {
		cancelAnimationFrame(frame.current);
		if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) { draw(1); return; }
		const start = performance.now();
		const tick = (now) => {
			const t = Math.max(0, Math.min(1, (now - start) / 600));
			const ease = t * t * (3 - 2 * t);
			draw(ease);
			if (t < 1) frame.current = requestAnimationFrame(tick);
		};
		frame.current = requestAnimationFrame(tick);
	};
	const between = (from, to, t) => (t === 1 ? to : from.map((x, i) => x + t * (to[i] - x)));
	const glide = (to) => { const from = between(m, SAME, back); setBack(0); animate((t) => setM(between(from, to, t))); };
	const turnBack = () => { const from = back, to = back > 0 ? 0 : 1; animate((t) => setBack(from + t * (to - from))); };

	const [a, b, c, d] = m;
	const det = a * d - b * c;
	const e = eigen(m);
	const undo = inverse(m);
	const drawn = between(m, SAME, back);
	const entry = (i, label) => <Entry value={m[i]} onChange={(x) => change({ [i]: x })} aria-label={label} />;

	return (
		<>
			<div className="filters" role="group" aria-label="Examples">
				{PRESETS.map(([name, to]) => <button key={name} type="button" aria-pressed={to.every((x, i) => x === m[i])} onClick={() => glide(to)}>{name}</button>)}
			</div>
			<svg className="matrix-plane" viewBox={`${(W - wide) / 2} 0 ${wide} ${H}`} role="img" aria-label="A grid, and where the matrix sends it">
				<Grid m={[1, 0, 0, 1]} className="grid-before" />
				<Grid m={drawn} className="grid-after" />
				<polygon className={drawn[0] * drawn[3] < drawn[1] * drawn[2] ? 'square flipped' : 'square'} points={[[0, 0], [1, 0], [1, 1], [0, 1]].map(([x, y]) => screen(drawn, x, y).join()).join(' ')} />
				{e.vectors.map(([x, y], i) => <Line key={i} className="eigen" m={[1, 0, 0, 1]} from={[-20 * x, -20 * y]} to={[20 * x, 20 * y]} />)}
				<Arrow m={drawn} tip={[1, 0]} name="first" onDrag={(x, y) => change({ 0: x, 2: y })} />
				<Arrow m={drawn} tip={[0, 1]} name="second" onDrag={(x, y) => change({ 1: x, 3: y })} />
			</svg>
			<div className="matrix-facts">
				<div className="matrix" role="group" aria-label="Matrix">
					{entry(0, 'Row 1, column 1')}{entry(1, 'Row 1, column 2')}{entry(2, 'Row 2, column 1')}{entry(3, 'Row 2, column 2')}
				</div>
				<dl>
					<div><dt>Determinant</dt><dd>{show(det)}. {area(det)}</dd></div>
					<div><dt>Eigenvalues</dt><dd>{directions(e)}</dd></div>
					<div className="inverse">
						<dt>Inverse</dt>
						{undo ? (
							<dd>
								<span className="matrix" role="img" aria-label={`Row 1: ${show(undo[0])}, ${show(undo[1])}. Row 2: ${show(undo[2])}, ${show(undo[3])}.`}>{undo.map((x, i) => <span key={i}>{show(x)}</span>)}</span>
								<button type="button" className="button small" onClick={turnBack}>{back > 0 ? 'Do it again' : 'Undo it'}</button>
								<span className="visually-hidden" role="status">{back === 1 ? 'Everything is back where it started.' : ''}</span>
							</dd>
						) : <dd>None. Different points land in the same place, so nothing can tell where they came from.</dd>}
					</div>
				</dl>
			</div>
			<Share what="this matrix" name="matrix" numbers={m} limits={LIMITS} onOpen={set} />
		</>
	);
}
