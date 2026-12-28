import DamagedLink from '../DamagedLink';
import Page from '../Page';
import content from '../content';
import Alu, { LIMITS as ALU } from './Alu';
import Circuit, { LIMITS as CIRCUIT } from './Circuit';
import Field, { LIMITS as FIELD } from './Field';
import Fourier from './Fourier';
import { textToDrawing, textToNumbers } from './math';
import Matrix, { LIMITS as MATRIX } from './Matrix';
import notes from './notes.md';
import Routing, { LIMITS as ROUTING } from './Routing';
import Sampling, { LIMITS as SAMPLING } from './Sampling';
import SpanningTree, { LIMITS as POINTS, MOST } from './SpanningTree';
import Thumbnail from './Thumbnail';

// The name of each demo, the demo, and what reads the text of a link to it, such as /lab#matrix=2,1,1,2.
const numbers = (limits, most) => (text) => textToNumbers(text, limits, most);
const demos = [
	['fourier', Fourier, textToDrawing],
	['sampling', Sampling, numbers(SAMPLING)],
	['matrix', Matrix, numbers(MATRIX)],
	['field', Field, numbers(FIELD)],
	['circuit', Circuit, numbers(CIRCUIT)],
	['alu', Alu, numbers(ALU)],
	['mst', SpanningTree, numbers(POINTS, 2 * MOST)],
	['routing', Routing, numbers(ROUTING)],
];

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
				{demos.map(([key, Demo, read]) => (
					<section className="panel lab" key={key} id={key}>
						<div className="lab-head">
							<h2>{content.lab[key].title}</h2>
							<a href="#demos">All demos ↑</a>
						</div>
						<DamagedLink name={key} what="what was shared" good={read} />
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
