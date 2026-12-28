import { useState } from 'react';
import useArrowKeys from '../arrow-keys';
import { OPERATIONS, alu, signed8, toBits } from './math';
import Share from './Share';

const BITS = [7, 6, 5, 4, 3, 2, 1, 0];
const hex = (n) => `0x${n.toString(16).toUpperCase().padStart(2, '0')}`;

// Seven-segment digits. Segments a to g: top, right top, right bottom, bottom, left bottom, left top, middle.
const DIGITS = { 0: 'abcdef', 1: 'bc', 2: 'abged', 3: 'abgcd', 4: 'fgbc', 5: 'afgcd', 6: 'afgedc', 7: 'abc', 8: 'abcdefg', 9: 'abcdfg', E: 'afged', r: 'eg', ' ': '' };
const SEGMENTS = {
	a: 'M5 3H19L16 6.5H8z', g: 'M8 18.3H16L18 20L16 21.7H8L6 20z', d: 'M8 33.5H16L19 37H5z',
	f: 'M4 4.5L7.5 8V17L5 19L4 18z', b: 'M20 4.5L16.5 8V17L19 19L20 18z', e: 'M4 35.5L7.5 32V23L5 21L4 22z', c: 'M20 35.5L16.5 32V23L19 21L20 22z',
};

function Display({ text }) {
	return (
		<svg className="segments" viewBox="0 0 78 40" role="img" aria-label={`Display: ${text.trim()}`}>
			{[...text].map((char, i) => (
				<g key={i} transform={`translate(${i * 26 + 1})`}>
					{Object.entries(SEGMENTS).map(([name, d]) => <path key={name} d={d} className={DIGITS[char].includes(name) ? 'on' : ''} />)}
				</g>
			))}
		</svg>
	);
}

export const LIMITS = [[0, OPERATIONS.length - 1], [0, 255], [0, 255]]; // for a link: the operation, A and B

const signedText = (n) => (n < 0 ? `−${-n}` : `${n}`);

function Input({ name, value, onChange }) {
	const [draft, setDraft] = useState(null); // what is being typed, such as a lone minus sign
	const type = (e) => {
		setDraft(e.target.value);
		const bits = toBits(e.target.value);
		if (bits !== null) onChange(bits);
	};
	return (
		<div className="bits" role="group" aria-label={`Input ${name}, now ${value}`}>
			<b>{name}</b>
			{BITS.map((i) => {
				const on = (value >> i) & 1;
				return <button key={i} type="button" className="bit" aria-pressed={on === 1} aria-label={`${name} bit ${i}, worth ${1 << i}`} onClick={() => { setDraft(null); onChange(value ^ (1 << i)); }}>{on}</button>;
			})}
			<input type="number" min="-128" max="255" step="1" aria-label={`${name}, from −128 to 255`} value={draft ?? value}
				onChange={type} onBlur={() => setDraft(null)} onKeyDown={(e) => { if (e.key === 'Enter') setDraft(null); }} />
		</div>
	);
}

export default function Alu() {
	const [a, setA] = useState(90);
	const [b, setB] = useState(60);
	const [op, setOp] = useState('ADD');
	const arrowKeys = useArrowKeys();
	const { result, carries, flags } = alu(op, a, b);
	const symbol = OPERATIONS.find(([name]) => name === op)[1];
	// Adding and subtracting work the same way on signed numbers. This says what they make of the same bits.
	const [sa, sb, sr] = [a, b, result].map(signed8);
	const signed = !carries ? null
		: Math.max(a, b, result) < 128 ? 'The same with signed numbers'
			: `Signed: ${signedText(sa)} ${symbol} ${sb < 0 ? `(${signedText(sb)})` : sb} = ${signedText(sr)}${flags.overflow ? ', which is wrong' : ''}`;
	const lights = [
		['Zero', !flags.error && result === 0, 'The result is 0'],
		['Negative', result > 127, 'The first bit is 1, which means negative for signed numbers'],
		['Carry', flags.carry, 'The result needed more than 8 bits'],
		['Borrow', flags.borrow, 'The answer is below 0, so it wrapped around'],
		['Overflow', flags.overflow, 'The signed answer doesn\u2019t fit between −128 and 127'],
	];
	return (
		<>
			<div className="alu" data-keys="Arrow keys move, and Space presses" {...arrowKeys}>
				<div className="alu-ops" role="group" aria-label="Operation">
					{OPERATIONS.map(([name]) => <button key={name} type="button" aria-pressed={name === op} onClick={() => setOp(name)}>{name}</button>)}
				</div>
				<div className="alu-body">
					<div className="alu-bits">
						<div className="bits carries" aria-hidden="true">
							<span>carry</span>
							{BITS.map((i) => <span key={i} className={carries?.[i] ? 'on' : ''}>{carries ? carries[i] : '·'}</span>)}
							<span />
						</div>
						<Input name="A" value={a} onChange={setA} />
						<Input name="B" value={b} onChange={setB} />
						<div className="bits output" aria-hidden="true">
							<b>=</b>
							{BITS.map((i) => <span key={i} className={`bit ${(result >> i) & 1 ? 'on' : ''}`}>{(result >> i) & 1}</span>)}
							<span className="bits-value">{flags.error ? '–' : hex(result)}</span>
						</div>
					</div>
					<div className="alu-display">
						<Display text={flags.error ? 'Err' : String(result).padStart(3)} />
						<p role="status">{flags.error ? 'Can\u2019t divide by 0' : `${a} ${symbol} ${b} = ${result}`}{signed ? <span className="muted">{signed}</span> : null}</p>
					</div>
				</div>
				<ul className="lights">
					{lights.map(([name, on, meaning]) => <li key={name} className={on ? 'on' : ''}><i />{name}{on ? <span className="muted">: {meaning}</span> : <span className="visually-hidden">: off</span>}</li>)}
				</ul>
			</div>
			<Share name="alu" numbers={[OPERATIONS.findIndex(([name]) => name === op), a, b]} limits={LIMITS} onOpen={(numbers) => {
				const [newOp, newA, newB] = numbers.map(Math.round);
				setOp(OPERATIONS[newOp][0]);
				setA(newA);
				setB(newB);
			}}>Share this calculation</Share>
		</>
	);
}
