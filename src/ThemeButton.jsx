import Icon from './Icon';

// Switches between light and dark and remembers the choice. Until someone presses it, the
// site follows their device (see the script in index.html). CSS shows the right icon.
function toggle() {
	const next = document.documentElement.dataset.theme === 'dark' ? 'light' : 'dark';
	document.documentElement.dataset.theme = next;
	document.querySelector('meta[name=theme-color]').content = next === 'dark' ? '#17141b' : '#f7f5f1';
	try { localStorage.setItem('theme', next); } catch { /* private browsing: lasts for this visit */ }
}

export default function ThemeButton() {
	return (
		<button type="button" className="icon-button theme-button" onClick={toggle} aria-label="Switch between light and dark" title="Switch between light and dark">
			<Icon name="dark" /><Icon name="light" />
		</button>
	);
}
