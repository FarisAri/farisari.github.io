// Runs after "npm run build". Gives every page its own HTML file, so links such as
// /about load directly and show the right title and preview when shared, and writes
// 404.html and sitemap.xml.
const fs = require('fs');
const path = require('path');

const SITE = require('../package.json').homepage;
const NAME = 'Faris Ari';
const build = path.join(__dirname, '..', 'build');
const pages = require('../src/pages.json').filter((p) => !p.hidden);
const template = fs.readFileSync(path.join(build, 'index.html'), 'utf8');

const escape = (s) => s.replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;');

function replace(html, pattern, value) {
	if (!pattern.test(html)) throw new Error(`postbuild: ${pattern} not found in build/index.html`);
	return html.replace(pattern, (_, before, after) => before + escape(value) + after);
}

function render({ title, description, url }) {
	const fullTitle = title ? `${title} · ${NAME}` : NAME;
	let html = template;
	html = replace(html, /(<title>)[^<]*(<\/title>)/, fullTitle);
	html = replace(html, /(<meta property="og:title" content=")[^"]*(")/, fullTitle);
	html = replace(html, /(<meta name="description" content=")[^"]*(")/, description);
	html = replace(html, /(<meta property="og:description" content=")[^"]*(")/, description);
	html = replace(html, /(<link rel="canonical" href=")[^"]*(")/, url);
	html = replace(html, /(<meta property="og:url" content=")[^"]*(")/, url);
	return html;
}

pages.forEach((p) => {
	const file = p.path === '/' ? 'index.html' : `${p.path.slice(1)}.html`;
	fs.writeFileSync(path.join(build, file), render({ ...p, url: SITE + p.path }));
});

fs.writeFileSync(path.join(build, '404.html'),
	render({ title: 'Page not found', description: `Page not found on ${NAME}'s website.`, url: `${SITE}/` })
		.replace(/<link rel="canonical"[^>]*>/, '<meta name="robots" content="noindex"/>'));

const urls = pages.map((p) => `  <url><loc>${SITE}${p.path}</loc></url>`).join('\n');
fs.writeFileSync(path.join(build, 'sitemap.xml'),
	`<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls}\n</urlset>\n`);

console.log(`postbuild: wrote ${pages.length} pages, 404.html and sitemap.xml`);
