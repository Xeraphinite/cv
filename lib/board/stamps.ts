/**
 * The ready-made stickers, drawn for this site with the lines of a pen, so they
 * take any colour and can be drawn again like what a visitor draws. They stand
 * on a sheet of 100 by 100.
 */
type Way = [x: number, y: number][];

const TURN = Math.PI / 180;

/** Part of an ellipse, clockwise from the right, with ends that do not quite meet. */
function arc(cx: number, cy: number, rx: number, ry = rx, a = -95, b = 272) {
	const steps = Math.max(6, Math.round((Math.abs(b - a) * (rx + ry)) / 420));
	return Array.from({ length: steps + 1 }, (_, i) => {
		const angle = (a + ((b - a) * i) / steps) * TURN;
		return [cx + rx * Math.cos(angle), cy + ry * Math.sin(angle)];
	}) as Way;
}

/** A curve through places. A place that is named twice in a row is a corner. */
function way(text: string): Way {
	const at = text.split(" ").map((place) => place.split(",").map(Number)) as Way;
	const line: Way = [at[0]];
	for (let i = 1; i < at.length; i++) {
		const [b, c] = [at[i - 1], at[i]];
		const [a, d] = [at[i - 2] ?? b, at[i + 1] ?? c];
		const steps = Math.max(1, Math.round(Math.hypot(c[0] - b[0], c[1] - b[1]) / 2));
		for (let step = 1; step <= steps; step++) {
			const t = step / steps;
			line.push(
				[0, 1].map(
					(k) =>
						b[k] +
						(t / 2) *
							(c[k] - a[k] + t * (2 * a[k] - 5 * b[k] + 4 * c[k] - d[k] + t * (3 * (b[k] - c[k]) + d[k] - a[k]))),
				) as Way[number],
			);
		}
	}
	return line;
}

const dot = (x: number, y: number) => arc(x, y, 1.1, 1.1, 0, 330);
/** Straight lines from corner to corner. */
const edges = (text: string) =>
	way(text.split(" ").flatMap((place) => [place, place]).join(" "));

const petals = [0, 72, 144, 216, 288].map((turn) => {
	const [x, y] = [Math.sin(turn * TURN), -Math.cos(turn * TURN)];
	return arc(50 + 15 * x, 32 + 15 * y, 8.6, 8.2, turn + 95, turn + 440);
});

