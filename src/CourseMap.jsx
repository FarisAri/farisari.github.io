import { useEffect, useMemo, useRef, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router';
import useArrowKeys from './arrow-keys';
import { codeFromHash, courseHash, courseMap, reach } from './course-map';
import content from './content';

// "Fall 2026 🍂" -> ["Fall", "2026"]
const termWords = (title) => title.split(' ').slice(0, 2);
const list = (codes) => (codes.length < 3 ? codes.join(' and ') : `${codes.slice(0, -1).join(', ')}, and ${codes[codes.length - 1]}`);

// Which courses build on which. Pick one to see what led to it and what it leads to.
// Until then the courses of the chosen subject stand out, if there is one. "subjectOf" gives the subject of a course.
export default function CourseMap({ subject, subjectOf }) {
	const { map, terms, demos } = content.coursework;
	const section = useRef(null);
	const { key, hash } = useLocation();
	const navigate = useNavigate();
	const { columns, rows, courses, links } = useMemo(() => courseMap({ ...map, terms }), [map, terms]);
	const [picked, setPicked] = useState(null);
	const [over, setOver] = useState(null); // the course under the mouse or the keyboard focus
	const arrowKeys = useArrowKeys();
	// The list above leads here, with the course in the address, as in /coursework#course=MTH-341.
	useEffect(() => {
		const wanted = codeFromHash(hash, courses);
		setPicked(wanted);
		setOver(null);
		if (!wanted) return;
		section.current.scrollIntoView();
		if (document.activeElement?.closest('.courses')) section.current.querySelector(`[data-code="${wanted}"]`).focus({ preventScroll: true });
	}, [key, hash, courses]);
	const pick = (c) => {
		const next = picked === c ? null : c;
		setPicked(next);
		if (codeFromHash(hash, courses)) navigate(next ? courseHash(next) : '/coursework', { replace: true });
	};
	const code = over || picked;
	const course = courses.find((c) => c.code === code);
	const before = useMemo(() => (code ? reach(code, links, false) : new Set()), [code, links]);
	const after = useMemo(() => (code ? reach(code, links, true) : new Set()), [code, links]);
	const inSubject = (c) => !subject || subjectOf(c) === subject;
	const lit = (c) => (code ? c === code || before.has(c) || after.has(c) : inSubject(c));
	// A line is part of the story if it lies on a way into the course or on a way out of it.
	const litLink = ([a, b]) => code && ((before.has(a.code) && (b.code === code || before.has(b.code))) || (after.has(b.code) && (a.code === code || after.has(a.code))));
	const dimLink = (link) => (code ? !litLink(link) : !link.every((c) => inSubject(c.code)));
	const names = (set) => courses.filter((c) => set.has(c.code)).map((c) => `${c.name.replace(/ (I+)$/, '\u00a0$1')} (${c.code.replace(' ', '\u00a0')})`);
	const book = content.reading.sections.flatMap(({ books }) => books).find((b) => b.course === picked);

	return (
		<section ref={section} id="course" className="panel course-map" data-keys="Arrow keys move">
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
						return <path key={a.code + b.code} className={litLink(link) ? 'lit' : dimLink(link) ? 'dim' : undefined} d={`M${a.x + 0.5},${a.y + 0.5} C${mid},${a.y + 0.5} ${mid},${b.y + 0.5} ${b.x + 0.5},${b.y + 0.5}`} />;
					})}
				</svg>
				{courses.map((c) => (
					<button key={c.code} type="button" data-code={c.code} style={{ gridColumn: c.x + 1, gridRow: c.y + 1 }} className={lit(c.code) ? undefined : 'dim'}
						aria-pressed={picked === c.code} aria-label={`${c.code}, ${c.name}, ${termWords(columns[c.x]).join(' ')}`}
						onClick={() => pick(c.code)}
						onPointerMove={(e) => { if (e.pointerType === 'mouse' && (e.movementX || e.movementY)) setOver(c.code); }} // not when the page moves under a still mouse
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
						{code === picked && (demos[code] || book) ? (
							<span className="map-more">
								{demos[code] ? <Link className="demo" to={demos[code]} aria-label={`See a demo for ${course.name}`}>See a demo</Link> : null}
								{book ? <Link className="demo" to="/reading">On my reading list: {book.title}</Link> : null}
							</span>
						) : null}
					</>
				) : 'Pick a course to see what led to it and what it leads to.'}
			</p>
		</section>
	);
}
