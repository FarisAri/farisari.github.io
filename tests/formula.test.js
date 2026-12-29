import assert from 'node:assert/strict';
import test from 'node:test';
import { formula, ownField } from '../src/lab/formula.js';
import { FIELDS } from '../src/lab/math.js';

const x = 0.7, y = -1.3;

test('formulas mean what they do on paper', () => {
	const cases = {
		'2x + 3y': 2 * x + 3 * y, '-x^2': -(x * x), '(-x)^2': x * x, '2^3^2': 512, '1 - 2 - 3': -4, '8/4/2': 1, '2x^2y': 2 * x * x * y, xy: x * y, 'x/2': x / 2, '-y': -y,
		'sin 2x': Math.sin(2 * x), 'sin(2)x': Math.sin(2) * x, sinx: Math.sin(x), 'sin xy': Math.sin(x * y), 'sin x cos y': Math.sin(x) * Math.cos(y), 'sin^2 x + cos^2 x': 1, 'sin -x': Math.sin(-x),
		'sin x^2': Math.sin(x * x), 'sin x + 1': Math.sin(x) + 1, 'sin(x)/x': Math.sin(x) / x, 'e^-x': Math.exp(-x), 'exp(-x^2)': Math.exp(-x * x), '3π': 3 * Math.PI, '√(x²+y²)': Math.hypot(x, y), 'ln e': 1, '(x+y)(x−y)': x * x - y * y, '.5X': x / 2, 'abs(y)': 1.3,
		'x * -y': x * -y, '2 ** 3': 8,
	};
	Object.entries(cases).forEach(([text, value]) => assert.ok(Math.abs(formula(text)(x, y) - value) < 1e-12, `${text} gives ${formula(text)(x, y)} instead of ${value}`));
});

test('anything else is turned down with a reason', () => {
	const cases = { '': 'Type', ' ': 'Type', 'x +': 'too early', '(x': 'bracket is missing', 'x)': 'too many', 'x + * y': 'unexpected', 'sin': 'too early', foo: 'foo', 'alert(1)': 'alert', constructor: 'constructor', ['__proto__']: '_', 'x=1': '=', '1.2.3 .': 'means nothing', '<b>': '<', z: 'z' };
	Object.entries(cases).forEach(([text, why]) => assert.throws(() => formula(text), (error) => error.message.includes(why), text));
	assert.throws(() => formula('('.repeat(5000)), /too long/);
});

test('the ready-made fields can be typed too', () => {
	for (const { name, typed, at, div, curl } of FIELDS) {
		const own = ownField(typed);
		[[0.4, 1.1], [-1.7, 0.6], [2.2, -1.5]].forEach((place) => {
			own.at(...place).forEach((value, i) => assert.ok(Math.abs(value - at(...place)[i]) < 1e-12, name));
			assert.ok(Math.abs(own.div(...place) - div(...place)) < 1e-6 && Math.abs(own.curl(...place) - curl(...place)) < 1e-6, name);
		});
	}
});
