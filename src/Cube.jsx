import { useEffect, useRef, useState } from 'react';
import Cube3D from './Cube3D';
import CubeSolver from './CubeSolver';
import Page from './Page';
import SolveChart from './SolveChart';
import content from './content';
import { changeList, useSavedList } from './saved-list';
import { COLORS, average, countdown, format, inspectionPenalty, scramble, stickers, total } from './cube';

const STORAGE = 'cube-solves';
const INSPECT = 'cube-inspection';
const HOLD = 300; // how long to hold before the timer is ready, in milliseconds
const SHOWN = 12; // how many solves to list before "Show all"
const PLACE = { U: [3, 0], L: [0, 3], F: [3, 3], R: [6, 3], B: [9, 3], D: [3, 6] };

function CubeNet({ moves }) {
	return (
		<svg className="cube-net" viewBox="-0.2 -0.2 12.9 9.6" role="img" aria-label="The cube after this scramble, unfolded">
			{stickers(moves).map(({ color, face, col, row }) => (
				<rect key={`${face}${col}${row}`} x={PLACE[face][0] * 1.05 + col} y={PLACE[face][1] * 1.05 + row} width="0.94" height="0.94" rx="0.14"
					fill={COLORS[color]} stroke="#1b1720" strokeWidth="0.06" />
			))}
		</svg>
	);
}

