import { lazy, useEffect, useMemo, useRef, useState } from 'react';
import DamagedLink from './DamagedLink';
import External from './External';
import Page from './Page';
import Part from './Part';
import { afterwards, endings, findGames, loadGames, moveCount, numbered, parseGameHash, parsePuzzleHash, usualStart } from './chess-data';
import content from './content';
import { useWidth } from './width';

const Replay = lazy(() => import('./Replay'));
const Play = lazy(() => import('./Play'));
const OpeningBoard = lazy(() => import('./OpeningBoard'));
const Puzzle = lazy(() => import('./Puzzle'));

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const HEAT = [0, 1, 2, 3, 4].map((n) => `var(--heat-${n})`);
const LEGEND = ['No games', '1–2 games', '3–5 games', '6–9 games', '10+ games'];
const level = (n) => (n === 0 ? 0 : n <= 2 ? 1 : n <= 5 ? 2 : n <= 9 ? 3 : 4);

const SECTIONS = [['games', 'Games played'], ['find', 'Find a game'], ['watch', 'Watch a game'], ['puzzles', 'Find the checkmate'], ['play', 'Play against my moves'], ['rating', 'Rating'], ['openings', 'Openings'], ['endings', 'How games go']];

const dayKey = (d) => `${d.getFullYear()}-${d.getMonth()}-${d.getDate()}`;
const fmtDate = (d) => `${MONTHS[d.getMonth()]} ${d.getDate()}, ${d.getFullYear()}`;
const capitalize = (s) => s[0].toUpperCase() + s.slice(1);
const plural = (n, word) => `${n} ${word}${n === 1 ? '' : 's'}`;

function record(games) {
	const count = (outcome) => games.filter((g) => g.outcome === outcome).length;
	return { win: count('win'), draw: count('draw'), loss: count('loss') };
}

function describe(g) {
	return [g.white ? 'White' : 'Black', g.type, g.reason && `by ${g.reason}`, g.opening].filter(Boolean).join(' · ');
}

// "about" gives the small text after the opponent.
function GameList({ title, games, onWatch, about = describe }) {
	return (
		<div className="day">
			{title ? <h3>{title}</h3> : null}
			<ul>
				{games.map((g) => (
					<li key={g.url || g.time}>
						<span className={`outcome ${g.outcome}`}>{capitalize(g.outcome)}</span>
						<span className="against">vs <b>{g.opponent}</b> ({g.opponentRating})<span className="for-wide muted"> ·</span></span>{' '}
						<span className="game-details muted">{about(g)}</span>
						{g.moves ? <button type="button" className="link-button" onClick={() => onWatch(g)}>watch</button> : null}
					</li>
				))}
			</ul>
		</div>
	);
}

