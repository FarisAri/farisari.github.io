import { useEffect, useState } from 'react';
import Icon from './Icon';
import content from './content';
import { copyText } from './share';

// Copies the email address, for the many computers where an email link opens nothing useful. Phones don't show it,
// since the link works there (see .copy-email in index.css).
export default function CopyEmail() {
	const [note, setNote] = useState('');
	useEffect(() => {
		if (!note) return undefined;
		const timer = setTimeout(() => setNote(''), 3000);
		return () => clearTimeout(timer);
	}, [note]);
	return (
		<span className="copy-email">
			<button type="button" className="icon-button" onClick={async () => setNote(await copyText(content.email))} aria-label="Copy the email address" title="Copy the email address">
				<Icon name={note === 'Copied.' ? 'done' : 'copy'} />
			</button>
			<span className="copy-note" role="status">{note}</span>
		</span>
	);
}
