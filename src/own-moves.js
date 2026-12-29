// Reads the cube moves that someone typed or pasted, such as "R U2 F'" or "(R U R' U')6".
export const MOST = 80; // as many as fit in a link (see race.js)

const LETTERS = 'Use U, D, R, L, F and B, each alone or with ’ or 2 after it.';
const MOVE = /[\s,]*([URFDLB])(2’?|’2?|3’?)?(?=[URFDLB]|[^\w’]|$)/y;

// { moves }, or { problem }, a sentence about what can't be read.
export function readMoves(typed) {
	const text = typed.slice(0, 2000)
		.replace(/['`´‘′]/g, '’')
		.replace(/\(([^()]*)\)(?:\s*[x×*]?\s*(\d+))?/g, (all, inside, times) => ` ${`${inside} `.repeat(times ? Math.min(Number(times), MOST + 1) : 1)}`)
		.trim();
	if (!text) return { problem: 'Type some moves first.' };
	const moves = [];
	MOVE.lastIndex = 0;
	let end = 0;
	for (let found = MOVE.exec(text); found; found = MOVE.exec(text)) {
		end = MOVE.lastIndex;
		const how = found[2] || '';
		moves.push(found[1] + (how.includes('2') ? '2' : how === '3' || how === '’' ? '’' : ''));
	}
	const rest = text.slice(end).replace(/^[\s,]+/, '');
	if (rest) {
		const word = rest.split(/[\s,]/)[0].slice(0, 12);
		if (/^[urfdlb]/.test(word)) return { problem: `A small “${word[0]}” means turning two layers, which doesn’t work here. For one layer, type ${word[0].toUpperCase()}.` };
		if (/^([MESxyz]|[URFDLB]w)/.test(word)) return { problem: `“${word}” doesn’t work here, only turns of one side. ${LETTERS}` };
		return { problem: `“${word}” can’t be read. ${LETTERS}` };
	}
	if (!moves.length) return { problem: 'Type some moves first.' };
	return moves.length > MOST ? { problem: `That’s too long. ${MOST} moves is the most.` } : { moves };
}