function Heatmap({ games, onWatch }) {
	const [tip, setTip] = useState(null);
	const [selected, setSelected] = useState(null);
	// null shows the last twelve months. If there are no games in those, it starts with the last year that has some.
	const [year, setYear] = useState(() => {
		const latest = Math.max(...games.map((g) => g.time));
		return Date.now() - latest < 365 * 24 * 3600 * 1000 || !games.length ? null : new Date(latest).getFullYear();
	});
	const scroller = useRef(null);

	const byDay = {};
	games.forEach((g) => {
		const k = dayKey(new Date(g.time));
		(byDay[k] = byDay[k] || []).push(g);
	});

	// Week-columns with Sunday at the top, like GitHub: 53 of them ending this week, or a calendar year.
	const today = new Date(); today.setHours(0, 0, 0, 0);
	const start = year ? new Date(year, 0, 1) : new Date(today);
	if (!year) start.setDate(today.getDate() - (52 * 7 + today.getDay()));
	const end = year ? new Date(year, 11, 31) : today;
	const years = [...new Set(games.map((g) => new Date(g.time).getFullYear()))].filter((y) => y < today.getFullYear()).sort((a, b) => b - a);
	const show = (y) => { setYear(y); setSelected(null); setTip(null); };
	const when = year ? `in ${year}` : 'in the last 12 months';
	const CELL = 11, GAP = 3, STEP = CELL + GAP, LEFT = 30, TOP = 18;
	const cells = [];
	const monthLabels = [];
	let total = 0;
	for (let i = 0; ; i++) {
		const d = new Date(start); d.setDate(start.getDate() + i);
		if (d > end) break;
		const row = d.getDay(), col = (i + start.getDay() - row) / 7;
		const n = (byDay[dayKey(d)] || []).length;
		total += n;
		cells.push({ d, n, x: LEFT + col * STEP, y: TOP + row * STEP });
		if (d.getDate() === 1 && (year || col < 52)) monthLabels.push({ x: LEFT + col * STEP, text: MONTHS[d.getMonth()] });
	}
	const width = Math.max(LEFT + 53 * STEP, cells.at(-1).x + STEP), height = TOP + 7 * STEP;
	const selectedCell = selected && cells.find((c) => dayKey(c.d) === dayKey(selected));

	// Arrow keys move the selected day, for people not using a mouse.
	const onKeyDown = (e) => {
		const move = { ArrowLeft: -7, ArrowRight: 7, ArrowUp: -1, ArrowDown: 1 }[e.key];
		if (!move) return;
		e.preventDefault();
		const d = new Date(selected || end);
		if (selected) d.setDate(d.getDate() + move);
		if (d >= start && d <= end) setSelected(d);
	};

	useEffect(() => {
		scroller.current.scrollLeft = year ? 0 : scroller.current.scrollWidth;
	}, [year]);
	// On a narrow screen the arrow keys can reach a day that is out of sight.
	useEffect(() => {
		const el = scroller.current;
		if (!selectedCell) return;
		if (selectedCell.x < el.scrollLeft + LEFT) el.scrollLeft = selectedCell.x - LEFT;
		else if (selectedCell.x + STEP > el.scrollLeft + el.clientWidth) el.scrollLeft = selectedCell.x + STEP - el.clientWidth;
	}, [selected]); // eslint-disable-line

	return (
		<>
			<div className="rating-head">
				<h2>Games played</h2>
				{years.length ? (
					<div className="segmented" role="group" aria-label="Year">
						{[null, ...years].map((y) => <button key={y || 'last'} type="button" aria-pressed={year === y} onClick={() => show(y)}>{y || 'Last 12 months'}</button>)}
					</div>
				) : null}
			</div>
			<p role="status"><b>{total}</b> {total === 1 ? 'game' : 'games'} {when}</p>
			<div ref={scroller} className="heatmap">
				<svg viewBox={`0 0 ${width} ${height}`} style={{ width: `calc(${width} * var(--px))` }} role="img" tabIndex={0} onKeyDown={onKeyDown}
					aria-label={`Chess games per day: ${total} ${when}. Use the arrow keys to pick a day.`}>
					<g fontSize={11} fill="var(--muted)">
						{monthLabels.map((m) => <text key={m.x} x={m.x} y={10}>{m.text}</text>)}
						{[['Mon', 1], ['Wed', 3], ['Fri', 5]].map(([t, r]) => <text key={t} x={0} y={TOP + r * STEP + CELL - 1}>{t}</text>)}
					</g>
					{cells.map((c) => (
						<rect key={`${c.x}-${c.y}`} x={c.x} y={c.y} width={CELL} height={CELL} rx={2} fill={HEAT[level(c.n)]}
							onClick={() => setSelected(c === selectedCell ? null : c.d)}
							onMouseEnter={(e) => {
								const b = e.target.getBoundingClientRect();
								setTip({ x: b.left + b.width / 2, y: b.top, text: `${c.n === 0 ? 'No games' : plural(c.n, 'game')} on ${fmtDate(c.d)}` });
							}}
							onMouseLeave={() => setTip(null)} />
					))}
					{selectedCell ? (
						<rect x={selectedCell.x - 2} y={selectedCell.y - 2} width={CELL + 4} height={CELL + 4} rx={3}
							fill="none" stroke="var(--text)" strokeWidth={1.5} pointerEvents="none" />
					) : null}
				</svg>
			</div>
			<div className="legend">
				<span>Less</span>
				{HEAT.map((color, i) => <i key={color} title={LEGEND[i]} style={{ background: color }} />)}
				<span>More</span>
			</div>
			<div aria-live="polite">{selected
				? <GameList title={`${fmtDate(selected)}: ${plural((byDay[dayKey(selected)] || []).length, 'game')}`} games={(byDay[dayKey(selected)] || []).slice().reverse()} onWatch={onWatch} />
				: <p className="muted">Choose a day to see its games.</p>}</div>
			{tip ? <div className="tip" style={{ position: 'fixed', zIndex: 10, left: tip.x, top: tip.y - 8, transform: 'translate(-50%, -100%)' }}>{tip.text}</div> : null}
		</>
	);
}

