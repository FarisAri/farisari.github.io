import React, { useEffect, useRef, useState } from 'react';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import Chip from '@mui/material/Chip';
import FormControlLabel from '@mui/material/FormControlLabel';
import IconButton from '@mui/material/IconButton';
import Paper from '@mui/material/Paper';
import Stack from '@mui/material/Stack';
import Switch from '@mui/material/Switch';
import TextField from '@mui/material/TextField';
import Typography from '@mui/material/Typography';
import AddIcon from '@mui/icons-material/Add';
import CloseIcon from '@mui/icons-material/Close';

import Page from './Page';
import content from './content';
import words from './imposterWords';

// A party game for one phone. Everyone privately sees the secret word except the
// imposter, then the group talks while a stopwatch runs.
// Each round goes: setup -> deal (pass the phone around) -> talk -> result.

const MIN_PLAYERS = 3;
const MAX_PLAYERS = 12;
const STORAGE_KEY = 'imposter-setup';
const CATEGORIES = Object.keys(words);
const DEFAULT_SETUP = { names: ['', '', '', ''], imposters: 1, categories: CATEGORIES, hint: true };

const pick = (list) => list[Math.floor(Math.random() * list.length)];
const maxImposters = (players) => Math.floor((players - 1) / 2); // imposters stay outnumbered
const playerName = (names, i) => names[i].trim() || `Player ${i + 1}`;

// The last setup used on this device, ignoring anything that no longer makes sense.
function loadSetup() {
	try {
		const saved = JSON.parse(localStorage.getItem(STORAGE_KEY));
		const names = saved.names.filter((n) => typeof n === 'string').slice(0, MAX_PLAYERS);
		const categories = CATEGORIES.filter((c) => saved.categories.includes(c));
		if (names.length < MIN_PLAYERS || !categories.length) return DEFAULT_SETUP;
		const imposters = Math.min(Math.max(1, Math.floor(saved.imposters) || 1), maxImposters(names.length));
		return { names, categories, imposters, hint: saved.hint !== false };
	} catch (e) {
		return DEFAULT_SETUP;
	}
}

function saveSetup(setup) {
	try {
		localStorage.setItem(STORAGE_KEY, JSON.stringify(setup));
	} catch (e) { /* Private browsing can block storage. The game works without it. */ }
}

// Picks the word, the imposters and who speaks first. "used" holds words already played.
function dealRound({ names, imposters, categories }, used) {
	const all = categories.flatMap((category) => words[category].map((word) => ({ category, word })));
	let fresh = all.filter(({ word }) => !used.has(word));
	if (!fresh.length) {
		all.forEach(({ word }) => used.delete(word));
		fresh = all;
	}
	const { category, word } = pick(fresh);
	used.add(word);

	const chosen = new Set();
	while (chosen.size < imposters) chosen.add(Math.floor(Math.random() * names.length));
	return { category, word, imposters: [...chosen].sort((a, b) => a - b), first: Math.floor(Math.random() * names.length) };
}

function formatTime(ms) {
	const tenths = Math.floor(ms / 100);
	const minutes = Math.floor(tenths / 600);
	const seconds = Math.floor(tenths / 10) % 60;
	return `${minutes}:${String(seconds).padStart(2, '0')}.${tenths % 10}`;
}

// Counts from the clock rather than from ticks, so it stays right if the phone slows the page down.
function useStopwatch() {
	const [startedAt, setStartedAt] = useState(null);
	const [banked, setBanked] = useState(0); // time from before the last pause
	const [now, setNow] = useState(0);
	const running = startedAt !== null;

	useEffect(() => {
		if (!running) return undefined;
		const timer = setInterval(() => setNow(Date.now()), 100);
		return () => clearInterval(timer);
	}, [running]);

	const read = (at) => banked + (running ? Math.max(0, at - startedAt) : 0);
	return {
		running,
		elapsed: read(now),
		start: () => { const t = Date.now(); setNow(t); setStartedAt(t); },
		pause: () => { const total = read(Date.now()); setBanked(total); setStartedAt(null); return total; },
		reset: () => { setBanked(0); setStartedAt(null); },
	};
}

// Keeps the screen on, where the browser supports it.
function useScreenAwake(active) {
	useEffect(() => {
		if (!active || !navigator.wakeLock) return undefined;
		let lock = null;
		let done = false;
		const request = () => {
			if (document.visibilityState !== 'visible') return;
			navigator.wakeLock.request('screen').then((l) => {
				if (done) l.release();
				else lock = l;
			}).catch(() => {});
		};
		request();
		document.addEventListener('visibilitychange', request); // the browser drops the lock when the tab is hidden
		return () => {
			done = true;
			document.removeEventListener('visibilitychange', request);
			if (lock) lock.release().catch(() => {});
		};
	}, [active]);
}

