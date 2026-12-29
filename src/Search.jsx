import { useEffect, useMemo, useRef, useState } from 'react';
import { Link, useLocation } from 'react-router';

import External from './External';
import Icon from './Icon';
import content from './content';
import pages from './pages.json';
import { correct, nearly, search, searchEntries } from './search';

const OPEN = 'open-search';
const MOST = 8; // results to list
const TRY = ['circuit', 'puzzle', 'MTH 341', 'Python'];

export const openSearch = () => window.dispatchEvent(new Event(OPEN));

export function SearchButton() {
	return (
		<button type="button" className="icon-button" onClick={openSearch} aria-label="Search this site" title="Search this site (Ctrl or ⌘ and K)">
			<Icon name="search" />
		</button>
	);
}

// The search box over the page. The button opens it, and so does Ctrl+K, or Command+K on a Mac.
export default function Search() {
	const box = useRef(null);
	const input = useRef(null);
	const [typed, setTyped] = useState('');
	const { pathname } = useLocation();
	const entries = useMemo(() => searchEntries(content, pages), []);
	// With a typing mistake, what was probably meant.
	// And when nothing has every word, "some" says which words these results do have.
	const [found, meant, some] = useMemo(() => {
		const exact = search(entries, typed);
		const other = exact.length ? null : correct(entries, typed);
		const near = other ? search(entries, other) : [];
		if (near.length) return [near.slice(0, MOST), other, null];
		if (exact.length) return [exact.slice(0, MOST), null, null];
		const close = nearly(entries, other || typed);
		return [close.found, null, close.found.length ? close.words.map((word) => `“${word}”`).join(', ') : null];
	}, [entries, typed]);
	const count = `${found.length} result${found.length === 1 ? '' : 's'}`;

	useEffect(() => {
		const open = () => {
			if (document.querySelector('dialog[open]')) return;
			setTyped('');
			box.current.showModal();
		};
		const onKey = (e) => {
			if (e.key.toLowerCase() !== 'k' || !(e.ctrlKey || e.metaKey) || e.altKey || e.shiftKey) return;
			e.preventDefault();
			if (box.current.open) box.current.close();
			else open();
		};
		window.addEventListener(OPEN, open);
		window.addEventListener('keydown', onKey);
		return () => { window.removeEventListener(OPEN, open); window.removeEventListener('keydown', onKey); };
	}, []);

	const close = () => box.current.close();
	const links = () => [...box.current.querySelectorAll('.found a')];
	const onKeyDown = (e) => {
		e.stopPropagation(); // the boards and the timer under it use some of the same keys
		if (e.key === 'Enter' && e.target === input.current) { e.preventDefault(); links()[0]?.click(); return; }
		if (e.key !== 'ArrowDown' && e.key !== 'ArrowUp') return;
		const stops = [input.current, ...links()];
		const next = stops[stops.indexOf(document.activeElement) + (e.key === 'ArrowDown' ? 1 : -1)];
		if (!next) return;
		e.preventDefault();
		next.focus();
	};
	// To a part of the page that is open already, the browser goes by itself.
	const go = (e, to) => {
		if (e.ctrlKey || e.metaKey || e.shiftKey) return; // opens in a new tab
		close();
		const [path, hash] = to.split('#');
		if (path !== (pathname.replace(/\/+$/, '') || '/')) return;
		e.preventDefault();
		if (!hash) window.scrollTo(0, 0);
		else if (window.location.hash === `#${hash}`) document.getElementById(hash.split('=')[0])?.scrollIntoView();
		else window.location.hash = hash;
	};

	return (
		// A click on the dialog itself, not its contents, is a click outside the box.
		<dialog ref={box} className="search" aria-label="Search this site" onKeyDown={onKeyDown} onClick={(e) => { if (e.target === box.current) close(); }}>
			<div className="search-inner">
				<div className="search-line">
					<input ref={input} type="search" value={typed} onChange={(e) => setTyped(e.target.value)} aria-label="Search this site" placeholder="Search this site" autoFocus autoComplete="off" autoCapitalize="none" spellCheck="false" enterKeyHint="go" />
					<button type="button" className="icon-button" onClick={close} aria-label="Close search"><Icon name="close" /></button>
				</div>
				<p className="visually-hidden" role="status">{!typed.trim() ? '' : found.length ? meant ? `${count} for ${meant}` : some ? `The closest: ${count} with ${some}` : count : 'Nothing found.'}</p>
				{meant ? <p className="muted search-hint">Showing results for <b>{meant}</b>.</p> : null}
				{some ? <p className="muted search-hint">{typed.trim().includes(' ') ? 'Nothing here has all of those words. ' : ''}The closest, with {some}:</p> : null}
				{found.length ? (
					<ul className="found">
						{found.map(({ title, about, to, out }) => {
							const text = <><b>{title}</b><span className="muted">{about}</span></>;
							return <li key={title + to}>{out ? <External href={to} onClick={close}>{text}</External> : <Link to={to} onClick={(e) => go(e, to)}>{text}</Link>}</li>;
						})}
					</ul>
				) : (
					<p className="muted search-hint">
						{typed.trim() ? 'Nothing found. ' : 'Pages, courses, demos, and more. '}Try{' '}
						{TRY.map((word, i) => <span key={word}>{i ? ', ' : ''}<button type="button" className="link-button" onClick={() => { setTyped(word); input.current.focus(); }}>{word}</button></span>)}.
					</p>
				)}
			</div>
		</dialog>
	);
}
