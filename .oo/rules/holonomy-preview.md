# Holonomy concept preview

The Holonomy concept is a site-only visual prototype. Keep its geometry and Canvas renderer under `site/`; do not export them from the public package until a reusable runtime contract has been designed and reviewed.

## Geometry contract

- The closed spherical path has exactly three vertices: the north pole and two equatorial points separated by a 90-degree central angle.
- Great-circle interpolation builds every edge. Parallel transport remains available in `site/holonomy-geometry.ts` even when vectors are not drawn.
- The camera uses a 30-degree pitch with zero yaw and roll. Model rotation happens around the sphere's north-south axis, preserving pole and equator constraints.
- The normal and exported composition uses a 369-pixel sphere radius, about 72% of the 1024-pixel canvas width. Fullscreen uses a 0.561 foreground scale so increasing icon presence does not regress the intentionally smaller fullscreen footprint.

## Visual contract

- Holonomy exposes three renderer styles through the left switcher and the `holonomyStyle` URL parameter: `wireframe`, `solid` and `flat`. Unknown values normalize to `wireframe`.
- `wireframe` keeps the sphere transparent. `solid` removes every sphere grid line and colors the visible hemisphere from a scalar field over its unit normal: linear `x` / `y` terms plus the second Legendre polynomial `P2(z)`, mapped through one restrained cyan-slate sequential scale.
- Solid sphere, closed path and ground potential surface stay within one near-neutral titanium scale, moving from graphite through titanium gray to reflective silver. Keep cyan subordinate to the material's neutral value contrast; do not reintroduce a multi-hue scientific or spectral palette into the solid style.
- Solid style does not stroke a ground grid. It fills the perspective-projected plane continuously with cool scalar-field cells whose geometry follows the Gaussian depression; only wireframe style keeps the longitudinal and depth grid lines.
- The solid color scale and Lambert term keep a nonzero luminance floor. Ground cells sample only the middle-to-light part of the scale so no sphere or plane facet disappears into a pure-black backdrop.
- Solid-style metal volume combines a restrained Lambert body response with two broad normal-derived environment-reflection bands and a soft Fresnel edge response. Do not add a point-like specular highlight, hand-authored radial gradient, atmosphere glow or arrow glyph.
- `flat` reuses the same geometry but removes continuous lighting and reflection responses. It respectfully references the Node.js runtime lineage without copying Node.js's hexagonal mark: the sphere uses the original frequency-six Goldberg mesh selected from a five-step green family (`#173A1A`, `#2C6B30`, `#3F873F`, `#52A044`, `#6ABF4B`), and the gravity well uses three discrete alpha bands of the same green. The flat scalar field must place its darkest region at screen-space lower right and brighten strongly toward upper left; keep this directional contract covered by a unit test. The Goldberg dual contains the twelve pentagons topologically required to close an otherwise hexagonal sphere. Generate it in `site/holonomy-hex-mesh.ts`, then reuse the wireframe sphere's coordinate system, 30-degree camera and model rotation; do not lay a separate screen-space honeycomb over the disk. Keep the transitions stepped rather than smooth so the style continues to read as flat illustration.
- In flat style, render the original great-circle samples as a continuous sixteen-pixel line over the Goldberg surface, above three-pixel dark Goldberg cell boundaries. Add a sixteen-pixel ring centered eighteen pixels beyond the sphere radius in the same accent, leaving about ten pixels of clear space between sphere and ring so the silhouette survives icon-scale reduction and transparent export. Use pale green on dark surfaces and deep green on light surfaces, including transparent README exports; do not rely on one fixed line color for both appearances. This is a smooth visual line constrained to the spherical geodesics, not a screen-space chord through the sphere and not a jagged route over Goldberg edges. Do not add white or pale highlighted Goldberg cells at the three vertices.
- Flat path-cell color studies are addressable through `flatAccent=ink|mint|ivory|white`. `ink` is the default and separates pale path boundaries from pale anchor cells with deep-green outlines; keep this query-level control available for consistent design comparisons and exports until the product palette is finalized.
- Style selection changes only material rendering. Both styles reuse the same sphere/path geometry, camera, motion, background plane and export canvas.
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
