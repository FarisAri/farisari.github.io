import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { alias } from './math';
import Share from './Share';

const SPAN = 0.005; // seconds across the plot
const H = 190, PAD = 12, B = 30;
const LOUDNESS = 0.12;

// Plays a steady tone of "frequency", 0 for silence. null turns the sound off.
function useTone(frequency) {
	const sound = useRef(null);
	const stop = () => {
		if (!sound.current) return;
		const { audio, volume } = sound.current;
		sound.current = null;
		// A short fade, because cutting a wave off clicks.
		volume.gain.setTargetAtTime(0, audio.currentTime, 0.02);
		setTimeout(() => audio.close(), 150);
	};
	useEffect(() => {
		if (frequency === null) return stop();
		if (!sound.current) {
			// Only made after a click, because browsers don't let a page start sound on its own.
			const audio = new AudioContext();
			const tone = audio.createOscillator(), volume = audio.createGain();
			tone.frequency.value = frequency;
			volume.gain.value = 0;
			tone.connect(volume).connect(audio.destination);
			tone.start();
			sound.current = { audio, tone, volume };
		}
		const { audio, tone, volume } = sound.current;
		if (frequency) tone.frequency.setTargetAtTime(frequency, audio.currentTime, 0.01);
		volume.gain.setTargetAtTime(frequency ? LOUDNESS : 0, audio.currentTime, 0.02);
	}, [frequency]);
	useEffect(() => stop, []);
}

function Plot({ tone, rate, heard }) {
	const box = useRef(null);
	const [W, setW] = useState(760);
	useLayoutEffect(() => {
		const measure = () => { if (box.current.clientWidth) setW(box.current.clientWidth); };
		const observer = new ResizeObserver(measure);
		measure();
		observer.observe(box.current);
		return () => observer.disconnect();
	}, []);

	const x = (t) => PAD + (t / SPAN) * (W - 2 * PAD);
	const y = (v) => PAD + ((1 - v) / 2) * (H - PAD - B);
	const wave = (f, t) => Math.cos(2 * Math.PI * f * t);
	const path = (f) => Array.from({ length: 601 }, (_, i) => `${i ? 'L' : 'M'}${x((i / 600) * SPAN).toFixed(1)},${y(wave(f, (i / 600) * SPAN)).toFixed(1)}`).join('');
	const samples = Array.from({ length: Math.floor(SPAN * rate + 1e-9) + 1 }, (_, n) => n / rate);
	return (
		<div ref={box}>
			<svg className="sampling" viewBox={`0 0 ${W} ${H}`} width="100%" role="img" aria-label={`A ${tone} hertz wave with ${rate} samples a second, and the ${heard} hertz wave that fits the samples`}>
				<line x1={PAD} x2={W - PAD} y1={y(0)} y2={y(0)} stroke="var(--border)" />
				<path className="wave-tone" d={path(tone)} />
				<path className="wave-heard" d={path(heard)} />
				{samples.map((t) => <circle key={t} cx={x(t)} cy={y(wave(tone, t))} r={5} />)}
				<g fontSize={12} fill="var(--muted)">
					{[0, 1, 2, 3, 4, 5].map((ms) => <text key={ms} x={x(ms / 1000)} y={H - 6} textAnchor={ms === 0 ? 'start' : ms === 5 ? 'end' : 'middle'}>{ms}{ms === 5 ? ' ms' : ''}</text>)}
				</g>
			</svg>
		</div>
	);
}

const SLIDERS = [['tone', 'Tone', 200, 2000, 20, 'Hz'], ['rate', 'Samples', 1000, 5000, 100, 'a second']];
export const LIMITS = SLIDERS.map(([, , min, max]) => [min, max]);

export default function Sampling() {
	const [set, setSet] = useState({ tone: 1400, rate: 2000 });
	const [playing, setPlaying] = useState(null); // 'tone', 'samples' or null
	const { tone, rate } = set;
	const heard = alias(tone, rate);
	useTone(playing === null ? null : playing === 'tone' ? tone : heard);
	// Don't keep humming in a tab nobody is looking at.
	useEffect(() => {
		const hide = () => { if (document.hidden) setPlaying(null); };
		document.addEventListener('visibilitychange', hide);
		return () => document.removeEventListener('visibilitychange', hide);
	}, []);

	const summary = heard === 0
		? <><b>Silence.</b> Every sample lands on the same part of the wave, so they are all equal.</>
		: 2 * tone > rate
			? <><b>Too slow.</b> A {heard} Hz wave goes through the same samples, so that is what comes back.</>
			: 2 * tone === rate
				? <><b>Right at the limit.</b> Two samples for each wave only work if they don’t land where it crosses zero.</>
				: <><b>Fast enough.</b> With more than two samples for each wave, the tone comes back unchanged.</>;

	return (
		<>
			<div className="legend sampling-legend" aria-hidden="true"><span><i className="tone" />The tone</span><span><i className="heard" />What comes back</span></div>
			<Plot tone={tone} rate={rate} heard={heard} />
			<div className="circuit-sliders sampling-sliders">
				{SLIDERS.map(([key, name, min, max, step, unit]) => (
					<label className="slider" key={key}>
						<span>{name}: <b>{set[key]} {unit}</b></span>
						<input type="range" min={min} max={max} step={step} value={set[key]} aria-valuetext={`${set[key]} ${unit}`}
							onChange={(e) => setSet({ ...set, [key]: Number(e.target.value) })} />
					</label>
				))}
			</div>
			<div className="lab-controls">
				<p className="circuit-summary">{summary}</p>
				<div className="buttons">
					{[['tone', 'Hear the tone'], ['samples', 'Hear the samples']].map(([key, text]) => (
						<button key={key} type="button" className="button" aria-pressed={playing === key} onClick={() => setPlaying(playing === key ? null : key)}>{text}</button>
					))}
				</div>
			</div>
			<Share name="sampling" numbers={[tone, rate]} limits={LIMITS} onOpen={(numbers) => {
				const [newTone, newRate] = numbers.map((x, i) => Math.round(x / SLIDERS[i][4]) * SLIDERS[i][4]); // where the sliders can stop
				setSet({ tone: newTone, rate: newRate });
			}}>Share this tone</Share>
		</>
	);
}
