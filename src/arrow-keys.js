import { useEffect, useRef } from 'react';

const DIRECTIONS = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] };

// The box to go to from boxes[from] with an arrow key, or -1. The closest one wins, and being off to the side counts one and a half times. (More than that, and some links on the Lab page can’t be reached.)
// With `inOrder`, left and right follow the order of the list instead, like text does.
export function neighbor(boxes, from, key, inOrder) {
	const [dx, dy] = DIRECTIONS[key];
	if (dx && inOrder) return from + dx < boxes.length ? from + dx : -1;
	const at = boxes[from];
	let best = -1, bestScore = Infinity;
	boxes.forEach((box, i) => {
		const x = box.left + box.width / 2 - at.left - at.width / 2, y = box.top + box.height / 2 - at.top - at.height / 2;
		const ahead = x * dx + y * dy, aside = Math.abs(x * dy) + Math.abs(y * dx);
		const score = ahead + 1.5 * aside;
		if (ahead >= 2 && score < bestScore) { best = i; bestScore = score; }
	});
	return best;
}

// Makes a group of buttons one stop for the Tab key, with the arrow keys to move around inside.
// Spread the result on the element around the buttons.
export default function useArrowKeys({ inOrder = false } = {}) {
	const box = useRef(null);
	const current = useRef(null);
	const buttons = () => [...box.current.querySelectorAll('button:not(:disabled), [role="button"]')];
	const mark = (all) => all.forEach((b) => b.setAttribute('tabindex', b === current.current ? 0 : -1));

	// After every render, since buttons come and go.
	useEffect(() => {
		if (!box.current) return;
		const all = buttons();
		if (!all.includes(current.current)) current.current = all.find((b) => b.getAttribute('aria-pressed') === 'true') || all[0];
		mark(all);
	});

	const onFocus = (e) => {
		const all = buttons();
		if (!all.includes(e.target)) return;
		current.current = e.target;
		mark(all);
	};
	const onKeyDown = (e) => {
		if (e.ctrlKey || e.metaKey || e.altKey || e.shiftKey) return;
		const all = buttons();
		const from = all.indexOf(e.target);
		if (from < 0) return;
		let next;
		if (e.key === 'Home') next = 0;
		else if (e.key === 'End') next = all.length - 1;
		else if (DIRECTIONS[e.key]) next = neighbor(all.map((b) => b.getBoundingClientRect()), from, e.key, inOrder);
		else return;
		e.preventDefault();
		all[next]?.focus();
	};
	return { ref: box, onFocus, onKeyDown };
}
