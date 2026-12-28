import { useRef } from 'react';
import External from './External';
import Icon from './Icon';

const LINKS = [
	['github', 'GitHub'],
	['devpost', 'Devpost'],
	['report', 'Report'],
	['poster', 'Poster'],
	['demo', 'Demo'],
	['tryitout', 'Try it out'],
];

function LinkButtons({ project }) {
	const links = LINKS.filter(([key]) => project[key]);
	if (links.length === 0) return null;
	return (
		<div className="buttons">
			{links.map(([key, label]) => <External key={key} className="button" href={project[key]}>{label}</External>)}
		</div>
	);
}

// A card for one project. If it has details, "Read more" opens them.
export default function Project({ project }) {
	const { image, title, description, details = [], tags = [] } = project;
	const dialog = useRef(null);
	const close = () => dialog.current.close();
	return (
		<article className="panel project">
			<img src={image} alt="" loading="lazy" />
			<div className="project-text">
				<h2>{title}</h2>
				<p>{description}</p>
				<div className="buttons">
					{details.length > 0 ? <button type="button" className="button filled" onClick={() => dialog.current.showModal()}>Read more</button> : null}
				</div>
				<LinkButtons project={project} />
			</div>
			{details.length > 0 ? (
				<dialog ref={dialog} className="project-dialog" aria-label={title} onClick={(e) => { if (e.target === dialog.current) close(); }}>
					<div className="project-details">
						<button type="button" className="icon-button drawer-close" onClick={close} aria-label="Close"><Icon name="close" /></button>
						<h2>{title}</h2>
						{details.map((text) => <p key={text}>{text}</p>)}
						{tags.length > 0 ? <p className="muted"><b>Built with:</b> {tags.join(', ')}</p> : null}
						<LinkButtons project={project} />
					</div>
				</dialog>
			) : null}
		</article>
	);
}
