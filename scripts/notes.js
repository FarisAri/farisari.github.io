// Turns src/lab/notes.md into HTML while the site is being built. The LaTeX becomes MathML,
// which browsers draw on their own, so no math library is sent to visitors.

import katex from 'katex';

const escape = (text) => text.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

function math(tex, displayMode) {
	// KaTeX stops the build if the LaTeX has a mistake in it.
	const html = katex.renderToString(tex, { output: 'mathml', displayMode, strict: 'error' });
	return html.match(/<math[^]*<\/math>/)[0]
		.replace('<math', '<math translate="no"')
		.replace(/<annotation[^]*?<\/annotation>/, '')
		.replace(/<\/?semantics>/g, '');
}

// Returns { name: html }, with one entry for each "# name".
export function readNotes(source) {
	const notes = {};
	for (const section of source.split(/^# /m).slice(1)) {
		const [name, ...blocks] = section.trim().split(/\n{2,}/);
		notes[name] = blocks.map((block) => {
			if (block.startsWith('$$')) return `<div class="formula">${math(block.replace(/^\$\$|\$\$$/g, ''), true)}</div>`;
			// Every second piece is between $ signs.
			return `<p>${block.split('$').map((piece, i) => (i % 2 ? math(piece, false) : escape(piece))).join('')}</p>`;
		}).join('');
	}
	return notes;
}

export default function notes() {
	return {
		name: 'notes',
		transform(source, id) {
			if (id.endsWith('/notes.md')) return { code: `export default ${JSON.stringify(readNotes(source))};`, map: null };
		},
	};
}
