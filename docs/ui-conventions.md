# UI Conventions

## Iconography
- Use `mingcute` icons for CV/UI iconography.
- Use `@/components/ui/icon` with complete Iconify IDs such as `mingcute:book-6-line`. The local subset is rendered in the initial HTML. Keep `lib/icons.generated.json` in Git. Both dev and build refresh it, or run `pnpm icons:build` independently.
- Do not introduce new `lucide-react` icons in CV/layout features unless explicitly requested.
- Use `mingcute:arrow-right-up-fill` for external links.
- Use `mingcute:medal-line` for awards in compact/stat contexts.
- Write a section heading with `SectionTitle` (`components/ui/section-title.tsx`). Its icon is Phosphor Duotone, drawn inline so that one part can move once on hover or tap. Move the part that moves on the real object: a page turns, a wrench turns around its bolt, lines are printed. Keep it under 900ms, without bounce, and still under reduced motion.
- Use `mingcute:at-fill` in Experience item meta. Align its center with the company name's first line, including when the name wraps.
- Use `mingcute:mortarboard-fill` for school-cap iconography in hero location UI.

## Typography
- Use `Spectral` as the default serif family and `IBM Plex Sans` as the default sans family for English (`en`) content.
- Keep localized sans typography within the IBM Plex family: use self-hosted `Frex Sans GB` for Simplified Chinese glyphs and `IBM Plex Sans JP` for Japanese glyphs, with Latin glyphs resolving to `IBM Plex Sans` first.
- Each language has its own serif setting. Chinese body text uses `KingHwa OldSong`. Japanese body text uses `Zen Old Mincho`. Section titles and entry names are sans in every language. Latin letters and digits in both come from `Spectral`. `zh-hant` keeps its `Noto Serif` variant.
- Hangul is Maru Buri among the serifs and IBM Plex Sans KR among the sans faces, in every language. `baseVariables` in `app/fonts.ts` adds both to `--font-spectral` and `--font-ibm-plex-sans`, so start each stack with one of these two. At the same size both are larger than the Chinese and Japanese faces and stand lower on the line. So `size-adjust` in `app/fonts.ts` makes a syllable as high as a Chinese character, and `koreanLift` in `scripts/build-zh-font.mjs` moves it up. Measure both again for a new face. The files under `app/fonts/Korean*` hold only the syllables of the site. Run `pnpm fonts:build` after adding Korean text.
- Run `pnpm fonts:build` after adding Chinese text. Keep the four full Frex Sans GB sources under `scripts/fonts/` and commit the subsets and coverage lists under `app/fonts/`. The build uses FontTools via uvx or an installed `PYFTSUBSET` executable. Keep the Frex OFL notice with the web fonts. The reserved primary name is "Plex". Preserve KingHwa OldSong glyph outlines exactly. `pnpm cv:test` checks all families.
- The margin is written by hand: Yozai Medium (悠哉字体, OFL) at 13px in every language, for notes at any width and for facts and dates while they stand in the margin. Hangul stays in the sans. `app/fonts/MarginHand.woff2` holds only the characters of the margin, so do not use the face elsewhere. `pnpm fonts:build` collects them, and `scripts/cut-margin-hand.py` gives the part narrow brackets, a shorter hyphen and no name, because the names of Yozai are reserved. The message wall has a quicker hand of its own.
- A label with its text (`cv-rows`) uses the 9rem label column of Skills.
- `KingHwa OldSong` has one weight. Bold Chinese text switches to `Frex Sans GB`. Do not let the browser synthesize bold.
- Zen Old Mincho and IBM Plex Sans JP hold only the characters of the Japanese pages. Run `pnpm fonts:build` after adding Japanese text; `pnpm cv:test` stops you when one is missing. `KingHwa OldSong` also holds the kana of the Chinese texts, for Japanese names.
- In localized UI copy, prefer `.cv-locale-sans` / `.cv-locale-serif` over raw Tailwind `font-sans` / `font-serif` so `en` stays IBM Plex while CJK locales use the matching Plex sans or locale-specific serif stack consistently.
- Personal names written in Chinese characters should render in a locale-appropriate serif stack; on the English hero, the secondary Chinese name under the English name should use Chinese serif styling instead of English sans.
- Do not use one language's serif as a fallback for another. Characters differ between Chinese and Japanese.
- Use `Maple Mono` for code-like text.
- Keep section titles at `text-2xl` in every language. A title stays at the top while its section is read, on phones and on computers, and the next one pushes it away. Its ground is the paper of the page, `--cv-ground`.
- Set running text with `cv-text`: 18px on phones and 16px from `sm` upward (`--cv-text` in `app/globals.css`). Keep `text-sm` as the minimum size.
- In rendered Markdown, keep clear paragraph-to-paragraph spacing.
- Keep prose and inline Markdown links in normal text flow. For trailing icons, wrap the SVG in an ordinary inline `span.cv-inline-icon`. Inline padding reserves its width, and absolute positioning keeps it out of line breaking. Inside the span, a word joiner with `white-space: nowrap` holds the icon to the last word. Either of them alone lets the icon go to the next line by itself in Chromium.
- Protect meaningful short Chinese units within BioMark. Use `<wbr />` for optional breaks between units. Preserve punctuation and allow long links and paragraphs to wrap naturally. Check the Chinese column from 260 to 940px using `pnpm cv:layout` with the dev server running (set `CV_URL` for a custom origin).
- Centre an inline icon on the text beside it in every language, on the capitals in English and on the characters in Chinese and Japanese. Each body face sits differently in its line, so measure all three and shift the icon per language with `translate`, which browsers do not round to whole pixels. Keep the text itself aligned to the start: justified lines open wide gaps around names that cannot break.
- Keep About paragraphs aligned to the right edge of the other sections in every locale. Use the full content column without a second line-length cap.
- Present typeface changes as separate samples in English, Chinese and Japanese. Wait for the owner's approval before adding fonts or switching site typography. Preserve the original handwritten names independently.
- Keep Chinese and Japanese publication citations upright on the website and in Typst. Preserve English publication emphasis.
- Lines end where a phrase ends, as on Apple's sites. `lib/phrases.ts` finds the phrases while the page is prerendered (BudouX, and for Chinese a dictionary that has to agree), and `lib/rehype-phrases.ts` puts a `<wbr>` between them. Write texts as usual, without marks. If a line breaks at a bad place, add the word to `data/line-breaks.toml`: a word on the list stays whole, and a `|` in it is a place for a break.
- Chrome and Safari disagree about boxes in a line. A short name is held to its comma by `cv-held-box`, and a place to break inside a held name is a `<wbr>` in a `whitespace-normal` span. After a change to the phrases, compare the lines of both engines at 390px in the three languages: no line may start with a comma or a sticker.
- Use `text-wrap: pretty` for rendered Markdown.
- Keep readable contrast for muted UI text; avoid overly faint muted text on badges or dense metadata.
- A tooltip is a slip of paper in the sans of the language (`cv-tip cv-locale-sans`, 13px, the colour of the page), because it says what a control does. The hand is only for the margin. The same goes for other words that tell a reader what to do: the arrow in the sheet and the language hint. It comes with a small turn and leaves faster than it came. Every tooltip uses `components/ui/tooltip.tsx`, also the readings that Zundamon says.
- What can be pressed is set in the sans of the language, and what is only read is set in the serif. This includes the whole left column: the place, the contacts, the CV, the PDF and the way back.
- `body` sets `text-wrap: pretty`, so every paragraph avoids a lonely last word. Short centred titles use `balance`. Do not justify English text: without reliable hyphenation it opens wide gaps between words.
- What opens on hover opens with a tap on a touch screen. A tap on a trigger with a hover card opens the card and never follows the link. A tap on the card follows it, so give `HoverCardContent` the `link`. A keyboard or screen reader press still follows the link directly. Every link that leaves the page behaves so. One without a preview gets a `TapCard` (`components/ui/tap-card.tsx`), which a mouse never opens, such as `NotedLink` for a page of this site that has a tooltip. The contents, the languages and the way back to the home page lead on at once. Decide by `pointerType`, not by `(hover: none)`, because some phones claim to hover.
- Cards and tooltips take turns (`components/ui/use-turns.ts`). The first one waits a little. While it is open, and for 400ms after it, the next name opens its own after 70ms, and the last one goes in the same frame. Both `HoverCard` and `Tooltip` do this by themselves, so set no delays of your own. An exit that is cut short must still end its animation (`animation-duration: 1ms`, never `none`), or Radix leaves the card in the page.
- A card opens on the way past, so it may not do heavy work: no WebGL, no stylesheet that arrives with it. The map shows a picture of itself, and the live map starts after 600ms. Take the pictures again with `CV_URL=http://localhost:3188/en node scripts/build-previews.mjs` when the card or the pin changes. Every stylesheet that arrives late lays out the whole page again, so the few rules of MapLibre are in `app/globals.css`.
- After a tap the card stands above the name, so that it leaves the next names free. A tap near the edge of a card, where another name shows, is for that name, and a card takes no taps for 350ms after it opens (`nameBeside` in `components/ui/hover-card.tsx`). Without this, the card of one name lies on the next name and leads away from the page.
- A text that is longer than a card opens in a sheet from below on a touch screen (`components/ui/paper-sheet.tsx`, for the abstracts). The sheet scrolls by itself, fades at the end and says so while there is more to read. Do not put a scrolling text into a hover card on a phone.
- Hover card and tooltip panels should use theme-aware popover surfaces.
- Tooltip copy should add context beyond visible labels; avoid repeating button/link text.
- Keep tooltip copy concise (typically one short phrase) and action-oriented.
- Prefer sentence case for tooltip copy and omit trailing periods for short fragments.

