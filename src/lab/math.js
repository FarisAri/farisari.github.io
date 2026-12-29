// The algorithms behind the Lab page, apart from anything on screen.

// ---------- Signals ----------

// Spreads n points evenly along a closed path.
export function resample(path, n) {
	const closed = [...path, path[0]];
	const lengths = [0];
	for (let i = 1; i < closed.length; i++) lengths.push(lengths[i - 1] + Math.hypot(closed[i][0] - closed[i - 1][0], closed[i][1] - closed[i - 1][1]));
	const total = lengths[lengths.length - 1];
	const points = [];
	for (let k = 0, i = 1; k < n; k++) {
		const at = (k / n) * total;
		while (i < closed.length - 1 && lengths[i] < at) i++;
		const t = (at - lengths[i - 1]) / (lengths[i] - lengths[i - 1] || 1);
		points.push([0, 1].map((d) => closed[i - 1][d] + t * (closed[i][d] - closed[i - 1][d])));
	}
	return points;
}

// A drawing as text short enough for a link: 96 points, three letters each. The drawing is
// centered and scaled so its longer side runs from -1 to 1, and then fits any screen.
const LETTERS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_';
const LINK_POINTS = 96;

export function drawingToText(path) {
	const points = resample(path, LINK_POINTS);
	const low = [0, 1].map((d) => Math.min(...points.map((p) => p[d])));
	const high = [0, 1].map((d) => Math.max(...points.map((p) => p[d])));
	const half = Math.max(high[0] - low[0], high[1] - low[1]) / 2;
	return points.map((p) => {
		// 0 to 511 across, then the same down.
		const [x, y] = p.map((v, d) => Math.round(((v - (low[d] + high[d]) / 2) / half + 1) * 255.5));
		const n = x * 512 + y;
		return LETTERS[n >> 12] + LETTERS[(n >> 6) & 63] + LETTERS[n & 63];
	}).join('');
}

// The points again, or null if the text isn't a drawing.
export function textToDrawing(text) {
	if (text.length !== 3 * LINK_POINTS || /[^\w-]/.test(text)) return null;
	const points = text.match(/.../g).map((letters) => {
		const n = [...letters].reduce((sum, letter) => sum * 64 + LETTERS.indexOf(letter), 0);
		return [(n >> 9) / 255.5 - 1, (n & 511) / 255.5 - 1];
	});
	return points.some((p) => p[0] !== points[0][0] || p[1] !== points[0][1]) ? points : null;
}

// Numbers as text for a link, and back. "limits" has the lowest and highest value of each number, and starts
// over when there are more numbers than that. Gives null for anything that isn't such a list.
export const numbersToText = (numbers) => numbers.map((x) => Math.round(x * 100) / 100 || 0).join();

export function textToNumbers(text, limits, most = limits.length) {
	if (!/^-?\d+(\.\d+)?(,-?\d+(\.\d+)?)*$/.test(text)) return null;
	const numbers = text.split(',').map(Number);
	const fits = numbers.length <= most && numbers.length % limits.length === 0
		&& numbers.every((x, i) => x >= limits[i % limits.length][0] && x <= limits[i % limits.length][1]);
	return fits ? numbers : null;
}

// The discrete Fourier transform of points seen as complex numbers x + iy.
// Returns one circle per frequency, { freq, re, im, size }, biggest first, with the still one (0) at the front.
export function dft(points) {
	const n = points.length;
	const circles = points.map((_, k) => {
		let re = 0, im = 0;
		points.forEach(([x, y], j) => {
			const a = (-2 * Math.PI * ((k * j) % n)) / n;
			re += x * Math.cos(a) - y * Math.sin(a);
			im += x * Math.sin(a) + y * Math.cos(a);
		});
		// The upper half of the frequencies are really circles turning the other way.
		return { freq: k > n / 2 ? k - n : k, re: re / n, im: im / n, size: Math.hypot(re, im) / n };
	});
	return [circles[0], ...circles.slice(1).sort((a, b) => b.size - a.size)];
}

