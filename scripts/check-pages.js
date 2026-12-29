// "npm run check", after "npm run build". Opens every page in Chrome at the size of a phone and of a laptop,
// presses its buttons, and looks for errors, missing pictures, links that lead nowhere, pages wider than
// the screen, and buttons on a phone that are too small for a finger. Then it does so once more on pages whose text
// has been swapped the way Chrome does it when it translates a page. Nothing outside the site is loaded, so the result doesn't depend on other sites.
// Curvature Cabinet is an app of its own, so it gets a check of its own: every model, every part, and what
// cabinet-extras.html adds to it, which relies on how the app works inside.
// It also says so when the home page needs scrolling on a common screen, which doesn't stop anything.
// Uses the Chrome on this computer, or the one that CHROME_PATH points to.
import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import { chromium } from 'playwright-core';
import { MODELS } from '../src/search.js';

const root = path.join(import.meta.dirname, '..');
const build = path.join(root, 'build');
const pages = JSON.parse(fs.readFileSync(path.join(root, 'src/pages.json'), 'utf8')).filter((page) => !page.hidden).map((page) => page.path);
// "zoomed" is a laptop of 1280 by 1024 zoomed in to 400%, where nothing may need sideways scrolling.
const SIZES = [['phone', 390, 844], ['laptop', 1280, 800], ['zoomed', 320, 256], ['translated', 1280, 800]];
// What is left of common screens under the browser's own bars, from an iPhone SE to a large monitor.
const HOME_FITS = [[320, 568], [375, 553], [360, 640], [390, 664], [360, 780], [412, 800], [667, 331], [844, 340], [768, 954], [1024, 700], [1280, 650], [2000, 880], [2560, 1300], [3840, 2000]];
const TYPES = { html: 'text/html', js: 'text/javascript', css: 'text/css', json: 'application/json', svg: 'image/svg+xml', webp: 'image/webp', png: 'image/png', gif: 'image/gif', jpg: 'image/jpeg', woff2: 'font/woff2', pdf: 'application/pdf' };

// The file for an address, found the way GitHub Pages does it, or null.
function fileFor(address) {
	const name = path.join(build, decodeURIComponent(address));
	return [name, `${name}.html`, path.join(name, 'index.html')].find((file) => fs.statSync(file, { throwIfNoEntry: false })?.isFile()) || null;
}

// Runs in the page. Puts every piece of text in new <font> elements, as Chrome's translation does, and keeps doing so.
// The words stay the same. Text that is changed after it was swapped away is reported, because nobody would see it.
function translate() {
	const swap = (node) => {
		const walker = document.createTreeWalker(node, NodeFilter.SHOW_TEXT);
		const texts = [];
		while (walker.nextNode()) texts.push(walker.currentNode);
		for (const text of texts) {
			if (!text.data.trim() || text.parentElement?.closest('font, svg, script, style, textarea, [translate=no]') !== null) continue;
			const outer = document.createElement('font');
			outer.append(document.createElement('font'));
			outer.firstChild.textContent = text.data;
			text.replaceWith(outer);
		}
	};
	const value = Object.getOwnPropertyDescriptor(Node.prototype, 'nodeValue');
	Object.defineProperty(Node.prototype, 'nodeValue', { ...value, set(text) {
		if (!this.isConnected && this.nodeType === Node.TEXT_NODE) console.error(`"${this.data}" should have become "${text}"`);
		value.set.call(this, text);
	} });
	swap(document.body);
	new MutationObserver((changes) => {
		for (const { addedNodes } of changes) for (const node of addedNodes) if (node.isConnected && node.nodeName !== 'FONT') swap(node.nodeType === Node.TEXT_NODE ? node.parentNode : node);
	}).observe(document.body, { childList: true, subtree: true });
}

