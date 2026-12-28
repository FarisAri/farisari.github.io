import { useEffect, useMemo, useState } from 'react';

// Says so when a shared link to this part of a page, such as /chess#play=..., can't be read. Without it, visitors
// would take what is there instead for what was shared. "good" tells whether the text after the "=" can be read.
export default function DamagedLink({ name, what, good }) {
	const [text, setText] = useState(null);
	useEffect(() => {
		const read = () => {
			const [part, ...rest] = window.location.hash.slice(1).split('=');
			setText(part === name && rest.length ? rest.join('=') : null);
		};
		read();
		window.addEventListener('hashchange', read);
		return () => window.removeEventListener('hashchange', read);
	}, [name]);
	const damaged = useMemo(() => text !== null && !good(text), [text, good]);
	return <div role="status">{damaged ? <p className="damaged">This link is damaged or cut short, so it can’t show {what}. Ask for a new one.</p> : null}</div>;
}
