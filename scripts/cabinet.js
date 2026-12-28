// Part of "npm run build". Curvature Cabinet asks other websites for its 3D library, its math
// library and its fonts. This puts copies next to the published page and points it at those, so
// it opens even where those websites are blocked. It also adds cabinet-extras.html, with a better fit
// on phones and a link back to the site, and what shared links show. The file in public/ stays as Faris wrote it.
import fs from 'node:fs';
import path from 'node:path';

const root = path.join(import.meta.dirname, '..');
const app = path.join(root, 'build', 'curvature-cabinet');
const lib = path.join(app, 'lib');
const modules = path.join(root, 'node_modules');

const FONTS = [
	['Alegreya Sans', 'alegreya-sans', 400, 'normal'], ['Alegreya Sans', 'alegreya-sans', 500, 'normal'], ['Alegreya Sans', 'alegreya-sans', 700, 'normal'],
	['Old Standard TT', 'old-standard-tt', 400, 'normal'], ['Old Standard TT', 'old-standard-tt', 700, 'normal'], ['Old Standard TT', 'old-standard-tt', 400, 'italic'],
];

const version = (name) => JSON.parse(fs.readFileSync(path.join(modules, name, 'package.json'), 'utf8')).version;
const copy = (from, to) => { fs.mkdirSync(path.dirname(path.join(lib, to)), { recursive: true }); fs.copyFileSync(path.join(modules, from), path.join(lib, to)); };

// Each address in the page, and what to use instead. The versions must match, so if the page moves
// to a newer library, it simply goes on using the address it asks for until package.json follows.
const katex = version('katex'), three = version('three').split('.')[1];
const swaps = [
	[`https://cdnjs.cloudflare.com/ajax/libs/KaTeX/${katex}/katex.min.css`, 'katex/katex.min.css', () => {
		copy('katex/dist/katex.min.css', 'katex/katex.min.css');
		fs.readdirSync(path.join(modules, 'katex/dist/fonts')).filter((f) => f.endsWith('.woff2')).forEach((f) => copy(`katex/dist/fonts/${f}`, `katex/fonts/${f}`));
	}],
	[`https://cdnjs.cloudflare.com/ajax/libs/KaTeX/${katex}/katex.min.js`, 'katex/katex.min.js', () => copy('katex/dist/katex.min.js', 'katex/katex.min.js')],
	[`https://cdnjs.cloudflare.com/ajax/libs/three.js/r${three}/three.min.js`, 'three.min.js', () => copy('three/build/three.min.js', 'three.min.js')],
	['https://fonts.googleapis.com/css2?family=Alegreya+Sans:wght@400;500;700&family=Old+Standard+TT:ital,wght@0,400;0,700;1,400&display=swap', 'fonts/fonts.css', () => {
		const css = FONTS.map(([family, name, weight, style]) => {
			const file = `${name}-latin-${weight}-${style}.woff2`;
			copy(`@fontsource/${name}/files/${file}`, `fonts/${file}`);
			return `@font-face { font-family: '${family}'; font-weight: ${weight}; font-style: ${style}; font-display: swap; src: url(${file}) format('woff2'); }\n`;
		});
		fs.writeFileSync(path.join(lib, 'fonts', 'fonts.css'), css.join(''));
	}],
];

const page = path.join(app, 'index.html');
let html = fs.readFileSync(page, 'utf8');
for (const [address, file, make] of swaps) {
	if (!html.includes(address)) { console.warn(`cabinet: the page no longer asks for ${address}, so nothing was replaced`); continue; }
	make();
	html = html.replaceAll(address, `lib/${file}`);
}
// Only the fonts needed this early connection.
if (!html.includes('fonts.googleapis.com')) html = html.replace(/<link rel="preconnect" href="https:\/\/fonts\.gstatic\.com"[^>]*>\n?/, '');
if (!html.includes('</body>')) throw new Error('cabinet: the page has no </body> to put cabinet-extras.html before');
html = html.replace('</body>', () => `${fs.readFileSync(path.join(import.meta.dirname, 'cabinet-extras.html'), 'utf8')}</body>`);
// What search engines and shared links show, in the words and with the picture of the Geometry page.
const read = (file) => JSON.parse(fs.readFileSync(path.join(root, file), 'utf8'));
const { homepage } = read('package.json');
const { title, description, image } = read('src/pages.json').find((p) => p.path === '/geometry');
const escape = (s) => s.replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;');
const address = `${homepage}/curvature-cabinet/`;
const head = `<meta name="description" content="${escape(description)}">
<link rel="canonical" href="${address}">
<link rel="icon" href="/icon-192.png" type="image/png">
<meta property="og:type" content="website">
<meta property="og:site_name" content="Faris Ari">
<meta property="og:title" content="${escape(title)}">
<meta property="og:description" content="${escape(description)}">
<meta property="og:url" content="${address}">
<meta property="og:image" content="${homepage}${image}">
<meta property="og:image:width" content="1200">
<meta property="og:image:height" content="630">
<meta name="twitter:card" content="summary_large_image">
`;
if (!html.includes('</head>')) throw new Error('cabinet: the page has no </head> to put its description before');
html = html.replace('</head>', () => `${head}</head>`);
fs.writeFileSync(page, html);

// Their licenses ask to be passed along.
['three', 'katex', '@fontsource/alegreya-sans', '@fontsource/old-standard-tt']
	.forEach((name) => copy(`${name}/LICENSE`, `licenses/${name.split('/').pop()}.txt`));
console.log('cabinet: libraries and fonts are served from the site');
