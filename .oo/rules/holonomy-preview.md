# Holonomy concept preview

The Holonomy concept is a site-only visual prototype. Keep its geometry and Canvas renderer under `site/`; do not export them from the public package until a reusable runtime contract has been designed and reviewed.

## Geometry contract

- The closed spherical path has exactly three vertices: the north pole and two equatorial points separated by a 90-degree central angle.
- Great-circle interpolation builds every edge. Parallel transport remains available in `site/holonomy-geometry.ts` even when vectors are not drawn.
- The camera uses a 30-degree pitch with zero yaw and roll. Model rotation happens around the sphere's north-south axis, preserving pole and equator constraints.

## Visual contract

- The sphere is transparent. It has no material fill, atmosphere glow or arrow glyphs.
- Dark mode uses pure black with translucent white front lines and dark dashed rear lines. Light mode uses pure white with black front lines and lighter dashed rear lines.
- The spectral path has separate dark- and light-mode stops so its full loop stays legible without relying on a CSS inversion filter.
- The closed path and its vertices stay fully opaque through a rotation. A conic color gradient rotates independently around the sphere center.
- Motion uses an 18-second sphere revolution and a 9-second gradient revolution. Reduced-motion or the disabled motion control freezes both.
- The ground plane is an extended perspective grid deformed by a continuous Gaussian gravity well centered beneath the sphere. The distant plane stays fixed while the local well follows the fullscreen icon scale.

## Layering and export

- `holonomyBackdropCanvas` owns the black background and gravity grid. In fullscreen it covers the viewport.
- `holonomyCanvas` owns the square sphere artwork and remains square at every viewport ratio.
- The normal preview and exported asset remain 1:1 at 1024 by 1024. Export composites the backdrop and foreground canvases.
- Product switching must preserve the existing One Works preview, URL parameters, downloads, fullscreen behavior and accessibility labels.

## Verification

- `pnpm build:site`
- `pnpm test`
- `git diff --check`