// The centers of the first "count" circles at time t (0 to 1); the last point is the pen.
export function chain(circles, count, t) {
	let x = circles[0].re, y = circles[0].im;
	const joints = [[x, y]];
	for (let i = 1; i <= count; i++) {
		const { freq, re, im } = circles[i];
		const c = Math.cos(2 * Math.PI * freq * t), s = Math.sin(2 * Math.PI * freq * t);
		x += re * c - im * s;
		y += re * s + im * c;
		joints.push([x, y]);
	}
	return joints;
}

// How far the pen of the first "count" circles is from the points, as a part of the shape's longer side.
// This is the root mean square, and by Parseval's theorem it only takes the circles left out.
export function missedBy(circles, count, points) {
	const size = Math.max(...[0, 1].map((d) => Math.max(...points.map((p) => p[d])) - Math.min(...points.map((p) => p[d]))));
	return Math.sqrt(circles.slice(count + 1).reduce((sum, c) => sum + c.size ** 2, 0)) / size;
}

// The frequency you get back after sampling a tone "rate" times a second: the lowest one that
// goes through all the same samples.
export function alias(frequency, rate) {
	return Math.abs(frequency - rate * Math.round(frequency / rate));
}

// ---------- Circuits ----------

// Adds the way the hardware does: one full adder per bit, each passing its carry to the next.
// carries[i] is the carry into bit i; carries[8] is the carry out.
export function add8(a, b, carryIn = 0) {
	const carries = [carryIn];
	let sum = 0;
	for (let i = 0; i < 8; i++) {
		const x = (a >> i) & 1, y = (b >> i) & 1, c = carries[i];
		sum |= (x ^ y ^ c) << i;
		carries.push((x & y) | (c & (x ^ y)));
	}
	return { sum, carries };
}

// The same 8 bits read as a signed number, where the first bit is worth -128.
export const signed8 = (bits) => (bits > 127 ? bits - 256 : bits);

// The bits for a typed number from -128 to 255. Anything outside goes to the nearest end, and null means it isn't a whole number.
export function toBits(text) {
	const n = text.trim() === '' ? NaN : Number(text);
	return Number.isInteger(n) ? Math.min(255, Math.max(-128, n)) & 255 : null;
}

export const OPERATIONS = [
	['ADD', '+'], ['SUB', '−'], ['MUL', '×'], ['MOD', 'mod'], ['AND', 'and'], ['OR', 'or'], ['XOR', 'xor'], ['SHL', '≪'], ['SHR', '≫'],
];

// Returns the 8-bit result, a list of notes to light up, and the carries for ADD and SUB.
export function alu(op, a, b) {
	let result = 0, carries = null;
	const flags = { carry: false, borrow: false, overflow: false, error: false };
	if (op === 'ADD' || op === 'SUB') {
		// a - b is a + (not b) + 1.
		const other = op === 'SUB' ? ~b & 255 : b;
		const out = add8(a, other, op === 'SUB' ? 1 : 0);
		result = out.sum;
		carries = out.carries;
		if (op === 'ADD') flags.carry = carries[8] === 1;
		else flags.borrow = carries[8] === 0;
		flags.overflow = carries[8] !== carries[7];
	} else if (op === 'MUL') {
		// Shift and add, one row per bit of b.
		let product = 0;
		for (let i = 0; i < 8; i++) if ((b >> i) & 1) product += a << i;
		result = product & 255;
		flags.carry = product > 255;
	} else if (op === 'MOD') {
		if (b === 0) flags.error = true;
		else {
			// Long division in binary, keeping only the remainder.
			for (let i = 7; i >= 0; i--) {
				result = (result << 1) | ((a >> i) & 1);
				if (result >= b) result -= b;
			}
		}
	} else if (op === 'AND') result = a & b;
	else if (op === 'OR') result = a | b;
	else if (op === 'XOR') result = a ^ b;
	else if (op === 'SHL') result = b > 7 ? 0 : (a << b) & 255;
	else if (op === 'SHR') result = b > 7 ? 0 : a >> b;
	return { result, carries, flags };
}

