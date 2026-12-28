import { useEffect, useRef } from 'react';
import { Link, useLocation } from 'react-router';

import Icon from './Icon';
import { SearchButton } from './Search';
import ThemeButton from './ThemeButton';
import content from './content';
import pages from './pages.json';

function Menu({ onNavigate }) {
	const { pathname } = useLocation();
	const here = pathname.replace(/\/+$/, '') || '/';
	return (
		<>
			<img className="avatar" src={content.avatar} alt="" width="96" height="96" />
			<div className="menu-name" translate="no">{content.name}</div>
			<nav aria-label="Pages">
				{pages.filter((p) => !p.hidden).map((p) => (
					<Link key={p.path} to={p.path} aria-current={p.path === here ? 'page' : undefined} onClick={onNavigate}>
						<Icon name={p.path} />{p.name}
					</Link>
				))}
			</nav>
		</>
	);
}

export default function SideMenu() {
	const drawer = useRef(null);
	const close = () => drawer.current.close();

	// If the window grows past phone size while the menu is open, close it.
	useEffect(() => {
		const wide = window.matchMedia('(min-width: 56.25em)');
		const onChange = () => { if (wide.matches) close(); };
		wide.addEventListener('change', onChange);
		return () => wide.removeEventListener('change', onChange);
	}, []);

	return (
		<>
			{/* Top bar on phones */}
			<header className="topbar">
				<button type="button" className="icon-button" onClick={() => drawer.current.showModal()} aria-label="Open menu"><Icon name="menu" /></button>
				<Link to="/" translate="no">{content.name}</Link>
				<SearchButton />
				<ThemeButton />
			</header>
			{/* A click on the dialog itself, not its contents, is a click outside the menu. */}
			<dialog ref={drawer} className="drawer" aria-label="Menu" onClick={(e) => { if (e.target === drawer.current) close(); }}>
				<div className="drawer-inner">
					<button type="button" className="icon-button drawer-close" onClick={close} aria-label="Close menu"><Icon name="close" /></button>
					<Menu onNavigate={close} />
				</div>
			</dialog>

			{/* Always visible on wider screens */}
			<header className="sidebar">
				<Menu />
				<div className="menu-tools"><ThemeButton /><SearchButton /></div>
			</header>
		</>
	);
}
