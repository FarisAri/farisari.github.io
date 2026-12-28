import { useLayoutEffect, useRef, useState } from 'react';
import { average, format, groups, total } from './cube';

const H = 220, L = 52, R = 12, T = 12, B = 26;
const RECENT = 100; // how many solves are drawn one by one
const GROUPS = 50; // how many groups all the solves are drawn as, if they are enough
const LEAST = 10; // how many solves a group needs

const month = (at) => new Date(at).toLocaleDateString('en-US', { month: 'long', year: 'numeric' });

export default function SolveChart({ solves }) {
	const [all, setAll] = useState(false);
	if (solves.length <= RECENT) return <><h2>Your times</h2><Chart points={each(solves, 0)} last={solves.length} /></>;
	const start = groups(solves.slice(0, RECENT), 1)[0], now = groups(solves.slice(-RECENT), 1)[0];
	return (
		<>
			<div className="rating-head">
				<h2>Your times</h2>
				<div className="segmented" role="group" aria-label="Solves shown">
					{[[false, `Last ${RECENT}`], [true, `All ${solves.length.toLocaleString('en-US')}`]].map(([value, label]) => <button key={label} type="button" aria-pressed={all === value} onClick={() => setAll(value)}>{label}</button>)}
				</div>
			</div>
			{all && solves.length >= 2 * RECENT && start.middle && now.middle ? <p>Half the times in your first {RECENT} solves are under <b>{format(start.middle)}</b>. In the latest {RECENT}, half are under <b>{format(now.middle)}</b>.</p> : null}
			<Chart key={all} grouped={all} points={all ? together(solves) : each(solves.slice(-RECENT), solves.length - RECENT)} last={solves.length} />
		</>
	);
}

// What the chart draws for each solve: a dot, a place on the line, and words. "before" is how many solves came earlier.
function each(solves, before) {
	return solves.map((solve, i) => {
		const time = total(solve), five = average(solves.slice(0, i + 1), 5);
		return {
			key: solve.at, first: before + i + 1, dot: time, line: five,
			title: format(time), rest: [`Solve ${before + i + 1}`, five !== null ? `Average of 5: ${format(five)}` : null].filter(Boolean),
		};
	});
}

// The same for a group of solves, with the middle half of its times instead of a dot.
function together(solves) {
	return groups(solves, GROUPS, LEAST).map(({ start, end, low, middle, high }) => ({
		key: start, first: start + 1, line: middle, low, high,
		title: middle === null ? 'Only DNFs' : `Middle time: ${format(middle)}`,
		rest: [middle !== null ? `Half: ${format(low)} to ${format(high)}` : null, `Solves ${start + 1} to ${end + 1}`, month(solves[end].at)].filter(Boolean),
	}));
}

const real = (ms) => ms !== null && ms !== undefined && Number.isFinite(ms);

