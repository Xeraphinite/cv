# CV Data And Rendering

## Data Sources
- Primary CV data source is `data/cv.toml`.
- Default content locale (`en`) resolves to `data/cv.toml`, not `data/cv.en.toml`.
- Localized overrides live in `data/cv.{locale}.toml` and should contain locale-specific overrides only.
- When `data/cv.toml` changes, keep localized files aligned to the same record structure and item parity.
- For `data/cv.ja.toml` and `data/cv.zh.toml`, keep parity with English by translation, not by copying raw English text.
- The English file is the source of the facts. Write Chinese and Japanese as a person would say it, above all the news and the projects: short sentences, verbs before nouns, no word-for-word order. Keep sentences that the owner wrote in Chinese as they are, such as the one about 许愿式编码.
- `lib/load-cv-data.ts` maps TOML into `CVData`.
- TOML text fields preserve Markdown and render through `components/ui/markdown-text.tsx`.
- Match translated publications by `id` to the base table key, for example `publication-1` for `[publications.publication-1]`. Keep shared titles, years, URLs, DOIs and impact factors in the base table. Other translated arrays still follow base order.

## Typst Exports

- The website and the three downloadable CVs share `getCVData`. Edit the TOML sources above. The development server watches the data and message directories. `pnpm build` and `pnpm cv:pdf` also regenerate every PDF. A parse or compilation error stops publication of the whole set.
- The download links resolve to `public/files/cv.pdf`, `public/files/cv.zh.pdf` and `public/files/cv.ja.pdf`. The query string uses the newest source mtime for that language. Keep the generated files and `output/typst/` out of Git.
- `scripts/cv-typst.ts` maps the localized records to Xyndrome's named tables. The print view includes academic contacts, education, publications, experience, projects, patents, copyrights, skills and awards. Biography, news, trivia, images and interactive content stay on the site.
- `scripts/build-cv.ts` pins the Xyndrome revision, prepares the template, fonts and layout config, and compiles the generated `output/typst/cv-{locale}.typ` entrypoints. Change the revision when adopting upstream layout changes. The standalone repository's application variants are independent and are never overwritten.
- After changing content, check the generated PDFs for page breaks and contact overflow. Page count is content dependent.

## Minimal Runtime Shape
- `CVData` core sections: `hero`, `education`, `publications`, `experience`, `skills`, `awards`.
- Optional sections: `news`, `projects`, `patents`, `copyrights`, `talks`, `toolbox`, `trivia`, `sectionConfig`.
- Current top-level TOML tables in `data/cv.toml`: `profile`, `education`, `experience`, `publications`, `news`, `projects`, `skills`, `awards`, `patents`, `copyrights`, `toolbox`, `trivia`, `sectionConfig`.

## Hero / Profile Data
- Do not render a standalone hero role/title; keep identity and research context in the About copy.
- Hero portrait sources live in `profile.avatar` (the default illustrated portrait) and optional `profile.portrait` (the instant photo shown in a hover/focus preview card). `uv run scripts/instant-photo.py` makes the instant photo from `portrait-original.jpg` with colour grading only: one recipe for every pixel, clean and slightly cool whites, quiet colours without yellow, and darker greens. Never mask the person, light them apart from the garden or blur the background: the owner found it fake. Never change the face or the body.
- Use `profile.summary` / `hero.bio` for the right-column About content. It follows the About part of the owner's GitHub profile README (`github.com/Xeraphinite`). The rest of that README is in Trivia.
- After replacing a portrait or the square social image, run `pnpm optimize-images` and commit the generated WebP and icon files. Cloudflare Pages serves them at their stored size. The CV loader maps the original portrait paths to the prepared files.
- About copy may use the registered `<BioMark icon="mingcute:…" effect="…">phrase</BioMark>` MDX component for small inline identity icons. Supported effects are `research`, `drift`, `craft`, `beat`, and `graduate`. `<SideNote n="1">note</SideNote>` adds a numbered margin note.
- Use simplified `profile.furigana_name` as the animated original-script name in English and Chinese. Set the localized Japanese hero override `furiganaName = "鄭|恪|悠"` so it renders the Japanese/traditional `鄭` form.
- In Japanese, split `profile.furigana` on `|` and center each reading over its corresponding signature character.
- Show the smaller English name beneath the original-script signature in every active locale.

## Structured Content Rules
- Education entries support an optional `supervisor` field, rendered with the localized supervisor label.
- Publication entries support `model`, `image` / `image_alt` and comma-separated `metadata`. `model` names a scene in `lib/dot-model` and is drawn beside the paper at every width. Without it, `image` is a rounded thumbnail from the `sm` breakpoint and a document icon below. Keep `image` in either case, because the link preview uses it when a paper has no abstract. Keep locale-specific `imageAlt` text in localized overrides.
- `[toolbox]` (Skills on the home page) and `[trivia]` hold `[[….items]]` with `model` and `text`, and `[trivia]` has an `intro`. Translated items follow the base order and leave `model` out. Neither goes into the PDF. See [Texts with models](sections-and-components.md#texts-with-models).
- Publication metadata keeps quartile and impact factor values structured while preserving other labels such as conference rank, presentation type, and acceptance rate.
- `cv.zh.toml` replaces the ranks of `cv.toml` with those known in China. Impact factors come from the newest JCR, so check them every summer. The Chinese zones ended with the edition of 2025.
- Skills `items` support string form or object form with `text`/`name`, optional `icon`, `url`, `code`, and `description`.
- Main Skills category order is `Languages` -> `Programming Languages` -> `DevOps` -> `AI Engineering` -> `Web Dev & Design` -> `Backend Development`; `Misc` comes last. This list is on the CV page and in the PDF.
- News data lives under `[news.*]` with `title`, `outlet`, `date`, `summary`, and `url`, mapped to `CVData.news`.
- Patents data lives under `[patents.*]` with `number`, `title`, `filed`, `status`, `country`, and `inventors`, mapped to `CVData.patents`.
- Copyrights data lives under `[copyrights.*]` with `title`, `year`, `status`, `country`, and `holders`, mapped to `CVData.copyrights`.
- In Patents/Copyrights rows, render timestamps with the same unified style as other CV date columns (including superscript month when month exists).
- In Patents/Copyrights rows, sort items newest first by date/year (same ordering behavior as Publications).
- In Patents/Copyrights contributor lists, auto-bold profile owner names using the same alias/variant matching logic as Publications.
- In Patents/Copyrights rows, text order should be: title (line 1) -> contributors/holders (line 2) -> metadata (line 3).
- Patent metadata line should show country-prefixed patent number format (e.g., `US 18/662,981`).
- For project entries carrying experience-style fields (`start/end/role/org/location/summary/details`), render them in Experience and exclude them from Selected Projects.
- Projects data lives under `[projects.*]` / `[[projects]]`; do not fall back to mock data.
- Project fields support `year`, `name`, `status`, `description`, optional `preview_images`, optional `urls`, and optional `tech`.
- `components/sections/talks-section.tsx` exists, but Talks is currently not mounted in the main CV page composition.
