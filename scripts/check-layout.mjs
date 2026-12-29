import assert from "node:assert/strict";
import { chromium } from "playwright";

const origin = process.env.CV_URL ?? "http://localhost:3000";

/** No borders or dot separators, headings on the content edge, one style of mark. */
async function checkLayout(page, name, headings, skills) {
	const layout = await page.locator(".cv-container").evaluate(
		(root, [headingSelector, skillSelector]) => {
			const bordered = [...root.querySelectorAll("*")]
				.filter((node) => node.getClientRects().length > 0)
				.filter((node) => {
					const style = getComputedStyle(node);
					return [
						style.borderTopWidth,
						style.borderBottomWidth,
						style.borderLeftWidth,
						style.borderRightWidth,
					].some((width) => Number.parseFloat(width) > 0);
				});
			const left = root.querySelector("#skills").getBoundingClientRect().left;
			const skills = [...root.querySelectorAll(`#skills ${skillSelector}`)];
			return {
				borders: bordered.map((node) => node.outerHTML.slice(0, 80)),
				dotDivider: /[·•]/.test(root.innerText),
				aligned: [...root.querySelectorAll(headingSelector)].every(
					(heading) =>
						Math.abs(heading.getBoundingClientRect().left - left) < 1,
				),
				inlineMarks:
					skills.length > 0 &&
					skills.every(
						(skill) =>
							skill.querySelector("svg") && !skill.querySelector("img"),
					),
				fonts: new Set(
					skills.map((skill) => getComputedStyle(skill).fontFamily),
				).size,
			};
		},
		[headings, skills],
	);
	assert.deepEqual(
		layout,
		{
			borders: [],
			dotDivider: false,
			aligned: true,
			inlineMarks: true,
			fonts: 1,
		},
		name,
	);
}

const browser = await chromium.launch({
	executablePath: process.env.CV_BROWSER,
});

try {
	// Check the initial document without hydration, remote icons or cached assets.
	const page = await browser.newPage({ javaScriptEnabled: false });
	await page.route("**/*", (route) =>
		new URL(route.request().url()).origin === new URL(origin).origin
			? route.continue()
			: route.abort(),
	);
	for (const locale of ["en", "ja", "zh"]) {
		await page.goto(
			new URL(locale === "en" ? "/" : `/${locale}`, origin).href,
			{
				waitUntil: "load",
				timeout: 90000,
			},
		);
		await page.evaluate(() => document.fonts.ready);
		for (const selector of [
			"#hero .cv-hanzi-signature > svg:last-child",
			"#hero .cv-laura-title",
		]) {
			await page.locator(selector).waitFor({ state: "visible" });
		}
		const right = await page
			.locator("#publications")
			.evaluate((section) => section.getBoundingClientRect().right);
		const aligned = await page
			.locator("#about p")
			.evaluateAll(
				(paragraphs, edge) =>
					paragraphs.length > 0 &&
					paragraphs.every(
						(element) =>
							Math.abs(element.getBoundingClientRect().right - edge) < 1,
					),
				right,
			);
		assert.ok(aligned, `${locale}: about text must fill the content column`);
		const styles = await page
			.locator(".cv-publication-venue")
			.evaluateAll((venues) =>
				venues.map((venue) => getComputedStyle(venue).fontStyle),
			);
		assert.deepEqual([...new Set(styles)], ["italic"], locale);
		// Beside the text a note has a ground of its own, and no word may leave it.
		const usual = page.viewportSize();
		await page.setViewportSize({ width: 1440, height: 900 });
		const notes = await page
			.locator(".cv-note")
			.evaluateAll((elements) =>
				elements.map((element) => element.scrollWidth - element.clientWidth),
			);
		assert.ok(notes.length, `${locale}: the notes are missing`);
		assert.ok(
			notes.every((excess) => excess <= 0),
			`${locale}: a note is wider than its ground (${notes})`,
		);
		await page.setViewportSize(usual);
		await checkLayout(
			page,
			locale,
			"#education .cv-subtitle",
			".cv-skill-word",
		);
		await page.goto(
			new URL(locale === "en" ? "/cv" : `/${locale}/cv`, origin).href,
			{ waitUntil: "load", timeout: 90000 },
		);
		await checkLayout(page, `${locale} CV`, ".cv-subtitle", ".cv-skill-item");
	}

	await page.goto(new URL("/zh", origin).href, { waitUntil: "load" });
	await page.evaluate(() => document.fonts.ready);
	const marks = page.locator("#about .cv-bio-mark");
	assert.ok(await marks.count());
	assert.equal(await marks.locator("svg").count(), await marks.count());

	const failures = await page.locator("#about .cv-body").evaluate((element) => {
		// The text column has its own width independent of viewport breakpoints.
		const sample = element.cloneNode(true);
		sample.style.cssText = "position:absolute;contain:layout;top:0;left:0";
		element.after(sample);
		const marks = [...sample.querySelectorAll(".cv-bio-mark")].map((mark) => {
			const text = document.createRange();
			const icon = mark.querySelector("svg");
			text.setStartAfter(icon);
			text.setEndAfter(mark.lastChild);
			// A note number may sit between the phrase and its punctuation.
			let next = mark.nextSibling;
			while (
				next?.data === "\u2060" ||
				next?.matches?.(".cv-note-ref, .cv-note")
			) {
				next = next.nextSibling;
			}
			const punctuation = document.createRange();
			if (
				next?.nodeType === Node.TEXT_NODE &&
				/^[，、。；：！？）”》]/.test(next.data)
			) {
				punctuation.setStart(next, 0);
				punctuation.setEnd(next, 1);
			}
			return { text, icon, punctuation };
		});
		const results = [];
		const center = (rect) => rect.y + rect.height / 2;
		for (let width = 260; width <= 940; width++) {
			sample.style.width = `${width}px`;
			for (const { text, icon, punctuation } of marks) {
				const lines = [...text.getClientRects()];
				const glyph = icon.getBoundingClientRect();
				const isOneLine = (a, b) =>
					Math.abs(center(a) - center(b)) < glyph.height / 2;
				if (
					!isOneLine(lines[0], glyph) ||
					(!punctuation.collapsed &&
						!isOneLine(lines.at(-1), punctuation.getBoundingClientRect()))
				) {
					results.push([width, text.toString()]);
				}
			}
			if (sample.scrollWidth > width) results.push([width, "overflow"]);
			if (results.length >= 5) break;
		}
		sample.remove();
		return results;
	});
	assert.deepEqual(failures, []);
	console.log("Chinese text and icons passed at 681 column widths.");
} finally {
	await browser.close();
}
