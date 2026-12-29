import { useEffect, useRef, useState } from 'react';
import useArrowKeys from '../arrow-keys';
import { shortestPaths, textToNumbers } from './math';
import Share from './Share';
import { useNarrow } from '../narrow';

const ROUTERS = { A: [50, 170], B: [170, 65], C: [185, 270], D: [310, 165], E: [330, 40], F: [345, 300], G: [480, 85], H: [470, 235], I: [595, 160] };
// On a phone the network runs from top to bottom.
const TURNED = Object.fromEntries(Object.entries(ROUTERS).map(([name, [x, y]]) => [name, [y, x * 0.65]]));
// Each link joins two routers and has a cost, such as a delay in milliseconds.
const LINKS = [
	['A', 'B', 4], ['A', 'C', 3], ['B', 'D', 5], ['C', 'D', 2], ['B', 'E', 6], ['C', 'F', 7], ['D', 'E', 4], ['D', 'G', 8], ['D', 'H', 5],
	['E', 'G', 3], ['F', 'H', 2], ['G', 'H', 4], ['G', 'I', 3], ['H', 'I', 6],
];
const NAMES = Object.keys(ROUTERS);
const COSTS = LINKS.map(([, , price]) => price); // what they cost until someone changes it
const DEAREST = 20;
// For a link: the two ends, and the cut links as one number with a bit for each. If any cost was changed, all of them follow.
const LIMITS = [[0, NAMES.length - 1], [0, NAMES.length - 1], [0, 2 ** LINKS.length - 1]];
export const textToRoute = (text) => textToNumbers(text, LIMITS) || textToNumbers(text, [...LIMITS, ...COSTS.map(() => [1, DEAREST])]);
const HOP = 550; // milliseconds for a packet to cross one link

const list = (words) => (words.length < 2 ? words.join('') : `${words.slice(0, -1).join(', ')} and ${words.at(-1)}`);

