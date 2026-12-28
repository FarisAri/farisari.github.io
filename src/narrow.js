import { useSyncExternalStore } from 'react';

// Whether the screen is as narrow as a phone's, where wide boards are turned or cropped to a taller
// shape so that they stay big enough to tap. index.css has the same width for the shapes.
const query = () => window.matchMedia('(max-width: 37.49em)');
const subscribe = (listener) => {
	const narrow = query();
	narrow.addEventListener('change', listener);
	return () => narrow.removeEventListener('change', listener);
};
export const useNarrow = () => useSyncExternalStore(subscribe, () => query().matches, () => false);
