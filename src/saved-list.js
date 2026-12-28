import { useSyncExternalStore } from 'react';

// Lists kept in the visitor's browser: cube times and solved puzzles. Every change starts from what is
// saved at that moment, so the site can be open in several tabs without one undoing the other's.
const EMPTY = [];
const lists = {}; // what each list held when it was last read, by its name in the browser's storage
const unsaved = new Set(); // lists the browser wouldn't save, which last until the page is closed
const listeners = new Set();

const read = (key) => {
	try {
		const list = JSON.parse(localStorage.getItem(key));
		return Array.isArray(list) ? list : EMPTY;
	} catch { return EMPTY; }
};
const current = (key) => (lists[key] ??= read(key));
const tell = () => listeners.forEach((listener) => listener());

export function changeList(key, change) {
	const next = change(unsaved.has(key) ? current(key) : read(key));
	lists[key] = next;
	try {
		localStorage.setItem(key, JSON.stringify(next));
		unsaved.delete(key);
	} catch { unsaved.add(key); }
	tell();
}

// Reads the lists again after another tab changed them, or when the Back button brings this page back.
const refresh = () => {
	for (const key of Object.keys(lists)) if (!unsaved.has(key)) delete lists[key];
	tell();
};
if (typeof window !== 'undefined') {
	window.addEventListener('storage', refresh);
	window.addEventListener('pageshow', (e) => { if (e.persisted) refresh(); });
}

const subscribe = (listener) => {
	listeners.add(listener);
	return () => listeners.delete(listener);
};
export const useSavedList = (key) => useSyncExternalStore(subscribe, () => current(key), () => EMPTY);
