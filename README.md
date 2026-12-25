# Lumina — Weekly Planner

A premium, glassmorphism weekly time planner that runs entirely in the browser.
Persian (RTL, Saturday → Friday) is the default; English (LTR, Monday → Sunday) is one click away.
No backend, no accounts — every task lives in `localStorage`.

## Highlights

- **Weekly timetable** — 24 hours × 7 days, 15-minute slots, horizontally scrollable with sticky day labels, a live "now" marker and a current-day highlight.
- **15-minute scheduling** — click any empty slot (or **New task**) to open the editor at that day and time. Tasks can start/end on any quarter hour, including 23:45–24:00 and 00:00–24:00.
- **Overlap protection** — two tasks on the same day may touch back-to-back but never overlap. Conflicts are blocked live in the form (inline alert naming the conflicting task and its time range) and again on save (inline + error toast). Editing a task never conflicts with itself.
- **Task details** — title (required, ≤ 80 chars), description (≤ 400), category (free text + quick chips), day, start/end selects, quick duration presets (30 min – 2 h) and a 15-colour palette. Hover or focus a block for a tooltip with its description.
- **Bilingual & RTL-aware** — Persian/English UI, localized weekday names, dates, digits and typography (Vazirmatn for Persian, Manrope for Latin). Every layout and the horizontal timetable scrolling mirror correctly between RTL and LTR.
- **Themes** — Light, Dark and System. "System" follows the OS live; the saved theme is applied before first paint, so there is no flash of the wrong theme.
- **Week insights** — total scheduled time, task count and busiest day update as you plan.
- **PDF export** — a dedicated A4-landscape planner (not a screenshot of the app): localised weekday names, coloured task blocks at their real times, compact key for short tasks, details for longer ones, and correctly shaped Persian text. Export works in any theme.
- **Small details** — confirmation dialogs for deleting a task and clearing the week, toasts, empty-state guidance, keyboard support (focus-trapped dialogs, Escape to close, focus restoration), reduced-motion support and responsive layouts for desktop, tablet and mobile (bottom-sheet editor on phones).

## Getting started

Requires Node.js 20+ (developed with Node 26).

```bash
npm install
npm run dev       # start the dev server (Vite)
npm run build     # type-check and build to dist/
npm run preview   # serve the production build locally
npm run typecheck # TypeScript only
```

## Using the planner

| Action | How |
| --- | --- |
| Create a task | Click an empty timetable slot, or **New task** |
| Edit a task | Click its coloured block |
| Delete a task | Open it, choose **Delete**, confirm |
| Inspect details | Hover or keyboard-focus a block |
| Jump to now / today | **Today** in the planner toolbar |
| Scroll to midnight | **Start of day** in the planner toolbar |
| Clear the week | **Clear week** (asks for confirmation) |
| Export | **Export PDF** in the header — saves `lumina-weekly-planner-YYYY-MM-DD.pdf` |

The timetable opens scrolled to the current time. Use the mouse wheel with Shift, the trackpad, or the horizontal scrollbar to move through the day; on touch screens, swipe sideways.

## Data & privacy

Everything is stored locally under the `lumina.planner.v1` key as
`{ version: 1, lang, theme, tasks }`. Saved data is validated on load: malformed JSON, invalid tasks and unknown values are discarded or reset to safe defaults, so a corrupted entry can never break the app. Clearing the week or using **Clear week** removes tasks immediately; nothing is ever sent to a server.

## Deploying to GitHub Pages

This repository is ready for GitHub Pages: `.github/workflows/deploy.yml` builds the app and publishes `dist/` on every push to `main`, and `vite.config.ts` uses `base: './'` so the site works from `https://<username>.github.io/<repo>/` (or any custom domain) with no further configuration.

1. Create a new **empty** repository on GitHub (for example `lumina-planner`). Do not add a README, `.gitignore` or licence — this project already has them.
2. Connect this folder to it and push (the local `main` branch and first commit already exist):

   ```bash
   git remote add origin https://github.com/<username>/lumina-planner.git
   git push -u origin main
   ```

3. In the repository on GitHub, open **Settings → Pages → Build and deployment** and set **Source** to **GitHub Actions**.
4. Open the **Actions** tab and watch the **Deploy to GitHub Pages** workflow. If the first run failed because Pages was not enabled yet, enable it as in step 3 and choose **Re-run all jobs**.
5. When the workflow turns green, the site is live at `https://<username>.github.io/<repo>/` — share that link with your friends. Later pushes to `main` redeploy it automatically.

`npm run build` (type-check + production build) runs in CI before anything is published, so a broken build never goes live. Navigation stays on a single page, so no extra 404 fallback is needed on Pages. The `dist/` folder and `node_modules/` are git-ignored; GitHub Actions builds the site from source.

## Tech stack

- [Vite](https://vite.dev) + [React 19](https://react.dev) + TypeScript
- [lucide-react](https://lucide.dev) icons
- Fontsource variable fonts: Vazirmatn (Persian) and Manrope (Latin)
- [html2canvas-pro](https://github.com/niklasvh/html2canvas) + [jsPDF](https://github.com/parallax/jsPDF) for PDF export

## Project layout

```
index.html                 pre-paint theme/language bootstrap
src/
  App.tsx                  state, persistence, modal/confirm/toast wiring
  components/              Header, Hero, Planner, TaskBlock, TaskModal, Modal,
                           ConfirmDialog, Toasts, PdfDocument, BrandMark, Flags
  lib/
    constants.ts           storage key, colours, day orders, presets
    i18n.ts                Persian/English dictionary + digit localisation
    time.ts                time maths, week days, overlap detection, validation
    storage.ts             load/save + sanitising
    pdf.ts                 capture the print layout and embed it in an A4 PDF
  styles/                  tokens, layout, planner, overlays, PDF print styles
public/favicon.svg
```

## Notes on the PDF

The planner builds a fixed 1123 × 794 CSS px print layout off-screen, renders it in the light palette regardless of the active theme, captures it at 3× with `html2canvas-pro`, and places it on an A4-landscape page (297 × 210 mm) with jsPDF. Because the print layout is real DOM text, the browser's own font engine performs Persian shaping and bidi ordering — ZWNJ, joined letters and RTL ordering come out right. The PDF page itself is a high-resolution image of that layout, so text inside the exported PDF is not selectable.
