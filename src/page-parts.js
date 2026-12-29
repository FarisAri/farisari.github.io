// The three largest pages are files of their own, so that the other pages start sooner, Home above all.
// The first page a visitor opens is complete before React takes over (entry-client.jsx), and the rest are
// fetched once there is nothing else to do, so going to one of them doesn't wait either.
import { lazy } from 'react';

const files = {
	'/chess': () => import('./Chess'),
	'/cube': () => import('./Cube'),
	'/lab': () => import('./lab/Lab'),
};
const loaded = {};

export const loadPage = async (path) => { if (files[path]) loaded[path] ??= await files[path](); };
export const loadPages = () => Promise.all(Object.keys(files).map(loadPage));

// If the file can't be had, such as when a new version of the site was published meanwhile, the browser opens the address itself.
const reload = () => { window.location.reload(); return new Promise(() => {}); };

// Going to one of them before its file is here shows a line running along the top (see index.css).
const fetchPage = async (path) => {
	const { dataset } = document.documentElement;
	dataset.waiting = '';
	try {
		await loadPage(path);
		return loaded[path];
	}
	catch { return reload(); }
	finally { delete dataset.waiting; }
};

// React.lazy waits for a promise even when it is done. One that answers at once keeps the page from flashing.
const page = (path) => lazy(() => (loaded[path] ? { then: (use) => use(loaded[path]) } : fetchPage(path)));
export const Chess = page('/chess');
export const Cube = page('/cube');
export const Lab = page('/lab');
