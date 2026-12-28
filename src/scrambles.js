import { useCallback, useEffect, useRef, useState } from 'react';
import { scramble } from './cube';
import { ask, stopSolver } from './solver-client';

// Scrambles like the ones at competitions, which lead to a random cube. Each takes the solver about a
// quarter of a second, so two are made ahead and kept in the browser for the next visit.
const STORAGE = 'cube-next-scrambles';
const AHEAD = 2;
// The solver also needs a moment to get ready on the first visit. After this many milliseconds,
// 20 random moves have to do.
const PATIENCE = 1500;

let kept = []; // used when saving is blocked
const read = () => {
	try { kept = JSON.parse(localStorage.getItem(STORAGE)) || []; } catch { /* saving is blocked */ }
	return Array.isArray(kept) ? kept.filter((s) => typeof s === 'string' && s) : [];
};
const write = (list) => {
	kept = list;
	try { localStorage.setItem(STORAGE, JSON.stringify(list)); } catch { /* saving is blocked */ }
};

// The scramble to show, or null while it is being made; a function that goes to the next one; and one that shows the given moves.
export default function useScrambles() {
	const [moves, setMoves] = useState(null);
	const making = useRef(0);
	const waiting = useRef(null); // the timeout after which random moves are shown

	const show = useCallback((list) => {
		clearTimeout(waiting.current);
		waiting.current = null;
		setMoves(list);
	}, []);
	const makeMore = useCallback(() => {
		for (let missing = AHEAD - read().length - making.current; missing > 0; missing--) {
			making.current++;
			ask({ scramble: true }).then((made) => {
				making.current--;
				if (waiting.current) { show(made); makeMore(); }
				else write([...read(), made.join(' ')]);
			}, () => {
				making.current--;
				if (waiting.current) show(scramble());
			});
		}
	}, [show]);
	const next = useCallback(() => {
		const [first, ...rest] = read();
		if (first) {
			write(rest);
			show(first.split(' '));
		} else {
			show(null);
			waiting.current = setTimeout(() => show(scramble()), PATIENCE);
		}
		makeMore();
	}, [show, makeMore]);

	useEffect(() => {
		next();
		return () => {
			clearTimeout(waiting.current);
			making.current = 0;
			stopSolver();
		};
	}, [next]);
	return [moves, next, show];
}
