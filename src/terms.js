import { useEffect, useState } from 'react';

// Works out whether a term such as "Winter 2027 ❄️" is happening now or still ahead.
// Rough Oregon State term dates, as [month, day] of the first and last day.
const DATES = {
	Winter: [[1, 1], [3, 25]],
	Spring: [[3, 26], [6, 15]],
	Summer: [[6, 16], [9, 15]],
	Fall: [[9, 16], [12, 15]],
};

export function termStatus(title, today) {
	const match = title.match(/^(Winter|Spring|Summer|Fall) (\d{4})/);
	if (!match) return null;
	const year = Number(match[2]);
	const [[startMonth, startDay], [endMonth, endDay]] = DATES[match[1]];
	if (today < new Date(year, startMonth - 1, startDay)) return 'upcoming';
	if (today < new Date(year, endMonth - 1, endDay + 1)) return 'current';
	return 'past';
}

// The term happening now or, between terms, the next one.
export function activeTerm(terms, today) {
	return terms.find((t) => termStatus(t.title, today) === 'current')
		|| terms.find((t) => termStatus(t.title, today) === 'upcoming')
		|| null;
}

// Whether a day such as "2027-06-30" is still ahead or is today. Always true without one.
export const isUntil = (day, today) => !day || today < new Date(`${day}T23:59:59`);

// The published HTML is written on the day the site is built. The first draw has to match it,
// so this starts at that day and then moves to the visitor's.
export function useToday() {
	const [today, setToday] = useState(() => new Date(__BUILD_DATE__));
	useEffect(() => setToday(new Date()), []);
	return today;
}
