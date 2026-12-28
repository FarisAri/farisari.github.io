// The picture on the Coursework page of which courses build on which, from the lists in content.js.
// Gives { columns, rows, courses, links }: courses are { code, name, term, x, y }, with the term as x and
// the row as y, and links are [from, to]. Courses that nothing connects to are left out, and so are links
// between two courses of the same term.
export function courseMap({ terms, builds, rows }) {
	const all = terms.flatMap((term, t) => term.courses.map(([code, name]) => ({ code, name, term: term.title, t })));
	const find = (code) => all.find((course) => course.code === code);
	const links = Object.entries(builds)
		.flatMap(([to, before]) => before.map((from) => [find(from), find(to)]))
		.filter(([from, to]) => from && to && from.t < to.t);
	const courses = all.filter((course) => links.some((link) => link.includes(course)));
	const columns = [...new Set(courses.map((course) => course.term))];
	const taken = (x, y) => courses.some((course) => course.x === x && course.y === y);
	for (const course of courses) {
		const x = columns.indexOf(course.term);
		const row = rows.findIndex((list) => list.includes(course.code));
		if (row !== -1 && !taken(x, row)) Object.assign(course, { x, y: row });
	}
	// The rest go in the free row nearest to the courses they build on.
	for (const course of courses.filter((c) => c.y === undefined)) {
		const x = columns.indexOf(course.term);
		const before = links.filter(([from, to]) => to === course && from.y !== undefined).map(([from]) => from.y);
		const want = before.length ? before.reduce((a, b) => a + b) / before.length : rows.length;
		const free = Array.from({ length: courses.length + rows.length }, (_, y) => y).filter((y) => !taken(x, y));
		Object.assign(course, { x, y: free.reduce((a, b) => (Math.abs(b - want) < Math.abs(a - want) ? b : a)) });
	}
	return { columns, rows: Math.max(0, ...courses.map((course) => course.y + 1)), courses, links };
}

// Every course that comes before this one, or after it, however far away.
export function reach(code, links, forward) {
	const found = new Set();
	const visit = (from) => links.forEach(([a, b]) => {
		const [here, next] = forward ? [a, b] : [b, a];
		if (here.code === from && !found.has(next.code)) { found.add(next.code); visit(next.code); }
	});
	visit(code);
	return found;
}

// A course in the address: "MTH 341" <-> "#course=MTH-341". Null for a course that isn't on the map.
export const courseHash = (code) => `#course=${code.replace(' ', '-')}`;
export const codeFromHash = (hash, courses) => courses.find((course) => courseHash(course.code) === hash)?.code || null;
