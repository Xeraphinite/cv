# Footer, Secondary Pages, And Integrations

## Footer
- Show `lastUpdated` as locale-aware relative time, not an absolute date.
- Compute `lastUpdated` from the newest mtime of the base CV and the active locale override via `getCVLastUpdated` in `lib/load-cv-data.ts`.
- Recalculate footer relative time client-side after hydration and keep it refreshing.
- Do not show a textual prefix before the relative time.
- Footer body text should stay at `text-sm` unless explicitly requested otherwise. The first two lines are in the sans like everything that can be pressed, and the copyright is in the serif.
- Footer should include `© yyyy <owner>. All rights reserved.` on a single line.
- Render the footer in exactly three lines:
- Line 1: what can be pressed, the preference control and About this website
- Line 2: facts, the last update time and, when there is a number, the visits
- Line 3: copyright. Facts close the page, as the last lines of a book do.
- Each item in the first two lines has a leading mingcute icon.
- Keep footer bottom spacing compact.
- Use recency-based text tone for `lastUpdated`.
- No link to `llms.txt`, RSS or a sitemap: people do not need them. Programs find `llms.txt` [without a link](#about-this-website-and-llmstxt).
- Footer last-updated text, the visits, `About this website`, and the preference control should expose concise top-positioned tooltips.
- The preference popover should group language, appearance, and sound choices with visible labels and clear selected states.
- Keep each preference group's icons and full option labels on one row in all three languages, including on narrow screens.
- Use the locale from `NextIntlClientProvider` for footer links and the selected language so the initial HTML and client agree.
- On `lg`, do not show TOC in the first-column bottom area.

## About This Website And llms.txt
- `llms.txt` is written at build time by `lib/llms-txt.ts` for `/llms.txt`, `/zh/llms.txt` and `/ja/llms.txt`, from the same `getCVData` as the pages. Do not add a second reader of the data.
- It holds everything that the site says about its owner, so that a language model needs nothing else. Add new sections and fields to it.
- A model finds it in four ways. A request that accepts `text/markdown` gets it at the address of the page (`middleware.ts`; `/about` gives `about.md`). Every page names it in the HTTP header `Link`, in `<link rel="alternate">`, and in its first text (`for-robots.tsx`), which people neither see nor hear.
- The About This Website page combines accessibility and privacy information at `/about` and its localized routes.
- Do not keep separate accessibility or privacy routes; keep both in the single About This Website document.
- Accessibility and privacy content share `data/statement.md`, with localized overrides in `data/statement.{locale}.md`.
- Expose the same combined source as Markdown at `/about.md` and its localized routes.
- The CV (`/cv`) and About This Website (`/about`) share `components/layout/secondary-page.tsx`. It has the columns of the home page: a sticky sidebar, then the text, then the margin. The sidebar holds the way back at the top, a figure, at most one action and the footer. It shows no title, no description and no languages: the title is for screen readers, and the language is changed in the preferences. Build any further page on it.
- The figure of the CV is the handwritten name. The figure of About is the keycap of the site icon (`lib/dot-model/keycap.ts`).
- The contents are short lines, one for each section (`page-contents.tsx`). Beside the text they stand at the right edge of the window, and the names appear on hover, focus or tap. In one column they stand upright at the end of the title that stays at the top, like a running head: what has been read is dark, and the line of the current section is tall. A tap lets the names down below the title. Before the first scroll the word for contents stands beside the lines. Do not put a list of links at the start of the page.
- Give a long section `items` in `contents`, such as the projects and the parts of a statement. Only a phone lists them.
- A link to a section ends with its title at the top (`scroll-margin-top` in `globals.css`), so that the title and the lines agree.
- Each `###` of a statement becomes a row: its title in the label column, its text beside it (`cv-rows`). The last `###` of a section holds the dates and goes to the margin.
- The statements speak in the owner's first person, in short plain sentences, and say only what is true of the site today. Change them together with anything that stores, sends or loads something: cookies (none), browser storage, analytics, fonts, maps, profile pictures.

## Language Of A First Visit
- `components/layout/language-hint.tsx` lays one slip of paper at the top of the page (at the bottom a hand covers it on a phone) when the browser asks for another language of the site (`lib/preferred-locale.ts`). The time zone decides only if the browser asks for none of them.
- It is written in the language it offers (`lib/language-hint.json`), leads to the same page, is shown once, and sends nothing. Nobody is redirected.

## Analytics And Artifacts
- Visitors are counted by Cloudflare Web Analytics, which is switched on for the Pages project in the Cloudflare dashboard. The code holds no script for it. It needs no cookie and no storage.
- The footer shows the visits since 2026-12-27 (`components/layout/visit-count.tsx`). `/api/visits` asks the GraphQL service of Cloudflare once an hour, without bots, and passes on only the number of visits and countries. Cloudflare keeps about half a year, so later the first month moves on.
- Its tooltip, which a tap opens too, says how many people are here now and which city the last visitor came from. A page that is seen reports to `/api/here` once a minute (`lib/here.ts`). `lib/guests.ts` keeps a hash of the address, the time and the city from Cloudflare in the database of the message wall for a day. It never keeps an address, and nothing at all of a visitor who sends Global Privacy Control or Do Not Track. The privacy statement says so, so change them together.
- It needs two variables in the Pages project: `CF_ACCOUNT_ID`, and `CF_ANALYTICS_TOKEN` as a secret (an API token with Account, Account Analytics, Read, and nothing else). Without them, or when Cloudflare gives an error, the footer shows no number. Do not show a made-up or an old number instead.
- The message wall keeps its pieces in a Cloudflare D1 database. The Pages project needs the D1 binding `BOARD`, and `BOARD_KEY` as a secret: the word of the owner for `/zh/desk`, at least 8 characters. `lib/board/store.ts` makes the tables itself. Without both, the wall does not show, and the header `x-board` of `/api/board` says what is missing. The names are typed by hand, so a single database is found under any name, and the key also as `board key`. `pnpm dev` runs a local database with the word `local-desk`.
- One address can send six pieces an hour, and 300 can wait. The address is stored only as a keyed hash, for about a day. The statement says so: change both together.
- Save Playwright screenshots and artifacts under `output/playwright/`.
- Keep Playwright artifacts gitignored: `output/playwright/`, `playwright-report/`, `test-results/`, and `tmp-playwright-*.png`.
