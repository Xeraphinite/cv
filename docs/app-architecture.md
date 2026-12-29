# App Architecture

## Config And Routing
- `lib/config/app-config.ts` is the centralized source for locales, metadata labels, and CV data source settings.
- The website is named after the owner alone (`namesByLocale`). CV is the name of one page, not of the site. Do not add it to the name again.
- Always pass `locale` to `NextIntlClientProvider` in locale layouts.
- Active locales are `en`, `zh`, and `ja`; keep `yue` / `ko` files in the repo for future re-enable.
- Locale routing uses `as-needed` prefixing: `en` is unprefixed, non-default locales are prefixed, and middleware locale auto-detection redirect is disabled.
- Do not use client-side locale auto-switch prompts or browser-language detection.

## App Router / Runtime
- In `app/` routes, do not use `next/head`; use the Metadata API and/or native `<head>` in layouts.
- Keep CV pages under `app/(cv)/[locale]`.
- Keep the combined About This Website page in `app/(cv)/[locale]/[page]/about-page.tsx`; do not add separate accessibility or privacy routes.
- `app/globals.css` is the runtime global stylesheet source of truth; do not reintroduce `styles/globals.css`.
- The whole Chinese faces have about 700 KB and 130 KB for each weight. `pnpm fonts:build` also cuts the characters of the top of the Chinese home page into small files (`public/fonts/first`). They are named before the whole faces, and the serif one is preloaded, so that the first screen does not change its face after a second (`firstScreen` in `app/fonts.ts`). The small files need every weight that the site uses: without one of them the browser takes the next weight for these characters only, and one word shows two weights. IBM Plex Sans JP lacks 閩 and 粵, so the Japanese pages take those from a file of 1 KB (`japaneseGap`). The Japanese faces (`public/fonts/ja`) are cut in the same way, and the serif has a small first file too: when it came late, the lines broke in another place.
- Theme tokens consumed by Tailwind must be defined in `app/globals.css` for both light and dark modes.
- No build fetches a font. Spectral and IBM Plex Sans are in `public/fonts/latin` and are declared by `app/fonts/latin.generated.ts` (`pnpm fonts:latin` makes both). The other local faces use `next/font/local`. No page loads a stylesheet from Google before its first picture: such a list has up to 380 KB, and nothing is painted before the browser has read it. Only the message wall fetches one, after the page.
- Every page of a language declares the same faces. A stylesheet with `@font-face` in it that comes or goes with a page makes the browser read all fonts again, in the middle of the page change. So the faces for code and formulas are in the layout (`code-fonts.ts`), and the faces of the message wall are added one by one (`lib/add-faces.ts`).
- `FontsAhead` fetches the files that the other pages need while the reader reads, or with the pointer on a link when data is costly. Run `pnpm fonts:ahead` with a running site at `CV_URL` after larger changes of the Chinese or Japanese text. An old list does no harm.
- The first page of a visit fades in part by part (`cv-arrive` in `globals.css`, ended by `first-arrival.tsx`). It works without a script. What comes later has a place with the dots of the models in it: a model, the address in the left column, the picture of a card (`cv-awaited`, `cv-model:not([data-ready])`). `<LinkPending>` inside a link shows three dots while its page is on the way. All of them wait a moment, so that a fast line never shows them.
- The first sound of a visit would hold the page for 50 ms, because the browser opens the speaker. `warmSpeaker` in `lib/sound.ts` does that while nothing happens. Safari is left out.
- For SSR-rendered components, do not use render-time nondeterministic values such as `Math.random()` or `Date.now()`.

## Next.js / Cloudflare Constraints
- Cloudflare deploys in this repo target Cloudflare Pages via `@cloudflare/next-on-pages@1`.
- Builds on Cloudflare failed from time to time because Google sometimes answered `next/font/google` with addresses without a file type, which Next.js cannot read. That is why the fonts are in the repository. `build-cv.ts` still fetches the CV renderer from GitHub and asks up to three times.
- Keep Cloudflare Pages build/deploy scripts aligned with that adapter: `npx @cloudflare/next-on-pages@1` and `wrangler pages deploy .vercel/output/static`.
- For Cloudflare Pages builds, route handlers that run at request time, such as `about.md`, must export `runtime = "edge"`. `llms.txt` is static, because it reads the data files. A static route handler below `/[locale]` is refused too, so each language has its own (`app/zh/llms.txt/route.ts`). Add one for a new language.
- For Cloudflare Pages builds, a prerendered page below `/[locale]` must end in a dynamic segment, or `next-on-pages` refuses the whole build. `/cv`, `/about` and `/desk` are therefore `app/(cv)/[locale]/[page]` with `generateStaticParams` and `dynamicParams = false`. Do not move it to Edge, because MDX is evaluated at render time. `pnpm build` does not catch this: before pushing a new route, run `pnpm dlx @cloudflare/next-on-pages@1` on Linux or WSL.
- For Cloudflare Pages builds with `next-on-pages`, keep locale routing in root `middleware.ts`.
- Give links between pages `prefetch`, and `router.prefetch(href, { kind: "full" })` before a `router.push`. This fetches the whole page (about 17 KB), so the change does not wait for the network. Do not use the automatic prefetch: it asks for parts of a page, and Cloudflare Pages answers those with a 404, because their names contain `$`.
- Nothing may stand before `<main>` in a page, not even a stylesheet. Next.js scrolls to the first element of a new page, and with a `<link>` there it stayed in the middle of the page.

## Markdown / TOML Loading
- `CVMarkdown` evaluates trusted CV text during prerendering, so the MDX compiler never reaches the browser. Register new Markdown fields in `cvTexts` in `components/sections/cv-markdown.tsx`. A page with other texts wraps them in `MarkdownDocuments`. The client resolves the interactive components in their original contexts. The build stops when a text is missing.
- The CV route imports KaTeX and Maple Mono CSS. If another page gains math or code, include the corresponding CSS there too. Markdown math is enabled via `remark-math` + `rehype-katex`; support inline `$...$` and block `$$...$$` in TOML/Markdown content.
- Keep KaTeX sizing in Markdown aligned to body text (`.markdown-text-root .katex { font-size: 1em; }`).
- `MarkdownText` block paragraphs default to `cv-text`. `compileMarkdown` takes the locale, because the phrases of a line depend on it.
- Do not wrap `MarkdownText` content in an outer `<a>` when the markdown may already contain links.
- For `.md` and `.toml` raw imports in Next.js dev with Turbopack, keep `raw-loader` rules mapped with `as: "*.js"`.
- On Next.js 16 in this repo, keep those rules under top-level `turbopack.rules`.
- Keep `pnpm build` on `next build --webpack` while the repo still relies on custom webpack raw-source rules for `.md` / `.toml`.
- The site icon is a keycap that reads ü. Edit `public/icon.svg` and run `pnpm optimize-images` for the PNG sizes. `lib/site-icon.ts` swaps it for `icon-asleep.svg` in a hidden tab and `icon-seraph.svg` while the name is spoken.
- Keep route-sensitive public assets at the `public/` root (`icon.png`, `rss.xml`, `sitemap.xml`); group general assets under subfolders such as `public/images/*`, `public/files/*`, and `public/data/*`.
