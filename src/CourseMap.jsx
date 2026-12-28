import { useMemo, useState } from 'react';
import useArrowKeys from './arrow-keys';
import { courseMap, reach } from './course-map';
import content from './content';

// "Fall 2026 🍂" -> ["Fall", "2026"]
const termWords = (title) => title.split(' ').slice(0, 2);
const list = (codes) => (codes.length < 3 ? codes.join(' and ') : `${codes.slice(0, -1).join(', ')}, and ${codes[codes.length - 1]}`);

// Which courses build on which. Pick one to see what led to it and what it leads to.
export default function CourseMap() {
	const { map, terms } = content.coursework;
	const { columns, rows, courses, links } = useMemo(() => courseMap({ ...map, terms }), [map, terms]);
	const [picked, setPicked] = useState(null);
	const [over, setOver] = useState(null); // the course under the mouse or the keyboard focus
	const arrowKeys = useArrowKeys();
	const code = over || picked;
	const course = courses.find((c) => c.code === code);
	const before = useMemo(() => (code ? reach(code, links, false) : new Set()), [code, links]);
	const after = useMemo(() => (code ? reach(code, links, true) : new Set()), [code, links]);
	const lit = (c) => !code || c === code || before.has(c) || after.has(c);
	// A line is part of the story if it lies on a way into the course or on a way out of it.
	const litLink = ([a, b]) => (before.has(a.code) && (b.code === code || before.has(b.code))) || (after.has(b.code) && (a.code === code || after.has(a.code)));
	const names = (set) => courses.filter((c) => set.has(c.code)).map((c) => c.code.replace(' ', '\u00a0'));

	return (
		<section className="panel course-map" data-keys="Arrow keys move">
			<h2>{map.title}</h2>
			<p className="muted">{map.text}</p>
			<div className="map-terms" style={{ '--columns': columns.length }} aria-hidden="true">
				{columns.map((title) => <span key={title}>{termWords(title).map((word) => <span key={word}>{word} </span>)}</span>)}
			</div>
			<div className="map" style={{ '--columns': columns.length, '--rows': rows }} role="group" aria-label="Courses by term" {...arrowKeys} onPointerLeave={() => setOver(null)}>
				<svg viewBox={`0 0 ${columns.length} ${rows}`} preserveAspectRatio="none" aria-hidden="true">
					{[...links].sort((p, q) => litLink(p) - litLink(q)).map((link) => {
						const [a, b] = link;
						const mid = (a.x + b.x + 1) / 2;
						return <path key={a.code + b.code} className={litLink(link) ? 'lit' : code ? 'dim' : undefined} d={`M${a.x + 0.5},${a.y + 0.5} C${mid},${a.y + 0.5} ${mid},${b.y + 0.5} ${b.x + 0.5},${b.y + 0.5}`} />;
					})}
				</svg>
				{courses.map((c) => (
					<button key={c.code} type="button" style={{ gridColumn: c.x + 1, gridRow: c.y + 1 }} className={lit(c.code) ? undefined : 'dim'}
						aria-pressed={picked === c.code} aria-label={`${c.code}, ${c.name}, ${termWords(columns[c.x]).join(' ')}`}
						onClick={() => setPicked(picked === c.code ? null : c.code)}
						onPointerEnter={(e) => { if (e.pointerType === 'mouse') setOver(c.code); }}
						onFocus={(e) => { if (e.currentTarget.matches(':focus-visible')) setOver(c.code); }} onBlur={() => setOver(null)}>
						{c.code.split(' ').map((word) => <span key={word}>{word} </span>)}
					</button>
				))}
			</div>
			<p className="map-about" role="status">
				{course ? (
					<>
						<b>{course.code}, {course.name}</b><br />
						{before.size ? `Builds on ${list(names(before))}. ` : 'Starts from here. '}
						{after.size ? `Leads to ${list(names(after))}.` : ''}
					</>
				) : 'Pick a course to see what led to it and what it leads to.'}
			</p>
		</section>
	);
}
