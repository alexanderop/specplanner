# SPECPLANNER

**AFK Orchestration Console** — brainstorm, sketch, and share autonomous (AFK) coding pipelines.

Drag together phases like *Spec Interview → Slice into Verticals → Ralph Loop + TDD → Multi-Agent Code Review → Compound the Learnings*, mark each as **AFK** (agent runs unattended) or **HITL** (human in the loop), fan phases out into parallel tasks, and share the whole pipeline as a URL — the entire state is compressed into the link, no backend required.

The phase library is distilled from real agentic-development methodologies, including [Superpowers](https://github.com/obra/superpowers) and [Compound Engineering](https://github.com/EveryInc/compound-engineering-plugin).

## Stack

- [Nuxt 4](https://nuxt.com) (`ssr: false`, fully static SPA)
- [Rough.js](https://roughjs.com) for the hand-drawn look
- `lz-string` URL-state codec · `idb-keyval` local persistence · `vuedraggable`

## Develop

```bash
npm install
npm run dev      # http://localhost:3000
```

## Build

```bash
npm run generate # static output in .output/public
npx serve .output/public
```

## Deploy

Pushing to `main` builds and publishes to GitHub Pages via [`.github/workflows/deploy.yml`](.github/workflows/deploy.yml). The base URL is set with `NUXT_APP_BASE_URL` at build time so assets resolve under the project-page path.

🌐 **Live:** https://alexanderop.github.io/specplanner/
