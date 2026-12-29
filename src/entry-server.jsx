// Used while building: scripts/prerender.js turns each page into HTML with this.
import { renderToString } from 'react-dom/server';
import { StaticRouter } from 'react-router';
import App from './App';
import { loadPages } from './page-parts';

export { default as content } from './content';
export { default as pages } from './pages.json';

await loadPages();

export const render = (path) => renderToString(<StaticRouter location={path}><App /></StaticRouter>);