// Points from left to right. DNFs leave a gap.
function Chart({ points, last, grouped = false }) {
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

	const drawn = points.flatMap(({ dot, low, high }) => [dot, low, high]).filter(real);
	if (!drawn.length) return <p ref={box} className="muted">No finished solves yet.</p>;

	const low = Math.min(...drawn), high = Math.max(...drawn);
	const size = Math.max(high - low, 400) / 3;
	const step = [100, 200, 500, 1000, 2000, 5000, 10000, 20000, 30000, 60000, 120000, 300000, 600000].find((s) => s >= size) || Math.ceil(size / 600000) * 600000;
	const bottom = Math.floor(low / step) * step, top = Math.max(bottom + step, Math.ceil(high / step) * step);
	const x = (i) => L + ((i + 0.5) / points.length) * (W - L - R);
	const y = (ms) => T + (1 - (ms - bottom) / (top - bottom)) * (H - T - B);
	const ticks = [];
	for (let v = bottom; v <= top; v += step) ticks.push(v);

	const spot = (i, ms) => `${x(i).toFixed(1)},${y(ms).toFixed(1)}`;
	let pen = 'M';
	const path = points.map(({ line }, i) => {
		if (!real(line)) { pen = 'M'; return ''; }
		const step = pen + spot(i, line);
		pen = 'L';
		return step;
	}).join('');
	// Between neighbors that both have times, the band is a four-sided piece.
	const band = grouped ? points.slice(1).map((p, i) => (real(p.low) && real(points[i].low)
		? `M${spot(i, points[i].low)}L${spot(i, points[i].high)}L${spot(i + 1, p.high)}L${spot(i + 1, p.low)}Z` : '')).join('') : '';

	const onPointer = (e) => {
		const b = e.currentTarget.getBoundingClientRect();
		const i = Math.floor((((e.clientX - b.left) / b.width) * W - L) / ((W - L - R) / points.length));
		setHover(Math.max(0, Math.min(points.length - 1, i)));
	};
	const onKeyDown = (e) => {
		if (e.ctrlKey || e.metaKey || e.altKey) return;
		const end = points.length - 1, now = i ?? end;
		const to = { ArrowLeft: now - 1, ArrowDown: now - 1, ArrowRight: now + 1, ArrowUp: now + 1, PageDown: now - 10, PageUp: now + 10, Home: 0, End: end }[e.key];
		if (to === undefined) return;
		e.preventDefault();
		setHover(Math.max(0, Math.min(end, to)));
	};
	const i = hover !== null && hover < points.length ? hover : null;

	const at = i ?? points.length - 1;
	const { title, rest } = points[at];
	const about = grouped ? [...rest.slice(-2), title, ...rest.slice(0, -2)].join(', ') : `${rest[0]}: ${[title, ...rest.slice(1)].join(', ')}`;

	return (
		<>
			<p className="key">{grouped ? <><span className="band">Middle half of the times</span><span className="line">Middle time</span></> : <><span className="dot">Each solve</span><span className="line">Average of 5</span></>}</p>
			<div ref={box} style={{ position: 'relative' }} data-keys="Arrow keys go through the solves">
				<svg className="solve-chart" viewBox={`0 0 ${W} ${H}`} width="100%" role="slider" tabIndex={0} style={{ display: 'block', touchAction: 'pan-y' }}
					aria-label={`${grouped ? `Times of all ${last} solves in groups, most` : `Times of the last ${points.length} solves,`} from ${format(low)} to ${format(high)} seconds`}
					aria-valuemin={points[0].first} aria-valuemax={last} aria-valuenow={points[at].first} aria-valuetext={about}
					onKeyDown={onKeyDown} onFocus={(e) => { if (e.currentTarget.matches(':focus-visible')) setHover((old) => old ?? points.length - 1); }} onBlur={() => setHover(null)}
					onPointerDown={onPointer} onPointerMove={onPointer} onPointerLeave={() => setHover(null)}>
					<g fontSize={12} fill="var(--muted)">
						{ticks.map((v) => (
							<g key={v}>
								<line x1={L} x2={W - R} y1={y(v)} y2={y(v)} stroke="var(--border)" />
								<text x={L - 8} y={y(v) + 4} textAnchor="end">{step < 1000 ? format(v) : format(v).replace(/\.00$/, '')}</text>
							</g>
						))}
						<text x={x(0)} y={H - 6} textAnchor="middle">{points[0].first}</text>
						<text x={x(points.length - 1)} y={H - 6} textAnchor="middle">{last}</text>
					</g>
					{i !== null ? <line x1={x(i)} x2={x(i)} y1={T} y2={H - B} stroke="var(--muted)" strokeDasharray="3 3" /> : null}
					{points.map(({ key, dot }, k) => (real(dot) ? <circle key={key} cx={x(k)} cy={y(dot)} r={k === i ? 5.5 : 4} fill="var(--draw)" stroke="var(--panel)" strokeWidth={points.length > 60 ? 1 : 2} /> : null))}
					{band ? <path d={band} className="solve-band" /> : null}
					<path d={path} fill="none" stroke="var(--accent)" strokeWidth={2} strokeLinejoin="round" strokeLinecap="round" />
				</svg>
				{i !== null ? (
					<div className="tip" style={{ position: 'absolute', top: 0, left: `${(x(i) / W) * 100}%`, transform: `translateX(${x(i) > W * 0.6 ? '-105%' : '5%'})`, pointerEvents: 'none' }}>
						<b>{title}</b>{grouped ? <br /> : ' '}{rest[0]}{rest.slice(1).map((line) => <span key={line}><br />{line}</span>)}
					</div>
				) : null}
			</div>
		</>
	);
}
