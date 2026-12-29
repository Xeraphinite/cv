/**
 * A small software renderer that prints solids as ink dots.
 *
 * The picture is under 300 dots wide, so plain arrays are fast enough and the
 * page needs no 3D library. Faces are flat polygons with holes, filled row by
 * row. Tone comes from one light with real shadows and an ordered dot screen.
 */

export type Vec = [number, number, number];
/** Three columns and an offset: x axis, y axis, z axis, position. */
export type Matrix = [Vec, Vec, Vec, Vec];
type Loop = [number, number][];

interface Face {
	loops: Vec[][];
	normal: Vec;
}

export type Mesh = Face[];

export interface Part {
	mesh: Mesh;
	/** Ink added to the shading: 0 is white plaster, 0.75 nearly black, 2 solid. */
	tone: number;
	/** Stands beside the model, in the ink of the page: light in the dark theme. */
	onPage?: boolean;
	matrix?: Matrix;
}

/** A soft ball of dots without an outline, such as smoke. */
export interface Puff {
	at: Vec;
	radius: number;
	opacity: number;
}

export interface Frame {
	parts: Part[];
	puffs?: Puff[];
	/** Pencil lines, as points close enough to touch. */
	strokes?: Vec[][];
	/**
	 * Print the same dots in both themes, for logos: black faces on white paper
	 * become white faces on black. Other models keep their light and shade.
	 */
	logo?: boolean;
}

export interface View {
	/** Dots across and down. */
	width: number;
	height: number;
	/** Model units across the picture. */
	span: number;
	/** The point in the middle of the picture. */
	center: Vec;
	/** The model turns around the vertical line through this point. */
	pivot: Vec;
	yaw: number;
	pitch: number;
	dark: boolean;
}

const dot = (a: Vec, b: Vec) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const cross = (a: Vec, b: Vec): Vec => [
	a[1] * b[2] - a[2] * b[1],
	a[2] * b[0] - a[0] * b[2],
	a[0] * b[1] - a[1] * b[0],
];
const unit = (a: Vec): Vec => {
	const length = Math.hypot(...a) || 1;
	return [a[0] / length, a[1] / length, a[2] / length];
};

export const identity: Matrix = [
	[1, 0, 0],
	[0, 1, 0],
	[0, 0, 1],
	[0, 0, 0],
];

const rotate = (m: Matrix, p: Vec): Vec => [
	m[0][0] * p[0] + m[1][0] * p[1] + m[2][0] * p[2],
	m[0][1] * p[0] + m[1][1] * p[1] + m[2][1] * p[2],
	m[0][2] * p[0] + m[1][2] * p[1] + m[2][2] * p[2],
];
const move = (m: Matrix, p: Vec): Vec => {
	const q = rotate(m, p);
	return [q[0] + m[3][0], q[1] + m[3][1], q[2] + m[3][2]];
};

/** Applies `inner` first, then `outer`. */
export const compose = (outer: Matrix, inner: Matrix): Matrix => [
	rotate(outer, inner[0]),
	rotate(outer, inner[1]),
	rotate(outer, inner[2]),
	move(outer, inner[3]),
];
export const place = (x: number, y: number, z: number): Matrix => [
	identity[0],
	identity[1],
	identity[2],
	[x, y, z],
];
export const stretch = (x: number, y: number, z: number): Matrix => [
	[x, 0, 0],
	[0, y, 0],
	[0, 0, z],
	[0, 0, 0],
];
export const turn = (axis: "x" | "y" | "z", angle: number): Matrix => {
	const c = Math.cos(angle);
	const s = Math.sin(angle);
	if (axis === "x") {
		return [
			[1, 0, 0],
			[0, c, s],
			[0, -s, c],
			[0, 0, 0],
		];
	}
	if (axis === "y") {
		return [
			[c, 0, -s],
			[0, 1, 0],
			[s, 0, c],
			[0, 0, 0],
		];
	}
	return [
		[c, s, 0],
		[-s, c, 0],
		[0, 0, 1],
		[0, 0, 0],
	];
};

export const circle = (x: number, y: number, r: number, steps = 28): Loop =>
	Array.from({ length: steps }, (_, i) => {
		const a = (i / steps) * Math.PI * 2;
		return [x + Math.cos(a) * r, y + Math.sin(a) * r];
	});