export default function Routing() {
	const [ends, setEnds] = useState(['A', 'I']);
	const [down, setDown] = useState([]); // the links that are cut
	const [costs, setCosts] = useState(COSTS);
	const [chosen, setChosen] = useState(null); // the link whose cost is being changed, or null when a tap cuts
	const [trip, setTrip] = useState(null); // how many links the packet has crossed, with a fraction
	const [step, setStep] = useState(null); // how many routers the algorithm has finished, or null when only the answer is shown
	const stepButton = useRef(null);
	const slider = useRef(null);
	const narrow = useNarrow();
	const places = narrow ? TURNED : ROUTERS;
	const arrowKeys = useArrowKeys();
	const [from, to] = ends;
	const links = LINKS.map(([a, b], i) => [a, b, costs[i]]);
	const working = links.filter((_, i) => !down.includes(i));
	const { cost, path, steps } = shortestPaths(NAMES, working, from);
	const route = path(to);
	const onRoute = (a, b) => route.some((r, i) => i && ((route[i - 1] === a && r === b) || (route[i - 1] === b && r === a)));
	const travelling = trip !== null;

	// The algorithm can stop as soon as it finishes the router we want.
	const stepping = step !== null;
	const wanted = steps.findIndex((s) => s.near === to);
	const last = wanted < 0 ? steps.length : wanted + 1;
	const ended = stepping && step >= last;
	const known = !stepping ? null
		: step ? steps[step - 1]
			: { near: null, cheaper: [], cost: { [from]: 0 }, previous: {}, left: NAMES };
	const inTree = (a, b) => stepping && (known.previous[a] === b || known.previous[b] === a);
	const linkClass = (a, b) => (onRoute(a, b) && (!stepping || ended) ? ' used' : inTree(a, b) ? ' tree' : '');
	const distance = (r) => (Number.isFinite(known.cost[r]) ? known.cost[r] : '∞');
	const reset = () => { setTrip(null); if (stepping) setStep(0); };
	const close = () => { setStep(null); stepButton.current.focus(); };

	const explain = () => {
		if (!step) return <><b>Start.</b> {from} is at distance 0. Nothing is known about the others, so they are at ∞.</>;
		const { near, cheaper } = known;
		if (near === to) return <><b>{to} is the nearest</b>, at {cost[to]}, so it is finished. The cheapest route is {route.join(' → ')}.</>;
		return (
			<>
				<b>{near} is the nearest</b> router not finished yet, at {known.cost[near]}.{' '}
				{cheaper.length ? `Going through it, ${list(cheaper.map((r) => `${r} is now ${known.cost[r]}`))}.` : 'Going through it makes nothing cheaper.'}
				{ended ? ` No other router can be reached, so there is no route to ${to}.` : null}
			</>
		);
	};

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

	const cut = (i) => { reset(); setDown(down.includes(i) ? down.filter((x) => x !== i) : [...down, i]); };
	const changing = chosen !== null;
	const setCost = (e) => { reset(); setCosts(costs.map((price, i) => (i === chosen ? Number(e.target.value) : price))); };
	const choose = (which) => (e) => {
		const next = e.target.value;
		reset();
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
		<label>{label} <select value={ends[which]} onChange={choose(which)}>{NAMES.map((r) => <option key={r}>{r}</option>)}</select></label>
	);

	return (
		<>
			<div className="network-box" data-keys={changing ? 'Arrow keys move, and Space chooses a link' : 'Arrow keys move, and Space cuts a link'} {...arrowKeys}>
				<svg className="network" viewBox={narrow ? '0 0 340 420' : '0 0 645 340'} role="group" aria-label="Nine routers and the links between them">
					{links.map(([a, b, price], i) => {
						const [[x1, y1], [x2, y2]] = [places[a], places[b]];
						const isDown = down.includes(i);
						const key = (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); if (changing) { setChosen(i); slider.current.focus(); } else cut(i); } };
						return (
							<g key={a + b} className={`link${isDown ? ' down' : linkClass(a, b)}${i === chosen ? ' chosen' : ''}`} role="button" tabIndex={0} aria-pressed={changing ? i === chosen : isDown}
								aria-label={`${changing ? 'Change the cost of' : 'Cut'} the link from ${a} to ${b}, ${changing ? 'now' : 'cost'} ${price}`} onClick={() => (changing ? setChosen(i) : cut(i))} onKeyDown={key}>
								<line className="reach" x1={x1} y1={y1} x2={x2} y2={y2} />
								<line className="wire" x1={x1} y1={y1} x2={x2} y2={y2} />
								<circle cx={(x1 + x2) / 2} cy={(y1 + y2) / 2} r="13" />
								<text x={(x1 + x2) / 2} y={(y1 + y2) / 2}>{isDown ? '×' : price}</text>
							</g>
						);
					})}
					{Object.entries(places).map(([name, [x, y]]) => (
						<g key={name} className={`router${ends.includes(name) ? ' end' : ''}${!stepping ? '' : known.near === name ? ' now' : known.left.includes(name) ? '' : ' done'}`}>
							<circle cx={x} cy={y} r="19" />
							<text x={x} y={stepping ? y - 7 : y}>{name}</text>
							{stepping ? <text className="distance" x={x} y={y + 8}>{distance(name)}</text> : null}
						</g>
					))}
					{packet ? <rect className="packet" x={packet[0] - 10} y={packet[1] - 7} width="20" height="14" rx="3" /> : null}
				</svg>
			</div>
			<div className="link-costs">
				<div className="segmented" role="group" aria-label="What a tap on a link does">
					<button type="button" aria-pressed={!changing} onClick={() => setChosen(null)}>Cut links</button>
					{/* It starts with a link on the route, so that moving the slider does something. */}
					<button type="button" aria-pressed={changing} onClick={() => { if (!changing) setChosen(Math.max(0, LINKS.findIndex(([a, b], i) => onRoute(a, b) && !down.includes(i)))); }}>Change costs</button>
				</div>
				{changing ? (
					<label className="slider">
						<span>{LINKS[chosen][0]} to {LINKS[chosen][1]}: <b>{costs[chosen]}</b>{down.includes(chosen) ? ' (cut)' : ''}</span>
						<input ref={slider} type="range" min="1" max={DEAREST} value={costs[chosen]} onChange={setCost} />
					</label>
				) : null}
			</div>
			<div className="lab-controls">
				<p role="status" className={stepping ? 'network-step' : undefined}>
					{stepping ? explain()
						: route.length ? <><b>{route.join(' → ')}</b>, total cost {cost[to]}.</>
							: <><b>No route.</b> {to} can't be reached from {from}. {changing ? 'Press “Repair all” to bring the links back.' : 'Tap a cut link to repair it.'}</>}
				</p>
				<div className="buttons network-buttons">
					{picker(0, 'From')}{picker(1, 'To')}
					{stepping ? null : <button type="button" className="button filled" disabled={!route.length || travelling} onClick={() => setTrip(0)}>Send a packet</button>}
					<button key="step" ref={stepButton} type="button" className={`button${stepping ? ' filled' : ''}`} onClick={() => { setTrip(null); setStep(!stepping || ended ? 0 : step + 1); }}>
						{!stepping ? 'Step by step' : ended ? 'Start over' : 'Next step'}
					</button>
					{stepping ? <button type="button" className="button" onClick={close}>Close steps</button> : null}
					{stepping ? null : <button type="button" className="button" disabled={!down.length} onClick={() => { setTrip(null); setDown([]); }}>Repair all</button>}
				</div>
			</div>
			<Share what="this route" name="routing" numbers={[...ends.map((r) => NAMES.indexOf(r)), down.reduce((sum, i) => sum + 2 ** i, 0), ...(costs.some((price, i) => price !== COSTS[i]) ? costs : [])]} read={textToRoute} onOpen={(numbers) => {
				const [a, b, cuts, ...prices] = numbers.map(Math.round);
				if (a === b) return;
				setTrip(null);
				setStep(null);
				setEnds([NAMES[a], NAMES[b]]);
				setCosts(prices.length ? prices : COSTS);
				setDown(LINKS.map((_, i) => i).filter((i) => (cuts >> i) & 1));
			}} />
		</>
	);
}
