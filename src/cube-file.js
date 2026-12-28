// Cube times in a file: the same CSV that csTimer exports (https://cstimer.net), so either can be loaded here.
import { total } from './cube.js';

const HEADER = 'No.;Time;Comment;Scramble;Date;P.1';
const two = (n) => String(n).padStart(2, '0');

// 61230 -> "1:01.230"
const clock = (ms) => {
	const whole = Math.round(ms);
	const minutes = Math.floor(whole / 60000), seconds = ((whole % 60000) / 1000).toFixed(3);
	return minutes ? `${minutes}:${seconds.padStart(6, '0')}` : seconds;
};
const parseClock = (text) => {
	if (!/^(\d+:){0,2}\d+(\.\d+)?$/.test(text)) return NaN;
	return Math.round(text.split(':').reduce((sum, part) => sum * 60 + Number(part), 0) * 1000);
};

const dateText = (at) => {
	const d = new Date(at);
	return `${d.getFullYear()}-${two(d.getMonth() + 1)}-${two(d.getDate())} ${two(d.getHours())}:${two(d.getMinutes())}:${two(d.getSeconds())}`;
};
const parseDate = (text) => {
	const m = text.trim().match(/^(\d{4})-(\d+)-(\d+) (\d+):(\d+):(\d+)$/)?.slice(1).map(Number);
	return m ? new Date(m[0], m[1] - 1, ...m.slice(2)).getTime() : NaN;
};

export function writeFile(solves) {
	const lines = solves.map((solve, i) => {
		const time = solve.penalty === 'DNF' ? `DNF(${clock(solve.ms)})` : clock(total(solve)) + (solve.penalty === '+2' ? '+' : '');
		return [i + 1, time, '', (solve.scramble || '').replace(/\u2019/g, "'"), dateText(solve.at), clock(solve.ms)].join(';');
	});
	return [HEADER, ...lines].join('\r\n');
}

// Splits the file into rows of fields. A field in quotes can hold semicolons, line breaks and "" for a quote.
function rows(text) {
	const all = [[]];
	for (const [, quoted, plain, end] of text.matchAll(/(?:"((?:[^"]|"")*)"|([^;\r\n]*))(;|\r?\n|$)/g)) {
		all[all.length - 1].push(quoted === undefined ? plain : quoted.replace(/""/g, '"'));
		if (end !== ';') all.push([]);
	}
	return all;
}

// Gives { solves, skipped }, where skipped counts the lines with a time or a date that makes no sense.
export function readFile(text) {
	const [header, ...lines] = rows(text.replace(/^\uFEFF/, ''));
	const column = (name) => header.indexOf(name);
	const solves = [];
	let skipped = 0;
	if (column('Time') === -1 || column('Date') === -1) return { solves, skipped };
	for (const line of lines) {
		const time = line[column('Time')]?.trim();
		if (!time) continue;
		const [, dnf, shown, plus] = time.match(/^(DNF)?\(?([\d:.]*)\)?(\+)?$/) || [];
		const at = parseDate(line[column('Date')] || '');
		const ms = parseClock(shown || (dnf ? '0' : '')) - (plus ? 2000 : 0);
		if (!(ms >= 0) || Number.isNaN(at)) { skipped++; continue; }
		// Scrambles of other puzzles are left out, since this page can only draw a 3x3.
		const moves = (line[column('Scramble')] || '').trim().replace(/'/g, '\u2019');
		const scramble = /^[UDRLFB][2\u2019]?( +[UDRLFB][2\u2019]?)*$/.test(moves) ? moves.replace(/ +/g, ' ') : undefined;
		solves.push({ ms, at, penalty: dnf ? 'DNF' : plus ? '+2' : undefined, scramble });
	}
	return { solves, skipped };
}

// Adds the solves that aren't in the list yet. Files keep dates to the second, so two solves are the same
// one if they were made in the same second and took as long. Gives { solves, added }, where added is
// the "at" of each new solve.
export function merge(old, found) {
	const key = (solve) => `${Math.floor(solve.at / 1000)} ${Math.floor(solve.ms / 10)}`;
	const known = new Set(old.flatMap((solve) => [key(solve), key({ ...solve, ms: Math.round(solve.ms) })]));
	const times = new Set(old.map((solve) => solve.at));
	const fresh = [];
	for (const solve of found) {
		if (known.has(key(solve))) continue;
		known.add(key(solve));
		let { at } = solve;
		while (times.has(at)) at++; // every solve needs its own
		times.add(at);
		fresh.push({ ...solve, at });
	}
	return { solves: [...old, ...fresh].sort((a, b) => a.at - b.at), added: fresh.map((solve) => solve.at) };
}