const area = (loop: Loop) =>
	loop.reduce((sum, [x, y], i) => {
		const [nx, ny] = loop[(i + 1) % loop.length];
		return sum + x * ny - nx * y;
	}, 0);

/** Pushes an outline with holes along z, centred on the origin. */
export function prism(outline: Loop, depth: number, holes: Loop[] = []): Mesh {
	const loops = [outline, ...holes].map((loop, i) =>
		area(loop) > 0 === (i === 0) ? loop : [...loop].reverse(),
	);
	const z = depth / 2;
	const faces: Mesh = [1, -1].map((side) => ({
		normal: [0, 0, side] as Vec,
		loops: loops.map((loop) => loop.map(([x, y]): Vec => [x, y, z * side])),
	}));
	for (const loop of loops) {
		loop.forEach(([x, y], i) => {
			const [nx, ny] = loop[(i + 1) % loop.length];
			faces.push({
				normal: unit([ny - y, x - nx, 0]),
				loops: [
					[
						[x, y, -z],
						[nx, ny, -z],
						[nx, ny, z],
						[x, y, z],
					],
				],
			});
		});
	}
	return faces;
}

/** A round bar along y that may taper, standing on the origin. */
export function bar(bottom: number, top: number, height: number, steps = 28) {
	const low = circle(0, 0, bottom, steps);
	const high = circle(0, 0, top, steps);
	const slope = (bottom - top) / height;
	const faces: Mesh = [
		{ normal: [0, 1, 0], loops: [high.map(([x, z]): Vec => [x, height, z])] },
		{ normal: [0, -1, 0], loops: [low.map(([x, z]): Vec => [x, 0, z])] },
	];
	for (let i = 0; i < steps; i++) {
		const j = (i + 1) % steps;
		const a = ((i + 0.5) / steps) * Math.PI * 2;
		faces.push({
			normal: unit([Math.cos(a), slope, Math.sin(a)]),
			loops: [
				[
					[low[i][0], 0, low[i][1]],
					[low[j][0], 0, low[j][1]],
					[high[j][0], height, high[j][1]],
					[high[i][0], height, high[i][1]],
				],
			],
		});
	}
	return faces;
}

/**
 * Turns a profile of radius and height, listed from bottom to top, around y.
 * `shape` scales the radius by angle, for solids that are not round.
 */
export function lathe(
	profile: Loop,
	steps = 28,
	shape: (angle: number) => number = () => 1,
): Mesh {
	const point = (i: number, [r, y]: [number, number]): Vec => {
		const a = ((i % steps) / steps) * Math.PI * 2;
		return [Math.cos(a) * r * shape(a), y, Math.sin(a) * r * shape(a)];
	};
	const faces: Mesh = [];
	for (let j = 1; j < profile.length; j++) {
		for (let i = 0; i < steps; i++) {
			const a = point(i, profile[j - 1]);
			const b = point(i + 1, profile[j - 1]);
			const c = point(i + 1, profile[j]);
			const d = point(i, profile[j]);
			const up: Vec = [c[0] - a[0], c[1] - a[1], c[2] - a[2]];
			const back: Vec = [d[0] - b[0], d[1] - b[1], d[2] - b[2]];
			faces.push({ normal: unit(cross(back, up)), loops: [[a, b, c, d]] });
		}
	}
	return faces;
}

/** A band of diamond section along a path. */
export function ribbon(path: Vec[], width: number, height: number): Mesh {
	const rings = path.map(([x, y, z]): Vec[] => [
		[x + width / 2, y, z],
		[x, y + height / 2, z],
		[x - width / 2, y, z],
		[x, y - height / 2, z],
	]);
	const minus = (a: Vec, b: Vec): Vec => [
		a[0] - b[0],
		a[1] - b[1],
		a[2] - b[2],
	];
	const faces: Mesh = [];
	for (let i = 1; i < rings.length; i++) {
		for (let j = 0; j < 4; j++) {
			const a = rings[i - 1][j];
			const b = rings[i - 1][(j + 1) % 4];
			const c = rings[i][(j + 1) % 4];
			const d = rings[i][j];
			const normal = unit(cross(minus(c, a), minus(d, b)));
			const middle = path[i - 1];
			const outward =
				dot(normal, minus(a, middle)) + dot(normal, minus(b, middle)) > 0;
			faces.push({
				normal: outward ? normal : [-normal[0], -normal[1], -normal[2]],
				loops: [[a, b, c, d]],
			});
		}
	}
	for (const [ring, side] of [
		[rings[0], 1],
		[rings[rings.length - 1], -1],
	] as const) {
		const normal = unit(
			cross(minus(ring[1], ring[0]), minus(ring[2], ring[0])),
		);
		faces.push({
			normal: [normal[0] * side, normal[1] * side, normal[2] * side],
			loops: [ring],
		});
	}
	return faces;
}

