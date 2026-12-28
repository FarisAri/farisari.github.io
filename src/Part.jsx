import { Component, Suspense } from 'react';

// Around the parts of a page that load on their own. If one can't be loaded, the rest of the page stays.
// With "place", an empty box that holds the space, the part is an extra: it says nothing while loading or if it fails.
export default class Part extends Component {
	state = { failed: false };

	static getDerivedStateFromError() { return { failed: true }; }

	render() {
		const { children, loading, place } = this.props;
		if (!this.state.failed) return <Suspense fallback={place || <div className="loading replay-loading"><span className="spinner" />{loading}</div>}>{children}</Suspense>;
		if (place) return null;
		return (
			<div role="alert">
				<p className="muted">This part didn’t load.</p>
				<div className="buttons retry"><button type="button" className="button" onClick={() => window.location.reload()}>Reload the page</button></div>
			</div>
		);
	}
}
