// Photographs the first screen of every site in lib/site-previews.json for the
// cards of the links in texts. It keeps the pictures that are there:
// `node scripts/build-previews.mjs [name…]` takes the named ones again. With the
// address of this site in CV_URL, it also photographs the map in the sidebar,
// which stands in the card until the map itself is ready.
import { existsSync, mkdirSync, readFileSync } from "node:fs";
import { chromium } from "playwright";
import sharp from "sharp";

const sites = JSON.parse(readFileSync("lib/site-previews.json", "utf8"));
const again = process.argv.slice(2);
const folder = "public/images/previews";
const fileOf = (name) => `${folder}/${name}.webp`;
const wanted = sites.filter(
	({ name }) => again.includes(name) || !existsSync(fileOf(name)),
);
mkdirSync(folder, { recursive: true });

const browser = await chromium.launch({
	channel: process.env.CV_BROWSER ? undefined : "chrome",
	executablePath: process.env.CV_BROWSER,
});
const results = await Promise.allSettled([
	...wanted.map(async ({ name, url }) => {
		const page = await browser.newPage({
			viewport: { width: 1120, height: 630 },
			deviceScaleFactor: 2,
			locale: "en-US",
			reducedMotion: "reduce",
		});
		const answer = await page.goto(url, {
			waitUntil: "domcontentloaded",
			timeout: 20_000,
		});
		if (!answer?.ok()) throw new Error(`${url} answers ${answer?.status()}`);
		await page.waitForLoadState("load", { timeout: 10_000 }).catch(() => {});
		await page.waitForTimeout(2500);
		// Banners about cookies and donations lie over the page.
		await page.evaluate(() => {
			for (const element of document.querySelectorAll("body *")) {
				const { position } = getComputedStyle(element);
				const { top, height } = element.getBoundingClientRect();
				if (position === "fixed" && (top > 40 || height > innerHeight * 0.6))
					element.remove();
			}
		});
		await sharp(await page.screenshot())
			.resize(640, 360)
			.webp({ quality: 80 })
			.toFile(fileOf(name));
		console.log(`${name}: ${url}`);
	}),
	...(process.env.CV_URL ? ["light", "dark"] : []).map(async (colorScheme) => {
		const page = await browser.newPage({
			viewport: { width: 1280, height: 900 },
			deviceScaleFactor: 2,
			colorScheme,
		});
		await page.goto(process.env.CV_URL);
		await page.addStyleTag({
			content:
				".cv-hover-card.cv-hover-card{border-radius:0;animation:none!important}",
		});
		await page.locator(".cv-contact-link:has(.cv-bird-tail)").first().hover();
		await page.locator(".hero-location-map [data-loaded]").waitFor();
		await page.waitForTimeout(1500);
		await sharp(await page.locator(".hero-location-still").screenshot())
			.webp({ quality: 84 })
			.toFile(fileOf(`map-${colorScheme}`));
		console.log(`map-${colorScheme}`);
	}),
]);
await browser.close();
for (const { reason } of results.filter(({ status }) => status === "rejected"))
	console.error(reason.message);
if (results.some(({ status }) => status === "rejected")) process.exitCode = 1;