/** A round lump with few enough sides to look hand cut. */
export function ball(radius: number, around = 8, down = 5): Mesh {
	const point = (i: number, j: number): Vec => {
		const a = (i / around) * Math.PI * 2;
		const b = (j / down) * Math.PI;
		return [
			Math.cos(a) * Math.sin(b) * radius,
			Math.cos(b) * radius,
			Math.sin(a) * Math.sin(b) * radius,
		];
	};
	const faces: Mesh = [];
	for (let j = 0; j < down; j++) {
		for (let i = 0; i < around; i++) {
			const middle = point(i + 0.5, j + 0.5);
			faces.push({
				normal: unit(middle),
				loops: [
					[point(i, j), point(i + 1, j), point(i + 1, j + 1), point(i, j + 1)],
				],
			});
		}
	}
	return faces;
}

export const box = (x: number, y: number, z: number): Mesh =>
	prism(
		[
			[-x / 2, -y / 2],
			[x / 2, -y / 2],
			[x / 2, y / 2],
			[-x / 2, y / 2],
		],
		z,
	);

interface Camera {
	right: Vec;
	up: Vec;
	toward: Vec;
	width: number;
	height: number;
	/** Dots per model unit. */
	scale: number;
	center: Vec;
}

interface Buffers {
	depth: Float32Array;
	face: Int16Array;
}

interface Placed {
	normal: Vec;
	loops: Vec[][];
	tone: number;
	part: number;
}

const look = (toward: Vec) => {
	const right = unit(cross([0, 1, 0], toward));
	return { right, up: cross(toward, right), toward };
};

function fill(faces: Placed[], camera: Camera, { depth, face }: Buffers) {
	const { right, up, toward, width, height, scale, center } = camera;
	const crossings: number[] = [];
	depth.fill(-1e9);
	face.fill(-1);

	faces.forEach((item, index) => {
		const facing = dot(item.normal, toward);
		if (facing < 1e-3) {
			return;
		}
		const flat = item.loops.map((loop) =>
			loop.map((p) => {
				const q: Vec = [p[0] - center[0], p[1] - center[1], p[2] - center[2]];
				return [
					width / 2 + dot(q, right) * scale,
					height / 2 - dot(q, up) * scale,
					dot(q, toward),
				];
			}),
		);
		const [x0, y0, d0] = flat[0][0];
		const slopeX = -dot(item.normal, right) / facing / scale;
		const slopeY = dot(item.normal, up) / facing / scale;
		let top = height;
		let bottom = 0;
		for (const point of flat[0]) {
			top = Math.min(top, point[1]);
			bottom = Math.max(bottom, point[1]);
		}
		const last = Math.min(height - 1, Math.ceil(bottom - 0.5));
		for (let y = Math.max(0, Math.ceil(top - 0.5)); y <= last; y++) {
			const line = y + 0.5;
			crossings.length = 0;
			for (const loop of flat) {
				for (let i = 0; i < loop.length; i++) {
					const a = loop[i];
					const b = loop[(i + 1) % loop.length];
					if (a[1] <= line !== b[1] <= line) {
						crossings.push(
							a[0] + ((line - a[1]) / (b[1] - a[1])) * (b[0] - a[0]),
						);
					}
				}
			}
			crossings.sort((a, b) => a - b);
			for (let i = 0; i + 1 < crossings.length; i += 2) {
				const end = Math.min(width - 1, Math.ceil(crossings[i + 1] - 0.5) - 1);
				for (
					let x = Math.max(0, Math.ceil(crossings[i] - 0.5));
					x <= end;
					x++
				) {
					const d = d0 + (x + 0.5 - x0) * slopeX + (line - y0) * slopeY;
					const at = y * width + x;
					if (d > depth[at]) {
						depth[at] = d;
						face[at] = index;
					}
				}
			}
		}
	});
}