// The inverse of [a b; c d], or null if the matrix flattens the plane.
export function inverse([a, b, c, d]) {
	const det = a * d - b * c;
	return Math.abs(det) < 1e-9 ? null : [d / det, -b / det, -c / det, a / det];
}

// A resistor, an inductor and a capacitor in series (ohms, henries, farads), switched onto a source.
// "at" gives the capacitor's voltage after t seconds, as a share of the source's. "current" gives the amps for each volt
// of the source, which are highest at "crest" seconds.
export function rlc(R, L, C) {
	const natural = 1 / Math.sqrt(L * C); // how fast it would swing with no resistor, in radians per second
	const decay = R / (2 * L);
	const damping = decay / natural;
	const critical = 2 * Math.sqrt(L / C); // the resistance that only just stops the overshoot
	const about = { natural, damping, critical };
	if (Math.abs(damping - 1) < 0.01) {
		return { ...about, kind: 'critical', peak: 1, slowest: 1 / natural, at: (t) => 1 - (1 + natural * t) * Math.exp(-natural * t),
			crest: 1 / natural, current: (t) => (t / L) * Math.exp(-natural * t) };
	}
	if (damping < 1) {
		const w = Math.sqrt(natural ** 2 - decay ** 2);
		return {
			...about, kind: 'under', slowest: 1 / decay,
			peak: 1 + Math.exp((-decay * Math.PI) / w),
			at: (t) => 1 - Math.exp(-decay * t) * (Math.cos(w * t) + (decay / w) * Math.sin(w * t)),
			crest: Math.atan2(w, decay) / w,
			current: (t) => (Math.exp(-decay * t) * Math.sin(w * t)) / (w * L),
		};
	}
	const fast = -decay - Math.sqrt(decay ** 2 - natural ** 2);
	const slow = natural ** 2 / fast; // the same as -decay + the root, without losing digits
	return {
		...about, kind: 'over', peak: 1, slowest: -1 / slow,
		at: (t) => 1 + (slow * Math.exp(fast * t) - fast * Math.exp(slow * t)) / (fast - slow),
		crest: Math.log(fast / slow) / (slow - fast),
		current: (t) => (Math.exp(slow * t) - Math.exp(fast * t)) / ((slow - fast) * L),
	};
}

// ---------- Graphs ----------

// Kruskal's algorithm. Returns every line it looks at, in order: { a, b, length, taken }.
export function kruskal(points) {
	const lines = [];
	points.forEach((p, a) => points.slice(0, a).forEach((q, b) => lines.push({ a, b, length: Math.hypot(p[0] - q[0], p[1] - q[1]) })));
	lines.sort((x, y) => x.length - y.length);
	const parent = points.map((_, i) => i);
	const root = (i) => {
		while (parent[i] !== i) { parent[i] = parent[parent[i]]; i = parent[i]; }
		return i;
	};
	const steps = [];
	let left = points.length - 1;
	for (const line of lines) {
		if (left <= 0) break;
		const a = root(line.a), b = root(line.b);
		const taken = a !== b;
		if (taken) { parent[a] = b; left--; }
		steps.push({ ...line, taken });
	}
	return steps;
}

// Prim's algorithm, which grows one tree from the first point. Returns the lines it takes, in the same form;
// "b" is the point that joins the tree.
export function prim(points) {
	const length = (a, b) => Math.hypot(points[a][0] - points[b][0], points[a][1] - points[b][1]);
	const left = new Map(points.slice(1).map((_, i) => [i + 1, 0])); // each point outside the tree, and the nearest one inside
	const steps = [];
	while (left.size) {
		let next = null;
		for (const [b, a] of left) if (!next || length(a, b) < next.length) next = { a, b, length: length(a, b), taken: true };
		steps.push(next);
		left.delete(next.b);
		for (const [b, a] of left) if (length(next.b, b) < length(a, b)) left.set(b, next.b);
	}
	return steps;
}

