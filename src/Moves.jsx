import { Fragment } from 'react';

// Cube moves in a row, with the one the 3D cube is at marked. "at" is null when it isn't at any.
export default function Moves({ moves, at }) {
	return moves.map((move, i) => (
		<Fragment key={i}>{i ? ' ' : ''}{i === at ? <mark aria-current="step">{move}</mark> : move}</Fragment>
	));
}
