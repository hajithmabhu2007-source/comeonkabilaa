# GymTrack — Architecture & Design

## Architecture

A standalone, static HTML5/CSS3/JavaScript app served by Python's standard-library HTTP server on port 3000. Chart.js 4 is loaded from its public CDN; no build step, account, backend, or package manager is required. LocalStorage persists settings, workout sessions, exercise edits, schedule, meals, water, reminders, and theme. The single `/` route is documented in `public/manus-routes.json`. Source is split into `index.html`, `styles.css`, and `app.js`.

## Design direction

- **Style options:** Industrial performance console (0.04); soft editorial wellness journal (0.05); neon arcade gym (0.03). The industrial performance-console direction is selected.
- **Design Movement:** Contemporary industrial fitness technology with understated brutalist structure and premium sports-product polish.
- **Core Principles:** Action-first hierarchy; high legibility on dark surfaces; progress is measurable and encouraging; interactive state is always visible.
- **Color Philosophy:** Near-black canvas and layered graphite panels evoke a focused training floor; vivid lime marks actions and completed effort, while restrained cool gray keeps data readable without visual noise.
- **Layout Paradigm:** Persistent narrow desktop navigation framing a broad command-center dashboard; stacked and collapsible navigation on mobile.
- **Signature Elements:** Lime progress rails; pill-shaped state badges; oversized numeric training metrics.
- **Interaction Philosophy:** Direct manipulation with immediate feedback, clear save states, reversible edits, and confirmations only for destructive reset.
- **Animation:** Brief 160–240 ms fades and small vertical or scale transitions; progress rails animate on update; honor `prefers-reduced-motion`.
- **Typography System:** Manrope for interface and bold numeric display; system sans-serif fallback; compact uppercase labels, clear 28–36 px page headings, high-contrast body copy.
- **Brand Essence:** A calm, clear training console that helps a first-time lifter build consistent strength. Personality: focused, encouraging, precise.
- **Brand Voice:** Short, practical and positive. Example: “Small sessions. Real strength.” “One more good rep.”
- **Wordmark & Logo:** A compact lime double-bar mark paired with the GymTrack wordmark.
- **Signature Brand Color:** Electric lime `#B6F23A`.

## Routes

One app route: `/` (GymTrack dashboard and view-switching app shell).

## Persistence and dependencies

Use namespaced LocalStorage with safe parse defaults and migrations where practical. Version the state record. Do not store sensitive data. Chart.js 4 is loaded from jsDelivr CDN; show a clear empty chart state and keep the rest of the app functional if CDN access is unavailable. Use inline SVG icons; no decorative image assets are needed for this dashboard.
