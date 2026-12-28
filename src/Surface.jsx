import { useEffect, useRef, useState } from 'react';
import { gaussianCurvature, launch, normal, point, step } from './torus';

// A slowly turning torus with a geodesic drawing itself across it. Drag to turn it, or tap it to
// start a new geodesic there.
// Plain canvas, no 3D library: every small patch is drawn from back to front.

const RING = 48, TUBE = 40; // patches around the ring and around the tube
const STEP = 0.035, TRAIL = 520; // length of one piece of the path, and how many are kept
const NEGATIVE = [107, 49, 150], ZERO = [243, 234, 240], POSITIVE = [240, 146, 96];
const LIGHT = [-0.4, 0.65, 0.65];

const mix = (a, b, t) => a.map((x, i) => x + (b[i] - x) * t);

// Neighboring patches share corners, so each corner is worked out once and patches only refer to them.
const corners = [];
for (let i = 0; i < RING; i++) for (let j = 0; j < TUBE; j++) corners.push(point((i / RING) * 2 * Math.PI, (j / TUBE) * 2 * Math.PI));
const corner = (i, j) => (i % RING) * TUBE + (j % TUBE);

const patches = [];
for (let i = 0; i < RING; i++) {
	for (let j = 0; j < TUBE; j++) {
		const u0 = (i / RING) * 2 * Math.PI, u1 = ((i + 1) / RING) * 2 * Math.PI;
		const v0 = (j / TUBE) * 2 * Math.PI, v1 = ((j + 1) / TUBE) * 2 * Math.PI;
		const v = (v0 + v1) / 2;
		const K = gaussianCurvature(v);
		const color = K > 0 ? mix(ZERO, POSITIVE, K / gaussianCurvature(0)) : mix(ZERO, NEGATIVE, Math.sqrt(K / gaussianCurvature(Math.PI)));
		patches.push({ corners: [corner(i, j), corner(i + 1, j), corner(i + 1, j + 1), corner(i, j + 1)], normal: normal((u0 + u1) / 2, v), color, at: [(u0 + u1) / 2, v] });
	}
}

// Turns by "spin" around the torus's axis, then tips it toward the viewer. Returns x, y (up), depth.
function rotate([x, y, z], { spin, tilt }) {
	const cs = Math.cos(spin), sn = Math.sin(spin), ct = Math.cos(tilt), st = Math.sin(tilt);
	const x1 = cs * x - sn * y, y1 = sn * x + cs * y;
	return [x1, ct * z + st * y1, st * z - ct * y1];
}

const scaleFor = (width, height) => Math.min(width / 3.15, height / 3.05);

// Where a point in space lands on the canvas, and its depth.
function camera(width, height, view) {
	const scale = scaleFor(width, height);
	return (p) => {
		const [x, y, z] = rotate(p, view);
		const k = scale * (7 / (7 - z)); // a little perspective
		return [width / 2 + x * k, height / 2 - y * k, z];
	};
}

// The u and v of the patch seen at a place on the canvas, or null beside the torus.
function touched(width, height, view, place) {
	const placed = corners.map(camera(width, height, view));
	let best = null;
	for (const patch of patches) {
		const around = patch.corners.map((c) => placed[c]);
		if (inside(place, around) && (!best || around[0][2] > best.depth)) best = { depth: around[0][2], at: patch.at };
	}
	return best && best.at;
}

function draw(ctx, width, height, view, trail) {
	const scale = scaleFor(width, height);
	const project = camera(width, height, view);
	const placed = corners.map(project);
	const items = [];
	for (const patch of patches) {
		const [a, b, c, d] = [placed[patch.corners[0]], placed[patch.corners[1]], placed[patch.corners[2]], placed[patch.corners[3]]];
		// Skip patches that face away.
		if ((b[0] - a[0]) * (c[1] - b[1]) - (b[1] - a[1]) * (c[0] - b[0]) > 0) continue;
		const n = rotate(patch.normal, view);
		const light = 0.62 + 0.42 * Math.max(0, n[0] * LIGHT[0] + n[1] * LIGHT[1] + n[2] * LIGHT[2]);
		items.push({ depth: (a[2] + c[2]) / 2, corners: [a, b, c, d], fill: `rgb(${patch.color.map((x) => Math.min(255, Math.round(x * light))).join()})` });
	}
	for (let i = 1; i < trail.length; i++) {
		const [u, v] = trail[i];
		if (rotate(normal(u, v), view)[2] < -0.1) continue;
		const from = project(point(trail[i - 1][0], trail[i - 1][1], 0.012)), to = project(point(u, v, 0.012));
		items.push({ depth: to[2] + 0.07, from, to, age: i / trail.length });
	}
	items.sort((a, b) => a.depth - b.depth);

	ctx.clearRect(0, 0, width, height);
	ctx.lineJoin = ctx.lineCap = 'round';
	for (const item of items) {
		ctx.beginPath();
		if (item.corners) {
			// Each patch is stretched half a pixel past its corners, both ways, which hides hairline gaps.
			// Drawing outlines would hide them too, but takes much longer.
			const q = item.corners;
			for (let i = 0; i < 4; i++) {
				let [x, y] = q[i];
				for (const other of [q[(i + 1) % 4], q[(i + 3) % 4]]) {
					const dx = q[i][0] - other[0], dy = q[i][1] - other[1], length = Math.sqrt(dx * dx + dy * dy) + 0.01;
					x += (0.5 * dx) / length;
					y += (0.5 * dy) / length;
				}
				ctx.lineTo(x, y);
			}
			ctx.fillStyle = item.fill;
			ctx.fill();
		} else {
			ctx.moveTo(item.from[0], item.from[1]);
			ctx.lineTo(item.to[0], item.to[1]);
			ctx.strokeStyle = '#260636';
			ctx.lineWidth = scale * 0.024 * Math.min(1, 0.15 + item.age * 2); // thins out toward its old end
			ctx.stroke();
		}
	}
	// The moving point, if it is on the side we can see.
	const [u, v] = trail[trail.length - 1];
	const front = rotate(normal(u, v), view)[2] > 0;
	const tip = project(point(u, v, 0.02));
	const covered = front && items.some((q) => q.corners && q.depth > tip[2] + 0.25 && inside(tip, q.corners));
	if (front && !covered) {
		ctx.beginPath();
		ctx.arc(tip[0], tip[1], scale * 0.045, 0, 2 * Math.PI);
		ctx.fillStyle = '#260636';
		ctx.strokeStyle = '#fff';
		ctx.lineWidth = 2;
		ctx.fill();
		ctx.stroke();
	}
}

