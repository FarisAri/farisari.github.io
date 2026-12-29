// The last step of "npm run build". Writes every page as its own complete HTML file, so
// pages show before any JavaScript runs, search engines can read them, and shared links
// get the right title and preview. Also writes 404.html and sitemap.xml.
import fs from 'node:fs';
import path from 'node:path';
import { checkContent } from './check-content.js';
import { content, pages as allPages, render } from '../node_modules/.prerender/entry-server.js';

const root = path.join(import.meta.dirname, '..');
const build = path.join(root, 'build');
const SITE = JSON.parse(fs.readFileSync(path.join(root, 'package.json'), 'utf8')).homepage;
const pages = allPages.filter((p) => !p.hidden);
const template = fs.readFileSync(path.join(build, 'index.html'), 'utf8');

const escape = (s) => s.replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;');

function replace(html, pattern, value) {
	if (!pattern.test(html)) throw new Error(`prerender: ${pattern} not found in build/index.html`);
	return html.replace(pattern, (_, before, after) => before + value + after);
}

// Tells search engines who the site is about.
const person = JSON.stringify({
	'@context': 'https://schema.org',
	'@type': 'ProfilePage',
	url: `${SITE}/`,
	mainEntity: {
		'@type': 'Person',
		name: content.name,
		description: content.home.tagline,
		image: `${SITE}/icon-512.png`,
		url: `${SITE}/`,
		sameAs: Object.values(content.links),
		affiliation: { '@type': 'CollegeOrUniversity', name: 'Oregon State University' },
	},
}).replace(/</g, '\\u003c');

// Fetch the fonts right away, so text doesn't change shape while loading.
const fonts = fs.readdirSync(path.join(build, 'assets'))
	.filter((f) => /latin-(400|600|700)-normal.*\.woff2$/.test(f))
	.map((f) => `<link rel="preload" href="/assets/${f}" as="font" type="font/woff2" crossorigin />`)
	.join('');

// The large pages are files of their own (see src/page-parts.js). Naming them here, with the files they need themselves,
// has the browser fetch them along with the rest instead of afterwards.
const scripts = fs.readdirSync(path.join(build, 'assets')).filter((f) => f.endsWith('.js'));
// The games for the Chess page start to load right away instead of once its program runs; readCopy() in src/chess-data.js
// takes them from here. A <link rel="preload"> would be shorter, but Safari then downloads them twice.
const DATA = { '/chess': '<script>window.chessCopy=fetch("/chess-games.json").then(function(r){return r.ok?r.json():null}).catch(function(){return null})</script><link rel="preconnect" href="https://api.chess.com" crossorigin />' };
function preloads(route) {
	const own = scripts.find((f) => f.toLowerCase().startsWith(`${route.slice(1)}-`));
	if (!own) return '';
	const needs = [...fs.readFileSync(path.join(build, 'assets', own), 'utf8').matchAll(/from\s*["'`]\.\/([^"'`]+\.js)["'`]/g)].map(([, f]) => f);
	const programs = [own, ...needs.filter((f) => !f.startsWith('index-'))].map((f) => `<link rel="modulepreload" href="/assets/${f}" crossorigin />`).join('');
	return programs + (DATA[route] || '');
}

function page({ route, title, description, url, image = '/social-card.png' }) {
	const fullTitle = escape(title ? `${title} · ${content.name}` : content.name);
	let html = template;
	html = replace(html, /(<title>)[^<]*(<\/title>)/, fullTitle);
	html = replace(html, /(<meta property="og:title" content=")[^"]*(")/, fullTitle);
	html = replace(html, /(<meta name="description" content=")[^"]*(")/, escape(description));
	html = replace(html, /(<meta property="og:description" content=")[^"]*(")/, escape(description));
	html = replace(html, /(<link rel="canonical" href=")[^"]*(")/, url);
	html = replace(html, /(<meta property="og:url" content=")[^"]*(")/, url);
	html = replace(html, /(<meta property="og:image" content=")[^"]*(")/, SITE + image);
	html = replace(html, /()(<\/head>)/, fonts + preloads(route) + (route === '/' ? `<script type="application/ld+json">${person}</script>` : ''));
	return replace(html, /(<div id="root">)(<\/div>)/, render(route));
}

const html = Object.fromEntries(pages.map((p) => [p.path, page({ ...p, route: p.path, url: SITE + p.path })]));

// Stop here if something in the text would go wrong. On GitHub, these show up on the page of the run.
const { problems, notes } = checkContent({ content, pages: allPages, html, exists: (file) => file !== '/' && fs.existsSync(path.join(root, 'public', file)) });
const say = (kind, text) => console.log(process.env.GITHUB_ACTIONS ? `::${kind}::${text}` : `${kind === 'error' ? 'PROBLEM' : 'Note'}: ${text}`);
notes.forEach((text) => say('warning', text));
problems.forEach((text) => say('error', text));
if (problems.length) {
	console.log('\nThe site was not built. Fix the problems above in src/content.js or src/pages.json, and the next try will work.');
	process.exit(1);
}

pages.forEach((p) => {
	const file = p.path === '/' ? 'index.html' : `${p.path.slice(1)}.html`;
	fs.writeFileSync(path.join(build, file), html[p.path]);
});

fs.writeFileSync(path.join(build, '404.html'),
	page({ route: '/404', title: 'Page not found', description: `Page not found on ${content.name}'s website.`, url: `${SITE}/` })
		.replace(/<link rel="canonical"[^>]*>/, '<meta name="robots" content="noindex" />'));

// The full-screen Curvature Cabinet is its own page (see cabinet.js).
const urls = [...pages.map((p) => p.path), '/curvature-cabinet/'].map((address) => `  <url><loc>${SITE}${address}</loc></url>`).join('\n');
fs.writeFileSync(path.join(build, 'sitemap.xml'),
	`<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls}\n</urlset>\n`);

console.log(`prerender: wrote ${pages.length} pages, 404.html and sitemap.xml`);