const drawings: Record<string, Way[]> = {
	hello: [
		arc(46, 25, 15, 14),
		dot(41, 24),
		dot(51, 24),
		arc(46, 27, 5.5, 4, 25, 155),
		way("37,39 30,46 27,58 27,72 25,84 24,92 24,92 35,92 35,92 38,79 46,75 53,79 56,92 56,92 67,92 67,92 65,78 64,62 62,49 62,49 72,42 77,30 78,18 78,18 85,15 89,20 87,32 81,46 68,57"),
		way("28,56 18,60 13,68 15,76 21,74 25,68"),
		way("91,9 95,14"),
		way("82,5 83,10"),
	],
	cat: [
		way("20,50 20,42 21,16 21,16 38,28 38,28 50,26 62,28 62,28 79,16 79,16 80,42 81,50 82,66 70,80 50,82 30,80 18,66 20,50"),
		arc(37, 50, 2, 3.8),
		arc(63, 50, 2, 3.8),
		way("47,59 53,59 53,59 50,62 50,62 47,59"),
		way("40,66 44,70 49,67 50,62 50,62 51,67 56,70 60,66"),
		way("12,55 1,52"),
		way("13,64 2,68"),
		way("88,55 99,52"),
		way("87,64 98,68"),
	],
	bird: [
		way("70,24 60,14 46,12 30,18 19,33 17,52 24,70 40,80 58,80 72,72 80,58 80,42 70,24"),
		way("77,64 87,76 96,90 96,90 87,88 74,70"),
		dot(33, 40),
		dot(54, 40),
		way("40,45 47,45 47,45 43.5,50 43.5,50 40,45"),
		way("65,49 73,54 77,63 67,66 59,60"),
		way("40,80 39,90 39,90 33,92"),
		way("39,90 43,92"),
		way("54,80 54,90 54,90 48,92"),
		way("54,90 58,92"),
	],
	smile: [
		arc(50, 50, 39, 37),
		way("38,36 37.5,46"),
		way("61,35 61.5,45"),
		arc(50, 54, 21, 17, 12, 168),
		way("26,57 28,60"),
		way("73,57 75,60"),
	],
	ghost: [
		way("22,84 20,58 23,34 35,17 50,12 66,17 77,34 80,58 80,84 80,84 72,77 64,84 64,84 57,77 50,85 50,85 43,77 36,84 36,84 29,78 22,84"),
		arc(41, 40, 3, 5),
		arc(60, 40, 3, 5),
		arc(50.5, 56, 4.4, 6),
		way("20,58 11,54 7,60"),
		way("80,58 90,54 93,60"),
	],
	snowman: [
		arc(50, 68, 26, 23, -50, 235),
		arc(50, 31, 17, 16),
		dot(44, 28),
		dot(56, 28),
		way("50,33 64,37"),
		way("35,45 50,50 65,45"),
		way("60,48 66,60 66,60 72,57 72,57 65,44"),
		dot(50, 63),
		dot(50, 74),
		way("25,60 9,46"),
		way("15,51 8,54"),
		way("75,60 91,46"),
		way("85,51 92,54"),
	],
	ramen: [
		arc(50, 46, 40, 9),
		way("10,48 14,66 28,82 28,82 72,82 72,82 86,66 90,48"),
		way("33,82 34,89 34,89 66,89 66,89 67,82"),
		arc(35, 45, 8, 4.4),
		arc(35, 45, 3, 1.8),
		way("49,50 53,42 58,50 62,42 67,50 71,43"),
		edges("58,39 84,5"),
		edges("65,39 92,9"),
		way("24,30 20,23 27,17 23,9"),
		way("40,29 36,22 43,16 39,8"),
	],
	crab: [
		way("22,58 28,44 40,38 60,38 72,44 78,58 70,70 50,74 30,70 22,58"),
		way("42,38 41,28"),
		way("58,38 59,28"),
		arc(41, 24, 4, 4),
		arc(59, 24, 4, 4),
		arc(50, 55, 8, 6, 20, 160),
		way("26,48 14,42 11,30"),
		way("11,30 3,24 5,12 5,12 11,20 11,20 18,10 18,10 21,22 11,30"),
		way("74,48 86,42 89,30"),
		way("89,30 97,24 95,12 95,12 89,20 89,20 82,10 82,10 79,22 89,30"),
		way("25,64 12,66 7,76"),
		way("30,70 18,76 15,86"),
		way("75,64 88,66 93,76"),
		way("70,70 82,76 85,86"),
	],
	note: [
		arc(27, 76, 12, 9, -10, 345),
		arc(74, 68, 12, 9, -10, 345),
		edges("39,74 39,22 86,12 86,66"),
		way("39,36 86,26"),
	],
	pad: [
		way("28,30 50,33 72,30 85,35 92,52 95,70 88,78 78,72 69,61 31,61 22,72 12,78 5,70 8,52 15,35 28,30"),
		edges("30,40 30,52"),
		edges("24,46 36,46"),
		arc(65, 50, 2.6),
		arc(74, 42, 2.6),
		way("46,44 54,44"),
	],
	key: [
		way("22,20 24,13 32,11 68,11 76,13 78,20 80,54 76,61 68,62 32,62 24,61 20,54 22,20"),
		way("21,22 10,72 10,82 18,88 82,88 90,82 90,72 79,22"),
		way("21,58 12,80"),
		way("79,58 88,80"),
		dot(41, 28),
		dot(59, 28),
		way("38,37 41,47 50,50 59,47 62,37"),
	],
	mug: [
		arc(42, 38, 27, 7),
		way("15,40 17,70 22,86 22,86 62,86 62,86 67,70 69,40"),
		way("68,49 82,45 90,54 85,68 66,73"),
		way("33,25 29,18 36,12 32,4"),
		way("50,25 46,18 53,12 49,4"),
		dot(36, 60),
		dot(48, 60),
		arc(42, 63, 4, 3, 20, 160),
	],
	onigiri: [
		way("42,16 50,12 58,16 74,42 88,68 88,80 78,86 50,87 22,86 12,80 12,68 26,42 42,16"),
		edges("34,87 34,62 66,62 66,87"),
		dot(40, 46),
		dot(60, 46),
		arc(50, 48, 5, 4, 20, 160),
	],
	flower: [
		arc(50, 32, 7, 7),
		...petals,
		way("50,58 53,72 49,94"),
		way("51,82 60,70 74,69 74,69 68,82 51,84"),
	],
	heart: [
		way("50,32 50,32 40,16 24,14 12,26 12,44 26,64 50,86 50,86 75,64 88,44 88,26 76,14 60,16 50,32 50,32"),
	],
	star: [
		edges("50,8 61,37 93,39 68,59 77,90 50,72 23,90 32,59 7,39 39,37 50,8"),
	],
};

export const stampNames = Object.keys(drawings);

/** The lines of a sticker. No hand is quite steady, so they shake a little. */
export const stampLines = Object.fromEntries(
	Object.entries(drawings).map(([name, lines]) => [
		name,
		lines.map((line, k) =>
			line.map(([x, y], i): [number, number] => [
				x + 0.42 * Math.sin(i * 0.55 + k * 2.1) + 0.2 * Math.sin(i * 1.3 + k),
				y + 0.42 * Math.sin(i * 0.47 + k * 1.3 + 1) + 0.2 * Math.cos(i * 1.1 + k * 3),
			]),
		),
	]),
);
