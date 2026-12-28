import { useEffect, useState } from 'react';
import useArrowKeys from '../arrow-keys';
import { shortestPaths } from './math';
import { useNarrow } from '../narrow';

const ROUTERS = { A: [50, 170], B: [170, 65], C: [185, 270], D: [310, 165], E: [330, 40], F: [345, 300], G: [480, 85], H: [470, 235], I: [595, 160] };
// On a phone the network runs from top to bottom.
const TURNED = Object.fromEntries(Object.entries(ROUTERS).map(([name, [x, y]]) => [name, [y, x * 0.65]]));
// Each link joins two routers and has a cost, such as a delay in milliseconds.
const LINKS = [
	['A', 'B', 4], ['A', 'C', 3], ['B', 'D', 5], ['C', 'D', 2], ['B', 'E', 6], ['C', 'F', 7], ['D', 'E', 4], ['D', 'G', 8], ['D', 'H', 5],
	['E', 'G', 3], ['F', 'H', 2], ['G', 'H', 4], ['G', 'I', 3], ['H', 'I', 6],
];
const HOP = 550; // milliseconds for a packet to cross one link

export default function Routing() {
	const [ends, setEnds] = useState(['A', 'I']);
	const [down, setDown] = useState([]); // the links that are cut
	const [trip, setTrip] = useState(null); // how many links the packet has crossed, with a fraction
	const narrow = useNarrow();
	const places = narrow ? TURNED : ROUTERS;
	const arrowKeys = useArrowKeys();
	const [from, to] = ends;
	const working = LINKS.filter((_, i) => !down.includes(i));
	const { cost, path } = shortestPaths(Object.keys(ROUTERS), working, from);
	const route = path(to);
	const onRoute = (a, b) => route.some((r, i) => i && ((route[i - 1] === a && r === b) || (route[i - 1] === b && r === a)));
	const travelling = trip !== null;

	useEffect(() => {
		if (!travelling) return undefined;
		const still = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
		const start = performance.now();
		let frame = 0;
		const tick = (now) => {
			const at = Math.max(0, now - start) / HOP;
			if (at >= route.length - 1 + (still ? 1 : 0.4)) { setTrip(null); return; }
			setTrip(Math.min(route.length - 1, still ? Math.floor(at) : at)); // without gliding, for people who ask for less motion
			frame = requestAnimationFrame(tick);
		};
		frame = requestAnimationFrame(tick);
		return () => cancelAnimationFrame(frame);
	}, [travelling]); // eslint-disable-line

	const cut = (i) => { setTrip(null); setDown(down.includes(i) ? down.filter((x) => x !== i) : [...down, i]); };
	const choose = (which) => (e) => {
		const next = e.target.value;
		setTrip(null);
		// Picking the other end swaps the two.
		setEnds(which === 0 ? [next, next === to ? from : to] : [next === from ? to : from, next]);
	};

	let packet = null;
	if (travelling && route.length > 1) {
		const hop = Math.min(Math.floor(trip), route.length - 2);
		const [p, q] = [places[route[hop]], places[route[hop + 1]]];
		packet = [0, 1].map((d) => p[d] + (trip - hop) * (q[d] - p[d]));
	}
	const picker = (which, label) => (
		<label>{label} <select value={ends[which]} onChange={choose(which)}>{Object.keys(ROUTERS).map((r) => <option key={r}>{r}</option>)}</select></label>
	);

	return (
		<>
			<div className="network-box" data-keys="Arrow keys move, and Space cuts a link" {...arrowKeys}>
				<svg className="network" viewBox={narrow ? '0 0 340 420' : '0 0 645 340'} role="group" aria-label="Nine routers and the links between them">
					{LINKS.map(([a, b, price], i) => {
						const [[x1, y1], [x2, y2]] = [places[a], places[b]];
						const isDown = down.includes(i);
						const key = (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); cut(i); } };
						return (
							<g key={a + b} className={`link${isDown ? ' down' : onRoute(a, b) ? ' used' : ''}`} role="button" tabIndex={0} aria-pressed={isDown}
								aria-label={`Cut the link from ${a} to ${b}, cost ${price}`} onClick={() => cut(i)} onKeyDown={key}>
								<line className="reach" x1={x1} y1={y1} x2={x2} y2={y2} />
								<line className="wire" x1={x1} y1={y1} x2={x2} y2={y2} />
								<circle cx={(x1 + x2) / 2} cy={(y1 + y2) / 2} r="13" />
								<text x={(x1 + x2) / 2} y={(y1 + y2) / 2}>{isDown ? '×' : price}</text>
							</g>
						);
					})}
					{Object.entries(places).map(([name, [x, y]]) => (
						<g key={name} className={`router${ends.includes(name) ? ' end' : ''}`}>
							<circle cx={x} cy={y} r="19" />
							<text x={x} y={y}>{name}</text>
						</g>
					))}
					{packet ? <rect className="packet" x={packet[0] - 10} y={packet[1] - 7} width="20" height="14" rx="3" /> : null}
				</svg>
			</div>
			<div className="lab-controls">
				<p role="status">
					{route.length ? <><b>{route.join(' → ')}</b>, total cost {cost[to]}.</> : <><b>No route.</b> {to} can't be reached from {from}. Tap a cut link to repair it.</>}
				</p>
				<div className="buttons network-buttons">
					{picker(0, 'From')}{picker(1, 'To')}
					<button type="button" className="button filled" disabled={!route.length || travelling} onClick={() => setTrip(0)}>Send a packet</button>
					<button type="button" className="button" disabled={!down.length} onClick={() => { setTrip(null); setDown([]); }}>Repair all</button>
				</div>
			</div>
		</>
	);
}
