import test from 'node:test';
import assert from 'node:assert/strict';
import { gameToText, textToGame } from '../src/play-link.js';

// With castling, taking in passing and two promotions.
const long = { mine: 'b', moves: 'e4 e5 Nf3 Nf6 Bc4 Bc5 O-O O-O d4 exd4 c3 dxc3 e5 d5 exd6 cxb2 dxc7 bxa1=Q cxd8=N'.split(' ') };

test('a game survives being put in a link', () => {
	assert.equal(gameToText({ mine: 'w', moves: ['e4', 'e5'] }), 'wMc0k');
	assert.deepEqual(textToGame('wMc0k'), { mine: 'w', moves: ['e4', 'e5'] });
	assert.match(gameToText(long), /^[\w.-]+$/);
	assert.deepEqual(textToGame(gameToText(long)), long);
});

test('nothing else gets in', () => {
	['', 'w', 'xMc', 'wM', 'wMcM', 'wMcMc', 'wMd', 'wMc0k!', `w${'Mc'.repeat(700)}`].forEach((text) => assert.equal(textToGame(text), null));
});
