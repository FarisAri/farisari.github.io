import { Fragment, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { Link, Outlet, Route, Routes, useLocation, useNavigate, useNavigationType } from 'react-router';

import CopyEmail from './CopyEmail';
import CourseMap from './CourseMap';
import { courseHash } from './course-map';
import { courseName, coursePath, onMap } from './courses';
import External from './External';
import Home from './Home';
import Page from './Page';
import Project from './Project';
import Search, { openSearch } from './Search';
import SideMenu from './SideMenu';
import content from './content';
import { Chess, Cube, Lab } from './page-parts';
import pages from './pages.json';
import { searchEntries, slug, suggest } from './search';
import { activeTerm, termStatus, useToday } from './terms';

// What is going on at the moment, put together from the rest of content.js.
const Now = () => {
	const today = useToday();
	const { about, coursework, reading, resume } = content;
	const jobs = resume.sections.flatMap((section) => section.entries).filter((entry) => entry.dates?.endsWith('Present'));
	const term = activeTerm(coursework.terms, today);
	const [book] = reading.sections[0].books;
	if (!about.nowTitle) return null;
	return (
		<section className="panel now-panel">
			<h2>{about.nowTitle}</h2>
			<dl>
				{jobs.length ? (
					<div>
						<dt><Link to="/resume">Working</Link></dt>
						{jobs.map((job) => <dd key={job.title}>{job.title}<span className="muted">{job.org}</span></dd>)}
					</div>
				) : null}
				{term ? (
					<div>
						<dt><Link to="/coursework">{termStatus(term.title, today) === 'current' ? 'Taking' : 'Taking next'}</Link></dt>
						{term.courses.map(([code, name]) => {
							const to = onMap.has(code) ? coursePath(code) : coursework.demos[code];
							return <dd key={code}>{to ? <Link to={to}>{name}</Link> : name}</dd>;
						})}
					</div>
				) : null}
				{book ? <div><dt><Link to="/reading">Reading</Link></dt><dd>{book.link ? <External href={book.link}>{book.title}</External> : book.title}{book.author ? <span className="muted">{book.author}</span> : null}</dd></div> : null}
			</dl>
		</section>
	);
};

const About = () => (
	<Page title={content.about.greeting}>
		<div className="about">
			<div className="about-text">
				{content.about.paragraphs.map((text, idx) => (
					<p key={idx}>
						{Array.isArray(text)
							? text.map((part, i) => typeof part === 'string' ? part : <Link key={i} to={part.to}><b>{part.text}</b></Link>)
							: text}
					</p>
				))}
			</div>
			<img className="photo" src={content.about.image} alt={content.about.imageAlt} width="754" height="1000" fetchPriority="high" />
			<Now />
		</div>
	</Page>
);

const STATUS_LABEL = { current: 'This term', upcoming: 'Upcoming' };

const subjectOf = (code) => content.coursework.subjects[code.split(' ')[0]] || 'Other';

// The chosen subject is in the address, as in /coursework#ece, so it can be shared and is still there after going back.
const Coursework = () => {
	const today = useToday();
	const { terms, subjects, school, demos } = content.coursework;
	const { hash } = useLocation();
	const navigate = useNavigate();
	// The published page shows everything, so the subject in the address is only looked at after that.
	const [ready, setReady] = useState(false);
	useLayoutEffect(() => setReady(true), []);
	const subject = (ready && [...Object.values(subjects), 'Other'].find((name) => hash === `#${name.toLowerCase()}`)) || null; // null shows everything
	const all = terms.flatMap((term) => term.courses);
	const filters = [[null, 'All', all.length], ...[...Object.values(subjects), 'Other']
		.map((name) => [name, name, all.filter((course) => subjectOf(course[0]) === name).length])];
	const shown = terms
		.map((term) => ({ ...term, courses: term.courses.filter((course) => !subject || subjectOf(course[0]) === subject) }))
		.filter((term) => term.courses.length > 0)
		.reverse(); // newest term first
	return (
		<Page title="Coursework" intro={school}>
			<div className="filters" role="group" aria-label="Subject">
				{filters.filter(([, , n]) => n > 0).map(([value, label, n]) => (
					<button key={label} type="button" aria-pressed={subject === value} onClick={() => navigate(value ? `#${value.toLowerCase()}` : '/coursework', { replace: true })}>{label} <span>{n}</span></button>
				))}
			</div>
			<div className="terms">
				{shown.map((term) => {
					const status = termStatus(term.title, today);
					return (
						<section className="panel" key={term.title}>
							<div className="term-title">
								<h2>{term.title}</h2>
								{STATUS_LABEL[status] ? <span className={`chip ${status}`}>{STATUS_LABEL[status]}</span> : null}
							</div>
							<ul className="courses">
								{term.courses.map(([code, name, ...notes]) => (
									<li key={code}>
										<b>{onMap.has(code) ? <Link to={courseHash(code)} aria-label={`${code}, see how it fits with the other courses`}>{code}</Link> : code}</b>
										<span>
											{name.replace(/ (I+)$/, '\u00a0$1')}
											{notes.map((href, i) => <span key={href}> <External href={href}>notes{notes.length > 1 ? ` ${i + 1}` : ''}</External></span>)}
											{demos[code] ? <> <Link className="demo" to={demos[code]} aria-label={`Demo for ${name}`}>demo</Link></> : null}
										</span>
									</li>
								))}
							</ul>
						</section>
					);
				})}
			</div>
			{content.coursework.map ? <CourseMap subject={subject} subjectOf={subjectOf} /> : null}
		</Page>
	);
};

const Projects = () => (
	<Page title="Projects">
		<div className="stack">
			{content.projects.map((project) => <Project key={project.title} project={project} />)}
		</div>
	</Page>
);

// "https://www.linkedin.com/in/farisari/" -> "linkedin.com/in/farisari"
const short = (url) => url.replace(/^https?:\/\/(www\.)?|\/$/g, '');

const Skills = () => (
	<section id="skills">
		<h2>Skills</h2>
		<dl>
			{content.resume.skills.map(([name, list]) => <div key={name}><dt>{name}</dt><dd>{list}</dd></div>)}
		</dl>
	</section>
);

const Resume = () => (
	<Page title={<><span className="print-only">{content.name} · </span>Resume</>} intro={
		<span className="resume-contact">
			{content.email ? <span className="resume-email"><a href={`mailto:${content.email}`}>{content.email}</a><CopyEmail /></span> : null}
			{Object.values(content.links).filter(Boolean).reverse().map((url) => <External key={url} href={url}>{short(url)}</External>)}
			<span className="print-only">farisari.github.io</span>
		</span>
	}>
		<div className="buttons">
			<External className="button filled" href="/resume.pdf">Open PDF</External>
			<a className="button" href="/resume.pdf" download="Faris-Ari-Resume.pdf">Download</a>
		</div>
		<div className="resume">
			{content.resume.sections.map((section, i) => (
				<Fragment key={section.title}>
					<section>
						<h2>{section.title}</h2>
						{section.entries.map((entry) => (
							<article key={entry.title} id={slug(entry.title)}>
								<div className="entry-head">
									<h3>{entry.title}</h3>
									{entry.dates ? <span className="entry-dates">{entry.dates}</span> : null}
								</div>
								{entry.org || entry.place ? <p className="muted">{[entry.org, entry.place].filter(Boolean).join(' · ')}</p> : null}
								{entry.note ? <p>{entry.note}</p> : null}
								{entry.points ? <ul>{entry.points.map((point) => <li key={point}>{point}</li>)}</ul> : null}
								{entry.demo ? <p className="entry-demo"><Link to={entry.demo.to}>{entry.demo.text} →</Link></p> : null}
							</article>
						))}
					</section>
					{i === 0 ? <Skills /> : null}
				</Fragment>
			))}
		</div>
	</Page>
);

const Geometry = () => {
	const { title, intro, app, parts, github, image, imageAlt } = content.geometry;
	// On phones the 3D model would trap scrolling inside the page, so they keep the picture, which opens the app.
	const [embed, setEmbed] = useState(false);
	useEffect(() => {
		const wide = window.matchMedia('(min-width: 56.25em)');
		const update = () => setEmbed(wide.matches);
		update();
		wide.addEventListener('change', update);
		return () => wide.removeEventListener('change', update);
	}, []);
	return (
		<Page title={title} intro={intro} wide>
			<div className="buttons">
				<External className="button filled" href={app}>Open full screen</External>
				<External className="button" href={github}>View code</External>
			</div>
			<div className="geometry">
				{embed
					? <iframe src={app} title={title} />
					: <External href={app}><img src={image} alt={`${imageAlt}. Opens the app.`} width="908" height="680" /></External>}
			</div>
			<ul className="panel geometry-parts">
				{parts.map(([name, part, text]) => <li key={part}><External href={`${app}#${part}`}><b>{name}</b></External><span className="muted">{text}</span></li>)}
			</ul>
		</Page>
	);
};

const ReadingList = () => (
	<Page title="Reading" intro={content.reading.intro}>
		<div className="stack">
			{content.reading.sections.map((section) => (
				<section className="panel" key={section.title}>
					<h2>{section.title}</h2>
					{section.books.length === 0 ? <p className="muted">Nothing here right now.</p> : null}
					<ul className="books">
						{section.books.map((book) => (
							<li key={book.title}>
								<b>{book.link ? <External href={book.link}>{book.title}</External> : book.title}</b>
								{book.author ? <span className="muted"> by {book.author}</span> : null}
								{book.note || book.demo ? (
									<div className="book-more">
										{book.note ? <span className="muted">{book.note}</span> : null}
										{book.demo ? <Link className="demo" to={book.demo.to}>{book.demo.text} →</Link> : null}
									</div>
								) : null}
								{courseName(book.course) ? <p className="muted small-text book-course">Same subject as <Link to={coursePath(book.course)}>{courseName(book.course)} ({book.course.replace(' ', '\u00a0')})</Link></p> : null}
							</li>
						))}
					</ul>
				</section>
			))}
		</div>
	</Page>
);

const Sketches = () => (
	<Page title={content.sketches.title} intro={content.sketches.intro}>
		<div className="sketches">
			{content.sketches.images.map((image, idx) => <img className="panel" key={idx} src={image} alt={`Sketch ${idx + 1}`} loading="lazy" />)}
		</div>
	</Page>
);

const NotFound = () => {
	const { pathname } = useLocation();
	// Every wrong address is sent the same page, so the suggestions come once the page is running. The home page has a button.
	const [meant, setMeant] = useState([]);
	useEffect(() => { setMeant(suggest(searchEntries(content, pages), pathname, pages.filter((page) => !page.hidden)).filter(({ to }) => to !== '/')); }, [pathname]);
	return (
		<Page title="Page not found" intro="There's nothing at this address. It may have moved, or the link may have a typo.">
			<div role="status">
				{meant.length ? (
					<div className="meant">
						<h2>Did you mean {meant.length > 1 ? 'one of these' : 'this'}?</h2>
						<ul className="found">
							{meant.map(({ title, about, to, out }) => {
								const text = <><b>{title}</b><span className="muted">{about}</span></>;
								return <li key={title + to}>{out ? <External href={to}>{text}</External> : <Link to={to}>{text}</Link>}</li>;
							})}
						</ul>
					</div>
				) : null}
			</div>
			<div className="buttons">
				<Link className="button filled" to="/">Go to the home page</Link>
				<button type="button" className="button" onClick={openSearch}>Search this site</button>
			</div>
		</Page>
	);
};

// Parts of a page can change height while they load, which moves everything below them. This keeps the part that
// a link leads to in its place until the visitor does something, or for a few seconds.
const TOUCHES = ['wheel', 'touchstart', 'pointerdown', 'keydown'];
const stayAt = (id) => {
	const watch = new ResizeObserver(() => document.getElementById(id)?.scrollIntoView());
	const stop = () => {
		clearTimeout(timer);
		watch.disconnect();
		TOUCHES.forEach((name) => window.removeEventListener(name, stop));
	};
	const timer = setTimeout(stop, 6000);
	TOUCHES.forEach((name) => window.addEventListener(name, stop, { passive: true }));
	watch.observe(document.body);
	return stop;
};

// On every page change: sets the tab title, scrolls to the top and counts a view in GoatCounter.
// After the first page it also moves focus to the heading, so screen readers announce the new page.
const PageChange = () => {
	const { pathname, hash, key } = useLocation();
	const lastPath = useRef(pathname);
	const type = useNavigationType();
	// Where the visitor was in each step of this visit. Browsers keep that too, but going back to an address such as
	// /lab#mst takes Chrome to the demo instead.
	const scrolled = useRef({ key, places: {} });
	useLayoutEffect(() => { Object.assign(scrolled.current, { key, back: scrolled.current.places[key] }); }, [key]);
	useEffect(() => {
		const keep = () => { scrolled.current.places[scrolled.current.key] = window.scrollY; };
		window.addEventListener('scroll', keep, { passive: true });
		return () => window.removeEventListener('scroll', keep);
	}, []);
	useEffect(() => {
		const page = pages.find((p) => !p.hidden && p.path === (pathname.replace(/\/+$/, '') || '/'));
		const title = page ? page.title : 'Page not found';
		document.title = title ? `${title} · ${content.name}` : content.name;
		const id = hash.slice(1).split('=')[0]; // such as a demo on the Lab page
		// After going back or loading the page again, the browser returns to where the visitor was.
		const arrived = lastPath.current !== pathname ? type !== 'POP' : performance.getEntriesByType('navigation')[0]?.type === 'navigate';
		const stop = id && arrived ? stayAt(id) : null;
		if (lastPath.current !== pathname) {
			lastPath.current = pathname;
			document.documentElement.dataset.moved = ''; // lets index.css fade in every page but the first
			const target = id && document.getElementById(id);
			if (type === 'POP') { // going back: the browser returns to where the visitor was
				const { back } = scrolled.current;
				if (id && back !== undefined) requestAnimationFrame(() => requestAnimationFrame(() => window.scrollTo(0, back)));
			}
			else if (target) target.scrollIntoView();
			else window.scrollTo(0, 0);
			document.querySelector('h1')?.focus({ preventScroll: true });
		}

		let tries = 0;
		let timer;
		const send = () => {
			if (window.goatcounter && window.goatcounter.count) window.goatcounter.count({ path: pathname });
			else if (tries++ < 20) timer = setTimeout(send, 250);
		};
		send();
		return () => { clearTimeout(timer); stop?.(); };
	}, [pathname]); // eslint-disable-line
	return null;
};

// At the bottom of every page: where to go next, in the order of the menu.
const NextPage = () => {
	const { pathname } = useLocation();
	const shown = pages.filter((p) => !p.hidden);
	const here = shown.findIndex((p) => p.path === (pathname.replace(/\/+$/, '') || '/'));
	if (here === -1) return null;
	const next = shown[(here + 1) % shown.length];
	return <nav className="next-page" aria-label="Next page"><Link to={next.path}>{next.path === '/' ? 'Back to Home' : `Next: ${next.name}`} →</Link></nav>;
};

// These do nothing until JavaScript runs, so they say so to visitors who have it turned off.
const NEEDS_SCRIPT = ['/lab', '/chess', '/cube'];

const Layout = () => {
	const { pathname } = useLocation();
	return (
		<div className="layout">
			<SideMenu />
			<main id="main">
				<p className="print-only">{content.name} · {content.email} · farisari.github.io</p>
				{NEEDS_SCRIPT.includes(pathname.replace(/\/+$/, '')) ? <noscript><p className="no-script">This page needs JavaScript. Turn it on in your browser to use it.</p></noscript> : null}
				<Outlet />
				<NextPage />
			</main>
		</div>
	);
};

const elements = {
	'/about': <About />,
	'/coursework': <Coursework />,
	'/projects': <Projects />,
	'/lab': <Lab />,
	'/reading': <ReadingList />,
	'/chess': <Chess />,
	'/cube': <Cube />,
	'/geometry': <Geometry />,
	'/resume': <Resume />,
	'/sketches': <Sketches />,
};

const App = () => (
	<>
		<a className="skip" href="#main">Skip to content</a>
		<PageChange />
		<Search />
		<Routes>
			<Route path="/" element={<Home />} />
			<Route element={<Layout />}>
				{pages.filter((p) => !p.hidden && elements[p.path]).map((p) => (
					<Route key={p.path} path={p.path} element={elements[p.path]} />
				))}
				<Route path="*" element={<NotFound />} />
			</Route>
		</Routes>
	</>
);

export default App;
