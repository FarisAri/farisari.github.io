import React from 'react';
import Box from '@mui/material/Box';
import Typography from '@mui/material/Typography';
import Paper from '@mui/material/Paper';
import CircularProgress from '@mui/material/CircularProgress';
import Page from './Page';
import content from './content';

// Games come straight from the public chess.com API, in the visitor's browser,
// so this page updates on its own.

const API = 'https://api.chess.com/pub/player/';
const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

// Heatmap: the site's purple, light -> dark. Empty days use a warm gray that sits on the page color.
const EMPTY = '#e7e3da';
const SHADES = ['#cdb3e0', '#9d6fc0', '#6a2f93', '#40045c'];
const level = (n) => (n === 0 ? -1 : n <= 2 ? 0 : n <= 5 ? 1 : n <= 9 ? 2 : 3);
const LEGEND = ['No games', '1–2 games', '3–5 games', '6–9 games', '10+ games'];

const INK = '#2c2c2c';
const MUTED = '#6b6b6b';
const GRID = '#e4e0d8';
const ACCENT = '#40045c';

const dayKey = (d) => `${d.getFullYear()}-${d.getMonth()}-${d.getDate()}`;
const fmtDate = (d) => `${MONTHS[d.getMonth()]} ${d.getDate()}, ${d.getFullYear()}`;

// Tries a second time after a short wait, since chess.com sometimes turns away a quick run of requests.
async function fetchJSON(url, retries = 1) {
	try {
		const r = await fetch(url);
		if (!r.ok) throw new Error(`${r.status} ${url}`);
		return await r.json();
	} catch (e) {
		if (retries === 0) throw e;
		await new Promise((resolve) => setTimeout(resolve, 1500));
		return fetchJSON(url, retries - 1);
	}
}

// Fetch every monthly archive, a few at a time (chess.com rate-limits parallel requests).
async function loadGames(username) {
	const { archives } = await fetchJSON(`${API}${username.toLowerCase()}/games/archives`);
	const games = [];
	let next = 0;
	const worker = async () => {
		while (next < archives.length) {
			const url = archives[next++];
			const data = await fetchJSON(url);
			games.push(...(data.games || []));
		}
	};
	await Promise.all([worker(), worker(), worker()]);
	return games.filter((g) => g.rules === 'chess' && g.end_time).sort((a, b) => a.end_time - b.end_time);
}

function Tooltip({ tip }) {
	if (!tip) return null;
	return (
		<div style={{
			position: 'fixed', left: tip.x, top: tip.y - 10, transform: 'translate(-50%, -100%)',
			background: INK, color: '#fff', padding: '4px 8px', borderRadius: 4, fontSize: 13,
			pointerEvents: 'none', whiteSpace: 'nowrap', zIndex: 10,
		}}>{tip.text}</div>
	);
}

const DRAWS = ['agreed', 'repetition', 'stalemate', 'insufficient', '50move', 'timevsinsufficient'];
const HOW = {
	checkmated: 'checkmate', resigned: 'resignation', timeout: 'time', abandoned: 'abandonment',
	agreed: 'agreement', repetition: 'repetition', stalemate: 'stalemate', insufficient: 'insufficient material',
	'50move': '50-move rule', timevsinsufficient: 'time vs. insufficient material',
};
const OUTCOME_COLOR = { Win: ACCENT, Loss: '#9b3b4a', Draw: MUTED };

function describe(g, me) {
	const mine = g.white.username.toLowerCase() === me ? g.white : g.black;
	const opp = mine === g.white ? g.black : g.white;
	const outcome = mine.result === 'win' ? 'Win' : DRAWS.includes(mine.result) ? 'Draw' : 'Loss';
	const reason = HOW[outcome === 'Win' ? opp.result : mine.result] || '';
	return { mine, opp, outcome, reason, color: mine === g.white ? 'White' : 'Black' };
}

