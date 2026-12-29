# Section And Component Rules

## Shared Section Layout
- Time-based sections show the date in muted sans text beside the name. In the code it comes after the name, for screen readers and the Reader.
- Use `yyyymm` when month exists; otherwise show `yyyy`.
- Date parsing should support CJK and Korean year/month markers.
- Write every month with `YearMonth` (`components/ui/year-month.tsx`): the year with a small raised month. A copy and the Reader get `2026.06`. It is no `<time>`, because the Reader takes the one nearest to the title for the date of the page and moves it to the top.
- Avoid calendar/date icons for row timestamps.
- In two-column time layouts, keep non-time content aligned to the second column.

## About, News, Publications, Projects
- Use `text-base` for About content and News row description content.
- Keep About-section micro-interactions inline, decorative, data-driven through `BioMark`, and safe for reduced-motion preferences.
- Use `cv-locale-sans cv-subtitle` for item headings in Education, Experience, Skills, Awards, Patents and Copyrights.
- News rows should show only `date` plus description text and sort newest first.
- For News items with custom link labels, put links directly in `summary` Markdown and leave `url` empty.
- Do not append trailing external-link icons for URL links inside News rows.
- Publications should use a concise year-first layout with compact metadata, without heavy card styling.
- Set paper type, ranking, impact factor and DOI in `.cv-paper-facts`, in the locale sans. They sit in the page margin from 87.5rem (1400px) and fall back to one comma-separated line under the paper. Do not use a monospace font or chips for them.
- Each language names the ranks that its readers know: CCF and the SCI zone in Chinese, CORE and the JCR quartile in English and Japanese. Write the zone as `SCI 1 区 Top`, without the name of the academy that makes it. The names of journals and conferences are in italics in every language. Below 640px `venue_short` stands in for them, as others cite them (`ICML 2026`, `Appl. Soft Comput.`).
- Side notes in About use `<SideNote n="1">…</SideNote>` straight after the phrase. They share that margin, and open under their line on narrower screens. Restate facts that are already in the CV. Typst drops them.
- Links to a listed paper open `LinkPreview`, set like the paper's first page with title, authors and abstract. It matches on the publication URL, so News links need no extra data. Store the published abstract verbatim in `abstract` in `data/cv.toml`. Keep `tldr` for the PDF. Without an abstract the card shows the paper's figure. Never write a substitute abstract.
- A listed paper shows a dot model beside its text when `model` names a scene. See [Dot models](#dot-models).
- Other links show a snapshot only when a real one is registered in `components/ui/link-preview.tsx`.
- Publication owner-name highlighting should match `profile.aliases` plus normalized full-name and initial-based variants.
- Render project names in sans and descriptions in serif.
- Render project status as a compact badge.
- Render project tech stacks with `SkillItemBadge`.

## Dot Models
- `lib/dot-model` draws small solids in ink dots with a software renderer. It needs no WebGL and no 3D library. `render.ts` turns a frame into dots, `figures.ts` holds the paper scenes, `toys.ts`, `games.ts`, `gitadora.ts`, `logos.ts`, `table.ts` and `flights.ts` hold the Trivia scenes, `marks.ts` turns traced logos into solids, and `mount.ts` handles input.
- Show a scene through `components/ui/dot-model.tsx`. Register a new scene in `lib/dot-model/index.ts` and in the table of `dot-model.tsx`, which loads the scenes only when one is near, and name it under `models` in every message file. A model is measured at rest. When it needs more room while it moves, set `widest` to that progress, as the ICML model does: it is closed at rest and comes apart on hover, at the owner's request.
- Check a new scene in both themes. In the dark, black is the page: the renderer gives black parts a light rim, lines beside the model are drawn in light ink, and a scene made of a logo sets `logo: true` so that its faces turn white.
- `mount.ts` measures each model and fits it to the same size in its stage, centered, with equal space above and below. A scene sets no size of its own. The same size means the same to the eye, not the same box: `sight()` in `render.ts` weighs the outline, the solid part and the bright part, so a thin model grows and a full, bright one shrinks. A model that comes apart is measured while it is whole. Use `sight()` wherever models stand side by side.
- A press is not a hover (`touch` in `scene.ts`). Every model sinks under the finger, stays down while it is held and springs back. A drag of more than 6px lets it go. The keycap (`keycap.ts`) also shuts its eyes while it is down, and types a small ü when it comes up. Space and Enter do the same. Without motion nothing moves.
- The first print of a model comes out of the paper dot by dot, like the change from one model to the next.
- Keep a model still at rest. Hover, focus or a tap plays its scene. Dragging or the arrow keys turn it, and it swings back when released. With reduced motion nothing plays, and the model stays where it was left.
- Let vertical swipes scroll the page. Take the ink from the text colour so that light and dark themes both work.
- Keep every scene in the same style: a few plain solids, one light, a one-dot outline and no small text. For game characters and logos, see [Trivia](#trivia).

## Project
- `project` tells what the owner is making now (`project-section.tsx`, `[making]` in `data/cv*.toml`), in a text with a model like Skills. The `projects` of the data are the finished ones of the CV page and the PDFs.
- Kick is a private repository. Say what the app does for a learner, and give no link and no details of the code until the owner publishes it.
- Its model (`lib/dot-model/kick.ts`) is a tetrahedron with one syllable, ka, in three scripts: 가 in front, 加 on its left and か on its right. Pointing at it shows the left side, then the right one, then Korean again. A hand or the arrow keys turn it from side to side (`sides` in `scene.ts`), and it goes back to Korean when the pointer leaves.
- Write a word that Zundamon says as `<Say lang="ko" word="학생" audio="/audio/student-ko.txt">haksaeng</Say>`. Pointing at it shows the word in its own script, in a tooltip, and turns the model to that script. A press plays the recording. Name the language in the text itself, for the Reader and `llms.txt`.

## Texts With Models
- On phones the text runs around the model, and the models change places so that the column has a rhythm: right, left, wide above the text, low in the text, large, or three in a row. `PLACES` and `ROWS` in `model-texts.tsx` deal them out, and `globals.css` holds the places. No two neighbours stand alike. A name tapped in a row takes the place in the middle, and two names at once take the outer places. The papers alternate right and left.
- On a computer each text has one row with its model, and the rows stand one below the other, so that there is one way to read. The text comes first in the first row, and the sides change in turn. A model is as large as those of the papers (7rem wide), and a text on the right begins on the line where the titles of the papers begin. The white between two texts is always the same, and as wide as in the other sections: a row is as high as its text (two lines at least), and the model stands out above and below it. The first model stands a little lower, clear of the title. Check the white between the rows and at both sides in pixels, not in boxes, because the models have a margin of their own.
- A row of machines is for phones only (`ROWS`). A name whose machine stands in it plays that one in its place, so that no machine is there twice (`placesIn`).
- Skills and Trivia share `components/sections/model-texts.tsx`. A text stands beside one general model, which belongs to no name in it: an arcade cabinet, a small television, a joystick (`general.ts`). Each name in it has a small sign, and pointing at it, focusing it or tapping it puts its own model on the stage. Leaving the name brings the general model back.
- Write a name in Trivia as `<Toy show="scene">name</Toy>`. Two scenes with a space between them stand side by side. The sign comes from `signs` in `scripts/build-icons.mjs` by the name of the first scene. `sign="粤"` puts a character before the name in place of that sign.
- The six languages of the owner are six things on a table (`table.ts`), because letters alone looked alike: a bowl of noodles, dim sum, gongfu tea, sushi, bibimbap and zongzi. Beside the dish somebody asks in that language whether you have eaten (`GREETINGS` in `model-texts.tsx`), in the hand of the message wall. A press lets Zundamon say it, with her sign before the words, in all six languages. No model of her voice speaks Teochew or Hokkien, so VOICEVOX says those two in kana, with the pitch of each syllable set to the tones of the language (`public/audio/README.txt`). The credits on the page about the site say so. Phones have no room for the words, so a tap shows them in the ordinary tooltip.
- Both Kirby games show Kirby, and are told apart by what happens (`flights.ts`): Kirby sits in a small racer for the one with races, and walks over a small land with a parasol for the one with a world. All of them use the figure in `kirby.ts` (`kirbyAt`). Do not draw another one.
- The texts have the size of the About text, 18px.
- Write a skill as `<Skill name="Docker" />`. It keeps its link and note. A tool that is not in the skill list needs a `url`, and a `note` for its card. The card opens below the name, because the model stands above it.
- The model of a skill is its logo as a solid, traced from `lib/skill-icons.generated.json`. Run `node scripts/build-marks.mjs` after adding a `Skill`, a `sign` or a new logo, and restart `pnpm dev` after a change in `scripts/build-icons.mjs`: the running server keeps the old script and writes the old signs again.
- Do not put title marks (《》, 『』) around a name with a sign. Leave a space before the sign when the character before it is Chinese or Japanese.

## Trivia
- `[trivia]` in `data/cv.toml` holds an introduction and four items, each with a scene name and its text. The wording comes from the owner's GitHub profile README. Translate it, and do not add tastes or titles that are not there.
- Fan drawings of game characters and logos are welcome if they are recognisable at once. Check the real machine or official art before drawing: pop'n music is the cabinet with Pop-kun, IIDX is the 2P side, DrumMania is the arena cabinet, DJMAX is the crowned emblem.
- Use the official local title of a film or game where one exists. Otherwise keep the original title.
- `<New />` after a name is the sticker of a new song in an arcade (`components/ui/new-mark.tsx`). It is grey, and takes the colours of the cabinet only while it is pointed at. Remove it from all three data files when the game is no longer new. `llms.txt` and screen readers get the word.
- Albums have no date on their cards. Films do.
- Mathis Claude is drawn after his official small portrait: long white hair with one loop standing off, a fringe that is open over one eye, a wide hood, black ribbons, and the book that he hides behind.

## Skills
- Use `components/sections/skill-item-badge.tsx` as the shared skills chip component.
- Keep the main paper visible. Use whitespace between categories. Give the interactive target a soft rounded highlight on hover and focus.
- Before adding or updating skills icon IDs, verify them through the Iconify API and keep only IDs that resolve.
- Use local SVG marks without background plates. Resolve explicit icon IDs first, then the technical name in `lib/skill-icons.generated.json`. Use a local link glyph for unknown links. Update the mappings in `scripts/build-icons.mjs` and run `pnpm icons:build`. Keep attribution in [`data/licenses.json`](footer-pages-integrations.md#licenses).
- Use the same locale sans typography and icon size across Skills, project tech lists, and Misc. Technical labels do not switch into a separate code font.
- Show the same annotation on hover and keyboard focus with `Tooltip`. The slip lies above the start of the name. Keep the link directly usable. A tap shows the description and the name on the same slip of paper (`cv-tip-card`), and a tap on the slip follows the link. In a sentence the slip opens below, so that the model above stays in view. A skill without a description shows its host. The note must not change the row height.
- Skills tooltip descriptions are plain strings (do not use `MarkdownText`).
- On the CV page the logo takes up ink from below on hover (`cv-ink-fill`). Motion on that page stays with fills: outlines become solid through `components/ui/fill-icon.tsx`.
- Start each category at the same left edge as Experience and Awards. From `sm` upward, center it vertically against its whole group, including wrapped rows. On phones put the category on its own line above a full-width list.
- Write each natural language in its own script in every locale: English, 日本語, 中文, 粵語, 한국어.
- Keep 44px targets with 17px text and 1em icons.
- Do not show trailing external-direction icons in Skills badges.
- The home page sets Skills like Trivia: `[toolbox]` has four texts, each under a model. See [Texts with models](#texts-with-models). The grouped list (`skill-list-section.tsx`) is on the CV page, with `Misc` as its last group.

## Education, Experience, Awards
- Keep section headings free of rules, dividers, and frames.
- In Education, keep inter-item and intra-item spacing compact.
- Education shows the grade, the supervisor and the thesis under each degree, as the PDF does, in `LabelledRows` like the projects.
- Education expected-suffix line splitting is controlled by `sectionConfig.education.splitExpectedLine` and uses locale text from `messages/*` key `labels.expected`.
- Experience items should show time in a muted leading column.
- Experience meta should show org/company only, not location.
- Awards should use concise two-column alignment similar to Education.
- Keep year-to-item horizontal spacing tight in Awards rows.
- Awards rows should follow the same per-item card/grid rhythm as Education.
- Awards date rendering should mirror Education date formatting.
- In Awards rows, keep the shared item heading and use `text-base` for the institution.

## Authors
- `authors` in `data/cv.toml` holds the full names, as they are printed on the paper, with `*` after a corresponding author. The other two languages have no list of their own, so the home page, the cards, the CV page, the PDF and `llms.txt` all say the same.
- Only a phone leaves names out, and only when there are more than four: the first two, the owner and the last one stay, with … between them (`publications-section.tsx`). Do not shorten given names to initials. Patents and software still have initials, because the full names of two people in them are not known.

## CV Page
- `/cv` (`app/(cv)/[locale]/[page]/page.tsx`, `full-cv.tsx`) is called CV in every language. `/full`, its address until December 2026, redirects to it. It lists every record as plain text: education, publications, experience, awards, patents, copyrights and skills. Nothing is folded there, and it says all that the PDF says. The PDF is in its left column (`pdf-link.tsx`), and not on the home page.
- Its left column has the same place, address and links as the home page (`contact-list.tsx`), with the PDF below them.
- The 🥺 end mark closes what the owner says (`pleading-mark.tsx`): on the home page it stands before the message wall. Beside the sidebar it stands at the right edge like a signature, 30px high, after 完, おわり or fin. The words are 1-bit pictures as tall as the face (`public/images/end-*.png`), 完 and おわり in ChillHuoKai and fin. in Spectral Italic (both OFL), so no font is loaded for them. It shows ink dots at rest and its colours on hover. In one column it is a ball that turns under the finger (`lib/dot-model/plea.ts`). Wide screens load no code for it. It leads nowhere: the owner found no use for a way back to the top. The component also writes the end in letters for Safari's Reader.
- Below the end mark stands one line that says how long ago the page was updated (`colophon.tsx`), and nothing else. It is right-aligned with the end mark beside the sidebar, and in the middle in one column. `agoOf()` in `lib/ago.ts` says it for this line and for the visits.
- Emoji in the texts print in one ink. Add new ones to `lib/emoji.ts` from Fluent Emoji High Contrast.

## Hero, Shell, TOC
- Keep the hero section single-column on small and medium screens; switch to a two-column page shell at `lg`.
- On non-`lg`, use the sticky mobile `CVHeader` behavior for controls.
- CV page shell is one column by default and two columns at `lg`, with hero in column 1 and all other sections in column 2.
- Keep second-column vertical padding at `py-2 sm:py-4 lg:py-6`.
- Right column order on the home page is `about` -> `news` -> `project` -> `publications` -> `skills` -> `trivia` -> `projects`, then the 🥺 end mark and the [message wall](#message-wall). Everything else is on the [CV page](#cv-page).
- `Xeraphinite` in the About text looks like the other names with a sign: sans, medium weight, with a flower before it whose petals light up in turn while it speaks. The flower is drawn after the one that Saya of Arcaea has for a right eye: five separate pointed petals and a jagged centre. It shows no reading at rest. `<SpokenName>` shows the phonetic reading in a tooltip on hover, focus or tap, and pressing it plays `public/audio/xeraphinite.txt`, an MP3 as a data URL. Do not request `.mp3`, `.wav` or `.ogg` files from the page, because download managers such as IDM take them over. The recording loads when the pointer first reaches the name.
- Zundamon says all names (`voice.tsx`): the signature and the English name in the sidebar, `<HandName>` in the About text, and `Xeraphinite` with its Japanese reading in every language. The Japanese name comes from the Cantonese one, so it sounds twice: first the katakana, then the Cantonese with its Jyutping. `public/audio/README.txt` holds the readings and the voices, and the page about the site credits them. Make new recordings on the owner's Mac (`~/zunda`) and never with an online service. All words of one language have to sound like the same speaker: compare a new one with those that are there, and leave its melody as it was spoken.
- Zundamon has no tooltip of her own. What she says stands in the tooltip that everything has, above the word, with her sign to the left of it on the same row (`ReadingTip` in `voice.tsx`). Beside the English name in the sidebar it stands on the right, because above it would cover the signature. It stays while she speaks. There are two exceptions: a reading that is drawn with the name (pinyin or furigana), where she stands beside the drawing, and the greetings of the languages on a computer. She is there only while the name speaks or is pointed at. Never put her above the reading.
- While she speaks, the language stands in brackets behind the reading: `[zh-CN]`, `[zh-yue]` (`SpokenLanguage`). It comes from the end of the name of the recording (`languageOf` in `lib/speech.ts`).
- In `audio`, a space puts recordings after each other, and `|` separates what the next press says. The Chinese name says Mandarin first and Cantonese on the second press. The Japanese one says both at once.
- The sign of Zundamon It is one ink with the details cut out, about as large as the other signs, and follows the proportions of the official figure, so that people recognize it: long pea pods with three beans, one pointed lock, thin strands at the sides. A coloured head and a simplified one with round ears were refused.
- Profile links in the About text look like the names in Skills: a small sign and the locale sans. `LINK_SIGNS` in `bio-section.tsx` maps each host to its icon.
- `section#about` should use the locale `navigation.about` label.
- On `lg`, keep the first-column sticky panel near full viewport height with minimal outer margin and no extra gap between hero content and footer.
- Hero card content stays vertically stacked: avatar, name, bio, contacts.
- The hero portrait is the illustration printed in seven inks (`lib/dot-print.ts`), the version with an even skin that the owner chose, with dots as large as those of the models. Paper is clear, so on white the figure stands on the page. In the dark it has light paper of its own. `pnpm optimize-images` prints the file, and `dot-portrait.tsx` prints it again where the zoom is not a whole number. Never scale it.
- On hover, focus or tap, the actual photo appears as an instant print: a clean, slightly cool white frame with a wide foot, fine grain, and no light reflection, because the paper is matt. The owner signed it by hand, and it is written stroke by stroke when the print appears (`photo-writing.tsx`). Never replace the writing with a font. To write it again, run `pnpm handwriting` and open the printed address on an iPad in the same network: the strokes go to `data/handwriting` and, as shapes, to `lib/handwriting.generated.json`. The page draws the print with the rules in `app/globals.css`, so what the owner sees while writing is what the site shows. The pen is adaptive by default (`auto`): white, and black on the paper and on large light places of the photo, with the change in the middle of a stroke. `lightPlaces()` in `scripts/handwriting.mjs` finds these places, so run `pnpm handwriting --build` after changing the photo. There are bright colours too, for new strokes and for what is written already, and a long press moves a block. The page also sets the rhythm: the speed of a block or a stroke, the wait before it, the order of the blocks, and the tempo of the whole (`speed`, `pause`, `block` and `tempo` in the recording, see `inkTimes()`). The writing is long on purpose, so the pen waits while the card is closed and goes on from there until the page is reloaded. After the last stroke a party popper goes off once (`lib/confetti.ts`): it throws the coloured drawings of the recording and paper in their colours from behind the print, so that the signature stays readable. With reduced motion the writing is complete at once and there is no party. Only the stroke under the pen has a mask: masks on all strokes made Safari draw less than one frame a second. One recording serves every language that has none of its own. Update `WORDS` in `photo-writing.tsx` with it, and keep the paper light in dark mode.
- The hero signature uses outlined 壱城ラウラfont artwork, with `郑恪悠` in English and Chinese and `鄭恪悠` in Japanese. Keep the original font binary out of the repository because its license prohibits redistribution.
- Always show both the hand-drawn name and its matching English line. Keep both independent of section and body typography.
- Trace each pen stroke in the glyph's own coordinates in `laura-signature-strokes.ts`. Reveal each outline through one cumulative alpha mask. Previously written ink must stay visible at crossings, and pending strokes must stay hidden. When adjusting paths, check each stroke boundary and compare the last frame with the static outline.
- Show the completed signature initially and animate on the first pointer hover after load or a change between light and dark themes. Use the same theme ink for static and animated strokes. The reading of a character is written only when the character is finished, letter by letter, so that name and reading are one movement. Preserve the static outline for reduced motion and print. Keep the first visible brush stroke aligned with the sidebar, Japanese readings centered per character and the smaller English name below in matching Laura outlines.
- Use `pt-4` for first-column top spacing and `pb-4` for compact footer bottom spacing.
- Hero contacts should be one item per line and wrap values instead of truncating.
- A contact has one card, in `components/sections/contact-card.tsx`. The sidebar and the links in About show the same one. `ContactsProvider` holds the contacts and refreshes the profiles once for both. A link in About finds its card by its address, so write the address exactly as in `social`.
- The albums and films in Trivia open a `MediaCard`: the cover on a blur of its own colours, like a song shared from a music app. The year of a film stands after its title in round brackets. The facts are in `lib/media-cards.ts` and the covers in `public/images/media`. Run `pnpm optimize-images` after adding a cover, because the blur is computed beforehand. Take covers and facts from the label, the distributor or the service, and link to that page. Names that have a model of their own get no card.
- All hover cards share the frame `cv-hover-card`: 18rem wide, `rounded-xl`, one shadow, the sans of the language. There are two kinds. Places, files and pages are a picture 162px high with a `CardCaption` (map, envelope, PDF, website). People are a `ProfileCard`: avatar, name and handle, the bio in its own language, numbers, and the way there (GitHub with its contribution grid, Bluesky, Google Scholar with the avatar of this site and its chart). A paper is wider (`cv-hover-card-wide`) and has serif text on the white of the page, so that the abstract stands apart from the grey caption below it. The envelope is written by the visitor: `From` names them and `To` names the owner. Write both words in title case, never in capitals. The arrow is always at the lower right, and the map has none because it leads nowhere.
- The instant photo keeps its own look with nearly square corners. Write the lab in full: `Laboratory of Media Dynamics`, and its official name `メディアダイナミクス研究室` in Japanese. Education and the news about it name the university only. Keep hover and keyboard feedback within the original layout bounds and respect reduced motion.
- The signs that no icon set has (the snowball bird for Sapporo, the mortarboard of Google Scholar, the pen) are drawn in `components/sections/contact-icons.ts`, each as a line and a solid version.
- Anchor contact cards above and start-aligned with their trigger so they remain inside the sidebar footprint instead of covering the adjacent content column. Preserve viewport collision padding so the card can flip when space is constrained.
- Service profile cards must render data returned by the real public profile or a dated, verified snapshot of that profile. Never generate placeholder activity, citation trends, follower counts, biographies, or other profile facts.
- Do not add extra left inset for contact rows.
- Use margin-based spacing between hero contact rows.
- Contact hover backgrounds should wrap only the actual content.
- Hero location uses a dedicated `HeroLocation` component.
- In `HeroLocation`, prefer generic identifier names for map constants and labels.
- Do not transform hero location display strings by prefix replacement; render source text directly.
- A place is written one way in every language, the city first and then a comma of that language: `Sapporo, Hokkaido`, `札幌，北海道`, `札幌、北海道`. `placeName()` in `lib/city-names.ts` does the same for the city of the last visitor.
- The bird by the address wags its tail while it is pointed at, and on a phone while its card is open. A sign is 16px, so a wag below about 20 degrees cannot be seen.
- For the hero location hover map, keep the card within the sidebar footprint and show the map as the sole preview. Mark the lab building with one centered pin whose tip sits on the building, labeled with `content.lab` from `messages/*`. Do not repeat the city or region. Keep the marker high-contrast, and keep wheel zoom enabled. The names of OpenStreetMap and CARTO stand small in the corner of the map: their terms ask for it, so do not hide them.
- Build TOC items from rendered `main section[id]` headings instead of hardcoding them.
- TOC trigger should show text and chevron only.
- Do not render a sticky/mobile TOC header on the home page. The long pages have their [contents](footer-pages-integrations.md) at the end of the title.
- Keep mobile locale/theme controls in `CVFooter`; do not maintain parallel `CVControls` or TOC-header control UIs.

## Name Card
- Below CV in the left column, `ShareCard` opens the owner's name card (`name-card-dialog.tsx`). It has the shape of a Japanese name card, 91 by 55 mm. It lies where the window has room and stands on a phone, and a button changes between the two. Everything else is in `lib/name-card/`.
- The front is quiet: the name, the university and the lab, the email, the address and GitHub, and one screen of ink dots with the portrait and the QR code (`front.ts`). The dots are larger near the pointer, like under a lamp. Two dots are always whole pixels apart, or the hair shows a weave.
- The back is black (`board.ts`, `back.ts`). The four words of the About text (`<BioMark>`) run in Chinese, Japanese and English, with all models of the site between them. Neighbouring lines run in opposite directions. The line under the pointer waits, and the model under it plays. Nothing runs with reduced motion or while the front is up.
- The words of the back are pixels from Cubic 11 (SIL Open Font License 1.1). Only the pixels are on the site. Run `scripts/card-words.py` after a change to one of the words, and `scripts/card-models.ts` after a change to a model or to `cast.ts`. `pnpm cv:test` stops you when you forget. Models are measured with `sight`, so that all look equally large.
- It turns when dragged, and a tap shows the other side (`use-turning-card.ts`). A finger that stays looks at the card and does not turn it. The code shows and hides the sides by the angle, because WebKit does not always hide the back of a face. At rest neither side has a transform, so the dots stay sharp.
- The tools save, copy or share the side and the shape that is up, as a PNG of 1788 by 1080 or the other way round (`picture.ts`). The page and the picture share one layout, `layout.ts`. Change positions and texts there, never in one of the two alone.
- Touch screens that can share files get Share in place of Save image. The picture is drawn before anybody asks, because Safari shares and copies only right after a tap.
- The name writes itself in 1.5 seconds, because a visitor may take a screenshot.
- The front stays white paper in the dark. The ink of the portrait is `avatar-ink.webp` from `pnpm optimize-images`. Never mirror the portrait, or the collar closes the wrong way.
- University and lab come from `affiliation` in `data/cv*.toml`. The QR codes are in `lib/site-qr.ts`. `pnpm cv:test` stops you when the address of the site changes without them.

## Message Wall
- The home page ends with a wall (`components/board`) where visitors stick a note that they type or a sticker that they draw. Typing comes first, because most people have a mouse and a keyboard. Nothing is public before the owner has seen it.
- `message-wall.tsx` asks `/api/board` only when the wall is near, and shows nothing when the board is not open. `/zh?board=try` shows it without a database: nothing is saved or sent.
- What you see is what you get: a note or a sticker stays exactly where it was written, at the same size and with the same lines, and only the tools beside it go (`OwnPiece` in `piece.tsx`, `CutSticker` in `sticker.tsx`). An empty note then comes after it, and the others move aside in a view transition (`rearrange()` in `wall.tsx`).
- Everything on the wall is one column wide: notes, stickers, and the paper that a visitor writes or draws on. A note is square and gets longer with its text, and few words are written larger. The tools stand in the next column, or below the paper on a phone.
- Below a note are some emoji, which go where the cursor is. They are those of the device. Emoticons made of letters wait until the hand has all their characters.
- The note that is written on has no frame when it has the focus. Its shadow gets a little deeper, and the caret says the rest.
- Notes, stickers and ink are a little rough, as uncoated paper and a felt-tip pen are: `scripts/note-grain.py` makes `note-grain.webp` for the paper and `note-ink.webp`, which takes specks out of the ink.
- A drawing keeps one colour as a number (the nine colours of the box) or as `#rrggbb` (the picker, `picker.tsx`). `lib/board/colors.ts` holds the box for the day and for the night. At night the paper of a sticker is dark. `inkOn()` changes a colour of the picker only as far as it needs to be seen on that paper.
- In the full screen canvas the finished sticker stands small beside the colours (`StickerPreview`), never on the sheet. The small sheet in the page has none.
- The drawing has a small sheet in the page and a full screen one (`studio.tsx`) with colours, a colour picker, three pens, an eraser, undo, redo and ready-made stickers, which always lie in the open below the sheet. The ready-made ones are pictures only, never texts. Draw new ones as strokes in `lib/board/stamps.ts`, so that they are written stroke by stroke like the rest, and name them under `board.stamps` in every message file.
- A drawing is strokes, not a picture: `lib/board/post.ts` holds the format and its limits, and reads whatever arrives strictly. `lib/board/draw.ts` draws it and cuts the white paper around it.
- Unfinished work is kept in the browser (`use-draft.ts`) until it is sent.
- `Press` is a button that can be felt. Android shakes through `knock()` in `lib/touch.ts`. An iPhone gives a knock only when a finger moves a real switch, so an unseen one lies on the button. The pen makes the sound of paper only when sounds are on.
- The sound of the pen is a recording of a fibre pen (CC0), cut by `scripts/pen-sound.py`. `lib/pen-sound.ts` lays short grains from any place of it over each other: a fast hand is louder, and a hand that rests is silent. Noise from a formula, a pencil, a loop and a changing pitch were refused for it. It is text in a module and not a sound file, because a download manager takes over requests for media.
- The sheet refuses every touch (`preventDefault` on `touchstart`, `touchmove` and `touchend`) and works with pointer events. Without this an iPad takes the strokes of an Apple Pencil for handwriting and puts the cursor into the nearest field.
- A note is a sticky note: square with round corners, without a frame, white or one of two light greys. A strip of matt tape (`cv-tape`) over the upper edge holds it, torn at a saw, a little askew and never coloured, so the shadow falls below. Text begins below the tape and never touches it. Stickers hold by themselves and have none. One corner is turned up, and its back has the dots of the models. The paper really ends at the fold: no shadow and no shape stay where the corner was. Few words are written large (`data-size`). Under a mouse the paper lifts from below. `cv-sticky` with a `StickyPaper` inside draws all of it, also for the empty note.
- A note is written by hand and signed in print: names and dates are in the serif, for stickers too. Names may hold any character, so the wall loads Noto Serif SC from Google Fonts. Messages to the visitor are in the sans.
- The hand of the wall has to feel written in a hurry: joined strokes, a climb to the right, characters of different sizes. Round, tidy hands were refused for it. It is 851手書き雑フォント, set in motion by `scripts/build-wall-font.py`, with English and Hangul from 학교안심 더하기펜 (`public/fonts/hand/LICENSES.txt`).
- Visitors write any character. The hand is therefore cut into slices in `public/fonts/hand`, and the browser loads only those that it shows. Check a new face for simplified, traditional and Cantonese characters, kana, accents and punctuation, and fill what it lacks with the face that looks closest.
- The owner decides at `/zh/desk` (`desk.tsx`). The page has the frame of the other pages, is in Chinese only, is not indexed, and no page links to it. The lamp (`lib/dot-model/lamp.ts`) is lit while something waits. The newest note lies large under it, and up to nine others wait small beside it: press one to see it first.
- What is let up glides down to the wall, and what is taken down glides back. A piece can only be thrown away from the desk, never straight from the wall. There is no question first. The server hears of it after 8 seconds, with the next decision or when the page closes, and until then it can be put back (`desk-room.tsx`).
- Class names here start with `cv-board`, `cv-wall`, `cv-slip`, `cv-sticky` or `cv-sticker`. `cv-note`, `cv-press` and `cv-sheet` belong to other parts of the site.

## Safari's Reader
- Every page has one `ReadingText` (`components/layout/reading-text.tsx`): an `article` marked as a schema.org Article, with the class `instapaper_body`. Safari offers the Reader for the first and takes the second as its text. The left column is outside it.
- Put a section into `ReadingSection` and its entries into `ItemsStack`. The Reader drops a `div` or `section` that is short, or mostly links or lists. Write an entry as `article`, `header`, `hgroup` and `p`, which it keeps, or add `KEPT_IN_READER` from `lib/reader.ts` to a `div`.
- It removes every `<button>` with its text. A word in a sentence that can be pressed is a `span` with `role="button"`, `tabIndex={0}` and the keys Enter and Space.
- It shows the text without our styles. Commas and colons that the layout replaces go into `Silent`, which also helps a copied text. A class that starts with `LEFT_OUT_OF_READER` from `lib/reader.ts` (`comment`) is left out: the sidenotes, the dot models, whose canvas would leave a hole, and dates that stand beside a name. Such a date closes the line below the name in `Silent` instead, because the Reader shows everything one below the other in the order of the code.
