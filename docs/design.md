# Design System

This project uses the warm restraint of [Kami](https://kami.tw93.fun/) as the
reference for color and spacing. The values below are adapted to the CV's
existing typography, transparent paper surface, responsive layout, and
accessibility requirements; they are not a wholesale copy of Kami's component
or type system.

## Direction

- Treat the page as warm paper, never pure white.
- Use near-black ink for content and one ink-blue accent for actions, links,
  icons, focus rings, and small moments of emphasis.
- Keep every neutral warm. Do not introduce cool blue-gray UI colors.
- Let spacing, typography, and alignment create hierarchy. Borders and shadows
  should remain quiet.
- Keep the paper texture continuous. CV sections and content cards stay
  transparent; only temporary overlays may use a filled surface.
- Preserve the existing `PaperBackground` shader/filter and its texture,
  performance cap, pointer behavior, theme switching, and print fallback. Color
  changes may retune `colorBack` and `colorFront`, but must not flatten the page
  to a plain background.
- Keep the accent below roughly 5% of the visible page so it stays meaningful.

## Color

### Light theme

| Role | Value | Semantic token | Use |
| --- | --- | --- | --- |
| Parchment | `#F5F4ED` | `--background`, `--card` | Page and transparent-surface fallback |
| Ivory | `#FAF9F5` | `--popover` | Menus, tooltips, and temporary elevated surfaces |
| Warm sand | `#E8E6DC` | `--secondary`, `--muted`, `--border` | Quiet controls, dividers, and hover states |
| Near black | `#141413` | `--foreground` | Primary text |
| Dark warm | `#3D3D3A` | `--secondary-foreground` | Strong secondary text |
| Stone | `#6B6A64` | `--muted-foreground` | Metadata and captions |
| Ink blue | `#1B365D` | `--primary`, `--ring` | Links, actions, icons, and focus |
| Warm red | `#B53333` | `--destructive` | Errors and destructive states only |

### Dark theme

| Role | Value | Semantic token | Use |
| --- | --- | --- | --- |
| Deep dark | `#141413` | `--background` | Page base; never pure black |
| Dark surface | `#30302E` | `--card`, `--popover`, `--muted` | Temporary raised surfaces |
| Warm sand | `#E8E6DC` | `--foreground` | Primary text |
| Dark warm | `#3D3D3A` | `--border`, `--input` | Dividers and controls |
| Ink light | `#2D5A8A` | `--primary`, `--ring` | Compact accent areas and filled actions |

Use semantic Tailwind colors such as `bg-background`, `text-foreground`,
`text-muted-foreground`, and `text-primary`. Do not add raw color utilities in
section components when a semantic token expresses the role.

Ink light is intentionally subdued on the dark canvas. Do not use it for long
or small text. Use the warm foreground for readable text and retain an
underline, icon, or other non-color cue for interactive elements.

## Spacing

Spacing follows a 4 px base unit. Prefer the named CSS variables for reusable
layout rules and Tailwind's matching scale for one-off component internals.

| Token | Value | Typical use |
| --- | --- | --- |
| `--cv-space-1` | `4px` | Icon offsets and tight inline separation |
| `--cv-space-2` | `8px` | Compact controls and chip internals |
| `--cv-space-3` | `12px` | Dense item separation |
| `--cv-space-4` | `16px` | Standard component rhythm |
| `--cv-space-5` | `20px` | Page gutter and comfortable internals |
| `--cv-space-6` | `24px` | Groups within a section |
| `--cv-space-8` | `32px` | Mobile section separation |
| `--cv-space-10` | `40px` | Small-screen section separation |
| `--cv-space-12` | `48px` | Large component separation |
| `--cv-space-14` | `56px` | Desktop section separation |

The semantic stacks are the source of truth:

- `.cv-sections-stack` uses `32px` on mobile, `40px` from `sm`, and `56px`
  from `lg`.
- `.cv-items-stack` uses `12px` on mobile and `16px` from `sm`.
- Section titles retain a `16px` bottom gap.
- Body gutters remain `20px`, `24px`, `28px`, and `32px` across the existing
  responsive breakpoints.

Prefer bottom margins for vertical rhythm. Do not mix a parent `gap` with
equivalent child margins, and do not add per-section spacing when a shared stack
already owns it.

## Surface and depth

- Use the shared `PaperBackground` across the whole page.
- Keep the background shader/filter active with its current roughness, fiber,
  fold, fade, scale, and resolution settings unless the user explicitly asks to
  redesign the texture itself.
- Keep `.cv-card` transparent, flat, and unrounded unless a feature explicitly
  needs containment.
- Prefer a one-pixel warm ring or border for interactive feedback.
- If elevation is necessary, use a whisper shadow such as
  `0 4px 24px rgb(0 0 0 / 5%)`; avoid hard drop shadows.
- Filled overlays use ivory in light mode and dark surface in dark mode.

## Accessibility

- Normal text must meet WCAG AA contrast (`4.5:1`); large text and essential UI
  graphics must meet at least `3:1`.
- Do not communicate state through color alone.
- Keep visible focus rings in the semantic ink-blue ring color.
- Muted copy may use stone, but do not reduce it further with opacity for dense
  metadata or small text.
- Verify both themes and responsive layouts after changing shared color or
  spacing tokens.

## Implementation checklist

1. Start with semantic variables in `app/globals.css`.
2. Use `.cv-sections-stack` and `.cv-items-stack` before adding local spacing.
3. Preserve transparent content surfaces over `PaperBackground`.
4. Check light and dark themes at mobile and desktop widths.
5. Run the project lint, production build, browser smoke test, and accessibility
   scan for UI changes.