function DayGames({ day, games, me }) {
	return (
		<Box sx={{ mt: 2, pt: 2, borderTop: `1px solid ${GRID}` }}>
			<Typography sx={{ fontWeight: 600, mb: 1 }}>
				{fmtDate(day)}: {games.length} game{games.length === 1 ? '' : 's'}
			</Typography>
			{games.length === 0 ? <Typography color="text.secondary">No games this day.</Typography> : null}
			{games.map((g) => {
				const d = describe(g, me);
				return (
					<Box key={g.url || g.end_time} sx={{ display: 'flex', flexWrap: 'wrap', alignItems: 'baseline', gap: '0 12px', py: 0.5 }}>
						<span style={{ fontWeight: 700, color: OUTCOME_COLOR[d.outcome], width: 40 }}>{d.outcome}</span>
						<span>
							vs <b>{d.opp.username}</b> ({d.opp.rating})
							<span style={{ color: MUTED }}>
								{' '}· {d.color} · {g.time_class}{d.reason ? ` · by ${d.reason}` : ''}
							</span>
						</span>
						{g.url ? <a href={g.url} target="_blank" rel="noreferrer" style={{ fontSize: 14 }}>view game</a> : null}
					</Box>
				);
			})}
		</Box>
	);
}

function Heatmap({ games, me }) {
	const [tip, setTip] = React.useState(null);
	const [selected, setSelected] = React.useState(null);
	const scroller = React.useRef(null);

	const byDay = {};
	games.forEach((g) => {
		const k = dayKey(new Date(g.end_time * 1000));
		(byDay[k] = byDay[k] || []).push(g);
	});
	const counts = {};
	Object.keys(byDay).forEach((k) => { counts[k] = byDay[k].length; });

	// 53 week-columns ending this week, Sunday at the top like GitHub.
	const today = new Date(); today.setHours(0, 0, 0, 0);
	const start = new Date(today); start.setDate(today.getDate() - (52 * 7 + today.getDay()));
	const CELL = 11, GAP = 3, STEP = CELL + GAP, LEFT = 30, TOP = 18;
	const cells = [];
	const monthLabels = [];
	let total = 0;
	for (let i = 0; ; i++) {
		const d = new Date(start); d.setDate(start.getDate() + i);
		if (d > today) break;
		const col = Math.floor(i / 7), row = d.getDay();
		const n = counts[dayKey(d)] || 0;
		total += n;
		cells.push({ d, n, x: LEFT + col * STEP, y: TOP + row * STEP });
		if (d.getDate() === 1 && col < 52) monthLabels.push({ x: LEFT + col * STEP, text: MONTHS[d.getMonth()] });
	}
	const width = LEFT + 53 * STEP, height = TOP + 7 * STEP;

	// Arrow keys move the selected day, for people not using a mouse.
	const onKeyDown = (e) => {
		const move = { ArrowLeft: -7, ArrowRight: 7, ArrowUp: -1, ArrowDown: 1 }[e.key];
		if (!move) return;
		e.preventDefault();
		const d = new Date(selected || today);
		if (selected) d.setDate(d.getDate() + move);
		if (d >= start && d <= today) setSelected(d);
	};

	React.useEffect(() => {
		if (scroller.current) scroller.current.scrollLeft = scroller.current.scrollWidth;
	}, []);

	return (
		<>
			<Typography sx={{ mb: 1 }}><b>{total}</b> games in the last year</Typography>
			<Box ref={scroller} sx={{ overflowX: 'auto' }}>
				<svg width={width} height={height} role="img" tabIndex={0} onKeyDown={onKeyDown}
					aria-label={`Chess games per day: ${total} in the last year. Use the arrow keys to pick a day.`}
					style={{ display: 'block', fontFamily: 'inherit', outlineOffset: -2 }}>
					{monthLabels.map((m) => <text key={m.x} x={m.x} y={10} fontSize={11} fill={MUTED}>{m.text}</text>)}
					{[['Mon', 1], ['Wed', 3], ['Fri', 5]].map(([t, r]) => (
						<text key={t} x={0} y={TOP + r * STEP + CELL - 1} fontSize={11} fill={MUTED}>{t}</text>
					))}
					{cells.map((c) => {
						const l = level(c.n);
						const isSel = selected && dayKey(selected) === dayKey(c.d);
						return (
							<rect key={c.x + '-' + c.y} x={c.x} y={c.y} width={CELL} height={CELL} rx={2}
								fill={l < 0 ? EMPTY : SHADES[l]}
								style={{ cursor: 'pointer' }}
								onClick={() => setSelected(isSel ? null : c.d)}
								onMouseEnter={(e) => {
									const b = e.target.getBoundingClientRect();
									setTip({ x: b.left + b.width / 2, y: b.top, text: `${c.n === 0 ? 'No' : c.n} game${c.n === 1 ? '' : 's'} on ${fmtDate(c.d)}` });
								}}
								onMouseLeave={() => setTip(null)}>
							</rect>
						);
					})}
					{cells.filter((c) => selected && dayKey(selected) === dayKey(c.d)).map((c) => (
						<rect key="sel" x={c.x - 2} y={c.y - 2} width={CELL + 4} height={CELL + 4} rx={3}
							fill="none" stroke={INK} strokeWidth={1.5} pointerEvents="none" />
					))}
				</svg>
			</Box>
			<Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'flex-end', gap: '3px', mt: 1, fontSize: 12, color: MUTED }}>
				<span style={{ marginRight: 4 }}>Less</span>
				{[EMPTY, ...SHADES].map((c, i) => (
					<span key={c} title={LEGEND[i]} style={{ width: CELL, height: CELL, borderRadius: 2, background: c, display: 'inline-block' }} />
				))}
				<span style={{ marginLeft: 4 }}>More</span>
			</Box>
			<div aria-live="polite">{selected
				? <DayGames day={selected} games={(byDay[dayKey(selected)] || []).slice().reverse()} me={me} />
				: <Typography sx={{ mt: 1, fontSize: 14, color: MUTED }}>Click a day to see its games.</Typography>}</div>
			<Tooltip tip={tip} />
		</>
	);
}

