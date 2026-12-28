import { useLayoutEffect, useRef, useState } from 'react';
import { rlc } from './math';
import Share from './Share';

const SOURCE = 5; // volts
const TOP = 10; // the highest the capacitor can ever reach is twice the source
const H = 260, L = 44, R = 14, T = 14, B = 34;

const number = (x, digits = 3) => String(Number(x.toPrecision(digits)));
const hertz = (f) => (f >= 1000 ? `${number(f / 1000)} kHz` : `${number(f)} Hz`);

function Schematic() {
	const wire = { fill: 'none', stroke: 'currentColor', strokeWidth: 2, strokeLinejoin: 'round', strokeLinecap: 'round' };
	return (
		<svg className="schematic" viewBox="0 0 320 130" role="img" aria-label="A 5 volt source, a switch, a resistor, an inductor, and a capacitor in one loop">
			<g {...wire}>
				<path d="M40,52 V25 H62 M62,25 L84,14 M88,25 H112 l5,-8 l9,16 l9,-16 l9,16 l9,-16 l5,8 H190 a8,8 0 0 1 16,0 a8,8 0 0 1 16,0 a8,8 0 0 1 16,0 H282 V60 M282,70 V112 H40 V78" />
				<path d="M268,60 H296 M268,70 H296" strokeWidth="3" />
				<circle cx="40" cy="65" r="13" />
			</g>
			<g fontSize="14" fill="currentColor" textAnchor="middle">
				<text x="40" y="70" fontSize="13">5 V</text><text x="136" y="50">R</text><text x="214" y="45">L</text><text x="254" y="70">C</text>
			</g>
		</svg>
	);
}

// The round number just above x: 1, 2 or 5 followed by zeros.
function roundUp(x) {
	const unit = 10 ** Math.floor(Math.log10(x));
	return [1, 2, 5, 10].find((n) => n * unit >= x * 0.999) * unit;
}

function Plot({ circuit }) {
	const [hover, setHover] = useState(null); // 0 to 1 across the plot
	// Drawn at its real width so the labels stay readable on phones.
	const box = useRef(null);
	const [W, setW] = useState(760);
	useLayoutEffect(() => {
		const measure = () => { if (box.current.clientWidth) setW(box.current.clientWidth); };
		const observer = new ResizeObserver(measure);
		measure();
		observer.observe(box.current);
		return () => observer.disconnect();
	}, []);

	// Long enough to see it settle, but never more than about ten swings.
	const swing = (2 * Math.PI) / circuit.natural;
	const end = roundUp(Math.min(10 * swing, Math.max(1.5 * swing, 5 * circuit.slowest)));
	const x = (t) => L + (t / end) * (W - L - R);
	const y = (v) => T + (1 - v / TOP) * (H - T - B);
	const N = 500;
	const path = Array.from({ length: N + 1 }, (_, i) => `${i ? 'L' : 'M'}${x((i / N) * end).toFixed(1)},${y(SOURCE * circuit.at((i / N) * end)).toFixed(1)}`).join('');
	const label = (t) => number(t * 1000, 3);
	const t = hover === null ? null : hover * end;
	const v = t === null ? null : SOURCE * circuit.at(t);
	const onPointer = (e) => {
		const b = e.currentTarget.getBoundingClientRect();
		setHover(Math.max(0, Math.min(1, (((e.clientX - b.left) / b.width) * W - L) / (W - L - R))));
	};

	// The arrow keys read the curve too, a hundredth of the graph at a time.
	const onKeyDown = (e) => {
		if (e.ctrlKey || e.metaKey || e.altKey) return;
		const now = Math.round((hover ?? 0) * 100);
		const to = { ArrowLeft: now - 1, ArrowDown: now - 1, ArrowRight: now + 1, ArrowUp: now + 1, PageDown: now - 10, PageUp: now + 10, Home: 0, End: 100 }[e.key];
		if (to === undefined) return;
		e.preventDefault();
		setHover(Math.max(0, Math.min(100, to)) / 100);
	};

	return (
		<div ref={box} style={{ position: 'relative' }} data-keys={hover ? undefined : 'Arrow keys read the graph'}>
			<svg className="circuit-graph" viewBox={`0 0 ${W} ${H}`} width="100%" role="slider" tabIndex={0} aria-label="Voltage across the capacitor after the switch closes"
				aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round((hover ?? 0) * 100)} aria-valuetext={`${(SOURCE * circuit.at((hover ?? 0) * end)).toFixed(2)} volts at ${label((hover ?? 0) * end)} milliseconds`}
				onKeyDown={onKeyDown} onFocus={(e) => { if (e.currentTarget.matches(':focus-visible')) setHover((old) => old ?? 0); }} onBlur={() => setHover(null)} style={{ display: 'block', touchAction: 'pan-y' }}
				onPointerDown={onPointer} onPointerMove={onPointer} onPointerLeave={() => setHover(null)}>
				<g fontSize={12} fill="var(--muted)">
					{[0, 2.5, 5, 7.5, 10].map((volts) => (
						<g key={volts}>
							<line x1={L} x2={W - R} y1={y(volts)} y2={y(volts)} stroke="var(--border)" />
							<text x={L - 8} y={y(volts) + 4} textAnchor="end">{volts} V</text>
						</g>
					))}
					{[0, 0.25, 0.5, 0.75, 1].map((part) => <text key={part} x={x(part * end)} y={H - 12} textAnchor={part === 1 ? 'end' : 'middle'}>{label(part * end)}{part === 1 ? ' ms' : ''}</text>)}
					<text x={W - R} y={y(SOURCE) + 16} textAnchor="end">Source</text>
				</g>
				<line x1={L} x2={W - R} y1={y(SOURCE)} y2={y(SOURCE)} stroke="var(--muted)" strokeDasharray="6 5" />
				<path d={path} fill="none" stroke="var(--accent)" strokeWidth={2.5} strokeLinejoin="round" />
				{t !== null ? (
					<g>
						<line x1={x(t)} x2={x(t)} y1={T} y2={H - B} stroke="var(--muted)" strokeDasharray="3 3" />
						<circle cx={x(t)} cy={y(v)} r={5} fill="var(--accent)" stroke="var(--panel)" strokeWidth={2} />
					</g>
				) : null}
			</svg>
			{t !== null ? (
				<div className="tip" style={{ position: 'absolute', top: 0, left: `${(x(t) / W) * 100}%`, transform: `translateX(${hover > 0.6 ? '-105%' : '5%'})` }}>
					<b>{v.toFixed(2)} V</b> at {label(t)} ms
				</div>
			) : null}
		</div>
	);
}

