// Saves a copy of my chess.com games in public/chess-games.json. The Chess page asks chess.com for anything
// newer, so a recent copy keeps the page quick. The "Deploy site" GitHub Action runs this whenever it publishes,
// which is also once a week. It publishes the new copy without changing the one in the repository. To do that:
//   npm run games
import fs from 'node:fs';
import { fetchMonth, fetchMonths } from '../src/chess-data.js';

const file = new URL('../public/chess-games.json', import.meta.url);
const username = fs.readFileSync(new URL('../src/content.js', import.meta.url), 'utf8').match(/username: "([^"]+)"/)[1];
const player = username.toLowerCase();
const saved = Date.now();
const months = {};
for (const url of await fetchMonths(player)) months[url] = await fetchMonth(url, player);
// Something is wrong with an answer that has lost games, so the old copy stays.
const count = (list) => Object.values(list).flat().length;
const before = JSON.parse(fs.readFileSync(file, 'utf8'));
if (before.player === player && count(months) < count(before.months)) throw new Error(`games: chess.com gave ${count(months)} games, fewer than the ${count(before.months)} already saved`);
fs.writeFileSync(file, `${JSON.stringify({ player, saved, months })}\n`);
console.log(`games: saved ${count(months)} games from ${Object.keys(months).length} months`);