const FOUND = 8; // games to list before "Show more"

function FindGame({ games, onWatch }) {
	const [words, setWords] = useState('');
	const [shown, setShown] = useState(FOUND);
	const found = findGames(games, words);
	const { win, draw, loss } = record(found);
	return (
		<section className="panel" id="find">
			<h2>Find a game</h2>
			<label className="find">
				<span className="muted">Played me on chess.com? Type your username. The name of an opening works too.</span>
				<input type="search" value={words} autoComplete="off" autoCapitalize="none" spellCheck="false" enterKeyHint="search"
					onChange={(e) => { setWords(e.target.value); setShown(FOUND); }} />
			</label>
			<p className="find-count" role="status">{!words.trim() ? '' : found.length ? <><b>{plural(found.length, 'game')}.</b> I won {win}, drew {draw}, and lost {loss}.</> : 'No games with that name.'}</p>
			{found.length ? <GameList games={found.slice(0, shown)} onWatch={onWatch} about={(g) => [fmtDate(new Date(g.time)), describe(g)].join(' · ')} /> : null}
			{found.length > shown ? <button type="button" className="link-button" onClick={() => setShown(shown + 5 * FOUND)}>Show more</button> : null}
		</section>
	);
}

// "selected" is the game picked by a press or with the arrow keys, if it is among these.
function RatingChart({ games, label, selected, onSelect }) {
	const [hover, setHover] = useState(null);
	const box = useRef(null);
	const W = useWidth(box, 860);

	const H = W < 500 ? 220 : 300, L = 44, R = 16, T = 16, B = 28;
	const t0 = games[0].time, t1 = games[games.length - 1].time;
	const ratings = games.map((g) => g.rating);
	const lo = Math.floor((Math.min(...ratings) - 20) / 50) * 50;
	const rawHi = Math.ceil((Math.max(...ratings) + 20) / 50) * 50;
	const yStep = Math.max(50, Math.ceil((rawHi - lo) / 5 / 50) * 50);
	const hi = lo + Math.ceil((rawHi - lo) / yStep) * yStep;
	const x = (t) => L + ((t - t0) / Math.max(t1 - t0, 1)) * (W - L - R);
	const y = (r) => T + (1 - (r - lo) / (hi - lo)) * (H - T - B);

	const yTicks = [];
	for (let v = lo; v <= hi; v += yStep) yTicks.push(v);

	// x ticks: month starts, thinned to at most ~7 labels
	const allMonths = [];
	const d = new Date(t0); d.setDate(1); d.setHours(0, 0, 0, 0); d.setMonth(d.getMonth() + 1);
	while (d.getTime() <= t1) { allMonths.push(new Date(d)); d.setMonth(d.getMonth() + 1); }
	const every = Math.max(1, Math.ceil(allMonths.length / (W < 500 ? 4 : 7)));
	const xTicks = allMonths.filter((_, i) => i % every === 0);
	const multiYear = new Date(t0).getFullYear() !== new Date(t1).getFullYear();

	const path = games.map((g, i) => `${i ? 'L' : 'M'}${x(g.time).toFixed(1)},${y(g.rating).toFixed(1)}`).join('');

	// The game closest to the pointer. When several are as close from side to side, the height decides.
	const closest = (e) => {
		const b = e.currentTarget.getBoundingClientRect();
		const px = ((e.clientX - b.left) / b.width) * W, py = ((e.clientY - b.top) / b.height) * H;
		const far = (g) => Math.hypot(x(g.time) - px, (y(g.rating) - py) / 20);
		return games.reduce((best, g) => (far(g) < far(best) ? g : best));
	};
	const onKeyDown = (e) => {
		const at = games.indexOf(selected), last = games.length - 1;
		const next = { ArrowLeft: at < 0 ? last : at - 1, ArrowRight: at < 0 ? last : at + 1, Home: 0, End: last }[e.key];
		if (next === undefined || e.ctrlKey || e.metaKey || e.altKey) return;
		e.preventDefault();
		onSelect(games[Math.max(0, Math.min(last, next))]);
	};
	const point = games.includes(hover) ? hover : games.includes(selected) ? selected : null;
	const peak = games.reduce((top, g) => (g.rating > top.rating ? g : top));

	return (
		<div ref={box} style={{ position: 'relative' }}>
			<svg className="rating-chart" viewBox={`0 0 ${W} ${H}`} width="100%" role="img" tabIndex={0}
				aria-label={`${label} rating from ${ratings[0]} to ${ratings[ratings.length - 1]}, with a high of ${peak.rating}. Use the arrow keys to pick a game.`}
				onPointerMove={(e) => setHover(closest(e))} onPointerLeave={() => setHover(null)} onClick={(e) => onSelect(closest(e))} onKeyDown={onKeyDown}>
				<g fontSize={12} fill="var(--muted)">
					{yTicks.map((v) => (
						<g key={v}>
							<line x1={L} x2={W - R} y1={y(v)} y2={y(v)} stroke="var(--border)" strokeWidth={1} />
							<text x={L - 8} y={y(v) + 4} textAnchor="end">{v}</text>
						</g>
					))}
					{xTicks.map((m) => (
						<text key={m.getTime()} x={x(m.getTime())} y={H - 8} textAnchor="middle">
							{MONTHS[m.getMonth()]}{multiYear && (m.getMonth() === 0 || m === xTicks[0]) ? ` ’${String(m.getFullYear()).slice(2)}` : ''}
						</text>
					))}
				</g>
				<path d={path} fill="none" stroke="var(--accent)" strokeWidth={2} strokeLinejoin="round" strokeLinecap="round" />
				<circle cx={x(peak.time)} cy={y(peak.rating)} r={3.5} fill="var(--accent)" />
				<text x={Math.min(W - R - 12, Math.max(L + 12, x(peak.time)))} y={y(peak.rating) - 9} textAnchor="middle" fontSize={13} fontWeight={600} fill="var(--text)">{peak.rating}</text>
				{point ? (
					<g>
						<line x1={x(point.time)} x2={x(point.time)} y1={T} y2={H - B} stroke="var(--muted)" strokeWidth={1} strokeDasharray="3 3" />
						<circle cx={x(point.time)} cy={y(point.rating)} r={5} fill="var(--accent)" stroke="var(--panel)" strokeWidth={2} />
					</g>
				) : null}
			</svg>
			{point ? (
				<div className="tip" style={{
					position: 'absolute', top: 0, left: `${(x(point.time) / W) * 100}%`,
					transform: `translateX(${x(point.time) > W * 0.6 ? '-105%' : '5%'})`,
				}}><b>{point.rating}</b> · {fmtDate(new Date(point.time))}</div>
			) : null}
		</div>
	);
}