## Links, Chips, and Cards
- A link in a text looks like every other word that answers: a small sign, then the name in the sans of the language (`cv-word`), with a soft ground on hover. There is no underline and no arrow. `MarkdownText` does this for every Markdown link. The sign comes from the host, in `components/ui/link-sign.tsx`. Give a new host its own sign there.
- Link the name and not the sentence. A whole sentence as a link shows nobody that it is one.
- Every link in a text has a card: the paper, the contact, or a picture of the site with its name. Add the address to `lib/site-previews.json` and run `node scripts/build-previews.mjs`, which photographs the page. Look at the picture before you commit it.
- `HeldSign` keeps a sign with the first word of its name. A name up to 26 letters wide stays whole, and a longer one may break.
- Keep non-inline section links unchanged.
- Use no decorative borders, dividing rules or dot separators anywhere on the website, including the footer and hover cards. Separate metadata with spacing in `.cv-inline-meta`. Preserve visible keyboard focus.
- The light theme is black ink on white paper, without a warm tint. Dark mode keeps its charcoal paper.
- Add `cv-press` to buttons and chips for the shared press feedback. Switch themes through `fadeTheme` so the page fades instead of snapping. Do not add scroll entrances.
- Keep the paper metaphor subtle. Use the existing paper surface, soft rounded highlights, and rounded annotations. Avoid cut paper tabs or separately framed badges.
- When a roomier badge layout is explicitly requested, increase chip-group gap and slightly widen chip padding.
- Use `cv-*` semantic helper classes from `app/globals.css`; do not reintroduce legacy helper class prefixes.
- Keep `.cv-card` top and bottom padding removed by default (`pt-0 pb-0`).
- Keep `.cv-card` content unrounded unless explicitly requested otherwise.
- In section components, avoid Tailwind `!` modifiers; prefer semantic helper classes in `app/globals.css`.
- A label beside an icon takes `cv-label` (or `cv-contact-link`). Its line height leaves whole pixels above and below the text, because a browser rounds half a pixel down and lifts the text. Inside a `Button`, which makes every icon 16px, add `[&_svg]:size-full`.
- From page to page the old text goes in 110ms and the next one rises by half a line in 280ms (`components/layout/turning-page.tsx`, `page-in` and `page-out` in `globals.css`). The paper and the footer of the left column do not move. A change of language is a change of page. The back button of the browser changes at once.
- Things that arrive late come gently: models dot by dot, the number of visits with a fade, in a place that was kept for them.
- Consolidate language, appearance, and volume in one compact, theme-aware popover with visible labels, grouped pressed states, and the card-standard `rounded-xl` radius.

