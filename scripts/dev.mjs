import { spawn, spawnSync } from "node:child_process";
import { watch } from "node:fs";
import { createRequire } from "node:module";
import { serveBoard } from "./board-db.mjs";
import { watchIcons } from "./build-icons.mjs";

const require = createRequire(import.meta.url);
function rebuild() {
	return (
		spawnSync(process.execPath, ["--import", "tsx", "scripts/build-cv.ts"], {
			stdio: "inherit",
		}).status === 0
	);
}

watchIcons();
spawnSync(process.execPath, ["scripts/build-licenses.mjs"], {
	stdio: "inherit",
});
if (!rebuild()) process.exit(1);
const board = await serveBoard();
const server = spawn(
	process.execPath,
	[require.resolve("next/dist/bin/next"), "dev", ...process.argv.slice(2)],
	{
		stdio: "inherit",
		// The message wall, with a key for its desk that is only good here.
		env: { BOARD_KEY: "local-desk", ...process.env, BOARD_DEV_DB: board.url },
	},
);

// Watch directories so that atomic saves (write then rename) keep working.
let timer;
for (const dir of ["data", "messages"]) {
	watch(dir, { persistent: false }, (_, file) => {
		if (file && !/^cv(?:\.\w+)?\.toml$|^\w+\.json$/.test(file)) return;
		clearTimeout(timer);
		timer = setTimeout(() => {
			if (!rebuild()) console.error("CV export failed. Keeping previous PDFs.");
		}, 300);
	});
}
server.on("exit", (code) => {
	clearTimeout(timer);
	process.exitCode = code ?? 1;
});