const RECENT = 90; // days

function Rating({ games, onWatch }) {
	// Time controls with enough games to draw a line, most played first.
	const byType = {};
	games.forEach((g) => { (byType[g.type] = byType[g.type] || []).push(g); });
	const types = Object.keys(byType).filter((t) => byType[t].length > 1).sort((a, b) => byType[b].length - byType[a].length);
	const [picked, setPicked] = useState(types.includes('rapid') ? 'rapid' : types[0]);
	const [zoomed, setZoomed] = useState(false); // only the last few months
	const [chosen, setChosen] = useState(null);

	if (!picked) return <><h2>Rating</h2><p className="muted">Not enough games yet.</p></>;
	const list = byType[picked];
	const recent = list.filter((g) => g.time > Date.now() - RECENT * 24 * 3600 * 1000);
	const canZoom = recent.length > 1 && recent.length < list.length;
	const drawn = zoomed && canZoom ? recent : list;
	const selected = chosen && drawn.find((g) => g.url === chosen.url); // by address, because newer games may replace these
	const { win, draw, loss } = record(list);
	const stats = [
		['Current', list[list.length - 1].rating],
		['Peak', Math.max(...list.map((g) => g.rating))],
		['Games', list.length],
		['Won / drawn / lost', `${win} / ${draw} / ${loss}`],
		['Longest win streak', highlights(list).streak],
	];
	return (
		<>
			<div className="rating-head">
				<h2>{capitalize(picked)} rating</h2>
				{types.length > 1 ? (
					<div className="segmented" role="group" aria-label="Time control">
						{types.map((t) => <button key={t} type="button" aria-pressed={t === picked} onClick={() => setPicked(t)}>{capitalize(t)}</button>)}
					</div>
				) : null}
			</div>
			<dl className="stats">
				{stats.map(([label, value]) => <div key={label}><dt>{label}</dt><dd>{value}</dd></div>)}
			</dl>
			{canZoom ? (
				<div className="segmented rating-range" role="group" aria-label="Time shown">
					{[[false, 'All'], [true, `Last ${RECENT} days`]].map(([value, label]) => <button key={label} type="button" aria-pressed={zoomed === value} onClick={() => setZoomed(value)}>{label}</button>)}
				</div>
			) : null}
			<RatingChart key={picked} games={drawn} label={capitalize(picked)} selected={selected} onSelect={setChosen} />
			<div className="rating-game" aria-live="polite">{selected
				? <GameList games={[selected]} onWatch={onWatch} about={(g) => [`${g.rating} after this game`, fmtDate(new Date(g.time)), g.white ? 'White' : 'Black', g.reason && `by ${g.reason}`].filter(Boolean).join(' · ')} />
				: <p className="muted">Choose a point to see its game.</p>}</div>
		</>
	);
}

