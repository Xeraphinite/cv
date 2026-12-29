# AGENTS.md

This file is now a table of contents for agent instructions. Detailed conventions are split into `docs/*`.

## Table Of Contents
- [Workflow](docs/workflow.md)
- [UI Conventions](docs/ui-conventions.md)
- [CV Data And Rendering](docs/cv-data-and-rendering.md)
- [App Architecture](docs/app-architecture.md)
- [Section And Component Rules](docs/sections-and-components.md)
- [Footer, Secondary Pages, And Integrations](docs/footer-pages-integrations.md)

## General Website Workflow
1. Align scope first: identify target section/page, locale impact (`en` / `zh` / `ja`), and whether change is UI, content, data, or architecture.
2. Check source of truth before editing:
   - Content/data in `data/cv.toml` and `data/cv.{locale}.toml`.
   - Run `pnpm fonts:build` for Chinese, Japanese and Korean text changes and `pnpm optimize-images` after replacing the portrait or social image. Register new Markdown fields in [CV prerendering](docs/app-architecture.md#markdown--toml-loading).
   - The website and Typst PDFs share those files. Use `pnpm cv:pdf` to regenerate all downloads. Keep generated PDFs and the Typst workspace out of Git.
   - Routing/config/runtime in `lib/config/app-config.ts`, `app/`, and `middleware.ts`.
   - Styling/layout conventions in `app/globals.css` and section components.
3. Implement with project conventions:
   - Use `pnpm`.
   - Prefer semantic `cv-*` helpers and existing shared components.
   - For vertical rhythm, use shared spacing helpers: `cv-sections-stack` for section spacing and `cv-items-stack` for item lists.
   - Keep locale parity and section ordering rules intact.
   - Keep each [footer preference group](docs/footer-pages-integrations.md#footer) on one row with full labels in every locale.
   - For the animated name, follow the [hero signature rules](docs/sections-and-components.md#hero-shell-toc) and verify both name forms and theme changes.
   - Keep the website borderless. Do not use middle dots or bullets as separators. Group items with whitespace, align item headings to the content edge, and keep overlays rounded.
   - Keep the pages readable in [Safari's Reader](docs/sections-and-components.md#safaris-reader).
   - The [name card](docs/sections-and-components.md#name-card) and its still picture share one layout.
   - The [message wall](docs/sections-and-components.md#message-wall) shows nothing that the owner has not seen first.
   - Lines break by meaning. Correct a bad break in `data/line-breaks.toml`, not with marks in the text. See [UI conventions](docs/ui-conventions.md#typography).
   - Skills and Trivia are [texts with models](docs/sections-and-components.md#texts-with-models). Run `node scripts/build-marks.mjs` after adding a name to them.
   - Follow the [Skills layout rules](docs/sections-and-components.md#skills) for local monochrome logos, keyboard and touch behavior.
   - Follow [UI conventions](docs/ui-conventions.md) for full-width text, local icons and inline punctuation. Preview typeface proposals separately and get the user's approval before adding them to the site. Run `pnpm cv:layout` for typography changes.
4. Work on the Mac, not on the owner's Windows computer (see [Workflow](docs/workflow.md#where-the-work-runs)):
   - `rnode run --host mac -- <command>` runs any other command there and brings its files back, such as `pnpm fonts:build`.
   - Run `rnode test --host mac` before every push. It runs `pnpm test`: lint, types, tests and the whole Cloudflare build.
   - Run `rnode dev --host mac --port 3188` for manual checks.
   - For UI/layout/style changes, verify in browser with Playwright and include an accessibility check.
5. Finish with documentation hygiene:
   - If a new reusable rule was introduced, update the relevant `docs/*.md`.
   - Keep this TOC and workflow summary current.

## Maintenance Rule
- When a reusable project convention or user preference changes, update the relevant `docs/*.md` file and keep this TOC current.
