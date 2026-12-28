// What JSX is turned into, with one change to React's own version: text that has something beside it gets an element of
// its own, <x-t>. When a browser translates a page it swaps the text for its own, and if React then has to remove or
// update a piece of text that is no longer there, it fails and leaves the whole page blank. An element stays where it is.
// Text that is alone in its element is safe already.

import { Fragment, jsx as plain, jsxs as plains } from 'react/jsx-runtime';

export { Fragment };

// These can only hold text, or, inside a drawing, wouldn't show an <x-t>.
const TEXT_ONLY = new Set(['option', 'textarea', 'title', 'style', 'script', 'text', 'tspan']);

const isText = (child) => typeof child === 'number' || (typeof child === 'string' && child.trim() !== '');
const wrap = (child) => (isText(child) ? plain('x-t', { children: child }) : child);

export function jsxs(type, props, key) {
	if (TEXT_ONLY.has(type) || !props.children.some(isText)) return plains(type, props, key);
	return plains(type, { ...props, children: props.children.map(wrap) }, key);
}

// A fragment with only text in it can still have something beside it.
export function jsx(type, props, key) {
	return plain(type, type === Fragment && isText(props.children) ? { children: wrap(props.children) } : props, key);
}
