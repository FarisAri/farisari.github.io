import Icon from './Icon';

// Switches between light and dark and remembers the choice, unless it is what the device has anyway: then the site
// goes back to following the device, which may turn dark in the evening (see the script in index.html). CSS shows the right icon.
function toggle() {
	const next = document.documentElement.dataset.theme === 'dark' ? 'light' : 'dark';
	document.documentElement.dataset.theme = next;
	document.querySelector('meta[name=theme-color]').content = next === 'dark' ? '#17141b' : '#f7f5f1';
	const device = window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
	try {
		if (next === device) localStorage.removeItem('theme');
		else localStorage.setItem('theme', next);
	} catch { /* private browsing: lasts for this visit */ }
}

export default function ThemeButton() {
	return (
		<button type="button" className="icon-button theme-button" onClick={toggle} aria-label="Switch between light and dark" title="Switch between light and dark">
			<Icon name="dark" /><Icon name="light" />
		</button>
	);
}
