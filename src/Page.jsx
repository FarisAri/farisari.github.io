// The heading, intro line and spacing shared by every page except Home. "wide" gives a page more room.
export default function Page({ title, intro, wide, children }) {
	return (
		<div className={wide ? 'page wide' : 'page'}>
			<h1 tabIndex={-1}>{title}</h1>
			{intro ? <p className="intro">{intro}</p> : null}
			<div className="page-body">{children}</div>
		</div>
	);
}
