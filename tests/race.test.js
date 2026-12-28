import test from 'node:test';
import assert from 'node:assert/strict';
import { parseRaceHash, raceHash } from '../src/race.js';

test('a scramble and its time survive being put in a link', () => {
	assert.equal(raceHash('R2 U’ F', 12340.4), '#race=12340.R2U-F');
	assert.deepEqual(parseRaceHash('#race=12340.R2U-F'), { scramble: 'R2 U’ F', ms: 12340 });
	assert.deepEqual(parseRaceHash(raceHash("D' B2", Infinity)), { scramble: 'D’ B2', ms: 0 }); // a solve that didn't finish
});

test('other addresses are not races', () => {
	['', '#solver', '#race', '#race=', '#race=12', '#race=12.', '#race=12.R3', '#race=x.R', '#race=12.RQ', `#race=1.${'R'.repeat(81)}`].forEach((hash) => assert.equal(parseRaceHash(hash), null));
});
