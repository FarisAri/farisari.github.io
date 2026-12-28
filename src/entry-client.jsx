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
