import { createRoot, hydrateRoot } from 'react-dom/client';
import { BrowserRouter } from 'react-router';
import './fonts/fonts.css';
import './index.css';
import App from './App';
import { samePage } from './nearest-page';
import { loadPage, loadPages } from './page-parts';

const root = document.getElementById('root');
const app = <BrowserRouter><App /></BrowserRouter>;

// "/Chess" and "/chess.html" go to "/chess".
const meant = samePage(window.location.pathname);
if (meant) window.location.replace(meant.path + window.location.search + window.location.hash);
// The published pages already contain their content; "npm start" serves an empty one.
else {
	loadPage(window.location.pathname.replace(/\/+$/, '')).then(() => {
		if (root.firstElementChild) hydrateRoot(root, app);
		else createRoot(root).render(app);
		if (!navigator.connection?.saveData) (window.requestIdleCallback || setTimeout)(() => loadPages().catch(() => {}));
	});
}

// Keeps a copy of the site for when there is no connection (see sw.js), once everything else has loaded.
if (import.meta.env.PROD && 'serviceWorker' in navigator && !navigator.connection?.saveData) {
	window.addEventListener('load', () => { navigator.serviceWorker.register('/sw.js').catch(() => {}); });
}
