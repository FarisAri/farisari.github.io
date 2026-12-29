// Turns a formula that a visitor typed, such as "-sin(x) - y/4", into a function of x and y. Only numbers, x, y and the
// names below mean anything here, so nothing in a shared link can run as code.
const FUNCTIONS = {
	sin: Math.sin, cos: Math.cos, tan: Math.tan, asin: Math.asin, acos: Math.acos, atan: Math.atan, sinh: Math.sinh, cosh: Math.cosh, tanh: Math.tanh,
	exp: Math.exp, ln: Math.log, log: Math.log, sqrt: Math.sqrt, abs: Math.abs,
};
const VALUES = { x: (x) => x, y: (x, y) => y, pi: () => Math.PI, e: () => Math.E };
const NAMES = [...Object.keys(FUNCTIONS), ...Object.keys(VALUES)].sort((a, b) => b.length - a.length);
export const LONGEST = 80; // letters in a formula

const unknown = (what) => { throw new Error(`“${what}” means nothing here. Use x, y, numbers, and functions such as sin.`); };

// "2x sin y" -> ["2", "x", "sin", "y"]
function pieces(text) {
	const plain = text.toLowerCase().replace(/[−–]/g, '-').replace(/[·×]/g, '*').replace(/²/g, '^2').replace(/³/g, '^3').replace(/π/g, 'pi').replace(/√/g, 'sqrt').replace(/\*\*/g, '^');
	const found = [];
	for (const [part] of plain.matchAll(/\d+\.?\d*|\.\d+|[a-z]+|\S/g)) {
		if (!/^[a-z]/.test(part)) {
			if (!/^[\d.+\-*/^()]/.test(part) || part === '.') unknown(part);
			found.push(part);
			continue;
		}
		// Names may be written together, as in "xy" and "sinx".
		for (let rest = part; rest;) {
			const name = NAMES.find((n) => rest.startsWith(n)) || unknown(part);
			found.push(name);
			rest = rest.slice(name.length);
		}
	}
	return found;
}

export function formula(text) {
	if (text.length > LONGEST) throw new Error('This formula is too long.');
	const all = pieces(text);
	let at = 0;
	const next = () => all[at];
	const startsValue = () => next() !== undefined && /^[\d.a-z(]/.test(next());

	const sum = () => {
		let left = product();
		while (next() === '+' || next() === '-') {
			const a = left, sign = all[at++] === '+' ? 1 : -1, b = product();
			left = (x, y) => a(x, y) + sign * b(x, y);
		}
		return left;
	};
	const product = () => {
		let left = signed();
		while (next() === '*' || next() === '/' || startsValue()) {
			const a = left, divide = next() === '/';
			if (divide || next() === '*') at++;
			const b = signed();
			left = divide ? (x, y) => a(x, y) / b(x, y) : (x, y) => a(x, y) * b(x, y);
		}
		return left;
	};
	const signed = () => {
		if (next() === '+') { at++; return signed(); }
		if (next() !== '-') return power();
		at++;
		const a = signed();
		return (x, y) => -a(x, y);
	};
	const power = () => {
		const a = single();
		if (next() !== '^') return a;
		at++;
		const b = signed();
		return (x, y) => a(x, y) ** b(x, y);
	};
	const single = () => {
		const piece = all[at++];
		if (piece === undefined) throw new Error('This formula stops too early.');
		if (/^[\d.]/.test(piece)) { const number = Number(piece); return () => number; }
		if (piece === '(') {
			const a = sum();
			if (all[at++] !== ')') throw new Error('A closing bracket is missing.');
			return a;
		}
		if (VALUES[piece]) return VALUES[piece];
		if (!FUNCTIONS[piece]) throw new Error(`“${piece}” is in an unexpected place.`);
		const f = FUNCTIONS[piece];
		let exponent = null; // sin^2 x
		if (next() === '^') { at++; exponent = single(); }
		let a;
		if (next() === '(') a = single();
		else { // sin 2x is the sine of all of 2x
			a = signed();
			while (startsValue() && !FUNCTIONS[next()]) { const b = a, c = power(); a = (x, y) => b(x, y) * c(x, y); }
		}
		return exponent ? (x, y) => f(a(x, y)) ** exponent(x, y) : (x, y) => f(a(x, y));
	};

	if (!all.length) throw new Error('Type a formula.');
	const whole = sum();
	if (at < all.length) throw new Error(all[at] === ')' ? 'There is a closing bracket too many.' : `“${all[at]}” is in an unexpected place.`);
	return whole;
}

// A field of two formulas, like those in FIELDS. Divergence and curl come from the slopes around the point.
export function ownField(texts) {
	const [p, q] = texts.map(formula);
	const h = 1e-4;
	const slope = (f, x, y, dx, dy) => (f(x + dx, y + dy) - f(x - dx, y - dy)) / (2 * h);
	return {
		at: (x, y) => [p(x, y), q(x, y)],
		div: (x, y) => slope(p, x, y, h, 0) + slope(q, x, y, 0, h),
		curl: (x, y) => slope(q, x, y, h, 0) - slope(p, x, y, 0, h),
	};
}
