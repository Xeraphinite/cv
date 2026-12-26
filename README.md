# Minimal CV

Multilingual CV site built with Next.js 16, React 19, Tailwind CSS, and TOML content.

## Quick Start

```bash
pnpm install
pnpm dev
```

Open [http://localhost:3000](http://localhost:3000).

## Updating the CV

Edit shared content in [data/cv.toml](./data/cv.toml). Keep translated copy in [data/cv.zh.toml](./data/cv.zh.toml) and [data/cv.ja.toml](./data/cv.ja.toml). Each translation inherits missing fields from English. For publications, use the English table key as the translated record's `id`.

`pnpm dev` rebuilds all three PDFs at startup and when CV data or labels change. `pnpm build` generates them before building the site. Run `pnpm cv:pdf` for PDFs alone.

The first run needs Git and network access for the pinned [Xyndrome template](https://github.com/Xeraphinite/xyndrome-cv) and its Typst package. The compiler is installed by pnpm. See [CV data and rendering](./docs/cv-data-and-rendering.md#typst-exports) for paths and scope.

## Core Setup

- Locales: `en`, `zh`, `ja`
- Routing: `en` is unprefixed, non-default locales are prefixed (`/zh`, `/ja`)
- Main data source: `data/cv.toml`
- Locale overrides: `data/cv.zh.toml`, `data/cv.ja.toml`
- Global style/token source: `app/globals.css`

## Common Scripts

```bash
pnpm dev
pnpm build
pnpm lint
pnpm lint:fix
pnpm check
pnpm cf:build
pnpm cf:deploy
```

## Documentation
- [Workflow](./docs/workflow.md)
- [UI Conventions](./docs/ui-conventions.md)
- [CV Data And Rendering](./docs/cv-data-and-rendering.md)
- [App Architecture](./docs/app-architecture.md)
- [Section And Component Rules](./docs/sections-and-components.md)
- [Footer, Secondary Pages, And Integrations](./docs/footer-pages-integrations.md)
