import assert from "node:assert/strict";
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import test from "node:test";
import { parse, stringify } from "smol-toml";
import { appConfig, cvPdfPath } from "../lib/config/app-config";
import { getCVData } from "../lib/load-cv-data";
import { mergePublications } from "../lib/merge-publications";
import { siteQr } from "../lib/site-qr";
import en from "../messages/en.json";
import { toTypst } from "./cv-typst";

test("a single base edit reaches all print views and keeps the right translation", async (t) => {
	const cwd = process.cwd();
	const fixture = mkdtempSync(join(tmpdir(), "cv-data-"));
	t.after(() => {
		process.chdir(cwd);
		rmSync(fixture, { recursive: true, force: true });
	});
	process.chdir(fixture);
	mkdirSync("data");
	const paper = { title: "New title", published: "2026", type: "conference" };
	writeFileSync(
		"data/cv.toml",
		stringify({
			profile: { original_name: "Test" },
			publications: { recent: { title: "New paper" }, original: paper },
			projects: {
				work: { title: "Engineering", role: "Developer", start: "2024" },
			},
		}),
	);
	for (const locale of ["zh", "ja"]) {
		writeFileSync(
			`data/cv.${locale}.toml`,
			stringify({
				publications: [{ id: "original", publishedIn: locale }],
			}),
		);
	}
	const downloads = new Set<string>();
	for (const locale of appConfig.intl.locales) {
		const data = await getCVData(locale, { strict: true });
		const print = toTypst(data, locale, en.sections);
		assert.equal(print.publications["item-1"].venue, "");
		assert.equal(print.publications["item-2"].title, paper.title);
		assert.equal(
			print.publications["item-2"].venue,
			locale === "en" ? "" : locale,
		);
		assert.equal(print.publications["item-2"].type, paper.type);
		assert.equal(print.experience["item-1"].project, "Engineering");
		assert.equal(print.projects, undefined);
		assert.ok(parse(stringify(print)).publications);
		downloads.add(cvPdfPath(locale));
	}
	assert.equal(downloads.size, appConfig.intl.locales.length);
	assert.equal(cvPdfPath("en"), "/files/cv.pdf");
	writeFileSync("data/cv.ja.toml", "[invalid");
	await assert.rejects(getCVData("ja", { strict: true }), /TOML/);
});

test("legacy translations keep positional matching", () => {
	const paper = {
		title: "Paper",
		authors: [],
		type: "",
		status: "",
		publishedIn: "",
	};
	assert.equal(
		mergePublications([paper], [{ title: "論文" }])[0].title,
		"論文",
	);
});

test("the QR codes on the name card lead to this site", () => {
	const { metadataBase } = appConfig.site;
	const { defaultLocale, locales } = appConfig.intl;
	for (const locale of locales) {
		const path = locale === defaultLocale ? "" : `/${locale}`;
		assert.equal(siteQr[locale].address, metadataBase + path);
	}
});
