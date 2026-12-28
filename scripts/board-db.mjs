// The message wall runs on Cloudflare D1, which is SQLite. For `pnpm dev` this
// opens a SQLite file and answers the same questions over HTTP, because the
// edge runtime of the dev server cannot open files.
import { mkdirSync } from "node:fs";
import { createServer } from "node:http";
import { dirname } from "node:path";
import { DatabaseSync } from "node:sqlite";

export function serveBoard(file = "node_modules/.cache/board.sqlite") {
	if (file !== ":memory:") mkdirSync(dirname(file), { recursive: true });
	const db = new DatabaseSync(file);
	const server = createServer(async (request, response) => {
		let body = "";
		for await (const part of request) body += part;
		try {
			const { sql, values } = JSON.parse(body);
			const results = db.prepare(sql).all(...values);
			response.end(JSON.stringify({ results, meta: {} }));
		} catch (error) {
			response.statusCode = 500;
			response.end(String(error));
		}
	});
	server.unref();
	return new Promise((resolve) =>
		server.listen(0, "127.0.0.1", () =>
			resolve({
				url: `http://127.0.0.1:${server.address().port}`,
				close: () => server.close(),
			}),
		),
	);
}