// An 8 × 8 ordered screen, built by nesting the 2 × 2 one.
export const screen = Array.from({ length: 64 }, (_, i) => {
	let x = i % 8;
	let y = i >> 3;
	let value = 0;
	for (let bit = 0; bit < 3; bit++) {
		value = value * 4 + (((x & 1) ^ (y & 1)) * 2 + (y & 1));
		x >>= 1;
		y >>= 1;
	}
	return (value + 0.5) / 64;
});

const light = look(unit([0.34, 0.78, 0.53]));
const shadowSize = 176;
const homeAzimuth = 0.675;

const eye = (pitch: number): Vec => [
	Math.sin(homeAzimuth) * Math.cos(pitch),
	Math.sin(pitch),
	Math.cos(homeAzimuth) * Math.cos(pitch),
];

/**
 * The size and the middle of a frame as the picture shows it, without smoke and
 * shadows. The middle is as far from the eye as `pivot`.
 */
export function measure(
	{ parts, strokes = [] }: Frame,
	pitch: number,
	pivot: Vec,
) {
	const { right, up, toward } = look(eye(pitch));
	const depth = dot(pivot, toward);
	const low = [Infinity, Infinity];
	const high = [-Infinity, -Infinity];
	const add = (p: Vec) => {
		[right, up].forEach((axis, i) => {
			const at = dot(p, axis);
			low[i] = Math.min(low[i], at);
			high[i] = Math.max(high[i], at);
		});
	};
	for (const { mesh, matrix = identity } of parts) {
		for (const face of mesh) {
			for (const p of face.loops[0]) {
				add(move(matrix, p));
			}
		}
	}
	strokes.flat().forEach(add);
	const [x, y] = [0, 1].map((i) => (low[i] + high[i]) / 2);
	const middle = [0, 1, 2].map(
		(i) => right[i] * x + up[i] * y + toward[i] * depth,
	) as Vec;
	return { width: high[0] - low[0], height: high[1] - low[1], middle };
}

let buffers: Buffers = { depth: new Float32Array(0), face: new Int16Array(0) };
let ink = new Float32Array(0);
let cover = new Float32Array(0);
let tones = new Float32Array(0);
const shadow: Buffers = {
	depth: new Float32Array(shadowSize ** 2),
	face: new Int16Array(shadowSize ** 2),
};

/** Fills `pixels` with `color` where a dot belongs and clears the rest. */
export function render(
	frame: Frame,
	view: View,
	color: number,
	pixels: Uint32Array,
) {
	const { width } = view;
	const amounts = shade(frame, view);
	for (let at = 0; at < amounts.length; at++) {
		const threshold = screen[((at / width) & 7) * 8 + ((at % width) & 7)];
		pixels[at] = amounts[at] > threshold ? color : 0;
	}
}

/**
 * How much of each dot is printed, from 0 to 1, for a picture that is lit again
 * before the screen decides. The next call uses the same array.
 */
