import { useEffect, useRef, useState } from 'react';
import { numbersToText, textToNumbers } from './math';
import { shareLink } from '../share';

// Shares the numbers behind a demo as a link, such as /lab#matrix=2,1,1,2, and opens such links.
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
		if (!found) return;
		onOpen(found);
		here.current.closest('section').scrollIntoView();
	};
	useEffect(() => {
		const read = () => open.current();
		read();
		window.addEventListener('hashchange', read);
		return () => window.removeEventListener('hashchange', read);
	}, []);

	return (
		<p ref={here} className="small-text lab-share">
			<button type="button" className="link-button" onClick={async () => setNote(await shareLink(`#${name}=${text}`))}>{children}</button> <span className="muted" role="status">{note}</span>
		</p>
	);
}