// The longest run of wins, and the best opponent beaten over the board (not because they left).
function highlights(games) {
	let run = 0, streak = 0;
	games.forEach((g) => {
		run = g.outcome === 'win' ? run + 1 : 0;
		streak = Math.max(streak, run);
	});
	const wins = games.filter((g) => g.outcome === 'win' && g.reason !== 'abandonment' && g.moves);
	const best = wins.reduce((top, g) => (!top || g.opponentRating > top.opponentRating ? g : top), null);
	return { streak, best };
}

function GameReplay({ games, picked, start, onPick, panel, lost }) {
	const played = useMemo(() => games.filter((g) => g.moves), [games]);
	const latest = played.at(-1);
	const { best } = useMemo(() => highlights(games), [games]);
	const game = picked || latest;
	if (!game) return null;
	const place = played.findIndex((g) => g.url === game.url);
	// Once someone uses the board, it stays on this game, even if a newer one arrives.
	const keep = () => { if (!picked) onPick(game); };
	const choices = [['Latest game', latest], ['Best win', best]].filter(([, g]) => g);
	return (
		<section className="panel" id="watch" ref={panel} tabIndex={-1} aria-label="Game replay" onClickCapture={keep} onKeyDownCapture={keep}>
			<div className="rating-head">
				<h2>Watch a game</h2>
				<div className="segmented" role="group" aria-label="Game">
					{choices.map(([label, g]) => <button key={label} type="button" aria-pressed={g.url === game.url} onClick={() => onPick(g)}>{label}</button>)}
				</div>
			</div>
			<DamagedLink name="watch" what="the game" good={(text) => parseGameHash(`#watch=${text}`)} />
			<div role="status">{lost ? <p className="damaged">The game in this link isn’t here. It may be too new, or the link may be cut short. {picked ? null : 'This is my latest game instead.'}</p> : null}</div>
			{place >= 0 ? (
				<div className="game-steps small-text">
					<button type="button" className="link-button" disabled={place === 0} onClick={() => onPick(played[place - 1])}>← Earlier game</button>
					<button type="button" className="link-button" disabled={place === played.length - 1} onClick={() => onPick(played[place + 1])}>Later game →</button>
					<span className="muted">{(place + 1).toLocaleString('en-US')} of {played.length.toLocaleString('en-US')}</span>
				</div>
			) : null}
			<p className="replay-title" aria-live="polite">
				<b className={`outcome ${game.outcome}`}>{capitalize(game.outcome)}</b> vs <b>{game.opponent}</b> ({game.opponentRating}), {fmtDate(new Date(game.time))}
				<span className="muted"> · {describe(game)}</span>
				{game.url ? <> · <External href={game.url}>chess.com</External></> : null}
			</p>
			<Part loading="Setting up the board…">
				<Replay key={`${game.url || game.time} ${start.link}`} game={game} start={start.ply} />
			</Part>
		</section>
	);
}

