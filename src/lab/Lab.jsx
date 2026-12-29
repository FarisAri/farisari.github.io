import { Fragment } from 'react';
import { Link } from 'react-router';
import DamagedLink from '../DamagedLink';
import Page from '../Page';
import content from '../content';
import { courseName, coursePath } from '../courses';
import Alu, { LIMITS as ALU } from './Alu';
import Circuit, { LIMITS as CIRCUIT } from './Circuit';
import Field, { textToField } from './Field';
import Fourier from './Fourier';
import { textToDrawing, textToNumbers } from './math';
import Matrix, { LIMITS as MATRIX } from './Matrix';
import notes from './notes.md';
import Routing, { textToRoute } from './Routing';
import Sampling, { LIMITS as SAMPLING } from './Sampling';
import SpanningTree, { LIMITS as POINTS, MOST } from './SpanningTree';
import Thumbnail from './Thumbnail';

// The name of each demo, the demo, and what reads the text of a link to it, such as /lab#matrix=2,1,1,2.
const numbers = (limits, most) => (text) => textToNumbers(text, limits, most);
const demos = [
	['fourier', Fourier, textToDrawing],
	['sampling', Sampling, numbers(SAMPLING)],
	['matrix', Matrix, numbers(MATRIX)],
	['field', Field, textToField],
	['circuit', Circuit, numbers(CIRCUIT)],
	['alu', Alu, numbers(ALU)],
	['mst', SpanningTree, numbers(POINTS, 2 * MOST)],
	['routing', Routing, textToRoute],
];

// The courses a demo goes with, from the links on the Coursework page.
const codesFor = (key) => {
	const codes = Object.entries(content.coursework.demos).filter(([, to]) => to === `/lab#${key}`).map(([code]) => code);
	return codes.length ? codes : [content.lab[key].course].filter(Boolean);
};

export default function Lab() {
	return (
		<Page title={content.lab.title} intro={content.lab.intro}>
			<nav className="lab-index" id="demos" aria-label="Demos">
				{demos.map(([key]) => (
					<a key={key} href={`#${key}`}>
						<Thumbnail name={key} />
						<b>{content.lab[key].title}</b>
						<span className="muted">{codesFor(key).join(', ')}</span>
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
						{codesFor(key).length ? (
							<p className="muted small-text lab-courses">Goes with {codesFor(key).map((code, i) => (
								<Fragment key={code}>{i ? ' and ' : ''}<Link to={coursePath(code)}>{courseName(code) ? `${courseName(code)} (${code.replace(' ', '\u00a0')})` : code}</Link></Fragment>
							))}.</p>
						) : null}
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
