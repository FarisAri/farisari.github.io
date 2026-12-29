// Part of "npm run build": looks for slips in src/content.js and src/pages.json that would otherwise go live
// without a word. "problems" stop the build, and the site stays as it was. "notes" are only mentioned.
import { courseMap } from '../src/course-map.js';

const TERM = /^(Winter|Spring|Summer|Fall) (\d{4})\b/;
const SEASONS = ['Winter', 'Spring', 'Summer', 'Fall'];

// "html" gives the finished HTML of each page by its address, and "exists" tells whether a file is in public/.
export function checkContent({ content, pages, html, exists }) {
	const problems = [], notes = [];
	const shown = pages.filter((p) => !p.hidden).map((p) => p.path);

	// ---------- Links to pages and demos on this site ----------
	const checkLink = (to, where) => {
		const [path, id] = to.split('#');
		if (exists(path)) return;
		if (!pages.some((p) => p.path === path)) problems.push(`${where} links to "${to}", but there is no page "${path}".`);
		else if (!shown.includes(path)) notes.push(`${where} links to "${to}", but that page is hidden in src/pages.json, so the link leads to "Page not found".`);
		else if (id && !html[path].includes(`id="${id}"`)) problems.push(`${where} links to "${to}", but there is nothing called "${id}" on that page.`);
	};
	const { home, about, coursework, reading, resume } = content;
	const { terms, demos = {}, map } = coursework;
	if (home.featured) checkLink(home.featured.to, 'The line under the spinning surface (home.featured)');
	about.paragraphs.flat().forEach((part) => { if (part.to) checkLink(part.to, `The word "${part.text}" on the About page`); });
	Object.entries(demos).forEach(([code, to]) => checkLink(to, `The demo for ${code} (coursework.demos)`));
	reading.sections.flatMap((s) => s.books).forEach((book) => { if (book.demo) checkLink(book.demo.to, `The book "${book.title}"`); });
	resume.sections.flatMap((s) => s.entries).forEach((entry) => { if (entry.demo) checkLink(entry.demo.to, `The resume entry "${entry.title}"`); });

	// ---------- Links to other sites ----------
	const checkAddress = (url, where) => {
		if (!url) return;
		let good = exists(url);
		try { good ||= /^https?:$/.test(new URL(url).protocol); } catch { /* not a full address */ }
		if (!good) problems.push(`${where} links to "${url}", which isn't a full address. It should start with https://.`);
	};
	Object.entries(content.links).forEach(([name, url]) => checkAddress(url, `The ${name} icon`));
	reading.sections.flatMap((s) => s.books).forEach((book) => checkAddress(book.link, `The book "${book.title}"`));
	terms.flatMap((t) => t.courses).forEach(([code, , ...links]) => links.forEach((url) => checkAddress(url, `The notes for ${code}`)));
	content.projects.forEach((project) => checkAddress(project.github, `The project "${project.title}"`));

	// ---------- Terms and courses ----------
	let before = -1;
	const codes = new Map();
	for (const { title, courses } of terms) {
		const [, season, year] = title.match(TERM) || [];
		if (!season) problems.push(`The term "${title}" should start with a season and a full year, such as "Spring 2027", or the site can't tell when it is.`);
		else {
			const when = year * 4 + SEASONS.indexOf(season);
			if (when <= before) problems.push(`The term "${title}" is out of order. Terms go from the oldest to the newest.`);
			before = when;
		}
		for (const [code] of courses) {
			if (codes.has(code)) notes.push(`${code} is in both "${codes.get(code)}" and "${title}".`);
			codes.set(code, title);
		}
	}
	const known = (code, where) => { if (!codes.has(code)) notes.push(`${where} names "${code}", which isn't in any term, so it isn't shown.`); };
	Object.keys(demos).forEach((code) => known(code, 'coursework.demos'));
	reading.sections.flatMap((s) => s.books).forEach((book) => { if (book.course) known(book.course, `The book "${book.title}"`); });
	if (map) {
		Object.entries(map.builds).forEach(([code, needs]) => [code, ...needs].forEach((c) => known(c, 'coursework.map.builds')));
		map.rows.flat().forEach((code) => known(code, 'coursework.map.rows'));
		// A line that runs behind a course looks as if it stops there.
		const { courses, links } = courseMap({ ...map, terms });
		for (const [a, b] of links) {
			for (const c of courses.filter((course) => course.x > a.x && course.x < b.x)) {
				const t = (c.x - a.x) / (b.x - a.x);
				const y = a.y + (b.y - a.y) * t * t * (3 - 2 * t);
				if (Math.abs(y - c.y) <= 0.45) notes.push(`In the picture on the Coursework page, the line from ${a.code} to ${b.code} runs behind ${c.code}. Moving one of them to another row in coursework.map.rows would fix that.`);
			}
		}
	}

	// ---------- The rest ----------
	const day = home.nowUntil;
	if (day && (!/^\d{4}-\d\d-\d\d$/.test(day) || Number.isNaN(Date.parse(day)))) problems.push(`home.nowUntil is "${day}", but it should be a day such as "2027-06-30".`);
	for (const page of pages) {
		if (page.image && !exists(page.image)) problems.push(`The page "${page.name}" has the picture "${page.image}" in src/pages.json, but there is no such file in public/.`);
	}
	return { problems: [...new Set(problems)].slice(0, 20), notes: [...new Set(notes)].slice(0, 20) };
}
