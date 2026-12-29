import { execFileSync } from "node:child_process";
import {
	cpSync,
	existsSync,
	mkdirSync,
	mkdtempSync,
	readFileSync,
	realpathSync,
	rmSync,
	writeFileSync,
} from "node:fs";
import { join, resolve } from "node:path";
import { NodeCompiler } from "@myriaddreamin/typst-ts-node-compiler";
import sharp from "sharp";
import { parse, stringify, type TomlTable } from "smol-toml";
import { appConfig, cvPdfPath, cvPreviewPath } from "../lib/config/app-config";
import { getCVData } from "../lib/load-cv-data";
import { toTypst } from "./cv-typst";

const root = resolve("output/typst");
const revision = "942cdbf454dfdacb7023c6e8d2a7bd2e8c11a03a";
const typography = {
	en: { body: 10, list: 9.5, spacing: "0.95em" },
	zh: { body: 10.5, list: 10, spacing: "1.1em" },
	ja: { body: 10, list: 9.5, spacing: "1em" },
};

// Fetch only on a cold build. Never load the example CVs or write to the upstream repo.
function prepareRenderer() {
	const stamp = join(root, ".revision");
	if (existsSync(stamp) && readFileSync(stamp, "utf8") === revision) return;

	const temp = mkdtempSync(join(root, ".upstream-"));
	const git = (...args: string[]) =>
		execFileSync("git", args, { cwd: temp, stdio: "inherit" });
	try {
		git("-c", "core.symlinks=false", "init", "--quiet");
		const fetchRevision = (tries: number) => {
			try {
				git(
					"fetch",
					"--depth=1",
					"https://github.com/Xeraphinite/xyndrome-cv.git",
					revision,
				);
			} catch (error) {
				if (tries <= 1) throw error;
				console.warn("GitHub did not answer. Trying again in 5 seconds.");
				Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, 5000);
				fetchRevision(tries - 1);
			}
		};
		fetchRevision(3);
		const paths = ["xyndrome", "fonts/misans", "config/config.toml", "LICENSE"];
		git("checkout", revision, "--", ...paths);
		for (const path of paths) {
			cpSync(join(temp, path), join(root, path), { recursive: true });
		}
		writeFileSync(stamp, revision);
	} finally {
		rmSync(temp, { recursive: true, force: true, maxRetries: 3 });
	}
}

// Typst stacks every page into one SVG, so keep only the first. It also draws
// each page's white sheet at the origin, which would cover that first page.
async function renderFirstPage(svg: string, pages: number) {
	const ink = svg.replace(/^ {4}<path class="typst-shape"[^>]*\/>$/gm, "");
	const { data, info } = await sharp(Buffer.from(ink), { density: 150 })
		.flatten({ background: "#fff" })
		.png()
		.toBuffer({ resolveWithObject: true });
	return sharp(data)
		.extract({
			left: 0,
			top: 0,
			width: info.width,
			height: Math.floor(info.height / pages),
		})
		.resize({ width: 640 })
		.webp({ quality: 82 })
		.toBuffer();
}

async function build() {
	mkdirSync(root, { recursive: true });
	prepareRenderer();
	const fonts = ["spectral", "rethink-sans", "inconsolata"].map((name) =>
		realpathSync(`node_modules/@expo-google-fonts/${name}`),
	);
	const compiler = NodeCompiler.create({
		workspace: root,
		fontArgs: [{ fontPaths: [join(root, "fonts"), ...fonts] }],
	});
	const style = parse(
		readFileSync(join(root, "config/config.toml"), "utf8"),
	) as Record<string, TomlTable>;
	const files = new Map<string, Buffer>();
	for (const locale of appConfig.intl.locales) {
		const cv = await getCVData(locale, { strict: true });
		const messages = JSON.parse(
			readFileSync(`messages/${locale}.json`, "utf8"),
		);
		const data = toTypst(cv, locale, messages.sections);
		const { body, list, spacing } = typography[locale];
		const config = {
			...style,
			page: { ...style.page, margin_left: "1.5cm", margin_right: "1.5cm" },
			global: {
				...style.global,
				lang: locale,
				show_furigana: locale === "ja",
				font_size: body,
				list_size: list,
				heading_gap: "0.35em",
			},
			header: { ...style.header, contact_size: 10 },
			footer: { ...style.footer, show_updated: false, page_format: "1 / 1" },
		};
		writeFileSync(join(root, `config/cv-${locale}.toml`), stringify(data));
		writeFileSync(join(root, `config/style-${locale}.toml`), stringify(config));
		const mainFilePath = join(root, `cv-${locale}.typ`);
		writeFileSync(
			mainFilePath,
			[
				'#import "xyndrome/cv.typ": render-cv',
				// Xyndrome wraps both paper titles and venues in emph.
				...(locale === "en" ? [] : ["#show emph: it => it.body"]),
				`#set par(leading: 0.55em, spacing: ${spacing})`,
				`#render-cv("/config/cv-${locale}.toml", config-path: "/config/style-${locale}.toml")`,
				"",
			].join("\n"),
		);
		const result = compiler.compile({ mainFilePath });
		result.printDiagnostics();
		const doc = result.result;
		if (!doc) throw new Error(`Typst compilation failed for ${locale}`);
		const path = `public${cvPdfPath(locale)}`;
		files.set(path, compiler.pdf(doc));
		files.set(
			`public${cvPreviewPath(locale)}`,
			await renderFirstPage(compiler.plainSvg(doc), doc.numOfPages),
		);
		console.log(`${path} (${doc.numOfPages} pages)`);
	}
	// Publish only once every language has compiled successfully.
	mkdirSync("public/files", { recursive: true });
	for (const [path, pdf] of files) writeFileSync(path, pdf);
}

build().catch((error) => {
	console.error(error);
	process.exitCode = 1;
});
