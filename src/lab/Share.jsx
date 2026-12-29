import { useEffect, useRef, useState } from 'react';
import { keep, kept } from './kept';
import { numbersToText, textToNumbers } from './math';
import { shareLink } from '../share';

// Shares the numbers behind a demo as a link, such as /lab#matrix=2,1,1,2, and opens such links. Without a link, the
// numbers are the ones that the visitor left there.
// "limits" says what each number may be and "most" how many there can be, as for textToNumbers. "onOpen" gets the numbers from a link.
export default function Share({ name, numbers, limits, most, onOpen, children }) {
	const [note, setNote] = useState('');
	const text = numbersToText(numbers);
	useEffect(() => setNote(''), [text]);

	const here = useRef(null);
	const open = useRef(null);
	open.current = () => {
		const [demo, rest] = window.location.hash.slice(1).split('=');
		const found = demo === name && rest ? textToNumbers(rest, limits, most) : null;
		if (!found) return false;
		onOpen(found);
		here.current.closest('section').scrollIntoView();
		return true;
	};
	const untouched = useRef(text); // what the demo starts with, until it changes
	useEffect(() => {
		if (text === untouched.current) return;
		untouched.current = null;
		keep(name, text);
	}, [name, text]);
	useEffect(() => {
		const read = () => open.current();
		const left = read() ? null : textToNumbers(kept(name) || '', limits, most);
		if (left) onOpen(left);
		window.addEventListener('hashchange', read);
		return () => window.removeEventListener('hashchange', read);
	}, []); // eslint-disable-line

	return (
		<p ref={here} className="small-text lab-share" hidden={!numbers.length}>
			<button type="button" className="link-button" onClick={async () => setNote(await shareLink(`#${name}=${text}`))}>{children}</button> <span className="muted" role="status">{note}</span>
		</p>
	);
}