## Flags
- A language that is offered or listed has its flag before it: in the preferences, in Skills and in the note in About. English has the flag of the United States everywhere.
- Every flag has the class `cv-flag`. It is grey like the ink around it, and has its colours under the pointer and on the language in use.

## Interaction Sound
- Use quiet, synthesized interaction cues with no audio-file downloads.
- Stay silent until the visitor's first press; never autoplay sound on page load. `playSoftly` in `lib/sound.ts` checks this for every cue that nobody pressed for.
- The cues are those of `cuelume` and are chosen in one place, `components/sound-provider.tsx`. A press knocks, a page of the site turns like paper, a place on the same page ticks, a download drops, a switch clicks, and a model is picked up and let go. `data-sound` on an element asks for another cue.
- All sounds are equally loud, measured and not guessed: about -46 dB, K-weighted, over the loudest tenth of a second. `lib/sound.ts` holds the level of each cue, `lib/pen-sound.ts` that of the pen, and the recordings of the names were set to their level themselves: a voice is at -31 dB. Play a cue only with `playCue` or `playSoftly`, and measure a new one before it is added.
- Hovering is quieter than pressing. Names that change something on the page (skills, games, the contents) carry `data-hover-sound="tick"`, and a card that opens is a sheet of paper. Tooltips and plain links make no sound under the pointer. The party at the end of the signed photo twinkles (`sparkle`).
- One slider in the preferences sets how loud everything is: cues, voices and the pen (`volume-slider.tsx`). `lib/volume.ts` keeps the value in the browser. 70% is the level at which the sounds were measured, and nothing is played at 0. Every new source of sound multiplies its level by `gainNow()` and follows `watchVolume()`. It has ten notches with a mark for each, which the owner asked for: a notch holds the bar like a magnet until the finger is half way to the next one, and each change ticks. The bar glides after a jump and gives way a little when it is pulled over its end. The loudspeaker before the label makes the site silent and brings the sound back.
- Every sound is short, so none may stop the music or the film of the visitor: the audio session of Safari is `ambient` for the whole site (`mixWithOthers` in `lib/sound.ts`). Never set another type, also not for a voice.
- Voices play through `speak()` in `lib/speech.ts`, never through an `<audio>` element. One voice speaks at a time.

