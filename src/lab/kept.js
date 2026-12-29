// What a visitor set up in a demo is kept until the tab is closed, so they can look at another page and come back to it.
const key = (name) => `lab-${name}`;

export const keep = (name, text) => {
	try { sessionStorage.setItem(key(name), text); } catch { /* saving is blocked, so it just isn't kept */ }
};
export const kept = (name) => {
	try { return sessionStorage.getItem(key(name)); } catch { return null; }
};
