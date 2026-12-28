import Page from '../Page';
import content from '../content';
import Alu from './Alu';
import Circuit from './Circuit';
import Field from './Field';
import Fourier from './Fourier';
import Matrix from './Matrix';
import notes from './notes.md';
import Routing from './Routing';
import Sampling from './Sampling';
import SpanningTree from './SpanningTree';
import Thumbnail from './Thumbnail';

const demos = [['fourier', Fourier], ['sampling', Sampling], ['matrix', Matrix], ['field', Field], ['circuit', Circuit], ['alu', Alu], ['mst', SpanningTree], ['routing', Routing]];

// The courses a demo goes with, from the links on the Coursework page.
const coursesFor = (key) => Object.entries(content.coursework.demos).filter(([, to]) => to === `/lab#${key}`).map(([code]) => code).join(', ') || content.lab[key].course;

export default function Lab() {
	return (
		<Page title={content.lab.title} intro={content.lab.intro}>
			<nav className="lab-index" id="demos" aria-label="Demos">
				{demos.map(([key]) => (
					<a key={key} href={`#${key}`}>
						<Thumbnail name={key} />
						<b>{content.lab[key].title}</b>
						<span className="muted">{coursesFor(key)}</span>
					</a>
				))}
			</nav>
			<div className="stack">
				{demos.map(([key, Demo]) => (
					<section className="panel lab" key={key} id={key}>
						<div className="lab-head">
							<h2>{content.lab[key].title}</h2>
							<a href="#demos">All demos ↑</a>
						</div>
						<p className="muted">{content.lab[key].text}</p>
						<Demo />
						<details className="notes">
							<summary>The math<span className="visually-hidden"> behind {content.lab[key].title}</span></summary>
							<div dangerouslySetInnerHTML={{ __html: notes[key] }} />
						</details>
					</section>
				))}
			</div>
		</Page>
	);
}
