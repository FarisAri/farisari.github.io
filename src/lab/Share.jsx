import { useEffect, useRef, useState } from 'react';
import { keep, kept } from './kept';
import { numbersToText, textToNumbers } from './math';
import { shareLink } from '../share';

// Shares the numbers behind a demo as a link, such as /lab#matrix=2,1,1,2, and opens such links. Without a link, the
// numbers are the ones that the visitor left there. Also puts a demo back as it started, and undoes that. "what" is what is shared.
// "limits" says what each number may be and "most" how many there can be, as for textToNumbers. "onOpen" gets the numbers from a link.
// A demo that shares more than numbers has its own "write" and "read" for the text.
export default function Share({ name, numbers, limits, most, onOpen, what, write = numbersToText, read: readText = (text) => textToNumbers(text, limits, most) }) {
	const [note, setNote] = useState('');
	const text = write(numbers);
	useEffect(() => setNote(''), [text]);

	const here = useRef(null);
	const open = useRef(null);
	open.current = () => {
		const [demo, rest] = window.location.hash.slice(1).split('=');
		const found = demo === name && rest ? readText(rest) : null;
		if (!found) return false;
		onOpen(found);
		here.current.closest('section').scrollIntoView();
		return true;
	};
	const [start] = useState({ numbers, text });
	const [before, setBefore] = useState(null); // the numbers that a reset replaced
	const reset = () => {
		setBefore(text === start.text ? null : numbers);
		onOpen(text === start.text ? before : start.numbers);
	};
	const untouched = useRef(text); // what the demo starts with, until it changes
	useEffect(() => {
		if (text === untouched.current) return;
		untouched.current = null;
		keep(name, text);
	}, [name, text]);
	useEffect(() => {
		const read = () => open.current();
		const last = read() ? null : kept(name);
		const left = last === '' ? [] : readText(last || ''); // they may have taken away every point
		if (left) onOpen(left);
		window.addEventListener('hashchange', read);
		return () => window.removeEventListener('hashchange', read);
	}, []); // eslint-disable-line

	return (
		<p ref={here} className="small-text lab-share link-row">
			{numbers.length ? <button type="button" className="link-button" onClick={async () => setNote(await shareLink(`#${name}=${text}`))}>Share {what}</button> : null}
			{text !== start.text || before ? <button type="button" className="link-button" onClick={reset}>{text === start.text ? 'Undo' : `Reset ${what}`}</button> : null}
			<span className="muted" role="status">{note}</span>
		</p>
	);
}
