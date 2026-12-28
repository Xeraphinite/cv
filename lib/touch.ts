/** A short knock in the hand, on devices whose browser can give one. */
export function knock(pattern: number | number[] = 8) {
	if (navigator.userActivation?.hasBeenActive) navigator.vibrate?.(pattern);
}

let context: AudioContext | undefined;
let voice: { gain: GainNode; filter: BiquadFilterNode } | undefined;

function makeVoice() {
	context = new AudioContext();
	const { sampleRate } = context;
	const noise = context.createBuffer(1, sampleRate, sampleRate);
	const samples = noise.getChannelData(0);
	for (let i = 0; i < samples.length; i++) samples[i] = Math.random() * 2 - 1;
	const source = context.createBufferSource();
	source.buffer = noise;
	source.loop = true;
	const filter = context.createBiquadFilter();
	filter.type = "bandpass";
	filter.Q.value = 0.7;
	const gain = context.createGain();
	gain.gain.value = 0;
	source.connect(filter).connect(gain).connect(context.destination);
	source.start();
	return { gain, filter };
}

/**
 * The sound of a pen on paper: noise that follows the hand. `speed` is in
 * sheets per second, and 0 lifts the pen.
 */
export function scratch(speed: number) {
	if (!voice) {
		if (!speed) return;
		voice = makeVoice();
	}
	if (!context) return;
	if (context.state === "suspended") void context.resume();
	const pace = Math.min(1, speed / 2.5);
	const now = context.currentTime;
	voice.gain.gain.setTargetAtTime(pace ? 0.004 + 0.02 * pace : 0, now, 0.03);
	voice.filter.frequency.setTargetAtTime(1800 + 2600 * pace, now, 0.05);
}
