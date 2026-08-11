# Icon Repository Guide

This repository contains the One Works icon runtime source and its standalone preview/export site.

- Public package source lives in `src/`.
- `index.html`, `site/main.ts`, and `site/styles.css` own the single-icon GitHub Pages debugging surface.
- Early icon concepts stay in focused `site/` geometry and renderer modules until their public runtime contract is stable. Read [`.oo/rules/holonomy-preview.md`](./.oo/rules/holonomy-preview.md) before changing the Holonomy concept renderer.
- `vite.config.ts` keeps local `pnpm dev` and the path-based Pages build on the same entry.
- `README.md` explains external usage.
- Internal maintenance notes belong here, not in `README.md`.
- Generated `dist/` output is not committed here; release automation should rebuild it from source.
- Generated `site-dist/` output is not committed; use `pnpm build:site` to verify the static site.