const APP = '/curvature-cabinet/';
// A ring with bumps, as a link to a shape that someone wrote.
const WRITTEN = '#curvature=custom&x=(2%2Bcos(v))cos(u)&y=(2%2Bcos(v))sin(u)&z=sin(v)%2Bb*cos(5u)&u0=0&u1=2pi&v0=0&v1=2pi&b=0.4,0.2,0.8,0.01';
async function checkApp(context, size, problems) {
	const page = await context.newPage();
	let doing = 'opening it';
	const report = (text) => problems.add(`${APP} (${size}), ${doing}: ${text.split('\n')[0].slice(0, 300)}`);
	page.on('pageerror', (error) => report(error.message));
	page.on('console', (message) => { if (['error', 'warning'].includes(message.type()) && !/Failed to load resource|net::ERR|GPU stall|WebGL/.test(message.text())) report(message.text()); });
	const drawn = () => page.evaluate(() => new Promise((done) => { requestAnimationFrame(() => requestAnimationFrame(done)); }));
	const about = () => page.evaluate(() => ({ name: document.getElementById('name').textContent, pin: window.cabinet.S.pin.join() }));
	const press = async (selector) => {
		for (const name of await page.locator(selector).evaluateAll((all) => all.filter((b) => b.checkVisibility()).map((b) => b.id || b.textContent))) {
			doing = `after pressing "${name}"`;
			await page.evaluate(([where, id]) => [...document.querySelectorAll(where)].find((b) => (b.id || b.textContent) === id)?.click(), [selector, name]);
			await drawn();
		}
	};

	await page.goto(site + APP);
	if (!await page.waitForFunction(() => window.cabinet, null, { timeout: 15000 }).catch(() => null)) { report('window.cabinet is missing, which cabinet-extras.html needs'); return; }
	const wide = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
	if (wide > 0) report(`the page is ${wide}px wider than the screen`);
	if (!await page.getByRole('button', { name: 'Share', exact: true }).count()) report('there is no Share button');
	if (!await page.locator('.site-link').isVisible()) report('there is no link back to the site');

	doing = 'moving the pin with the keyboard';
	const before = await about();
	await page.focus('#gl');
	await page.keyboard.press('Shift+ArrowLeft');
	if ((await about()).pin === before.pin) report('the pin stayed where it was');

	for (const [part, models] of Object.entries(MODELS)) {
		for (const [key, name] of Object.entries(models)) {
			doing = `opening #${part}=${key}`;
			await page.evaluate((hash) => { window.location.hash = hash; }, `${part}=${key}`);
			await drawn();
			const shown = (await about()).name;
			// A model with a new name or none is no reason to hold back the site.
			if (shown !== name) console.log(`Note: the search calls a model of Curvature Cabinet "${name}", but #${part}=${key} shows "${shown}". MODELS in src/search.js can be changed to match.`);
		}
		const more = await page.evaluate((known) => [...document.querySelectorAll('#shelf [data-k]')].map((b) => b.dataset.k).filter((key) => key !== 'custom' && !known.includes(key)), Object.keys(models));
		if (more.length) console.log(`Note: the search doesn't know these models of Curvature Cabinet: ${more.join(', ')}. They can be added to MODELS in src/search.js.`);
	}
	for (const tab of await page.locator('.tabs button').evaluateAll((all) => all.map((b) => b.id))) {
		await page.evaluate((id) => document.getElementById(id).click(), tab);
		await press('#panel button, .tools button:not(:nth-last-child(2))'); // all but Share, which would open the share menu
	}

	doing = 'opening a shape that someone wrote';
	await page.goto('about:blank');
	await page.goto(site + APP + WRITTEN);
	await page.waitForFunction(() => window.cabinet, null, { timeout: 15000 }).catch(() => null);
	const shown = (await about()).name;
	if (shown !== 'Shared with you') report(`it shows "${shown}"`);
	await page.waitForTimeout(500);
	console.log(`${size}: ${APP}`);
	await page.close();
}

const server = http.createServer((request, response) => {
	const found = fileFor(new URL(request.url, 'http://localhost').pathname);
	const file = found || path.join(build, '404.html');
	response.writeHead(found ? 200 : 404, { 'content-type': TYPES[path.extname(file).slice(1)] || 'application/octet-stream' });
	fs.createReadStream(file).pipe(response);
});
await new Promise((ready) => { server.listen(0, 'localhost', ready); });
const site = `http://localhost:${server.address().port}`;

const problems = new Set();
const links = new Map(); // address -> the page it was seen on
const ids = {}; // page -> the ids on it

