// Runs the solver away from the page, so that the page never freezes while it works.
import { prepare, solve } from './cube-solver';

onmessage = ({ data }) => {
	if (!data) prepare();
	else postMessage({ letters: data, solution: solve(data) });
};
