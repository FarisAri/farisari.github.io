// Saves a copy of my chess.com games in public/chess-games.json. The Chess page works without running this
// again, because it asks chess.com for anything newer. Running it now and then keeps the page quick:
//   npm run games
import fs from 'node:fs';
import { fetchMonth, fetchMonths } from '../src/chess-data.js';

const file = new URL('../public/chess-games.json', import.meta.url);
const username = fs.readFileSync(new URL('../src/content.js', import.meta.url), 'utf8').match(/username: "([^"]+)"/)[1];
const player = username.toLowerCase();
const saved = Date.now();
const months = {};
for (const url of await fetchMonths(player)) months[url] = await fetchMonth(url, player);
fs.writeFileSync(file, `${JSON.stringify({ player, saved, months })}\n`);
console.log(`games: saved ${Object.values(months).flat().length} games from ${Object.keys(months).length} months`);
