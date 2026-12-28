import { FIELDS, rlc } from './math';

// The small pictures at the top of the Lab page, 120 by 60. "a" is the accent color, "b" a quieter one.
const curve = (f, from, to, n = 80) => Array.from({ length: n + 1 }, (_, i) => {
	const x = from + (i / n) * (to - from);
	return `${i ? 'L' : 'M'}${x.toFixed(1)},${f(x).toFixed(1)}`;
}).join('');

const TONE = (x) => 30 - 19 * Math.cos(((x - 10) / 100) * 2 * Math.PI * 7);
const HEARD = (x) => 30 - 19 * Math.cos(((x - 10) / 100) * 2 * Math.PI * 3);

const swing = rlc(10, 0.01, 0.00001);

// Short paths along the pendulum's field.
const streaks = [];
for (let x = -4; x <= 4; x += 1) {
	for (let y = -1.8; y <= 1.8; y += 0.9) {
		let p = [x + (streaks.length % 2) * 0.4, y];
		let d = '';
		for (let k = 0; k <= 12; k++) {
			d += `${k ? 'L' : 'M'}${(60 + p[0] * 13).toFixed(1)},${(30 - p[1] * 13).toFixed(1)}`;
			const [u, v] = FIELDS.find((f) => f.name === 'Pendulum').at(...p);
			p = [p[0] + u * 0.035, p[1] + v * 0.035];
		}
		streaks.push(d);
	}
}

const TREE = [[18, 40], [34, 16], [46, 44], [62, 24], [80, 46], [88, 14], [104, 34]];
const BRANCHES = [[0, 2], [2, 3], [1, 3], [3, 5], [3, 4], [4, 6]];
const NET = [[14, 30], [42, 12], [42, 48], [76, 12], [76, 48], [106, 30]];
const LINKS = [[0, 1], [0, 2], [1, 3], [2, 4], [1, 4], [3, 5], [4, 5]];
const ROUTE = ['0,1', '1,4', '4,5'];
const line = (points) => ([i, j]) => ({ x1: points[i][0], y1: points[i][1], x2: points[j][0], y2: points[j][1] });

const PICTURES = {
	fourier: (
		<>
			<circle className="b" cx="44" cy="32" r="22" /><circle className="b" cx="62" cy="19" r="11" /><circle className="b" cx="72.5" cy="16" r="5" />
			<path className="b" d="M44,32 L62,19 L72.5,16 L77,18" />
			<path className="a" d="M77,18 C92,22 104,14 106,28 C108,44 92,52 82,46" /><circle className="dot" cx="77" cy="18" r="3" />
		</>
	),
	sampling: (
		<>
			<path className="b" d={curve(TONE, 10, 110, 160)} /><path className="a" d={curve(HEARD, 10, 110)} />
			{Array.from({ length: 11 }, (_, i) => <circle key={i} className="dot" cx={10 + i * 10} cy={HEARD(10 + i * 10).toFixed(1)} r="2.6" />)}
		</>
	),
	matrix: (
		<>
			{[-3, -2, -1, 0, 1, 2, 3].map((k) => <path key={k} className="b" d={`M${60 + k * 16 - 14},58 L${60 + k * 16 + 14},2 M${28 - k * 3.5},${30 + k * 8} L${92 - k * 3.5},${30 + k * 8}`} />)}
			<path className="fill" d="M60,30 L76,30 L83,14 L67,14 Z" /><path className="a" d="M60,30 H76 M60,30 L67,14" /><circle className="dot" cx="76" cy="30" r="2.6" /><circle className="dot" cx="67" cy="14" r="2.6" />
		</>
	),
	field: streaks.map((d, i) => <path key={i} className={i % 3 ? 'b' : 'a'} d={d} />),
	circuit: <><path className="b" d="M10,30 H110 M10,6 V54" /><path className="a" d={curve((x) => 54 - 24 * swing.at((x - 10) / 12500), 10, 110)} /></>,
	alu: [0, 1].map((row) => [1, 0, 1, 1, 0].map((bit, i) => (
		<g key={`${row}${i}`}><rect className={(bit + row * (i % 2)) % 2 ? 'solid' : 'b'} x={18 + i * 17.5} y={9 + row * 22} width="14" height="19" rx="3" /></g>
	))),
	mst: <>{BRANCHES.map((b) => <line key={b} className="a" {...line(TREE)(b)} />)}{TREE.map(([x, y]) => <circle key={x} className="dot" cx={x} cy={y} r="3.4" />)}</>,
	routing: <>{LINKS.map((l) => <line key={l} className={ROUTE.includes(String(l)) ? 'a' : 'b'} {...line(NET)(l)} />)}{NET.map(([x, y]) => <circle key={`${x}${y}`} className={ROUTE.join().includes(String(NET.findIndex((p) => p[0] === x && p[1] === y))) ? 'dot' : 'ring'} cx={x} cy={y} r="4" />)}</>,
};

export default function Thumbnail({ name }) {
	return <svg className="thumbnail" viewBox="0 0 120 60" aria-hidden="true">{PICTURES[name]}</svg>;
}