export function shade(frame: Frame, view: View) {
	const { width, height, span, center, pivot, dark } = view;
	const size = width * height;
	if (buffers.depth.length !== size) {
		buffers = { depth: new Float32Array(size), face: new Int16Array(size) };
		ink = new Float32Array(size);
		cover = new Float32Array(size);
		tones = new Float32Array(size);
	}

	const spin = turn("y", view.yaw);
	const table = compose(
		place(pivot[0], 0, pivot[2]),
		compose(spin, place(-pivot[0], 0, -pivot[2])),
	);
	const faces: Placed[] = [];
	frame.parts.forEach(
		({ mesh, tone: own, onPage, matrix = identity }, part) => {
			const tone = onPage && dark ? -1 : own;
			const world = compose(table, matrix);
			for (const item of mesh) {
				faces.push({
					normal: unit(rotate(world, item.normal)),
					loops: item.loops.map((loop) => loop.map((p) => move(world, p))),
					tone,
					part,
				});
			}
		},
	);

	const camera: Camera = {
		...look(eye(view.pitch)),
		width,
		height,
		scale: width / span,
		center,
	};
	const sun: Camera = {
		...light,
		width: shadowSize,
		height: shadowSize,
		scale: shadowSize / (span * 1.25),
		center,
	};
	fill(faces, camera, buffers);
	fill(faces, sun, shadow);

	const { depth, face } = buffers;
	const { right, up, toward, scale } = camera;
	// Picture to light coordinates is linear, so a pixel needs six products.
	const across = [right, up, toward].map((v) => dot(v, sun.right) * sun.scale);
	const down = [right, up, toward].map((v) => -dot(v, sun.up) * sun.scale);
	const near = [right, up, toward].map((v) => dot(v, sun.toward));
	const shaded = (px: number, py: number, d: number, bias: number) => {
		const x = Math.floor(
			shadowSize / 2 + across[0] * px + across[1] * py + across[2] * d,
		);
		const y = Math.floor(
			shadowSize / 2 + down[0] * px + down[1] * py + down[2] * d,
		);
		return (
			x >= 0 &&
			y >= 0 &&
			x < shadowSize &&
			y < shadowSize &&
			shadow.depth[y * shadowSize + x] >
				near[0] * px + near[1] * py + near[2] * d + bias
		);
	};
	const surfaces = faces.map(({ normal }) => {
		const facing = dot(normal, toward);
		return {
			light: dot(normal, sun.toward),
			slopeX: -dot(normal, right) / facing / scale,
			slopeY: dot(normal, up) / facing / scale,
		};
	});
	/** The page counts as black: only the dark theme asks. */
	const isBlack = (index: number) => index < 0 || faces[index].tone > 0.5;
	/** Whether the surface, its direction or its depth breaks between two dots. */
	const breaks = (at: number, next: number, step: number) => {
		const one = face[at];
		const other = face[next];
		if (one === other) {
			return false;
		}
		return (
			other < 0 ||
			faces[other].part !== faces[one].part ||
			dot(faces[other].normal, faces[one].normal) < 0.82 ||
			Math.abs(depth[next] - depth[at] - step) > 0.14
		);
	};

	for (let y = 0; y < height; y++) {
		const py = (height / 2 - y - 0.5) / scale;
		for (let x = 0; x < width; x++) {
			const at = y * width + x;
			const px = (x + 0.5 - width / 2) / scale;
			const index = face[at];
			ink[at] = 0;
			cover[at] = 0;
			if (index < 0) {
				const ground = (-center[1] - up[1] * py) / toward[1];
				if (shaded(px, py, ground, 0.02)) {
					ink[at] = 0.17;
				}
				continue;
			}
			cover[at] = 1;
			const { light: facing, slopeX, slopeY } = surfaces[index];
			const rim =
				x === 0 || y === 0 || face[at - 1] < 0 || face[at - width] < 0;
			const beside = x < width - 1 && breaks(at, at + 1, slopeX);
			const below = y < height - 1 && breaks(at, at + width, slopeY);
			if (rim || beside || below) {
				// In the dark, a black part needs a light line against the page and
				// against other black parts.
				const lost =
					dark &&
					!frame.logo &&
					isBlack(index) &&
					(rim ||
						(beside && isBlack(face[at + 1])) ||
						(below && isBlack(face[at + width])));
				ink[at] = lost ? 0.12 : 2;
				continue;
			}
			const lit =
				facing > 0 && !shaded(px, py, depth[at], 0.06 + 0.05 / (facing + 0.1))
					? facing
					: 0;
			ink[at] = Math.min(
				faces[index].tone > 1 ? 1 : 0.94,
				0.5 - 0.62 * lit + faces[index].tone * (1 - 0.35 * lit),
			);
		}
	}

	const project = (p: Vec) => {
		const q = move(table, p);
		const r: Vec = [q[0] - center[0], q[1] - center[1], q[2] - center[2]];
		return [
			width / 2 + dot(r, right) * scale,
			height / 2 - dot(r, up) * scale,
			dot(r, toward),
		];
	};
	for (const point of frame.strokes?.flat() ?? []) {
		const [x, y, d] = project(point);
		const at = Math.floor(y) * width + Math.floor(x);
		if (at >= 0 && at < size && d > depth[at] - 0.08) {
			// On dark paper a line beside the model is drawn in light ink.
			const isOnPage = dark && face[at] < 0;
			ink[at] = isOnPage && !frame.logo ? 0 : 2;
			if (isOnPage) cover[at] = 1;
		}
	}
	for (const { at: point, radius, opacity } of frame.puffs ?? []) {
		const [cx, cy, d] = project(point);
		const r = radius * scale;
		const bottom = Math.min(height - 1, Math.ceil(cy + r));
		for (let y = Math.max(0, Math.floor(cy - r)); y <= bottom; y++) {
			const end = Math.min(width - 1, Math.ceil(cx + r));
			for (let x = Math.max(0, Math.floor(cx - r)); x <= end; x++) {
				const away = ((x + 0.5 - cx) ** 2 + (y + 0.5 - cy) ** 2) / r ** 2;
				const at = y * width + x;
				if (away >= 1 || depth[at] > d) {
					continue;
				}
				const amount = opacity * Math.sqrt(1 - away);
				const under = (x + 0.5 - cx - (y + 0.5 - cy)) / r;
				ink[at] = Math.max(ink[at], amount * (0.34 - 0.2 * under));
				cover[at] = Math.max(cover[at], amount * 0.75);
			}
		}
	}

	for (let at = 0; at < size; at++) {
		tones[at] = !dark
			? ink[at]
			: frame.logo
				? cover[at] * ink[at]
				: cover[at] * Math.max(0, 1 - ink[at]) ** 1.6 * 0.97;
	}
	return tones;
}

