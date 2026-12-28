// Runs the solver away from the page, so that the page never freezes while it works. See solver-client.js.
import { prepare, randomScramble, solve } from './cube-solver';

onmessage = ({ data: { id, solve: letters, scramble } }) => {
	let answer = null;
	if (letters) answer = solve(letters);
	else if (scramble) answer = randomScramble();
	else prepare();
	postMessage({ id, answer });
};
