import { Link } from 'react-router';

import External from './External';
import Icon from './Icon';
import ThemeButton from './ThemeButton';
import content from './content';
import pages from './pages.json';
import { activeTerm, termStatus, useToday } from './terms';

// The line next to each page name. Coursework and Reading fill themselves in from content.js.
function pageNote(path, today) {
	if (path === '/coursework') {
		const term = activeTerm(content.coursework.terms, today);
		if (term) {
			const name = term.title.split(' ').slice(0, 2).join(' '); // without the emoji
			return `${termStatus(term.title, today) === 'current' ? 'Now' : 'Next'}: ${name}`;
		}
	}
	if (path === '/reading') {
		const [current] = content.reading.sections[0].books;
		if (current) return `Now: ${current.title}`;
	}
	return content.home.notes[path];
}

const accounts = [
	['github', 'GitHub'],
	['linkedin', 'LinkedIn'],
	['youtube', 'YouTube'],
].filter(([key]) => content.links[key]);

export default function Home() {
	const today = useToday();
	const { tagline, now, featured } = content.home;
	return (
		<main id="main" className="home">
			<div className="home-theme"><ThemeButton /></div>

			<div className="home-who">
				<img className="avatar" src={content.avatar} alt={content.name} width="560" height="560" fetchPriority="high" />
				<h1 tabIndex={-1}>{content.name}</h1>
				<p className="tagline">{tagline}</p>
				{now ? <p className="now">{now}</p> : null}
				<p className="location">{content.location}</p>
				<div className="contact">
					{content.email ? <a className="email" href={`mailto:${content.email}`}><Icon name="email" />{content.email}</a> : null}
					{accounts.map(([key, label]) => (
						<External key={key} className="icon-button" href={content.links[key]} aria-label={label} title={label}><Icon name={key} /></External>
					))}
				</div>
			</div>

			<div className="home-what">
				{featured ? (
					<Link className="featured" to={featured.to}>
						<img src={featured.image} alt={featured.imageAlt} width="560" height="460" />
						<span className="featured-text">
							<b>{featured.title}</b>
							<span>{featured.text}</span>
							<span className="featured-go">{featured.label} →</span>
						</span>
					</Link>
				) : null}
				<nav className="page-list" aria-label="Pages">
					{pages.filter((p) => !p.hidden && p.path !== '/').map((p) => (
						<Link key={p.path} to={p.path}>
							<b>{p.name}</b>
							<span>{pageNote(p.path, today)}</span>
						</Link>
					))}
				</nav>
			</div>
		</main>
	);
}