const PARTS = [
	['R', 'Ω', 1, 200, 0.1],
	['L', 'mH', 1, 50, 0.5],
	['C', 'µF', 5, 100, 0.5],
];

export const LIMITS = PARTS.map(([, , min, max]) => [min, max]);

export default function Circuit() {
	const [parts, setParts] = useState({ R: 10, L: 10, C: 10 });
	const circuit = rlc(parts.R, parts.L / 1000, parts.C / 1e6);
	const { kind, natural, damping, critical } = circuit;
	const summary = {
		under: <><b>Underdamped.</b> It overshoots to {(SOURCE * circuit.peak).toFixed(2)} V, then rings at {hertz(natural * Math.sqrt(Math.max(0, 1 - damping ** 2)) / (2 * Math.PI))} until it settles.</>,
		critical: <><b>Critically damped.</b> This is the fastest it can settle without overshooting.</>,
		over: <><b>Overdamped.</b> The resistor holds it back, so it creeps up to 5 V.</>,
	}[kind];

	return (
		<>
			<div className="circuit">
				<Schematic />
				<div className="circuit-sliders">
					{PARTS.map(([name, unit, min, max, step]) => (
						<label className="slider" key={name}>
							<span>{name}: <b>{number(parts[name])} {unit}</b></span>
							<input type="range" min={min} max={max} step={step} value={parts[name]} aria-valuetext={`${number(parts[name])} ${unit}`}
								onChange={(e) => setParts({ ...parts, [name]: Number(e.target.value) })} />
						</label>
					))}
				</div>
			</div>
			<Plot circuit={circuit} />
			<div className="lab-controls">
				<p className="circuit-summary">{summary} <span className="muted">Damping ratio {number(damping, 2)}.</span></p>
				<button type="button" className="button" disabled={kind === 'critical'} onClick={() => setParts({ ...parts, R: Math.round(critical * 10) / 10 })}>Damp it just right</button>
			</div>
			<Share name="circuit" numbers={[parts.R, parts.L, parts.C]} limits={LIMITS} onOpen={([R, L, C]) => setParts({ R, L, C })}>Share this circuit</Share>
		</>
	);
}