function inside([x, y], corners) {
	let hit = false;
	corners.forEach(([x1, y1], i) => {
		const [x2, y2] = corners[(i + 1) % corners.length];
		if ((y1 > y) !== (y2 > y) && x < ((x2 - x1) * (y - y1)) / (y2 - y1) + x1) hit = !hit;
	});
	return hit;
}

export default function Surface() {
	const canvas = useRef(null);
	const [playing, setPlaying] = useState(false);
	const playingRef = useRef(false);
	playingRef.current = playing;
	const redraw = useRef(() => {});

	useEffect(() => {
		const el = canvas.current;
		const ctx = el.getContext('2d');
		const view = { spin: -2.2, tilt: 0.72 };
		let state = launch(1.08);
		let trail = [[state[0], state[1]]];
		const advance = () => {
			state = step(state, STEP);
			trail.push([state[0], state[1]]);
			if (trail.length > TRAIL) trail.shift();
		};
		for (let i = 0; i < 260; i++) advance(); // so there is a path to see from the start

		let frame = 0, last = 0, owed = 0, visible = true, drag = null, pressed = null;
		const paint = () => draw(ctx, el.clientWidth, el.clientHeight, view, trail);
		const tick = (now) => {
			frame = 0;
			const dt = Math.min(50, now - last);
			last = now;
			if (!drag) view.spin += dt * 0.00018;
			for (owed += dt; owed > 28; owed -= 28) advance();
			paint();
			run();
		};
		const run = () => {
			if (!frame && playingRef.current && visible) {
				if (!last) last = performance.now();
				frame = requestAnimationFrame(tick);
			}
		};
		redraw.current = () => { last = 0; run(); };

		const resize = new ResizeObserver(() => {
			const ratio = Math.min(2, window.devicePixelRatio || 1);
			el.width = el.clientWidth * ratio;
			el.height = el.clientHeight * ratio;
			ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
			paint();
		});
		resize.observe(el);
		const watch = new IntersectionObserver(([entry]) => { visible = entry.isIntersecting; last = 0; run(); });
		watch.observe(el);

		const down = (e) => { drag = [e.clientX, e.clientY]; pressed = drag; el.setPointerCapture(e.pointerId); };
		const move = (e) => {
			if (!drag) return;
			view.spin += (e.clientX - drag[0]) * 0.01;
			view.tilt = Math.max(-1.5, Math.min(1.5, view.tilt + (e.clientY - drag[1]) * 0.01));
			drag = [e.clientX, e.clientY];
			if (!frame) paint();
		};
		const up = (e) => {
			if (!drag) return; // pressed somewhere else
			drag = null;
			if (e.type !== 'pointerup' || Math.hypot(e.clientX - pressed[0], e.clientY - pressed[1]) > 6) return;
			const box = el.getBoundingClientRect();
			const at = touched(el.clientWidth, el.clientHeight, view, [e.clientX - box.left, e.clientY - box.top]);
			if (!at) return;
			state = launch(Math.random() * 2 * Math.PI, at);
			trail = [at];
			if (playingRef.current) return;
			for (let i = 0; i < 260; i++) advance(); // while paused, show the new path at once
			paint();
		};
		el.addEventListener('pointerdown', down);
		el.addEventListener('pointermove', move);
		el.addEventListener('pointerup', up);
		el.addEventListener('pointercancel', up);

		// Stays still for people who ask their device for less motion.
		setPlaying(!window.matchMedia('(prefers-reduced-motion: reduce)').matches);
		return () => { cancelAnimationFrame(frame); resize.disconnect(); watch.disconnect(); playingRef.current = false; };
	}, []);

	useEffect(() => { if (playing) redraw.current(); }, [playing]);

	return (
		<div className="surface">
			<canvas ref={canvas} role="img" aria-label="A torus colored by its curvature, with a straight-as-possible path winding around it" />
			<button type="button" className="surface-pause" onClick={() => setPlaying(!playing)}>{playing ? 'Pause' : 'Play'}</button>
		</div>
	);
}
