/**
 * Writes down which characters the pages set in the sans face, by weight, so that
 * `FontsAhead` can fetch their files before the page is opened. It reads the site
 * at CV_URL. An old list does no harm: what is missing comes with the page.
 */
import { writeFileSync } from "node:fs";
import { chromium } from "playwright";

const origin = process.env.CV_URL ?? "http://localhost:3000";
const file = "app/fonts/ahead.generated.json";
const homes = { en: "", zh: "/zh", ja: "/ja" };

const browser = await chromium.launch({
	executablePath: process.env.CV_BROWSER,
});
const read = async (path) => {
	const page = await browser.newPage({
		viewport: { width: 1440, height: 900 },
	});
	await page.goto(`${origin}${path}`, { waitUntil: "load" });
	const found = await page.evaluate(() => {
		const { fontFamily } = getComputedStyle(
			document.querySelector(".cv-locale-sans"),
		);
		const texts = document.createTreeWalker(document.body, 4);
		const byWeight = {};
		while (texts.nextNode()) {
			const { data, parentElement } = texts.currentNode;
			if (!parentElement?.getClientRects().length) continue;
			const style = getComputedStyle(parentElement);
			// Latin comes with every page.
			const characters = data.replace(/[\s\u0000-\u024f]/g, "");
			if (style.fontFamily !== fontFamily || !characters) continue;
			byWeight[style.fontWeight] =
				(byWeight[style.fontWeight] ?? "") + characters;
		}
		return byWeight;
	});
	await page.close();
	return found;
};

const lists = {};
for (const [locale, home] of Object.entries(homes)) {
	const pages = await Promise.all(
		["", "/cv", "/about"].map((page) => read(home + page || "/")),
	);
	const weights = [...new Set(pages.flatMap(Object.keys))].sort();
	lists[locale] = Object.fromEntries(
		weights.map((weight) => {
			const characters = pages.map((page) => page[weight] ?? "").join("");
			return [weight, [...new Set(characters)].sort().join("")];
		}),
	);
}
await browser.close();
writeFileSync(file, `${JSON.stringify(lists, null, "\t")}\n`);
for (const [locale, byWeight] of Object.entries(lists))
	console.log(
		locale,
		Object.entries(byWeight)
			.map(([weight, characters]) => `${weight}: ${characters.length}`)
			.join(", "),
	);
