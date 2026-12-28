// A scramble in a link, with the time to beat: "#race=12340.R2U-F" is R2 U’ F in 12.34 seconds.
// 0 means that there is no time to beat.
export const raceHash = (scramble, ms) => `#race=${Number.isFinite(ms) ? Math.round(ms) : 0}.${scramble.replace(/ /g, '').replace(/[’']/g, '-')}`;

// { scramble, ms } again, or null if the address has no such link.
export function parseRaceHash(hash) {
	const [, ms, moves] = hash.match(/^#race=(\d{1,8})\.((?:[URFDLB][2-]?){1,80})$/) || [];
	return moves ? { scramble: moves.match(/[URFDLB][2-]?/g).join(' ').replace(/-/g, '’'), ms: Number(ms) } : null;
}
