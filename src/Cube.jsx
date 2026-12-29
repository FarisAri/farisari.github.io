import { useEffect, useMemo, useRef, useState } from 'react';
import Cube3D from './Cube3D';
import CubeSolver from './CubeSolver';
import DamagedLink from './DamagedLink';
import Moves from './Moves';
import OwnMoves from './OwnMoves';
import Page from './Page';
import SolveChart from './SolveChart';
import useArrowKeys from './arrow-keys';
import content from './content';
import { changeList, useSavedList } from './saved-list';
import { COLORS, average, averages, countdown, format, inspectionPenalty, leftOut, stickers, total } from './cube';
import { merge, readFile, writeFile } from './cube-file';
import { parseRaceHash, raceHash } from './race';
import useScrambles from './scrambles';
import { shareLink } from './share';

const PLACEHOLDER = 'D2 R’ U2 F’ L2 B’ D2 R’ U2 F’ L2 B’ D2 R’ U2 F’ L2 B’ D2 R’'.split(' ');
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
	const [moves, nextScramble, setMoves] = useScrambles(); // made in the browser, so everyone gets a different one
	const [flat, setFlat] = useState(false); // the unfolded picture instead of the 3D cube
	const solves = useSavedList(STORAGE);
	const arrowKeys = useArrowKeys({ inOrder: true });
	const groupKeys = useArrowKeys({ inOrder: true });
	const [at, setAt] = useState(null); // the move of the scramble that the 3D cube is at
	const [picked, setPicked] = useState(null); // the solve chosen from the list, by its "at"; null is the latest
	const [group, setGroup] = useState(null); // the average being looked at: { n, end, best }, where end is the "at" of its last solve
	const [deleted, setDeleted] = useState(null); // the last solve deleted, for Undo
	const [fresh, setFresh] = useState(null); // the "at" of the last solve made on this visit
	const [loaded, setLoaded] = useState(null); // what came of loading a file: { text, added }
	const [race, setRace] = useState(null); // the scramble from a link and the time to beat: { scramble, ms }
	const [shared, setShared] = useState(null); // what came of sharing a solve: { at, note }
	const file = useRef(null);
	const [showAll, setShowAll] = useState(false);
	const [phase, setPhase] = useState('idle'); // idle, inspecting, holding, ready, running, stopped
	const [elapsed, setElapsed] = useState(0);
	const [inspect, setInspect] = useState(false); // whether to look at the cube for 15 seconds first
	const [looked, setLooked] = useState(null); // how long so far, in milliseconds, or null
	const pad = useRef(null);
	const timer = useRef({ phase: 'idle' });

	useEffect(() => {
		try { setInspect(localStorage.getItem(INSPECT) === 'yes'); } catch { /* saving is blocked */ }
	}, []);

	useEffect(() => {
		const read = () => {
			const found = parseRaceHash(window.location.hash);
			if (!found) return;
			setRace(found);
			setMoves(found.scramble.split(' '));
		};
		read();
		window.addEventListener('hashchange', read);
		return () => window.removeEventListener('hashchange', read);
	}, [setMoves]);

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
		if (e.detail && e.target.closest('button, .inspect') && window.matchMedia('(hover: hover)').matches) setTimeout(() => pad.current?.focus({ preventScroll: true }));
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
		t.giveUp = () => {
			clearTimeout(t.hold);
			stopLooking();
			go('idle');
		};
		const press = () => {
			if (t.phase === 'running') {
				const ms = performance.now() - t.start;
				cancelAnimationFrame(t.frame);
				setElapsed(ms);
				const at = Date.now();
				save((old) => [...old, { ms, at, penalty: t.penalty, scramble: t.scramble?.join(' ') }]);
				setFresh(at);
				setPicked(null);
				setGroup(null);
				setDeleted(null);
				setLoaded(null);
				nextScramble();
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
				t.scramble = t.moves; // the button for a new one still works during a solve
				t.penalty = t.lookStart ? inspectionPenalty(t.start - t.lookStart) : undefined;
				stopLooking();
				go('running');
				tick();
			} else if (t.phase !== 'running') go(t.lookStart ? 'inspecting' : 'idle');
		};

		// Space works anywhere on the page, except on other buttons and links.
		const elsewhere = (e) => e.target !== pad.current && e.target.closest?.('a, button, input, summary, dialog');
		const keyDown = (e) => {
			if (e.repeat) { if (t.phase !== 'idle' && e.code === 'Space') e.preventDefault(); return; }
			if (t.phase === 'running') {
				e.preventDefault();
				t.key = e.code;
				press();
			} else if (e.code === 'Escape' && t.lookStart) {
				t.giveUp();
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
		// The timer may no longer fill the screen once the finger is up. Without this, the browser would then click what is under it.
		const noClick = (e) => e.preventDefault();
		el.addEventListener('touchend', noClick, { passive: false });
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
			el.removeEventListener('touchend', noClick);
		};
	}, [nextScramble]);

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
	const choose = (at) => { setPicked(at); setGroup(null); };
	const groupEnd = group ? solves.findIndex((solve) => solve.at === group.end) + 1 : 0;
	const grouped = groupEnd && groupEnd >= group.n ? solves.slice(groupEnd - group.n, groupEnd) : null;
	const without = grouped ? leftOut(grouped) : null;
	const listed = (showAll ? solves : solves.slice(-SHOWN)).slice().reverse();
	// The race is on while its scramble is there, and over with the solve of it.
	const racing = race && moves?.join(' ') === race.scramble;
	const raced = race && !racing && last && last.at === fresh && last.scramble === race.scramble;
	const dropLink = () => {
		if (window.location.hash.startsWith('#race=')) window.history.replaceState(window.history.state, '', window.location.pathname);
	};
	const endRace = () => { setRace(null); dropLink(); };
	useEffect(() => { if (raced) dropLink(); }, [raced]);
	const verdict = () => {
		const mine = total(last);
		if (!race.ms) return mine === Infinity ? 'That one didn’t count.' : `You solved it in ${format(mine)}.`;
		if (mine === Infinity) return `${format(race.ms)} is still the time to beat.`;
		const gap = Math.floor(race.ms / 10) - Math.floor(mine / 10); // in hundredths, as the times are shown
		if (!gap) return `A tie, at ${format(mine)}!`;
		return gap > 0 ? `You beat ${format(race.ms)} by ${format(gap * 10)}!` : `${format(race.ms)} was faster, by ${format(-gap * 10)}.`;
	};
	const showLast = last && (phase === 'idle' || phase === 'stopped');

	// Each line of the table: { name, n, now, best, bestEnd, isNew }. n is 1 for a single time.
	const stats = useMemo(() => {
		const times = solves.map(total);
		const now = times.length ? times[times.length - 1] : null;
		const before = times.slice(0, -1).reduce((a, b) => Math.min(a, b), Infinity);
		const best = now === null ? null : Math.min(now, before);
		return [
			{ name: 'Time', n: 1, now, best, bestEnd: times.indexOf(best), isNew: times.length >= 5 && now < before },
			...[5, 12, 100].filter((n) => n < 100 || times.length >= n).map((n) => ({ name: `Average of ${n}`, n, ...averages(solves, n) })),
		];
	}, [solves]);
	const records = last && last.at === fresh ? stats.filter((s) => s.isNew).map((s) => s.name.toLowerCase()) : [];
	const news = records.length ? `Your best ${records.length > 2 ? `${records.slice(0, -1).join(', ')}, and ${records[records.length - 1]}` : records.join(' and ')} yet!` : '';

	// A number in the table, which shows the solve or solves behind it.
	const figure = ({ name, n }, value, end, best) => {
		if (value === null) return format(value);
		const { at } = solves[end];
		const shown = n === 1 ? !grouped && chosen.at === at : Boolean(grouped) && group.n === n && group.best === best;
		return (
			<button type="button" aria-pressed={shown} aria-label={`${best ? 'Best' : 'Latest'} ${name.toLowerCase()}, ${format(value)}`}
				onClick={() => { setPicked(at); setGroup(n === 1 ? null : { n, end: at, best }); }}>{format(value)}</button>
		);
	};

	const download = () => {
		const url = URL.createObjectURL(new Blob([writeFile(solves)], { type: 'text/csv' }));
		const link = Object.assign(document.createElement('a'), { href: url, download: `cube-times-${new Date().toLocaleDateString('sv')}.csv` });
		link.click();
		setTimeout(() => URL.revokeObjectURL(url), 10000);
	};
	const load = async (e) => {
		const [chosenFile] = e.target.files;
		if (!chosenFile) return;
		const text = await chosenFile.text().catch(() => '');
		e.target.value = ''; // so that the same file can be chosen again
		const { solves: found, skipped } = readFile(text);
		let added = [];
		if (found.length) save((old) => { const result = merge(old, found); added = result.added; return result.solves; });
		const had = found.length - added.length;
		setDeleted(null);
		setLoaded({
			added,
			text: !found.length ? 'No solves found in that file. It should be one saved here, or a CSV file from csTimer.'
				: [`Added ${added.length} solve${added.length === 1 ? '' : 's'}.`, had ? `${had} ${had === 1 ? 'was' : 'were'} already here.` : '', skipped ? `${skipped} couldn’t be read.` : ''].filter(Boolean).join(' '),
		});
	};
	const unload = () => {
		save((old) => old.filter((solve) => !loaded.added.includes(solve.at)));
		setLoaded(null);
	};

	const next = [5, 12].find((n) => solves.length < n);
	const toGo = next ? { of: next, left: next - solves.length } : null;

	return (
		<Page title={content.cube.title} intro={content.cube.intro}>
			<div className={`cube ${phase}`} onClick={toTimer}>
				<div className="panel">
					<DamagedLink name="race" what="the scramble" good={(text) => parseRaceHash(`#race=${text}`)} />
					<div className="scramble">
						{/* Before there is a scramble, an unseen one keeps its place. */}
						<p className="scramble-moves" translate="no" style={moves ? undefined : { visibility: 'hidden' }}><Moves moves={moves || PLACEHOLDER} at={at} /></p>
						<button type="button" className="button" onClick={() => { endRace(); nextScramble(); }}>New scramble</button>
					</div>
					{racing || raced ? (
						<p className="race" role="status">
							{raced ? <b>{verdict()}</b> : race.ms ? <>This scramble came with the link. The time to beat is <b>{format(race.ms)}</b>.</> : 'This scramble came with the link.'}
							{raced ? <> <button type="button" className="link-button" onClick={() => setMoves(race.scramble.split(' '))}>Try again</button></> : null}
						</p>
					) : null}
					<details className="notes scramble-notes">
						<summary>What the letters mean</summary>
						<div><p>{content.cube.letters}</p></div>
					</details>
					<OwnMoves showing={moves} onUse={(list) => { endRace(); setMoves(list); }} />
				</div>
				{/* On a touch screen the timer fills the screen during a solve, and this keeps its place on the page. */}
				<div className="timer-place">
					<button type="button" ref={pad} className="timer">
						<span className="visually-hidden">Timer</span>
						<span className="timer-time" translate="no">{looked !== null ? countdown(looked) : phase === 'holding' || phase === 'ready' ? '0.00' : showLast ? format(total(last)) : phase === 'idle' ? '0.00' : format(elapsed)}</span>
						{news && showLast ? <span className="timer-news">{news}</span> : null}
						<span className="timer-help">
							{phase === 'running' ? <><span className="for-keys">Press anything to stop</span><span className="for-touch">Tap anywhere to stop</span></> : phase === 'ready' ? 'Let go to start' : phase === 'holding' ? 'Keep holding…'
								: phase === 'inspecting' ? 'Look at the cube, then hold to get ready'
									: <><span className="for-keys">{inspect ? 'Press Space, or press here, to start looking' : 'Hold Space, or press and hold here'}</span><span className="for-touch">{inspect ? 'Tap here to start looking' : 'Press and hold here'}</span></>}
						</span>
					</button>
				</div>
				<div className="inspect-row">
					<label className="inspect" style={looked === null ? undefined : { visibility: 'hidden' }}><input type="checkbox" checked={inspect} disabled={busy} onChange={toggleInspect} /> 15 seconds to look first, with competition penalties</label>
					{looked !== null ? <button type="button" className="button small" onClick={() => { timer.current.giveUp(); pad.current.focus({ preventScroll: true }); }}>Stop looking</button> : null}
				</div>
				<p className="visually-hidden" role="status">{showLast && last.at === fresh ? `Time: ${format(total(last))}. ${news}` : ''}</p>
				<div className="cube-side">
					<div className="panel">
						<div className="segmented" role="group" aria-label="Picture of the cube">
							<button type="button" aria-pressed={!flat} onClick={() => setFlat(false)}>3D</button>
							<button type="button" aria-pressed={flat} onClick={() => { setFlat(true); setAt(null); }}>Unfolded</button>
						</div>
						{flat ? <CubeNet moves={moves || []} /> : <Cube3D key={moves ? moves.join('') : ''} moves={moves || []} onMove={setAt} />}
					</div>
					<div className="panel">
						{last ? (
							<>
								<table className="cube-stats" aria-label="Latest and best times">
									<thead><tr><td /><th scope="col">Latest</th><th scope="col">Best</th></tr></thead>
									<tbody>
										{stats.map((line) => <tr key={line.name}><th scope="row">{line.name}</th><td>{figure(line, line.now, solves.length - 1, false)}</td><td>{figure(line, line.best, line.bestEnd, true)}</td></tr>)}
									</tbody>
								</table>
								{toGo ? <p className="muted small-text to-go">{toGo.left} more solve{toGo.left === 1 ? '' : 's'} for an average of {toGo.of}.</p> : null}
							</>
						) : (
							<>
								<h2>Your first time</h2>
								<ol className="first-solve">
									<li>Scramble a solved cube with the moves above.</li>
									<li>{inspect ? 'Look at it for up to 15 seconds, then hold the timer and let go to start.' : 'Hold the timer, and let go to start.'}</li>
									<li>Solve it and stop the timer. Your time shows up here.</li>
								</ol>
								<p className="small-text">After five solves you also get an average that leaves out the fastest and the slowest.</p>
							</>
						)}
						{last ? (
							<>
								<div data-keys="Arrow keys move">
									<ol className="solves" translate="no" aria-label="Solves, newest first" {...arrowKeys}>
										{listed.map((s, i) => (
											<li key={s.at}>
												<button type="button" aria-pressed={s === chosen} onClick={() => choose(s.at)}>{format(total(s))}{s.penalty === '+2' ? '+' : ''}<span className="visually-hidden">, solve {solves.length - i}</span></button>
											</li>
										))}
									</ol>
								</div>
								{solves.length > SHOWN ? <button type="button" className="link-button" onClick={() => setShowAll(!showAll)}>{showAll ? `Show the latest ${SHOWN}` : `Show all ${solves.length}`}</button> : null}
								{grouped ? (
									<div className="solve">
										<p><b>{group.best ? 'Best' : 'Latest'} average of {group.n}: {format(average(grouped, group.n))}</b> <span className="muted">Solves {groupEnd - group.n + 1} to {groupEnd}</span></p>
										<div data-keys="Arrow keys move">
											<ol className="solves" translate="no" aria-label="Solves in this average, oldest first" {...groupKeys}>
												{grouped.map((s, i) => (
													<li key={s.at}>
														<button type="button" aria-pressed={s === chosen} onClick={() => setPicked(s.at)}>{without.has(i) ? '(' : ''}{format(total(s))}{s.penalty === '+2' ? '+' : ''}{without.has(i) ? ')' : ''}<span className="visually-hidden">, solve {groupEnd - group.n + 1 + i}{without.has(i) ? ', left out' : ''}</span></button>
													</li>
												))}
											</ol>
										</div>
										<p className="muted small-text">{without.size > 2 ? `The ${without.size / 2} fastest and ${without.size / 2} slowest` : 'The fastest and the slowest'}, in parentheses, don’t count.</p>
									</div>
								) : null}
								<div className="solve">
									<p><b>Solve {solves.indexOf(chosen) + 1}</b> <span className="muted">{new Date(chosen.at).toLocaleString('en-US', { dateStyle: 'medium', timeStyle: 'short' })}</span></p>
									{chosen.scramble ? <p className="solve-scramble" translate="no">{chosen.scramble}</p> : null}
									<div className="buttons">
										<button type="button" className="button small" aria-pressed={chosen.penalty === '+2'} onClick={() => setPenalty('+2')}>+2</button>
										<button type="button" className="button small" aria-pressed={chosen.penalty === 'DNF'} onClick={() => setPenalty('DNF')}>DNF</button>
										{chosen.scramble ? <button type="button" className="button small" onClick={() => setMoves(chosen.scramble.split(' '))}>Scramble again</button> : null}
										<button type="button" className="button small" onClick={remove}>Delete</button>
									</div>
									{chosen.scramble ? (
										<p className="small-text">
											<button type="button" className="link-button" onClick={async () => setShared({ at: chosen.at, note: await shareLink(raceHash(chosen.scramble, total(chosen))) })}>Share it as a race</button>{' '}
											<span className="muted" role="status">{shared?.at === chosen.at ? shared.note : ''}</span>
										</p>
									) : null}
								</div>
							</>
						) : null}
						{deleted ? <p className="small-text" role="status">Deleted {format(total(deleted))}. <button type="button" className="link-button" onClick={undo}>Undo</button></p> : null}
						{loaded ? <p className="small-text" role="status">{loaded.text}{loaded.added.length ? <> <button type="button" className="link-button" onClick={unload}>Undo</button></> : null}</p> : null}
						<p className="muted small-text">
							{solves.length ? `${solves.length} solve${solves.length === 1 ? '' : 's'}. ` : ''}Times are saved only in this browser.{' '}
							{solves.length ? <><button type="button" className="link-button" onClick={download}>Save them to a file</button> or </> : null}
							<button type="button" className="link-button" onClick={() => file.current.click()}>{solves.length ? 'load a file' : 'Load a file'}</button> from here or csTimer.
						</p>
						<input ref={file} type="file" accept=".csv,.txt,text/csv,text/plain" hidden onChange={load} />
					</div>
				</div>
				{solves.length >= 5 ? <div className="panel"><SolveChart solves={solves} /></div> : null}
			</div>
			<CubeSolver scramble={moves} />
		</Page>
	);
}