const cells = 72;

/**
 * How large a model looks, which its box does not say: a flat controller fills a
 * wide box and still looks small, and a keycap fills its box to the corners. The
 * outline counts most, then how much of it is solid and how bright it is.
 * `width`, `height` and `middle` are those of the solid parts, without steam.
 * `reach` is the room around `middle` that the scene needs when it is `widest`.
 */
export function sight(frame: Frame, pitch: number, pivot: Vec, widest = frame) {
	const room = measure(frame, pitch, pivot);
	const span = Math.max(room.width, room.height) * 1.1;
	const view = { span, center: room.middle, pivot, yaw: 0, pitch, dark: true };
	const lit = shade(frame, { ...view, width: cells, height: cells });

	const edge: [number, number][] = [];
	let solid = 0;
	let bright = 0;
	let left = cells;
	let right = 0;
	for (let y = 0; y < cells; y++) {
		let first = -1;
		let last = -1;
		for (let x = 0; x < cells; x++) {
			const at = y * cells + x;
			if (buffers.face[at] < 0) continue;
			if (first < 0) first = x;
			last = x;
			solid++;
			bright += Math.min(1, lit[at]);
		}
		if (first < 0) continue;
		edge.push([first, y], [last + 1, y], [first, y + 1], [last + 1, y + 1]);
		left = Math.min(left, first);
		right = Math.max(right, last + 1);
	}

	const top = edge[0][1];
	const bottom = edge[edge.length - 1][1];
	const unit = span / cells;
	const [x, y] = [(left + right) / 2, (top + bottom) / 2].map(
		(at) => (at - cells / 2) * unit,
	);
	const { right: across, up } = look(eye(pitch));
	const middle = room.middle.map(
		(at, i) => at + across[i] * x - up[i] * y,
	) as Vec;
	const far = measure(widest, pitch, pivot);
	const off = far.middle.map((at, i) => at - middle[i]) as Vec;
	return {
		width: (right - left) * unit,
		height: (bottom - top) * unit,
		middle,
		reach: {
			width: far.width + 2 * Math.abs(dot(off, across)),
			height: far.height + 2 * Math.abs(dot(off, up)),
		},
		size:
			Math.sqrt(hull(edge)) ** 0.55 *
			Math.sqrt(solid) ** 0.17 *
			Math.sqrt(bright) ** 0.28 *
			unit,
	};
}

/** The area of a rubber band around the points. */
function hull(points: [number, number][]) {
	const sorted = [...points].sort((a, b) => a[0] - b[0] || a[1] - b[1]);
	const half = (list: [number, number][]) => {
		const band: [number, number][] = [];
		for (const p of list) {
			while (band.length > 1) {
				const [a, b] = band.slice(-2);
				const side =
					(b[0] - a[0]) * (p[1] - a[1]) - (b[1] - a[1]) * (p[0] - a[0]);
				if (side > 0) break;
				band.pop();
			}
			band.push(p);
		}
		return band.slice(0, -1);
	};
	return Math.abs(area([...half(sorted), ...half(sorted.reverse())])) / 2;
}