// Dijkstra's algorithm, the way routers use it. Links are [router, router, cost] and work both ways.
// Returns the lowest cost to every router, and a function giving the route to one, or [] if there is none.
// "steps" says what happened each time a router was finished: which one, the routers it made cheaper to reach,
// and what was known afterwards.
export function shortestPaths(routers, links, start) {
	const cost = Object.fromEntries(routers.map((r) => [r, r === start ? 0 : Infinity]));
	const previous = {};
	const left = new Set(routers);
	const steps = [];
	while (left.size) {
		const near = [...left].reduce((best, r) => (cost[r] < cost[best] ? r : best));
		if (cost[near] === Infinity) break;
		left.delete(near);
		const cheaper = [];
		for (const [a, b, price] of links) {
			if (a !== near && b !== near) continue;
			const other = a === near ? b : a;
			if (cost[near] + price < cost[other]) { cost[other] = cost[near] + price; previous[other] = near; cheaper.push(other); }
		}
		steps.push({ near, cheaper, cost: { ...cost }, previous: { ...previous }, left: [...left] });
	}
	const path = (end) => {
		if (cost[end] === Infinity) return [];
		const route = [end];
		while (route[0] !== start) route.unshift(previous[route[0]]);
		return route;
	};
	return { cost, path, steps };
}

// ---------- Vector fields ----------

// "at" gives the arrow at a point. "div" and "curl" are worked out by hand from it.
export const FIELDS = [
	{ name: 'Whirlpool', typed: ['-y', 'x'], text: 'F(x, y) = (−y, x). Everything goes around at the same rate.', at: (x, y) => [-y, x], div: () => 0, curl: () => 2 },
	{ name: 'Source', typed: ['x/2', 'y/2'], text: 'F(x, y) = (x/2, y/2). Everything leaves the middle.', at: (x, y) => [x / 2, y / 2], div: () => 1, curl: () => 0 },
	{ name: 'Saddle', typed: ['x', '-y'], text: 'F(x, y) = (x, −y). In along one line, out along the other.', at: (x, y) => [x, -y], div: () => 0, curl: () => 0 },
	{ name: 'Shear', typed: ['y', '0'], text: 'F(x, y) = (y, 0). Every path is straight, and the wheel still turns.', at: (x, y) => [y, 0], div: () => 0, curl: () => -1 },
	{ name: 'Pendulum', typed: ['y', '-sin(x) - y/4'], text: 'F(x, y) = (y, −sin x − y/4). x is the angle of a pendulum with friction, and y is its speed.', at: (x, y) => [y, -Math.sin(x) - y / 4], div: () => -0.25, curl: (x) => -Math.cos(x) - 1 },
	{ name: 'Van der Pol', typed: ['y', '(1 - x^2)y - x'], text: 'F(x, y) = (y, (1 − x²)y − x). An oscillator that settles into one loop from almost anywhere.', at: (x, y) => [y, (1 - x * x) * y - x], div: (x) => 1 - x * x, curl: (x, y) => -2 * x * y - 2 },
];

// ---------- Linear algebra ----------

// The eigenvalues of the 2x2 matrix [a b; c d], and a unit vector along each direction that stays
// on its own line. kind is 'two', 'one' (a repeated value with a single direction), 'all' (every
// direction works), or 'complex', where values holds the real and the imaginary part.
export function eigen([a, b, c, d]) {
	const middle = (a + d) / 2;
	const disc = ((a - d) / 2) ** 2 + b * c;
	if (disc < -1e-12) return { kind: 'complex', values: [middle, Math.sqrt(-disc)], vectors: [] };
	const direction = (value) => {
		const v = [[b, value - a], [value - d, c]].sort((p, q) => Math.hypot(...q) - Math.hypot(...p))[0];
		const size = Math.hypot(...v);
		return v.map((x) => x / size);
	};
	if (disc > 1e-12) {
		const values = [middle + Math.sqrt(disc), middle - Math.sqrt(disc)];
		return { kind: 'two', values, vectors: values.map(direction) };
	}
	if (Math.hypot(a - d, b, c) < 1e-6) return { kind: 'all', values: [middle], vectors: [] };
	return { kind: 'one', values: [middle], vectors: [direction(middle)] };
}
