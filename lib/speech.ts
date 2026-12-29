import { gainNow, watchVolume } from "./volume";

/** Between two recordings that follow one another, in milliseconds. */
const PAUSE_MS = 180;

const recordings = new Map<string, Promise<ArrayBuffer>>();
let speaker: { context: AudioContext; out: GainNode } | undefined;
/** Ends what sounds now, so that only one voice speaks. */
let hush: (() => void) | undefined;

/**
 * Fetches a recording once. It is a data URL in a text file: download managers
 * take over requests for sound files, and the name would stay silent.
 */
function load(address: string) {
	let recording = recordings.get(address);
	if (!recording) {
		recording = fetch(address)
			.then((response) =>
				response.ok ? response.text() : Promise.reject(response.status),
			)
			.then((text) => {
				const sound = atob(text.slice(text.indexOf(",") + 1).trim());
				return Uint8Array.from(sound, (byte) => byte.charCodeAt(0)).buffer;
			});
		recording.catch(() => recordings.delete(address));
		recordings.set(address, recording);
	}
	return recording;
}

/** The name of a recording ends in its language: `student-ko.txt`. */
const LANGUAGES: Record<string, string> = {
	zh: "zh-CN",
	yue: "zh-yue",
	en: "en-US",
	ja: "ja-JP",
	ko: "ko-KR",
	teochew: "zh-nan",
	hokkien: "zh-nan",
};

/** What a recording speaks. Without an ending it is Japanese, like the voice. */
export const languageOf = (address: string) =>
	LANGUAGES[/-(\w+)\.txt$/.exec(address)?.[1] ?? "ja"];

export function prepareSpeech(addresses: string[]) {
	for (const address of addresses) load(address).catch(() => {});
}

function openSpeaker() {
	if (!speaker) {
		const context = new AudioContext();
		const out = context.createGain();
		const follow = () => {
			out.gain.value = gainNow();
		};
		follow();
		watchVolume(follow);
		out.connect(context.destination);
		speaker = { context, out };
	}
	return speaker;
}

/**
 * Plays recordings one after the other, as loud as the visitor wants. Call it
 * in the press itself, or the browser keeps it silent. `onPart` hears which one
 * sounds, and nothing at the end. The answer stops it.
 */
export function speak(
	addresses: string[],
	onPart: (part: number | undefined) => void,
) {
	hush?.();
	const { context, out } = openSpeaker();
	void context.resume();

	let source: AudioBufferSourceNode | undefined;
	let isOver = false;
	const stop = () => {
		if (isOver) return;
		isOver = true;
		if (hush === stop) hush = undefined;
		source?.stop();
		onPart(undefined);
	};
	hush = stop;

	const play = async () => {
		const sounds = await Promise.all(
			addresses.map(async (address) =>
				// Decoding empties what it is given.
				context.decodeAudioData((await load(address)).slice(0)),
			),
		);
		for (const [part, sound] of sounds.entries()) {
			if (part) await new Promise((resolve) => setTimeout(resolve, PAUSE_MS));
			if (isOver) return;
			source = new AudioBufferSourceNode(context, { buffer: sound });
			source.connect(out);
			const ended = new Promise((resolve) => {
				if (source) source.onended = resolve;
			});
			source.start();
			onPart(part);
			await ended;
			source = undefined;
		}
	};
	// Without the recording, the words are still there to be read.
	play()
		.catch(() => {})
		.finally(stop);
	return stop;
}
