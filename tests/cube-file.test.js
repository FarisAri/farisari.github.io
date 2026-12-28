import assert from 'node:assert/strict';
import test from 'node:test';
import { averages } from '../src/cube.js';
import { merge, readFile, writeFile } from '../src/cube-file.js';

const at = new Date(2026, 10, 2, 9, 5, 7).getTime();
const mine = [
	{ ms: 12345.678, at: at + 123, penalty: undefined, scramble: 'R U\u2019 F2' },
	{ ms: 59999.9, at: at + 60500, penalty: '+2', scramble: 'L' },
	{ ms: 75030.2, at: at + 200900, penalty: 'DNF', scramble: undefined },
];

test('a saved file loads back the same solves', () => {
	const { solves, skipped } = readFile(writeFile(mine));
	assert.equal(skipped, 0);
	assert.deepEqual(solves, mine.map((s) => ({ ...s, ms: Math.round(s.ms), at: Math.floor(s.at / 1000) * 1000 })));
});

test('loading a file twice, or where it was saved, adds nothing', () => {
	const found = readFile(writeFile(mine)).solves;
	assert.deepEqual(merge(mine, found), { solves: mine, added: [] });
	const elsewhere = merge([], found);
	assert.equal(elsewhere.added.length, 3);
	assert.deepEqual(merge(elsewhere.solves, found).added, []);
});

test('csTimer files, with comments, other puzzles and hours', () => {
	const file = [
		'No.;Time;Comment;Scramble;Date;P.1',
		"1;12.34;\"a; \"\"b\"\"\nc\";R' U2 F;2026-01-02 03:04:05;12.34",
		"2;14.34+;;Rw U2 Fw';2026-01-02 03:05:05;12.34",
		'3;DNF(1:02.03);;R;2026-01-02 03:06:05;1:02.03',
		'4;1:00:01.50;;R;2026-01-02 03:06:05;1:00:01.50',
		'5;9.99;;R;N/A;9.99',
		'',
	].join('\r\n');
	const { solves, skipped } = readFile(file);
	assert.equal(skipped, 1);
	assert.deepEqual(solves.map((s) => [s.ms, s.penalty, s.scramble]), [
		[12340, undefined, 'R\u2019 U2 F'], [12340, '+2', undefined], [62030, 'DNF', 'R'], [3601500, undefined, 'R'],
	]);
	// Two in the same second still get their own time.
	const { solves: list } = merge([], solves);
	assert.equal(new Set(list.map((s) => s.at)).size, 4);
});

test('other files have no solves', () => {
	for (const text of ['', 'hello', '{"a":1}', 'a;b\n1;2']) assert.deepEqual(readFile(text), { solves: [], skipped: 0 });
});

test('best averages', () => {
	const list = [20, 20, 20, 20, 20, 10, 10, 10, 30].map((s) => ({ ms: s * 1000 }));
	assert.deepEqual(averages(list.slice(0, 5), 5), { now: 20000, best: 20000, bestEnd: 4, isNew: false });
	const eight = averages(list.slice(0, 8), 5);
	assert.equal(eight.now, 40000 / 3);
	assert.equal(eight.isNew, true);
	const nine = averages(list, 5);
	assert.deepEqual([nine.best, nine.isNew], [40000 / 3, false]);
	assert.deepEqual(averages(list, 12), { now: null, best: null, bestEnd: null, isNew: false });
	const many = Array.from({ length: 100 }, (_, i) => ({ ms: i < 5 ? 0 : i < 95 ? 7000 : 1e9 }));
	assert.equal(averages(many, 100).now, 7000);
});
