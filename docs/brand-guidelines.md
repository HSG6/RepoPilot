# Brand Guidelines

RepoPilot's identity communicates **clarity, evidence, and calm maintenance** — not automation hype.

## Logo

- The mark is a rounded green square containing a white **R** with a baseline stroke beneath it: the repository under a guided path.
- Minimum size: 24 px in the interface, 96 px in social contexts.
- Clear space: at least the width of the baseline stroke around the mark.
- Do not recolor the mark, rotate it, add effects, or place it on a busy image.
- Source files: `apps/web/public/favicon.svg`, `icon-192.svg`, `icon-512.svg`, `social-preview.svg`.

## Color palette

| Token | Value | Usage |
| --- | --- | --- |
| Primary green | `#256B50` | Primary actions, links, active navigation, brand marks |
| Primary light | `#9ED4BD` | Accents and decorative strokes on dark surfaces |
| Ink | `#17231D` | Dark sections and high-emphasis text |
| Background | `#F7FAF8` | Light application background |
| Success | `#23875B` | Positive states |
| Warning | `#D99632` | Attention states |
| Info | `#4385C7` | Informational states |
| Destructive | `#E0554C` | Errors and destructive actions |

In code, the palette is defined through HSL CSS variables in `apps/web/src/index.css` and mapped in `apps/web/tailwind.config.ts`.

## Typography

| Role | Family | Weight |
| --- | --- | --- |
| UI and Latin | Inter | 400 / 500 / 600 / 700 / 800 |
| Arabic | Noto Sans Arabic | 400 / 500 / 600 / 700 / 800 |

Both families load from Google Fonts with `preconnect`. Headings use tight tracking (`-0.04em` to `-0.05em`); body text uses relaxed line height (1.6–1.75).

## Voice

- **Direct:** say what the feature does, then explain the boundary.
- **Evidence-based:** prefer "the API reports" over "we know".
- **Calm:** no urgency language, no fake urgency counters, no invented statistics.
- **Honest:** label a score as an indicator, label AI output as AI-assisted, label limits as limits.

Good: "A hygiene indicator, not a security certification."
Avoid: "Guaranteed repository health in seconds."

## Interface principles

1. **Light-first.** The default theme is light; dark mode is a full alternative, not an afterthought.
2. **Restrained depth.** Soft shadows and 1 px borders; no glassmorphism except the sticky header blur.
3. **Consistent spacing.** 4 px base grid, 16–32 px section gaps, 20–24 px card padding.
4. **Accessible interaction.** Visible focus rings, 44 px touch targets, `aria-label` on icon-only controls, keyboard-operable menus.
5. **Motion with restraint.** Short 150–200 ms transitions, `reducedMotion="user"`, and a CSS reduced-motion fallback.
6. **Bilingual by design.** Every string comes from the dictionaries; logical CSS properties (`ms-`, `me-`, `ps-`, `pe-`, `start-`, `end-`) keep RTL correct without duplicated styles.

## Iconography

Lucide icons, 16–24 px, stroke width 1.75–2, inheriting `currentColor`. Every icon-only control has an accessible name.

## Writing for RTL

- Use logical direction in layout, not left/right.
- Keep code, URLs, and identifiers LTR inside RTL sentences.
- Avoid mirroring icons that represent direction-independent concepts.
- Test Arabic at 360 px, 768 px, and 1440 px.

## Social preview

`apps/web/public/social-preview.svg` (1200 × 630) uses the light gradient background, the grid motif, and the tagline **Understand. Improve. Ship.**

## Do not

- Claim affiliation with GitHub or any AI provider.
- Present illustrative UI numbers as live data.
- Use red/green alone to convey status.
- Add motion that delays content on reduced-motion devices.
- Place credentials, private repository content, or customer data in screenshots.