const args = ['--use-angle=swiftshader', '--enable-unsafe-swiftshader']; // 3D without a graphics card
const browser = await chromium.launch(process.env.CHROME_PATH ? { executablePath: process.env.CHROME_PATH, args } : { channel: 'chrome', args });
try {
	for (const [size, width, height] of SIZES) {
		const context = await browser.newContext({ viewport: { width, height }, isMobile: size === 'phone', hasTouch: size === 'phone', serviceWorkers: 'block' });
		await context.route((url) => url.origin !== site, (route) => route.abort());
		for (const address of [...pages, '/no-such-page']) {
			const page = await context.newPage();
			let doing = 'opening it';
			const report = (text) => problems.add(`${address} (${size}), ${doing}: ${text.split('\n')[0].slice(0, 300)}`);
			page.on('pageerror', (error) => report(error.message));
			// A part of a page that breaks is replaced with a note, and only the console says why.
			page.on('console', (message) => { if (message.type() === 'error' && !/Failed to load resource|net::ERR|CORS policy/.test(message.text())) report(message.text()); });
			page.on('dialog', (dialog) => dialog.dismiss());

			const look = async () => {
				const wide = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
				if (wide > 0) report(`the page is ${wide}px wider than the screen`);
				if (!await page.locator('h1').count()) report('the page is empty');
			};
			await page.goto(site + address);
			if (address === '/chess') await page.locator('#openings').waitFor({ timeout: 20000 }).catch(() => report('the games didn’t load'));
			await page.waitForTimeout(500);
			if (size === 'translated') await page.evaluate(translate);
			await look();
			const found = await page.evaluate(() => ({
				links: [...document.querySelectorAll('a[href]')].filter((a) => a.origin === window.location.origin).map((a) => a.pathname + a.hash),
				ids: [...document.querySelectorAll('[id]')].map((element) => element.id),
				missing: [...document.images].filter((image) => image.complete && !image.naturalWidth).map((image) => image.getAttribute('src')),
			}));
			found.links.forEach((link) => links.set(link, address));
			found.missing.forEach((src) => report(`the picture ${src} is missing`));
			ids[address] = found.ids;
			// The part of each button that answers a finger, which can be larger than its words.
			if (size === 'phone') {
				const small = await page.evaluate(() => [...document.querySelectorAll('main button:not(.square)')].filter((button) => {
					button.scrollIntoView({ block: 'center' });
					const { x, y, width, height } = button.getBoundingClientRect();
					const middle = y + height / 2;
					return height && height < 24 && ![middle - 11.9, middle + 11.9].every((at) => button.contains(document.elementFromPoint(x + width / 2, at)));
				}).map((button) => button.textContent.trim()));
				if (small.length) report(`too small for a finger: ${small.join(', ')}`);
			}

			// Every button once, apart from the squares of the chess boards. Some appear or go away on the way.
			const buttons = page.locator('main button:not(.square):visible:enabled');
			const pressed = new Set();
			for (let i = 0; i < await buttons.count(); i++) {
				const button = buttons.nth(i);
				const name = await button.evaluate((element) => `${element.closest('section, .panel')?.id || ''} "${(element.getAttribute('aria-label') || element.textContent).trim()}"`, null, { timeout: 1000 }).catch(() => null);
				if (!name || pressed.has(name)) continue;
				pressed.add(name);
				doing = `after pressing ${name.trim()}`;
				await button.evaluate((element) => element.click(), null, { timeout: 1000 }).catch(() => {});
				if (new URL(page.url()).pathname !== address) await page.goBack();
			}
			await page.waitForTimeout(300);
			await look();
			console.log(`${size}: ${address}, ${pressed.size} buttons`);
			await page.close();
		}
		if (size === 'phone' || size === 'laptop') await checkApp(context, size, problems);
		await context.close();
	}
	const home = await browser.newPage({ serviceWorkers: 'block' });
	await home.route((url) => url.origin !== site, (route) => route.abort());
	await home.goto(site);
	for (const [width, height] of HOME_FITS) {
		await home.setViewportSize({ width, height });
		const over = await home.evaluate(() => document.documentElement.scrollHeight - window.innerHeight);
		if (over > 0) console.log(`Note: the home page is ${over}px too tall for a screen of ${width} by ${height}.`);
	}
} finally {
	await browser.close();
	server.close();
}

for (const [link, from] of links) {
	const [address, hash] = link.split('#');
	if (address === '/no-such-page') continue;
	if (!fileFor(address)) problems.add(`${from}: the link to ${address} leads nowhere`);
	// An address such as /coursework#ece or /lab#matrix=1,0,0,1 is for the page itself to read.
	else if (hash && ids[address] && !hash.includes('=') && !ids[address].includes(hash)) problems.add(`${from}: there is no "${hash}" on ${address}`);
}

if (problems.size) {
	console.error(`\n${[...problems].join('\n')}`);
	process.exitCode = 1;
} else console.log('Every page works.');