function Puzzles({ games, checking, onWatch }) {
	const mates = games.filter((g) => g.outcome === 'win' && g.reason === 'checkmate' && g.moves);
	if (mates.length === 0) return null;
	return (
		<section className="panel" id="puzzles">
			<h2>Find the checkmate</h2>
			<DamagedLink name="puzzles" what="the puzzle" good={(text) => { const wanted = parsePuzzleHash(`#puzzles=${text}`); return wanted && (checking || mates.some((g) => g.url?.endsWith(`/${wanted.id}`))); }} />
			<Part loading="Setting up the board…">
				<Puzzle games={mates} onWatch={onWatch} />
			</Part>
		</section>
	);
}

function PlayMe({ games }) {
	const played = games.filter((g) => g.moves);
	if (played.length === 0) return null;
	return (
		<section className="panel" id="play" tabIndex={-1} aria-label="Play against my moves">
			<h2>Play against my moves</h2>
			<Part loading="Setting up the board…">
				<Play games={played} />
			</Part>
		</section>
	);
}

const Key = () => (
	<div className="key">
		<span><i className="win" />Won</span><span><i className="draw" />Drawn</span><span><i className="loss" />Lost</span>
	</div>
);

// Groups of games, each with a bar of how they went. "groups" is [[name, games], ...].
function Records({ title, groups, chosen, onChoose }) {
	return (
		<div>
			<h3>{title}</h3>
			{groups.length === 0 ? <p className="muted">No games yet.</p> : null}
			<ul>
				{groups.map(([name, list]) => {
					const { win, draw, loss } = record(list);
					return (
						<li key={name}>
							<div className="opening-line">
								<button type="button" className="link-button" aria-expanded={chosen === name} onClick={() => onChoose(chosen === name ? null : name)}>{name}</button>
								<span className="muted">{draw === list.length ? plural(draw, 'game') : `won ${win} of ${list.length}`}</span>
							</div>
							<div className="bar" role="img" aria-label={`${win} won, ${draw} drawn, ${loss} lost`} title={`${win} won, ${draw} drawn, ${loss} lost`}>
								{[['win', win], ['draw', draw], ['loss', loss]].map(([key, n]) => (n ? <span key={key} className={key} style={{ flexGrow: n }} /> : null))}
							</div>
						</li>
					);
				})}
			</ul>
		</div>
	);
}

// The five openings played most in these games.
function mostPlayed(games) {
	const byName = {};
	games.forEach((g) => { (byName[g.opening] = byName[g.opening] || []).push(g); });
	return Object.entries(byName).sort((a, b) => b[1].length - a[1].length).slice(0, 5);
}

const LATEST = 6; // games to list for an opening, or for a way to end

