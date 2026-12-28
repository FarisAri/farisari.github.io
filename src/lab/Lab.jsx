import Page from '../Page';
import content from '../content';
import Alu from './Alu';
import Fourier from './Fourier';
import Matrix from './Matrix';
import SpanningTree from './SpanningTree';

const demos = [['fourier', Fourier], ['matrix', Matrix], ['alu', Alu], ['mst', SpanningTree]];

export default function Lab() {
	return (
		<Page title={content.lab.title} intro={content.lab.intro}>
			<div className="stack">
				{demos.map(([key, Demo]) => (
					<section className="panel lab" key={key} id={key}>
						<h2>{content.lab[key].title}</h2>
						<p className="muted">{content.lab[key].text}</p>
						<Demo />
					</section>
				))}
			</div>
		</Page>
	);
}
