import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { test } from "node:test";
import models from "../lib/name-card/models.generated.json";
import words from "../lib/name-card/words.generated.json";
import { measureCast } from "./card-models";

test("the back of the name card says what the About text says", () => {
	const files = { en: "cv.toml", zh: "cv.zh.toml", ja: "cv.ja.toml" } as const;
	for (const locale of ["en", "zh", "ja"] as const) {
		const source = readFileSync(
			join(__dirname, "../data", files[locale]),
			"utf8",
		);
		const said = Object.fromEntries(
			Array.from(
				source.matchAll(/<BioMark effect="(\w+)">([^]*?)<\/BioMark>/g),
				([, effect, text]) => [
					effect,
					text.replace(/<[^>]+>|[\u200b\u2060]/g, ""),
				],
			),
		);
		const drawn = Object.fromEntries(
			Object.entries(words[locale]).map(([effect, { text }]) => [effect, text]),
		);
		assert.deepEqual(drawn, said, "Run scripts/card-words.py");
	}
});

test("the models on the name card are measured as they are", () => {
	assert.deepEqual(models, measureCast(), "Run scripts/card-models.ts");
});
