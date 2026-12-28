import { gainNow, watchVolume } from "./volume";

/** Loudness of a line under a slow and under a fast hand. */
const QUIET = 0.04;
const LOUD = 0.3;
/** Brings the pen down to the other sounds of the site (see `sound.ts`). */
const LEVEL = 0.2;
/** Sheets per second of a hand that is fast. */
const FAST = 2.5;
/** Seconds of one grain, and from one to the next. They overlap by half. */
const GRAIN = 0.11;
const STEP = GRAIN / 2;
/** Seconds without news of the hand after which it holds still. */
const REST = 0.06;

interface Voice {
	context: AudioContext;
	lines: AudioBuffer;
	landing: AudioBuffer;
	/** A felt tip has no edge, so the top of the sound is taken back. */
	out: AudioNode;
}

let voice: Voice | undefined;
let loading: Promise<void> | undefined;
let hand = { pace: 0, force: 0, at: -1 };
/** When the next grain is due, and the timer that lays it. */
let due = 0;
let timer: number | undefined;

/** The text of `pen-sample.ts` as sound. It is packed like a phone call. */
function unpack(context: AudioContext, text: string, rate: number) {
	const bytes = atob(text);
	const buffer = context.createBuffer(1, bytes.length, rate);
	const samples = buffer.getChannelData(0);
	for (let i = 0; i < bytes.length; i++) {
		const curved = (bytes.charCodeAt(i) - 128) / 127;
		samples[i] = (Math.sign(curved) * (256 ** Math.abs(curved) - 1)) / 255;
	}
	return buffer;
}

/**
 * A swell and an end. Two noises that overlap by half are as loud as one if their
 * powers add up to one. With another shape the line would flutter.
 */
const SWELL = Float32Array.from({ length: 33 }, (_, i) =>
	Math.sin((i / 32) * Math.PI),
);

/**
 * Gets the pen ready: a recording of a fibre pen on paper that follows the
 * hand. Call it from a press, because Safari gives no sound to a page by itself.
 */
export function readyPen() {
	// Without sound the sheet works all the same.
	if (loading || typeof AudioContext === "undefined") return;
	const context = new AudioContext();
	context.resume().catch(() => {});
	loading = import("./pen-sample").then(({ RATE, LINES, LANDING }) => {
		const soft = context.createBiquadFilter();
		soft.type = "highshelf";
		soft.frequency.value = 5200;
		soft.gain.value = -7;
		const level = context.createGain();
		const follow = () => {
			level.gain.value = LEVEL * gainNow();
		};
		follow();
		watchVolume(follow);
		soft.connect(level).connect(context.destination);
		voice = {
			context,
			lines: unpack(context, LINES, RATE),
			landing: unpack(context, LANDING, RATE),
			out: soft,
		};
	});
}

/** A page that was in the background may have lost its sound. */
function wake(context: AudioContext) {
	if (context.state !== "running") context.resume().catch(() => {});
}

/** The pen comes down on the paper. `force` goes from 0 to 1. */
export function landPen(force: number) {
	if (!voice) return;
	const { context, landing, out } = voice;
	wake(context);
	const source = context.createBufferSource();
	source.buffer = landing;
	// No two of them are the same.
	source.playbackRate.value = 0.85 + 0.2 * Math.random();
	const gain = context.createGain();
	gain.gain.value = 0.08 + 0.12 * force;
	source.connect(gain).connect(out);
	source.start();
}

/**
 * Lays short grains from any place of the recording over each other while the
 * hand moves. A loop would be heard as one, and so would a changing pitch.
 */
function lay() {
	timer = undefined;
	if (!voice) return;
	const { context, lines, out } = voice;
	const now = context.currentTime;
	if (now - hand.at > REST) return;
	due = Math.max(due, now + 0.005);
	while (due < now + 0.045) {
		const source = context.createBufferSource();
		source.buffer = lines;
		source.playbackRate.value = 0.97 + 0.06 * Math.random();
		const gain = context.createGain();
		const loudness =
			(QUIET + (LOUD - QUIET) * hand.pace ** 0.9) *
			(0.6 + 0.7 * hand.force) *
			(0.85 + 0.3 * Math.random());
		gain.gain.setValueCurveAtTime(
			SWELL.map((share) => share * loudness),
			due,
			GRAIN,
		);
		source.connect(gain).connect(out);
		source.start(due, Math.random() * (lines.duration - 2 * GRAIN));
		source.stop(due + GRAIN);
		due += STEP;
	}
	timer = window.setTimeout(lay, 25);
}

/** The pen moves, `speed` in sheets per second. It falls silent when it rests. */
export function movePen(speed: number, force: number) {
	if (!voice || !speed) return;
	const pace = Math.min(1, speed / FAST);
	hand = {
		// A hand has weight, and events come in uneven steps.
		pace: hand.at < 0 ? pace : hand.pace + (pace - hand.pace) * 0.4,
		force,
		at: voice.context.currentTime,
	};
	if (timer === undefined) lay();
}

/** The pen leaves the paper. The last grain rings out. */
export function liftPen() {
	if (voice) wake(voice.context);
	hand = { pace: 0, force: 0, at: -1 };
	window.clearTimeout(timer);
	timer = undefined;
}