function Openings({ games, onWatch }) {
	const [chosen, setChosen] = useState(null); // { white, opening }
	const named = games.filter((g) => g.opening);
	const same = useMemo(() => (chosen ? games.filter((g) => g.opening === chosen.opening && g.white === chosen.white && g.moves) : []), [games, chosen]);
	const start = useMemo(() => usualStart(same), [same]);
	if (named.length === 0) return null;
	return (
		<section className="panel" id="openings">
			<h2>Most played openings</h2>
			<Key />
			<div className="openings">
				{[true, false].map((white) => (
					<Records key={white} title={white ? 'As White' : 'As Black'} groups={mostPlayed(named.filter((g) => g.white === white))}
						chosen={chosen?.white === white ? chosen.opening : null} onChoose={(opening) => setChosen(opening && { white, opening })} />
				))}
			</div>
			<div aria-live="polite">{chosen
				? (
					<div className={start.moves.length ? 'opening-chosen' : undefined}>
						{start.moves.length ? (
							<div className="opening-start">
								<Part place={<div className="board" />}><OpeningBoard moves={start.moves} white={chosen.white} /></Part>
								<p><b>{numbered(start.moves)}</b> <span className="muted">{start.count === same.length ? (same.length === 1 ? 'How my one game started.' : `How all ${same.length} games started.`) : `How ${start.count} of ${same.length} games started.`}</span></p>
							</div>
						) : null}
						<GameList title={`${chosen.opening} as ${chosen.white ? 'White' : 'Black'}, latest games`} games={same.slice(-LATEST).reverse()} onWatch={onWatch}
							about={(g) => [fmtDate(new Date(g.time)), g.type, g.reason && `by ${g.reason}`].filter(Boolean).join(' · ')} />
					</div>
				)
				: <p className="muted">Choose an opening to see how it starts, and games with it.</p>}</div>
		</section>
	);
}

function Endings({ games, onWatch }) {
	const [chosen, setChosen] = useState(null); // the name of a group; no two are the same
	const { lengths, ways, longest, quickest } = useMemo(() => endings(games), [games]);
	const { groups: before, afterWin, afterLoss } = useMemo(() => afterwards(games), [games]);
	if (!longest) return null;
	const same = [...lengths, ...ways, ...before].find(([name]) => name === chosen)?.[1].filter((g) => g.moves) || [];
	const watch = (g) => <button type="button" className="link-button" onClick={() => onWatch(g)}>{plural(moveCount(g), 'move')}</button>;
	return (
		<section className="panel" id="endings">
			<h2>How my games go</h2>
			<p>My longest game took {watch(longest)}{quickest ? <>, and my quickest checkmate <span className="moves-example">{watch(quickest)}.</span></> : '.'}</p>
			<Key />
			<div className="openings">
				<Records title="By length" groups={lengths} chosen={chosen} onChoose={setChosen} />
				<Records title="By ending" groups={ways} chosen={chosen} onChoose={setChosen} />
				<Records title="By the game before" groups={before} chosen={chosen} onChoose={setChosen} />
				<div className="before-note">
					{afterWin === null || afterLoss === null ? null : <p>Right after a win I win {afterWin}% of my games. Right after a loss it’s {afterLoss}%.</p>}
					<p className="muted">A break is more than an hour between the end of one game and the end of the next.</p>
				</div>
			</div>
			<div aria-live="polite">{same.length
				? <GameList title={`${chosen}, latest games`} games={same.slice(-LATEST).reverse()} onWatch={onWatch}
					about={(g) => [fmtDate(new Date(g.time)), plural(moveCount(g), 'move'), g.reason && `by ${g.reason}`].filter(Boolean).join(' · ')} />
				: <p className="muted">Choose a line to see games like it.</p>}</div>
		</section>
	);
}

// The games, for a visitor who looks at another page and comes back. With them the page is as long as it
// was from the start, so the browser can go back to the same place on it.
let kept = null; // { games, asOf }