const Panel = ({ children, ...props }) => <Paper sx={{ p: 2.5 }} {...props}>{children}</Paper>;

function Setup({ setup, onChange, onStart }) {
	const { names, imposters, categories, hint } = setup;
	const limit = maxImposters(names.length);
	const setNames = (next) => onChange({ ...setup, names: next, imposters: Math.min(imposters, maxImposters(next.length)) });
	const toggle = (category) => onChange({
		...setup,
		categories: CATEGORIES.filter((c) => (c === category ? !categories.includes(c) : categories.includes(c))),
	});

	return (
		<Stack spacing={2}>
			<Panel>
				<Typography variant="h2" sx={{ mb: 2 }}>Players</Typography>
				<Stack spacing={1.25}>
					{names.map((name, i) => (
						<Box key={i} sx={{ display: 'flex', alignItems: 'center', gap: 0.5 }}>
							<TextField
								fullWidth size="small" value={name} placeholder={`Player ${i + 1}`}
								inputProps={{ 'aria-label': `Name of player ${i + 1}`, maxLength: 20, autoComplete: 'off' }}
								onChange={(e) => setNames(names.map((n, j) => (j === i ? e.target.value : n)))}
							/>
							<IconButton aria-label={`Remove ${playerName(names, i)}`} disabled={names.length <= MIN_PLAYERS}
								onClick={() => setNames(names.filter((_, j) => j !== i))}>
								<CloseIcon />
							</IconButton>
						</Box>
					))}
				</Stack>
				<Button startIcon={<AddIcon />} disabled={names.length >= MAX_PLAYERS} onClick={() => setNames([...names, ''])} sx={{ mt: 1.5 }}>
					Add player
				</Button>
			</Panel>

			<Panel>
				<Typography variant="h2" sx={{ mb: 1.5 }}>Imposters</Typography>
				<Stack direction="row" flexWrap="wrap" sx={{ gap: 1 }}>
					{Array.from({ length: limit }, (_, i) => i + 1).map((n) => (
						<Chip key={n} label={n} color={n === imposters ? 'primary' : 'default'} aria-pressed={n === imposters}
							onClick={() => onChange({ ...setup, imposters: n })} sx={{ minWidth: 48, fontSize: '1rem' }} />
					))}
				</Stack>
				<FormControlLabel sx={{ mt: 1.5 }} label="Tell the imposter the category"
					control={<Switch checked={hint} onChange={(e) => onChange({ ...setup, hint: e.target.checked })} />} />
			</Panel>

			<Panel>
				<Typography variant="h2" sx={{ mb: 1.5 }}>Categories</Typography>
				<Stack direction="row" flexWrap="wrap" sx={{ gap: 1 }}>
					{CATEGORIES.map((c) => (
						<Chip key={c} label={c} color={categories.includes(c) ? 'primary' : 'default'} aria-pressed={categories.includes(c)}
							onClick={() => toggle(c)} sx={{ fontSize: '1rem' }} />
					))}
				</Stack>
				{categories.length ? null : <Typography color="text.secondary" sx={{ mt: 1.5 }}>Pick at least one category to play.</Typography>}
			</Panel>

			<Button variant="contained" size="large" disableElevation disabled={!categories.length} onClick={onStart}>Start game</Button>
		</Stack>
	);
}

// One player's turn to look. The card and the "pass" button sit in different places,
// so a double tap on "pass" can't open the next player's word.
function Deal({ name, next, isImposter, round, hint, onDone }) {
	const [open, setOpen] = useState(false);
	return (
		<Stack spacing={2}>
			<Paper component="button" type="button" aria-live="polite" disabled={open} onClick={() => setOpen(true)} sx={{
				display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', width: '100%', height: 280, p: 3,
				font: 'inherit', color: 'text.primary', textAlign: 'center', cursor: open ? 'default' : 'pointer',
			}}>
				{open ? (
					<>
						<Typography color="text.secondary">{isImposter ? 'You are the' : 'The secret word is'}</Typography>
						<Typography component="span" sx={{ my: 1, fontSize: '2.25rem', fontWeight: 700, lineHeight: 1.2 }}>{isImposter ? 'Imposter' : round.word}</Typography>
						<Typography color="text.secondary">{isImposter && !hint ? 'Blend in' : `Category: ${round.category}`}</Typography>
					</>
				) : (
					<>
						<Typography color="text.secondary">Pass the phone to</Typography>
						<Typography component="span" sx={{ my: 1, fontSize: '2.25rem', fontWeight: 700, lineHeight: 1.2, overflowWrap: 'anywhere' }}>{name}</Typography>
						<Typography sx={{ color: 'primary.main', fontWeight: 600 }}>Tap to see your word</Typography>
					</>
				)}
			</Paper>
			<Button variant="contained" size="large" disableElevation onClick={onDone} sx={{ visibility: open ? 'visible' : 'hidden' }}>
				{next ? `Hide and pass to ${next}` : 'Hide and start talking'}
			</Button>
		</Stack>
	);
}