export default function Cube() {
	const [moves, setMoves] = useState(null); // made in the browser, so everyone gets a different one
	const [flat, setFlat] = useState(false); // the unfolded picture instead of the 3D cube
	const solves = useSavedList(STORAGE);
	const [picked, setPicked] = useState(null); // the solve chosen from the list, by its "at"; null is the latest
	const [deleted, setDeleted] = useState(null); // the last solve deleted, for Undo
	const [showAll, setShowAll] = useState(false);
	const [phase, setPhase] = useState('idle'); // idle, inspecting, holding, ready, running, stopped
	const [elapsed, setElapsed] = useState(0);
	const [inspect, setInspect] = useState(false); // whether to look at the cube for 15 seconds first
	const [looked, setLooked] = useState(null); // how long so far, in milliseconds, or null
	const pad = useRef(null);
	const timer = useRef({ phase: 'idle' });

	useEffect(() => {
		setMoves(scramble());
		try { setInspect(localStorage.getItem(INSPECT) === 'yes'); } catch { /* saving is blocked */ }
	}, []);

	const save = (change) => changeList(STORAGE, change);

	// Phones turn their screen off after a while without a touch, which could be in the middle of a solve.
	const busy = phase !== 'idle' && phase !== 'stopped';
	useEffect(() => {
		if (!busy) return undefined;
		const lock = navigator.wakeLock?.request('screen').catch(() => null); // refused when the battery is low
		return () => { lock?.then((held) => held?.release()); };
	}, [busy]);

	const toggleInspect = () => {
		setInspect(!inspect);
		try { localStorage.setItem(INSPECT, inspect ? 'no' : 'yes'); } catch { /* kept until the page is closed */ }
	};
	// After a click on a button or the setting, Space should start the timer and not press it again.
	// A press made with the keyboard has a detail of 0 and leaves the focus where it is. So do phones,
	// where moving it would confuse screen readers.
	const toTimer = (e) => {
		if (e.detail && e.target.closest('button, label') && window.matchMedia('(hover: hover)').matches) setTimeout(() => pad.current?.focus({ preventScroll: true }));
	};
	timer.current.inspect = inspect;
	timer.current.moves = moves;

	// Hold to get ready, let go to start, press anything to stop. With inspection on, a first press
	// starts the 15 seconds.
	useEffect(() => {
		const t = timer.current;
		const go = (next) => { t.phase = next; setPhase(next); };
		const tick = () => {
			setElapsed(performance.now() - t.start);
			t.frame = requestAnimationFrame(tick);
		};
		const look = () => {
			setLooked(performance.now() - t.lookStart);
			t.frame = requestAnimationFrame(look);
		};
		const stopLooking = () => { cancelAnimationFrame(t.frame); t.lookStart = null; setLooked(null); };
		const press = () => {
			if (t.phase === 'running') {
				const ms = performance.now() - t.start;
				cancelAnimationFrame(t.frame);
				setElapsed(ms);
				save((old) => [...old, { ms, at: Date.now(), penalty: t.penalty, scramble: t.moves?.join(' ') }]);
				setPicked(null);
				setDeleted(null);
				setMoves(scramble());
				go('stopped'); // until the key or finger is lifted
			} else if (t.phase === 'idle' && t.inspect) {
				t.phase = 'about to look';
			} else if (t.phase === 'idle' || t.phase === 'inspecting') {
				go('holding');
				t.hold = setTimeout(() => go('ready'), HOLD);
			}
		};
		const release = () => {
			clearTimeout(t.hold);
			if (t.phase === 'about to look') {
				t.lookStart = performance.now();
				go('inspecting');
				look();
			} else if (t.phase === 'ready') {
				t.start = performance.now();
				t.penalty = t.lookStart ? inspectionPenalty(t.start - t.lookStart) : undefined;
				stopLooking();
				go('running');
				tick();
			} else if (t.phase !== 'running') go(t.lookStart ? 'inspecting' : 'idle');
		};

		// Space works anywhere on the page, except on other buttons and links.
		const elsewhere = (e) => e.target !== pad.current && e.target.closest?.('a, button, input, dialog');
		const keyDown = (e) => {
			if (e.repeat) { if (t.phase !== 'idle' && e.code === 'Space') e.preventDefault(); return; }
			if (t.phase === 'running') {
				e.preventDefault();
				t.key = e.code;
				press();
			} else if (e.code === 'Escape' && t.lookStart) {
				clearTimeout(t.hold);
				stopLooking();
				go('idle');
			} else if (e.code === 'Space' && !elsewhere(e)) {
				e.preventDefault();
				t.key = e.code;
				press();
			}
		};
		const keyUp = (e) => { if (e.code === t.key) { e.preventDefault(); t.key = null; release(); } };
		const pointerDown = (e) => {
			if (e.button) return;
			e.preventDefault();
			pad.current.focus({ preventScroll: true });
			pad.current.setPointerCapture(e.pointerId);
			press();
		};
		const cancel = () => { clearTimeout(t.hold); if (t.phase !== 'running') go(t.lookStart ? 'inspecting' : 'idle'); };
		const el = pad.current;
		window.addEventListener('keydown', keyDown);
		window.addEventListener('keyup', keyUp);
		window.addEventListener('blur', cancel);
		el.addEventListener('pointerdown', pointerDown);
		el.addEventListener('pointerup', release);
		el.addEventListener('pointercancel', cancel);
		return () => {
			cancelAnimationFrame(t.frame);
			clearTimeout(t.hold);
			t.phase = 'idle';
			t.lookStart = null;
			window.removeEventListener('keydown', keyDown);
			window.removeEventListener('keyup', keyUp);
			window.removeEventListener('blur', cancel);
			el.removeEventListener('pointerdown', pointerDown);
			el.removeEventListener('pointerup', release);
			el.removeEventListener('pointercancel', cancel);
		};
	}, []);

	const last = solves[solves.length - 1];
	const chosen = solves.find((solve) => solve.at === picked) || last;
	const setPenalty = (penalty) => save((old) => old.map((solve) => (
		solve.at === chosen.at ? { ...solve, penalty: solve.penalty === penalty ? undefined : penalty } : solve
	)));
	const remove = () => {
		save((old) => old.filter((solve) => solve.at !== chosen.at));
		setDeleted(chosen);
		setPicked(null);
	};
	const undo = () => {
		save((old) => [...old, deleted].sort((a, b) => a.at - b.at));
		setPicked(deleted.at);
		setDeleted(null);
	};
	const listed = (showAll ? solves : solves.slice(-SHOWN)).slice().reverse();
	const showLast = last && (phase === 'idle' || phase === 'stopped');
	const best = solves.length ? Math.min(...solves.map(total)) : null;
	const stats = [['Best', best], ['Average of 5', average(solves, 5)], ['Average of 12', average(solves, 12)]];

	return (
		<Page title={content.cube.title} intro={content.cube.intro}>
			<div className={`cube ${phase}`} onClick={toTimer}>
				<div className="panel scramble">
					<p className="scramble-moves">{moves ? moves.join(' ') : '\u00a0'}</p>
					<button type="button" className="button" onClick={() => setMoves(scramble())}>New scramble</button>
				</div>
				<button type="button" ref={pad} className="timer">
					<span className="visually-hidden">Timer</span>
					<span className="timer-time">{looked !== null ? countdown(looked) : phase === 'holding' || phase === 'ready' ? '0.00' : showLast ? format(total(last)) : phase === 'idle' ? '0.00' : format(elapsed)}</span>
					<span className="timer-help">
						{phase === 'running' ? 'Press anything to stop' : phase === 'ready' ? 'Let go to start' : phase === 'holding' ? 'Keep holding…'
							: phase === 'inspecting' ? 'Look at the cube, then hold to get ready' : inspect ? 'Press Space, or press here, to start looking' : 'Hold Space, or press and hold here'}
					</span>
				</button>
				<label className="inspect"><input type="checkbox" checked={inspect} disabled={busy} onChange={toggleInspect} /> 15 seconds to look first, with competition penalties</label>
				<p className="visually-hidden" role="status">{phase === 'stopped' && last ? `Time: ${format(last.ms)}` : ''}</p>
				<div className="cube-side">
					<div className="panel">
						<div className="segmented" role="group" aria-label="Picture of the cube">
							<button type="button" aria-pressed={!flat} onClick={() => setFlat(false)}>3D</button>
							<button type="button" aria-pressed={flat} onClick={() => setFlat(true)}>Unfolded</button>
						</div>
						{flat ? <CubeNet moves={moves || []} /> : <Cube3D key={moves ? moves.join('') : ''} moves={moves || []} />}
					</div>
					<div className="panel">
						<dl className="stats">
							{stats.map(([label, value]) => <div key={label}><dt>{label}</dt><dd>{format(value)}</dd></div>)}
						</dl>
						{last ? (
							<>
								<ol className="solves" aria-label="Solves, newest first">
									{listed.map((s) => (
										<li key={s.at}>
											<button type="button" aria-pressed={s === chosen} onClick={() => setPicked(s.at)}>{format(total(s))}{s.penalty === '+2' ? '+' : ''}</button>
										</li>
									))}
								</ol>
								{solves.length > SHOWN ? <button type="button" className="link-button" onClick={() => setShowAll(!showAll)}>{showAll ? `Show the latest ${SHOWN}` : `Show all ${solves.length}`}</button> : null}
								<div className="solve">
									<p><b>Solve {solves.indexOf(chosen) + 1}</b> <span className="muted">{new Date(chosen.at).toLocaleString('en-US', { dateStyle: 'medium', timeStyle: 'short' })}</span></p>
									{chosen.scramble ? <p className="solve-scramble">{chosen.scramble}</p> : null}
									<div className="buttons">
										<button type="button" className="button small" aria-pressed={chosen.penalty === '+2'} onClick={() => setPenalty('+2')}>+2</button>
										<button type="button" className="button small" aria-pressed={chosen.penalty === 'DNF'} onClick={() => setPenalty('DNF')}>DNF</button>
										{chosen.scramble ? <button type="button" className="button small" onClick={() => setMoves(chosen.scramble.split(' '))}>Scramble again</button> : null}
										<button type="button" className="button small" onClick={remove}>Delete</button>
									</div>
								</div>
							</>
						) : null}
						{deleted ? <p className="small-text" role="status">Deleted {format(total(deleted))}. <button type="button" className="link-button" onClick={undo}>Undo</button></p> : null}
						<p className="muted small-text">{solves.length ? `${solves.length} solve${solves.length === 1 ? '' : 's'}. ` : ''}Times are saved only in this browser.</p>
					</div>
				</div>
				{solves.length >= 5 ? <div className="panel"><h2>Your times</h2><SolveChart solves={solves.slice(-100)} first={Math.max(1, solves.length - 99)} /></div> : null}
			</div>
			<CubeSolver scramble={moves} />
		</Page>
	);
}
