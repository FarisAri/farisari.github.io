import { useLayoutEffect, useRef, useState } from 'react';
import { average, format, total } from './cube';

const H = 220, L = 52, R = 12, T = 12, B = 26;

// Every solve as a dot, and the average of the last five as a line. DNFs leave a gap.
// "first" is the number of the first solve shown.
export default function SolveChart({ solves, first }) {
	const [hover, setHover] = useState(null);
	// Drawn at its real width so the labels stay readable on phones.
	const box = useRef(null);
	const [W, setW] = useState(860);
	useLayoutEffect(() => {
		const measure = () => { if (box.current.clientWidth) setW(box.current.clientWidth); };
		const observer = new ResizeObserver(measure);
		measure();
		observer.observe(box.current);
		return () => observer.disconnect();
	}, []);

	const times = solves.map(total);
	const averages = solves.map((_, i) => average(solves.slice(0, i + 1), 5));
	const finished = times.filter(Number.isFinite);
	if (!finished.length) return <p ref={box} className="muted">No finished solves yet.</p>;

	const low = Math.min(...finished), high = Math.max(...finished);
	const size = Math.max(high - low, 400) / 3;
	const step = [100, 200, 500, 1000, 2000, 5000, 10000, 20000, 30000, 60000, 120000, 300000, 600000].find((s) => s >= size) || Math.ceil(size / 600000) * 600000;
	const bottom = Math.floor(low / step) * step, top = Math.max(bottom + step, Math.ceil(high / step) * step);
	const x = (i) => L + ((i + 0.5) / solves.length) * (W - L - R);
	const y = (ms) => T + (1 - (ms - bottom) / (top - bottom)) * (H - T - B);
	const ticks = [];
	for (let v = bottom; v <= top; v += step) ticks.push(v);

	let pen = 'M';
	const path = averages.map((a, i) => {
		if (!Number.isFinite(a) || a === null) { pen = 'M'; return ''; }
		const point = `${pen}${x(i).toFixed(1)},${y(a).toFixed(1)}`;
		pen = 'L';
		return point;
	}).join('');

	const onPointer = (e) => {
		const b = e.currentTarget.getBoundingClientRect();
		const i = Math.floor((((e.clientX - b.left) / b.width) * W - L) / ((W - L - R) / solves.length));
		setHover(Math.max(0, Math.min(solves.length - 1, i)));
	};
	const onKeyDown = (e) => {
		if (e.ctrlKey || e.metaKey || e.altKey) return;
		const end = solves.length - 1, now = i ?? end;
		const to = { ArrowLeft: now - 1, ArrowDown: now - 1, ArrowRight: now + 1, ArrowUp: now + 1, PageDown: now - 10, PageUp: now + 10, Home: 0, End: end }[e.key];
		if (to === undefined) return;
		e.preventDefault();
		setHover(Math.max(0, Math.min(end, to)));
	};
	const i = hover !== null && hover < solves.length ? hover : null;

	const at = i ?? solves.length - 1;
	const about = `Solve ${first + at}: ${format(times[at])}${averages[at] !== null ? `, average of 5: ${format(averages[at])}` : ''}`;

	return (
		<>
			<p className="key"><span className="dot">Each solve</span><span className="line">Average of 5</span></p>
			<div ref={box} style={{ position: 'relative' }} data-keys="Arrow keys go through the solves">
				<svg className="solve-chart" viewBox={`0 0 ${W} ${H}`} width="100%" role="slider" tabIndex={0} style={{ display: 'block', touchAction: 'pan-y' }}
					aria-label={`Times of the last ${solves.length} solves, from ${format(low)} to ${format(high)} seconds`}
					aria-valuemin={first} aria-valuemax={first + solves.length - 1} aria-valuenow={first + at} aria-valuetext={about}
					onKeyDown={onKeyDown} onFocus={(e) => { if (e.currentTarget.matches(':focus-visible')) setHover((old) => old ?? solves.length - 1); }} onBlur={() => setHover(null)}
					onPointerDown={onPointer} onPointerMove={onPointer} onPointerLeave={() => setHover(null)}>
					<g fontSize={12} fill="var(--muted)">
						{ticks.map((v) => (
							<g key={v}>
								<line x1={L} x2={W - R} y1={y(v)} y2={y(v)} stroke="var(--border)" />
								<text x={L - 8} y={y(v) + 4} textAnchor="end">{step < 1000 ? format(v) : format(v).replace(/\.00$/, '')}</text>
							</g>
						))}
						<text x={x(0)} y={H - 6} textAnchor="middle">{first}</text>
						<text x={x(solves.length - 1)} y={H - 6} textAnchor="middle">{first + solves.length - 1}</text>
					</g>
					{i !== null ? <line x1={x(i)} x2={x(i)} y1={T} y2={H - B} stroke="var(--muted)" strokeDasharray="3 3" /> : null}
					{times.map((t, k) => (Number.isFinite(t) ? <circle key={solves[k].at} cx={x(k)} cy={y(t)} r={k === i ? 5.5 : 4} fill="var(--draw)" stroke="var(--panel)" strokeWidth={solves.length > 60 ? 1 : 2} /> : null))}
					<path d={path} fill="none" stroke="var(--accent)" strokeWidth={2} strokeLinejoin="round" strokeLinecap="round" />
				</svg>
				{i !== null ? (
					<div className="tip" style={{ position: 'absolute', top: 0, left: `${(x(i) / W) * 100}%`, transform: `translateX(${x(i) > W * 0.6 ? '-105%' : '5%'})`, pointerEvents: 'none' }}>
						<b>{format(times[i])}</b> Solve {first + i}{averages[i] !== null ? <><br />Average of 5: {format(averages[i])}</> : null}
					</div>
				) : null}
			</div>
		</>
	);
}