function Talk({ first, imposters, onReveal }) {
	const watch = useStopwatch();
	useScreenAwake(watch.running);
	return (
		<Stack spacing={2}>
			<Panel>
				<Typography><b>{first}</b> goes first. Take turns saying one word or clue about the secret word, then vote on who the {imposters === 1 ? 'imposter is' : `${imposters} imposters are`}.</Typography>
			</Panel>
			<Panel>
				<Box role="timer" aria-label="Stopwatch" sx={{ my: 2, textAlign: 'center', fontSize: 'clamp(4rem, 20vw, 6.5rem)', fontWeight: 700, lineHeight: 1, fontVariantNumeric: 'tabular-nums' }}>
					{formatTime(watch.elapsed)}
				</Box>
				<Stack direction="row" spacing={1.5} justifyContent="center">
					<Button variant="contained" size="large" disableElevation onClick={watch.running ? watch.pause : watch.start} sx={{ minWidth: 120 }}>
						{watch.running ? 'Pause' : watch.elapsed ? 'Resume' : 'Start'}
					</Button>
					<Button variant="outlined" size="large" disabled={!watch.running && !watch.elapsed} onClick={watch.reset} sx={{ minWidth: 120 }}>Reset</Button>
				</Stack>
			</Panel>
			<Button variant="outlined" size="large" onClick={() => onReveal(watch.pause())}>
				{imposters === 1 ? 'Reveal the imposter' : 'Reveal the imposters'}
			</Button>
		</Stack>
	);
}

function Result({ names, round, time, onAgain, onSetup }) {
	const rows = [
		[round.imposters.length === 1 ? 'Imposter' : 'Imposters', round.imposters.map((i) => playerName(names, i)).join(', ')],
		['Secret word', round.word],
		['Time', formatTime(time)],
	];
	return (
		<Stack spacing={2}>
			<Panel>
				<Stack component="dl" spacing={2} sx={{ m: 0 }}>
					{rows.map(([label, value]) => (
						<div key={label}>
							<Typography component="dt" color="text.secondary">{label}</Typography>
							<Typography component="dd" sx={{ m: 0, fontSize: '1.75rem', fontWeight: 700, lineHeight: 1.25, overflowWrap: 'anywhere' }}>{value}</Typography>
						</div>
					))}
				</Stack>
			</Panel>
			<Button variant="contained" size="large" disableElevation onClick={onAgain}>Play again</Button>
			<Button variant="outlined" size="large" onClick={onSetup}>Change players or words</Button>
		</Stack>
	);
}

export default function Imposter() {
	const { title, intro } = content.imposter;
	const [setup, setSetup] = useState(loadSetup);
	const [stage, setStage] = useState('setup');
	const [round, setRound] = useState(null);
	const [turn, setTurn] = useState(0);
	const [time, setTime] = useState(0);
	const used = useRef(new Set());
	const { names, hint } = setup;

	useEffect(() => { window.scrollTo(0, 0); }, [stage]);

	const start = () => {
		saveSetup(setup);
		setRound(dealRound(setup, used.current));
		setTurn(0);
		setStage('deal');
	};
	const nextTurn = () => {
		if (turn + 1 < names.length) setTurn(turn + 1);
		else setStage('talk');
	};

	return (
		<Page title={title} intro={stage === 'setup' ? intro : undefined}>
			<Box sx={{ maxWidth: 520 }}>
				{stage === 'setup' ? <Setup setup={setup} onChange={setSetup} onStart={start} /> : null}
				{stage === 'deal' ? (
					<Deal key={turn} name={playerName(names, turn)} next={turn + 1 < names.length ? playerName(names, turn + 1) : null}
						isImposter={round.imposters.includes(turn)} round={round} hint={hint} onDone={nextTurn} />
				) : null}
				{stage === 'talk' ? (
					<Talk first={playerName(names, round.first)} imposters={round.imposters.length}
						onReveal={(ms) => { setTime(ms); setStage('result'); }} />
				) : null}
				{stage === 'result' ? <Result names={names} round={round} time={time} onAgain={start} onSetup={() => setStage('setup')} /> : null}
				{stage === 'deal' || stage === 'talk' ? <Button onClick={() => setStage('setup')} sx={{ mt: 2 }}>Quit round</Button> : null}
			</Box>
		</Page>
	);
}
