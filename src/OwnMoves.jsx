import { useLayoutEffect, useRef, useState } from 'react';
import { useLocation } from 'react-router';
import { readMoves } from './own-moves';
import { raceHash } from './race';
import { shareLink } from './share';

// Where visitors type their own scramble, for the timer and the picture. "showing" is the scramble on the page now.
export default function OwnMoves({ showing, onUse }) {
	const [typed, setTyped] = useState('');
	const [used, setUsed] = useState(null); // the moves last used, as one text
	const [problem, setProblem] = useState('');
	const [note, setNote] = useState('');
	const { hash } = useLocation();
	const box = useRef(null);
	useLayoutEffect(() => { if (hash === '#moves') box.current.open = true; }, [hash]); // from the search box
	const use = (e) => {
		e.preventDefault();
		const read = readMoves(typed);
		setProblem(read.problem || '');
		setNote('');
		if (!read.moves) return;
		setUsed(read.moves.join(' '));
		onUse(read.moves);
	};
	const on = used && showing?.join(' ') === used;
	const count = used ? used.split(' ').length : 0;
	return (
		<details id="moves" ref={box} className="notes scramble-notes own-moves">
			<summary>Type your own scramble</summary>
			<div>
				<form onSubmit={use}>
					<label htmlFor="own-moves">Race a friend on the same scramble, or see what some moves do, such as <span className="moves-example" translate="no">(R U R’ U’)6</span>.</label>
					<input id="own-moves" value={typed} onChange={(e) => { setTyped(e.target.value); setProblem(''); }} translate="no"
						autoComplete="off" autoCorrect="off" autoCapitalize="characters" spellCheck="false" enterKeyHint="go"
						aria-invalid={Boolean(problem)} aria-describedby="own-moves-note" />
					<button type="submit" className="button">Use these moves</button>
				</form>
				<p id="own-moves-note" className="small-text" role="status">
					{problem || (on ? <>The scramble is now your {count === 1 ? 'move' : `${count} moves`}. <button type="button" className="link-button" onClick={async () => setNote(await shareLink(raceHash(used, Infinity)))}>Share this scramble</button> {note}</> : '')}
				</p>
			</div>
		</details>
	);
}
