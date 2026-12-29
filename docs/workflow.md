# Workflow

## Tooling
- Always use `pnpm`.
- Run the local Next.js dev server with `pnpm dev` on Next.js 16+.
- Update `AGENTS.md` whenever a reusable project convention or user preference changes.
- Prefer local Git hooks (`husky` + `lint-staged`) over CI-only enforcement; staged files should run Biome formatting and Tailwind class sorting/dedup lint.

## Where The Work Runs
- Everything that takes time runs on the Mac, because the owner's Windows computer has no room for it: builds, tests, type checks, fonts, browsers, sound and models. Windows keeps the files, Git and the editor. Do not start a dev server, a browser or WSL there, unless something exists only there.
- `rnode test --host mac` checks everything. `rnode dev --host mac --port 3188` serves the preview.
- `rnode run --host mac -- <command>` runs any other command in the copy on the Mac and brings back the files that it made or changed, for example `rnode run --host mac -- pnpm fonts:build`. A file that changed here meanwhile is kept. `uv` and `uvx` are there for Python.
- For `cv:layout` start the preview first: `rnode run --host mac -- 'CV_URL=http://localhost:3188 CV_BROWSER="/Applications/Google Chrome.app/Contents/MacOS/Google Chrome" pnpm cv:layout'`.

## MCP / Browser Validation
- Keep workspace-local VS Code MCP config in `.vscode/mcp.json` using `next-devtools-mcp@latest` when this project needs Next MCP discovery.
- For Next.js work in this repo, initialize `next-devtools` first and follow its `init` guidance when the server is available.
- For browser inspection, layout debugging, console/network investigation, or visual verification, prefer `chrome-devtools` when available.
- For UI/layout/style changes, validate with Playwright before finalizing.
- For UI/layout/style changes, also run an accessibility check via Playwright before finalizing.