## Spacing and Layout Rhythm
- Keep section spacing compact by default and use margin-based vertical rhythm.
- Use bottom spacing (`mb-*`) for section content rhythm; avoid `mt-*` for equivalent spacing.
- Apply per-section spacing through the shared `.cv-sections-stack` helper in `app/globals.css`, backed by `--cv-section-gap*` tokens.
- The white that is seen counts, and not the boxes: about 57px between two sections on a computer and 38px on a phone, and less than that between the parts of a section.
- In-section item lists should use the shared `.cv-items-stack` helper (`--cv-item-gap*` tokens) for unified mobile-first spacing.
- Within a section component, keep one spacing strategy consistently instead of mixing equivalent patterns.
- On mobile (`< sm`), favor readable spacing and full-width content usage over dense packing.
- If overall mobile spacing needs to change, adjust shared page-shell/body gutters before per-section overrides.
- If overall CV top/bottom spacing needs to change, adjust the top-level shell in `components/sections/cv.tsx`.
- If mobile spacing changes involve the sticky header or footer, adjust `components/layout/cv-header.tsx` and `components/layout/cv-footer.tsx` directly.
- For timeline-style rows, stack on mobile and switch to two-column alignment from `md` upward.

## Page Surface
- The whole site lies on one sheet of paper: a tile for the day and one for the night (`public/images/paper-*.webp`), on the root in `app/globals.css`. It moves with the text, because a ground that stands still while the page scrolls feels like glass. The left column of wide windows does not scroll, so it has its own sheet that stays with it (`cv-rail`), and the two blend in the gap. `uv run scripts/paper.py` makes both tiles.
- The paper has to be felt, but it is new: a fine tooth and a few fibres, white without yellow. No folds, hollows, stains or dark edges. Large bumps look like leather or a wall.
- What covers text while it scrolls (a title at the top, the veil of the name card, the full screen canvas) uses the same paper, `var(--cv-ground)`. `--cv-page` is its middle colour, so change both together. Sticky notes are smooth, so that they stand out from the page.
- Keep all page-content surfaces, cards, media frames, and footers transparent so the paper texture remains continuous across the site; reserve filled surfaces for temporary interactive overlays.
- Render content imagery through the shared `PaperTextureImage` filter while preserving a real image fallback and alt text. The portrait preview has its own photographic print treatment, small icons stay unfiltered, and dot models are already ink on paper.
- The paper has a plain colour below it. It is left out in print and for readers who ask for more contrast.
