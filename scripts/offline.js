// Runs last in "npm run build": writes build/sw.js from src/sw.js, with the list of files that every visitor's
// browser keeps for when there is no connection. Large ones, such as the resume's PDF, are kept only once opened.
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';

const root = path.resolve(import.meta.dirname, '..');
const build = path.join(root, 'build');
const pages = JSON.parse(fs.readFileSync(path.join(root, 'src/pages.json'), 'utf8')).filter((p) => !p.hidden);

const LARGEST = 60_000; // bytes, for pictures and fonts
const assets = fs.readdirSync(path.join(build, 'assets'))
	.filter((name) => /\.(js|css)$/.test(name) || (/\.(webp|woff2|svg)$/.test(name) && fs.statSync(path.join(build, 'assets', name)).size < LARGEST))
	.map((name) => `/assets/${name}`);
const files = [...pages.map((p) => p.path), ...assets];

// The version changes with any of these files. Assets have it in their names; pages need to be read.
const hash = crypto.createHash('sha256').update(files.join());
pages.forEach((p) => hash.update(fs.readFileSync(path.join(build, p.path === '/' ? 'index.html' : `${p.path.slice(1)}.html`))));
const source = fs.readFileSync(path.join(root, 'src/sw.js'), 'utf8');
hash.update(source);

fs.writeFileSync(path.join(build, 'sw.js'), source
	.replace('__CACHE__', `site-${hash.digest('hex').slice(0, 12)}`)
	.replace('__FILES__', JSON.stringify(files)));
console.log(`offline: ${files.length} files are kept for when there is no connection`);
