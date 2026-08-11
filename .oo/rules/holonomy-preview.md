# Holonomy concept preview

The Holonomy concept is a site-only visual prototype. Keep its geometry and Canvas renderer under `site/`; do not export them from the public package until a reusable runtime contract has been designed and reviewed.

## Geometry contract

- The closed spherical path has exactly three vertices: the north pole and two equatorial points separated by a 90-degree central angle.
- Great-circle interpolation builds every edge. Parallel transport remains available in `site/holonomy-geometry.ts` even when vectors are not drawn.
- The camera uses a 30-degree pitch with zero yaw and roll. Model rotation happens around the sphere's north-south axis, preserving pole and equator constraints.
- The normal and exported composition uses a 369-pixel sphere radius, about 72% of the 1024-pixel canvas width. Fullscreen uses a 0.561 foreground scale so increasing icon presence does not regress the intentionally smaller fullscreen footprint.

## Visual contract

- The sphere is transparent. It has no material fill, atmosphere glow or arrow glyphs.
- Dark mode uses pure black with translucent white front lines and dark dashed rear lines. Light mode uses pure white with black front lines and lighter dashed rear lines.
- The spectral path has separate dark- and light-mode stops so its full loop stays legible without relying on a CSS inversion filter.
- Light mode uses a high-luminance blue-cyan-violet-pink-orange loop rather than near-black endpoints. Keep the vertices dark so the geometric anchors remain precise on white.
- The closed path and its vertices stay fully opaque through a rotation. A conic color gradient rotates independently around the sphere center.
- Motion uses an 18-second sphere revolution and a 9-second gradient revolution. Reduced-motion or the disabled motion control freezes both.
- The ground plane is an extended perspective grid deformed by a continuous Gaussian gravity well centered beneath the sphere. Keep the horizon and clipping plane independent from the well center so distant lines remain spread out instead of collapsing into the contact area.
- The Gaussian center uses an independent 292-pixel logical radius below the canvas center. Do not derive it from the sphere radius: changing icon presence must not drag the tuned gravity grid vertically.
- Do not add an opaque ground-shadow ellipse beneath the sphere. It obscures the gravity grid and duplicates the depth cue already supplied by the well deformation.
- The background control owns the complete backdrop layer. Turning it off removes both the flat field and gravity grid, leaving only the transparent sphere and closed path in previews and exports.

## Layering and export

- `holonomyBackdropCanvas` owns the appearance-specific flat background and gravity grid. In fullscreen it covers the viewport.
- `holonomyCanvas` owns the square sphere artwork and remains square at every viewport ratio.
- The normal preview and exported asset remain 1:1 at 1024 by 1024. Export composites the backdrop and foreground canvases.
- Product switching must preserve the existing One Works preview, URL parameters, downloads, fullscreen behavior and accessibility labels.

## Verification

- `pnpm build:site`
- `pnpm test`
- `git diff --check`
