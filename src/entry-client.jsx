import { createRoot, hydrateRoot } from 'react-dom/client';
import { BrowserRouter } from 'react-router';
import './fonts/fonts.css';
import './index.css';
import App from './App';

const root = document.getElementById('root');
const app = <BrowserRouter><App /></BrowserRouter>;

// The published pages already contain their content; "npm start" serves an empty one.
if (root.firstElementChild) hydrateRoot(root, app);
else createRoot(root).render(app);

// Keeps a copy of the site for when there is no connection (see sw.js), once everything else has loaded.
if (import.meta.env.PROD && 'serviceWorker' in navigator && !navigator.connection?.saveData) {
	window.addEventListener('load', () => { navigator.serviceWorker.register('/sw.js').catch(() => {}); });
}
