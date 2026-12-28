/** Loudness of the line under a slow and under a fast hand. */
const QUIET = 0.03;
const LOUD = 0.3;
/** Sheets per second of a hand that is fast. */
const FAST = 2.5;
/** Seconds without news of the hand after which it holds still. */
const REST = 0.07;

interface Voice {
	context: AudioContext;
	line: AudioBufferSourceNode;
	dull: BiquadFilterNode;
	gain: GainNode;
	landing: AudioBuffer;
}

let voice: Voice | undefined;
let loading: Promise<void> | undefined;

/** The text of `pencil-sample.ts` as sound. It is packed like a phone call. */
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
 * Gets the pencil ready: a recording of one on paper, which follows the hand.
 * Call it from a press, because Safari gives no sound to a page by itself.
 */
export function readyPencil() {
	// Without sound the sheet works all the same.
	if (loading || typeof AudioContext === "undefined") return;
	const context = new AudioContext();
	context.resume().catch(() => {});
	loading = import("./pencil-sample").then(({ RATE, LINE, LANDING }) => {
		const line = context.createBufferSource();
		line.buffer = unpack(context, LINE, RATE);
		line.loop = true;
		const dull = context.createBiquadFilter();
		dull.type = "lowpass";
		dull.Q.value = 0.3;
		const gain = context.createGain();
		gain.gain.value = 0;
		line.connect(dull).connect(gain).connect(context.destination);
		line.start();
		voice = {
			context,
			line,
			dull,
			gain,
			landing: unpack(context, LANDING, RATE),
		};
	});
}

/** A page that was in the background may have lost its sound. */
function wake(context: AudioContext) {
	if (context.state !== "running") context.resume().catch(() => {});
}

/** The pencil comes down on the paper. `force` goes from 0 to 1. */
export function landPencil(force: number) {
	if (!voice) return;
	const { context, landing } = voice;
	wake(context);
	const source = context.createBufferSource();
	source.buffer = landing;
	// No two of them are the same.
	source.playbackRate.value = 0.9 + 0.2 * Math.random();
	const gain = context.createGain();
	gain.gain.value = 0.05 + 0.09 * force;
	source.connect(gain).connect(context.destination);
	source.start();
}

/** The pencil moves, `speed` in sheets per second. It falls silent when it rests. */
export function movePencil(speed: number, force: number) {
	if (!voice) return;
	const { context, line, dull, gain } = voice;
	if (!speed) return;
	const pace = Math.min(1, speed / FAST);
	const now = context.currentTime;
	const loudness =
		(QUIET + (LOUD - QUIET) * pace ** 0.8) * (0.55 + 0.75 * force);
	gain.gain.cancelScheduledValues(now);
	gain.gain.setTargetAtTime(loudness, now, 0.018);
	gain.gain.setTargetAtTime(0, now + REST, 0.03);
	// A slow line is lower and duller.
	line.playbackRate.setTargetAtTime(0.78 + 0.4 * pace, now, 0.04);
	dull.frequency.setTargetAtTime(3200 + 8800 * pace, now, 0.04);
}

/** The pencil leaves the paper. */
export function liftPencil() {
	if (!voice) return;
	const { context, gain } = voice;
	wake(context);
	gain.gain.cancelScheduledValues(context.currentTime);
	gain.gain.setTargetAtTime(0, context.currentTime, 0.02);
}
