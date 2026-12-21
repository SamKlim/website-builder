# Insight Tutors — v3 reskin (Clouds + Mobile)

**Date:** 2026-12-18
**Status:** approved
**Built:** —

## Approval

- **draft** — brainstorm complete; waiting for user review. No code.
- **approved** — user explicitly approved; agent may implement.
- **historic** — built and shipped; rename file to `historic-YYYY-MM-DD-<topic>.md`.

---

## What we build

Replace the look of the live Astro site at `sites/insight-tutors/` with the v3 design from the Claude Design canvas "Insight Tutors website reskin" (boards v3 Clouds, v3 Mobile, v3 /tutors, v3 /pricing, v3 /subjects, v3 /subjects/maths). Same routes, same data files, same contact form and API; new markup, CSS and small interactions. Work happens on branch `feat/v3-reskin`.

The design source is checked in as the spec: `sites/insight-tutors/design/v3/*.dc.html` (one file per board, copied verbatim from the canvas) so any agent can diff code against design.

---

## Key decisions

| Decision | Choice | Why |
|----------|--------|-----|
| Framework | Keep Astro + React islands | No reason to change; SEO setup, sitemap, JSON-LD and the Resend contact API stay as they are |
| Design source of truth | v3 Clouds board (desktop) and v3 Mobile board (≤820px) | User's call: v3 Mobile is the mobile view, Clouds is the source of truth for everything else |
| Styling | New `src/styles/v3.css` holding the design's `<helmet><style>` CSS (animations, `.skycard`, `.glass`, `.tutor-card`, nav, media queries) + inline styles kept as in the design | The design is plain HTML with inline styles; porting it 1:1 keeps it pixel-faithful and avoids rewriting into Tailwind. Tailwind stays installed for the form and anything new |
| Interactions | Vanilla `<script>` in Astro components, no new React | Tutor carousel/filter/profile, philosophy toggle, count-up stats, scroll reveals, bar-chart build, Exam Vault tilt, sticky frosted nav. All are the small scripts already in the design's `renderVals`; React only remains for `ContactForm` |
| Tutor data | `src/data/tutors.ts` unchanged; add `cardLine`/`atarShort` derivation in the component | Keeps one source of tutor facts |
| Sub-pages | New components reused across pages: `V3Nav`, `V3Footer`, `BookSection`, `TutorCarousel` (grid variant for /tutors), `SkyCard`, `StatsRow`, `ExamVault`, `Reviews` | Mirrors how the boards were built from the Clouds file |
| Nav | Subjects → /subjects, Tutors → /tutors, How we teach → /#teach, Pricing → /pricing, Reviews → /#reviews, Book class → /#book | Agreed in canvas comments |
| Images | Export cloud and Exam Vault images from the canvas assets into `public/v3/`; tutor photos stay in `public/tutors/` | Design references canvas blob URLs that only work inside the canvas |
| Fonts | Google Fonts link for Plus Jakarta Sans + Inter in `BaseLayout` | Design uses these; the live site uses system fonts |
| Copy | Taken verbatim from the v3 boards | No em dashes (repo rule); figures as on the boards (98.5 avg ATAR, 300 students, 5 yrs, 2 grades, 5.0 stars) |
| English subject page | Same template as maths, with the English content from `subjects.ts` | Only maths was drawn on the canvas |
| Old components | `Nav.tsx`, `TutorGrid.tsx`, `TutorCard.tsx`, `ServicesSelector.tsx`, `SubjectCoverSelector.tsx`, `DifferenceAsterisk.astro`, `Footer.astro` removed once unused; `global.css` trimmed to what the form still needs | Dead code is caught by knip at `/finish-coding` |
| Pushing | Agent cannot push from this session (Claude GitHub app not installed for `SamKlim/website-builder`). Deliver as a branch the user pushes, or a `.patch` file | Noted so nobody waits on a push that cannot happen |

---

## Pages

| Route | Board | Sections (in order) |
|-------|-------|---------------------|
| `/` | v3 Clouds (+ v3 Mobile rules) | Hero with clouds + matching panel, Our philosophy (Maths/English toggle), What we offer, Our results, Meet your tutors, Three steps, Where classrooms fall short, How we teach differently (Exam Vault), Reviews, Book a free lesson, Footer |
| `/tutors` | v3 /tutors | Hero, 3 stats, tutor grid 2x4 with filter + profile panel, Three steps, Book, Footer |
| `/pricing` | v3 /pricing | Hero, Free trial + Per session cards, What's included, Questions parents ask, Reviews, Book, Footer |
| `/subjects` | v3 /subjects | Hero, Maths + English cards, Three steps, Book, Footer |
| `/subjects/maths`, `/subjects/english` | v3 /subjects/maths | Hero, What we cover (4 cards), Where we tutor, How we tutor (Exam Vault), Your tutors (filtered), Book, Footer |

`/404` keeps its current markup with the new nav and footer.

---

## Out of scope

- Content or SEO metadata changes beyond what the boards show.
- Changing the contact form's backend (`api/contact.ts`, Resend).
- Marketing scripts under `marketing/`.

---

## Steps

1. Branch `feat/v3-reskin`; copy the six board files into `design/v3/`.
2. Export canvas image assets (clouds, Exam Vault screenshot) to `public/v3/`.
3. `v3.css` + `BaseLayout` fonts; `V3Nav`, `V3Footer`, `BookSection`.
4. Home page sections as components; wire scripts.
5. Sub-pages.
6. Build (`npm run build`) and visual check of each route at 1440 and 390 against the boards.
7. `/finish-coding`: review, knip, build, tests, memory, journal, commit.
