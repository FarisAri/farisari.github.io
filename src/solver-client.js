// The page's side of cube-solver-worker.js. The timer and "Solve your cube" share one worker,
// which starts with the first question and stops when the page closes.
const FAILED = 'The solver couldn’t start';
let worker = null;
let failed = false;
let asked = 0;
const waiting = new Map();

// Answers { solve: letters } with a list of moves, { scramble: true } with a scramble, and { prepare: true }
// once the solver is ready. Fails when the browser can't run the worker.
export function ask(question) {
	if (failed) return Promise.reject(new Error(FAILED));
	if (!worker) {
		worker = new Worker(new URL('./cube-solver-worker.js', import.meta.url), { type: 'module' });
		worker.onmessage = ({ data: { id, answer } }) => { waiting.get(id)?.resolve(answer); waiting.delete(id); };
		worker.onerror = () => { failed = true; waiting.forEach(({ reject }) => reject(new Error(FAILED))); waiting.clear(); };
	}
	const id = ++asked;
	return new Promise((resolve, reject) => {
		waiting.set(id, { resolve, reject });
		worker.postMessage({ id, ...question });
	});
}

// Questions still waiting never get an answer.
export function stopSolver() {
	worker?.terminate();
	worker = null;
	waiting.clear();
}
