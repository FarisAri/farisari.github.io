const setAddress = (url) => window.history.replaceState(window.history.state, '', url);

// Shares a link to this page with "hash" at its end, and gives a note to show, if one is needed.
export async function shareLink(hash) {
	const url = window.location.origin + window.location.pathname + hash;
	try {
		// Phones have a share menu. Elsewhere, copying is quicker.
		if (navigator.share && window.matchMedia('(pointer: coarse)').matches) {
			await navigator.share({ url });
			return '';
		}
		await navigator.clipboard.writeText(url);
		return 'Link copied.';
	} catch (error) {
		if (error.name === 'AbortError') return ''; // the menu was closed
		setAddress(url);
		return 'The link is in the address bar.';
	}
}

// Copies some text, and gives a note that says how it went.
export async function copyText(text) {
	try {
		await navigator.clipboard.writeText(text);
		return 'Copied.';
	} catch { return 'This browser didn’t let the page copy.'; }
}
