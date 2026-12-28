// The math behind the surface on the home page: a torus, its curvature, and a geodesic on it.
// Angles: u goes around the ring, v around the tube.
export const R = 1;
export const r = 0.46;

export const point = (u, v, lift = 0) => {
	const tube = r + lift;
	const ring = R + tube * Math.cos(v);
	return [ring * Math.cos(u), ring * Math.sin(u), tube * Math.sin(v)];
};

export const normal = (u, v) => [Math.cos(v) * Math.cos(u), Math.cos(v) * Math.sin(u), Math.sin(v)];

// Positive on the outside, zero on the top and bottom circles, negative around the hole.
export const gaussianCurvature = (v) => Math.cos(v) / (r * (R + r * Math.cos(v)));

// The geodesic equations: the path of a point that goes straight ahead without ever steering.
// State is [u, v, du/dt, dv/dt].
function derivative([, v, du, dv]) {
	const ring = R + r * Math.cos(v);
	return [du, dv, (2 * r * Math.sin(v) / ring) * du * dv, -(ring * Math.sin(v) / r) * du * du];
}

// One step of the classic fourth-order Runge-Kutta method.
export function step(s, h) {
	const add = (a, b, k) => a.map((x, i) => x + k * b[i]);
	const k1 = derivative(s);
	const k2 = derivative(add(s, k1, h / 2));
	const k3 = derivative(add(s, k2, h / 2));
	const k4 = derivative(add(s, k3, h));
	return s.map((x, i) => x + (h / 6) * (k1[i] + 2 * k2[i] + 2 * k3[i] + k4[i]));
}

// A geodesic keeps the same speed forever.
export const speed = ([, v, du, dv]) => Math.hypot((R + r * Math.cos(v)) * du, r * dv);

// Starts at unit speed, on the outer edge unless told otherwise, heading at the given angle from the ring's direction.
export const launch = (angle, [u, v] = [0, 0]) => [u, v, Math.cos(angle) / (R + r * Math.cos(v)), Math.sin(angle) / r];