function RatingChart({ points }) {
	const [hover, setHover] = React.useState(null);
	// Drawn at its real width so the labels stay readable on phones.
	const box = React.useRef(null);
	const [W, setW] = React.useState(860);
	React.useLayoutEffect(() => {
		const measure = () => { if (box.current && box.current.clientWidth) setW(box.current.clientWidth); };
		measure();
		window.addEventListener('resize', measure);
		return () => window.removeEventListener('resize', measure);
	}, []);
	const H = W < 500 ? 220 : 300, L = 44, R = 16, T = 16, B = 28;
	const t0 = points[0].t, t1 = points[points.length - 1].t || t0 + 1;
	const rs = points.map((p) => p.r);
	const lo = Math.floor((Math.min(...rs) - 20) / 50) * 50;
	const rawHi = Math.ceil((Math.max(...rs) + 20) / 50) * 50;
	const yStep = Math.max(50, Math.ceil((rawHi - lo) / 5 / 50) * 50);
	const hi = lo + Math.ceil((rawHi - lo) / yStep) * yStep;
	const x = (t) => L + ((t - t0) / Math.max(t1 - t0, 1)) * (W - L - R);
	const y = (r) => T + (1 - (r - lo) / (hi - lo)) * (H - T - B);

	const yTicks = [];
	for (let v = lo; v <= hi; v += yStep) yTicks.push(v);

	// x ticks: month starts, thinned to at most ~7 labels
	const xTicks = [];
	const d = new Date(t0); d.setDate(1); d.setHours(0, 0, 0, 0); d.setMonth(d.getMonth() + 1);
	const allMonths = [];
	while (d.getTime() <= t1) { allMonths.push(new Date(d)); d.setMonth(d.getMonth() + 1); }
	const every = Math.max(1, Math.ceil(allMonths.length / (W < 500 ? 4 : 7)));
	allMonths.forEach((m, i) => { if (i % every === 0) xTicks.push(m); });
	const multiYear = new Date(t0).getFullYear() !== new Date(t1).getFullYear();

	const path = points.map((p, i) => `${i ? 'L' : 'M'}${x(p.t).toFixed(1)},${y(p.r).toFixed(1)}`).join('');

	const onMove = (e) => {
		const svg = e.currentTarget;
		const b = svg.getBoundingClientRect();
		const px = ((e.clientX - b.left) / b.width) * W;
		let best = 0;
		points.forEach((p, i) => { if (Math.abs(x(p.t) - px) < Math.abs(x(points[best].t) - px)) best = i; });
		setHover(best);
	};
	const hp = hover != null ? points[hover] : null;

	return (
		<Box ref={box} sx={{ position: 'relative' }}>
			<svg viewBox={`0 0 ${W} ${H}`} width="100%" role="img" aria-label="Rapid rating over time"
				style={{ display: 'block', fontFamily: 'inherit', touchAction: 'pan-y' }}
				onMouseMove={onMove} onMouseLeave={() => setHover(null)} onTouchStart={(e) => onMove(e.touches[0] ? { currentTarget: e.currentTarget, clientX: e.touches[0].clientX } : e)}>
				{yTicks.map((v) => (
					<g key={v}>
						<line x1={L} x2={W - R} y1={y(v)} y2={y(v)} stroke={GRID} strokeWidth={1} />
						<text x={L - 8} y={y(v) + 4} fontSize={12} fill={MUTED} textAnchor="end">{v}</text>
					</g>
				))}
				{xTicks.map((m) => (
					<text key={m.getTime()} x={x(m.getTime())} y={H - 8} fontSize={12} fill={MUTED} textAnchor="middle">
						{MONTHS[m.getMonth()]}{multiYear && (m.getMonth() === 0 || m === xTicks[0]) ? ` ’${String(m.getFullYear()).slice(2)}` : ''}
					</text>
				))}
				<path d={path} fill="none" stroke={ACCENT} strokeWidth={2} strokeLinejoin="round" strokeLinecap="round" />
				{hp ? (
					<g>
						<line x1={x(hp.t)} x2={x(hp.t)} y1={T} y2={H - B} stroke={MUTED} strokeWidth={1} strokeDasharray="3 3" />
						<circle cx={x(hp.t)} cy={y(hp.r)} r={5} fill={ACCENT} stroke="#fff" strokeWidth={2} />
					</g>
				) : null}
				<rect x={L} y={T} width={W - L - R} height={H - T - B} fill="transparent" />
			</svg>
			{hp ? (
				<div style={{
					position: 'absolute', top: 0, left: `${(x(hp.t) / W) * 100}%`,
					transform: `translateX(${x(hp.t) > W * 0.7 ? '-105%' : '5%'})`,
					background: INK, color: '#fff', padding: '4px 8px', borderRadius: 4, fontSize: 13,
					pointerEvents: 'none', whiteSpace: 'nowrap',
				}}><b>{hp.r}</b> · {fmtDate(new Date(hp.t))}</div>
			) : null}
		</Box>
	);
}