export default function Chess() {
	const username = content.chess.username;
	const [games, setGames] = useState(kept?.games || null);
	const [error, setError] = useState(null);
	const [asOf, setAsOf] = useState(kept?.asOf || null); // set when these are saved games, because chess.com didn't answer
	const [checking, setChecking] = useState(true); // whether chess.com is still being asked
	const jumped = useRef(Boolean(kept)); // whether the page has gone to the section in its address
	const [progress, setProgress] = useState(null); // [months loaded, months in all]
	const [picked, setPicked] = useState(null);
	const replay = useRef(null);
	const [start, setStart] = useState({ ply: 0, link: 0 }); // the move to open the game at, and how many links were opened
	const [wanted, setWanted] = useState(null); // the game a shared link asks for, until it is found
	const pick = (g) => { setPicked(g); setStart((old) => ({ ...old, ply: 0 })); setWanted(null); };
	const watch = (g, ply = 0) => {
		pick(g);
		if (ply) setStart((old) => ({ ply, link: old.link + 1 })); // also when this game is on the board already
		replay.current.scrollIntoView({ block: 'start' });
		replay.current.focus({ preventScroll: true });
	};

	const load = () => {
		setError(null);
		setProgress(null);
		setChecking(true);
		loadGames(username, (done, all) => setProgress([done, all]), (saved) => setGames((now) => now || saved))
			.then((loaded) => { kept = loaded; setGames(loaded.games); setAsOf(loaded.asOf); })
			.catch(setError)
			.finally(() => setChecking(false));
	};
	useEffect(load, [username]); // eslint-disable-line

	useEffect(() => {
		const read = () => setWanted(parseGameHash(window.location.hash));
		read();
		window.addEventListener('hashchange', read);
		return () => window.removeEventListener('hashchange', read);
	}, []);
	// Looks again when newer games arrive, since the link may be to one of those.
	useEffect(() => {
		const game = wanted && games?.find((g) => g.moves && g.url?.endsWith(`/${wanted.id}`));
		if (!game) return;
		setPicked(game);
		setStart((old) => ({ ply: wanted.ply, link: old.link + 1 }));
		setWanted(null);
		if (jumped.current) replay.current.scrollIntoView(); // else the effect below does
	}, [wanted, games]);

	// The sections appear only once the games are here, so a link such as /chess#play has to
	// wait for them, and for the boards above it to take up their space.
	useEffect(() => {
		const target = games && window.location.hash && document.getElementById(window.location.hash.slice(1).split('=')[0]);
		if (!target || jumped.current) return undefined;
		let frame;
		const jump = () => {
			if (document.querySelector('.replay-loading')) { frame = requestAnimationFrame(jump); return; }
			jumped.current = true; // only once, not again when newer games arrive
			target.scrollIntoView();
		};
		frame = requestAnimationFrame(jump);
		return () => cancelAnimationFrame(frame);
	}, [games]);

	return (
		<Page title="Chess ♟️" intro={
			<>My games on <External href={`https://www.chess.com/member/${username}`}>chess.com ({username})</External>, updated automatically.</>
		}>
			{error ? (
				<div role="alert">
					<p className="muted">Couldn't load my games from chess.com.</p>
					<div className="buttons retry"><button type="button" className="button" onClick={load}>Try again</button></div>
				</div>
			) : null}
			{games ? (
				<p className="muted chess-note" role="status">
					{checking ? 'Checking chess.com for new games…' : asOf ? `chess.com didn't answer, so these are my games up to ${fmtDate(new Date(asOf))}.` : 'Up to date with chess.com.'}
				</p>
			) : null}
			{!games && !error ? <div role="status" className="loading"><span className="spinner" />Loading games from chess.com…{progress ? <span aria-hidden="true">{progress[0]} of {progress[1]} months</span> : null}</div> : null}
			{games ? (
				<div className="chess stack">
					<nav className="filters" aria-label="Sections">
						{SECTIONS.map(([id, label]) => <a key={id} href={`#${id}`}>{label}</a>)}
					</nav>
					<section className="panel" id="games">
						<Heatmap games={games} onWatch={watch} />
					</section>
					<FindGame games={games} onWatch={watch} />
					<GameReplay games={games} picked={picked} start={start} onPick={pick} panel={replay} lost={Boolean(wanted) && !checking} />
					<Puzzles games={games} checking={checking} onWatch={watch} />
					<PlayMe games={games} />
					<section className="panel" id="rating"><Rating games={games} onWatch={watch} /></section>
					<Openings games={games} onWatch={watch} />
					<Endings games={games} onWatch={watch} />
				</div>
			) : null}
		</Page>
	);
}
