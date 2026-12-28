import { useLayoutEffect, useState } from 'react';

// The width to draw a chart at: the width of the box around it, so that the labels stay readable on phones.
// On a large monitor the chart is drawn smaller and shown bigger, like the rest of the page (--px in index.css).
export function useWidth(box, first) {
	const [width, setWidth] = useState(first);
	useLayoutEffect(() => {
		const measure = () => {
			const px = parseFloat(getComputedStyle(box.current).getPropertyValue('--px')) || 1;
			if (box.current.clientWidth) setWidth(box.current.clientWidth / px);
		};
		const observer = new ResizeObserver(measure);
		measure();
		observer.observe(box.current);
		return () => observer.disconnect();
	}, []); // eslint-disable-line
	return width;
}