function Stat({ label, value }) {
	return (
		<Box>
			<Typography sx={{ fontSize: 13, color: MUTED }}>{label}</Typography>
			<Typography sx={{ fontSize: 28, fontWeight: 700, lineHeight: 1.2 }}>{value}</Typography>
		</Box>
	);
}

export default function Chess() {
	const username = content.chess.username;
	const [games, setGames] = React.useState(null);
	const [error, setError] = React.useState(null);

	React.useEffect(() => {
		loadGames(username).then(setGames).catch((e) => setError(e.message));
	}, [username]);

	const me = username.toLowerCase();
	const rapid = (games || [])
		.filter((g) => g.time_class === 'rapid')
		.map((g) => {
			const side = g.white.username.toLowerCase() === me ? g.white : g.black;
			return { t: g.end_time * 1000, r: side.rating, outcome: describe(g, me).outcome };
		});
	const count = (outcome) => rapid.filter((p) => p.outcome === outcome).length;

	return (
		<Page title="Chess ♟️" intro={
			<>My games on <a href={`https://www.chess.com/member/${username}`} target="_blank" rel="noreferrer">chess.com ({username})</a>, updated live.</>
		}>
			{error ? <Typography color="text.secondary">Couldn't load games from chess.com right now. Try again later.</Typography> : null}
			{!games && !error ? <Box role="status" sx={{ display: 'flex', alignItems: 'center', gap: 1.5, color: MUTED }}><CircularProgress size={24} sx={{ color: ACCENT }} />Loading games from chess.com…</Box> : null}

			{games ? (
				<>
					<Paper sx={{ p: { xs: 2, md: 3 }, mb: 3 }}>
						<Typography variant="h2" sx={{ mb: 1 }}>Games played</Typography>
						<Heatmap games={games} me={me} />
					</Paper>

					<Paper sx={{ p: { xs: 2, md: 3 } }}>
						<Typography variant="h2" sx={{ mb: 1 }}>Rapid rating</Typography>
						{rapid.length > 1 ? (
							<>
								<Box sx={{ display: 'flex', flexWrap: 'wrap', gap: { xs: '12px 28px', sm: 5 }, mb: 2 }}>
									<Stat label="Current" value={rapid[rapid.length - 1].r} />
									<Stat label="Peak" value={Math.max(...rapid.map((p) => p.r))} />
									<Stat label="Rapid games" value={rapid.length} />
									<Stat label="Won / drawn / lost" value={`${count('Win')} / ${count('Draw')} / ${count('Loss')}`} />
								</Box>
								<RatingChart points={rapid} />
							</>
						) : <Typography color="text.secondary">Not enough rapid games yet.</Typography>}
					</Paper>
				</>
			) : null}
		</Page>
	);
}
