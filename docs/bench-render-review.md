# Silicon Bench rendering review • 15 December 2026

## Scope and decisions

Compared the seven supplied views with a fresh local A–E sweep. The live scene used Next 16.5, Fiber 9.8, Drei 10.7 and Three r187 WebGL. It already had a one-frame environment, anisotropy, a shadow map, a static contact capture, GTAO, bloom, optical effects and an output pass. Small light sources, multiplicative roughness maps, a transmission pass and repeated large texture uploads were the main candidates for intervention.

1. **Light and output** — BenchEnvironment, BenchCanvas, BenchPostProcessing, Lightbox, ProjectArtifacts and SpecAndContactMeshes. Compared ACES and AgX at 1.04 exposure. Kept ACES for terminal contrast. Used broad rectangular lights, a front reflection card and less fill after a bright first trial. Retained one desktop OutputPass, with shader chunks for direct rendering. Dropped full-frame bloom, grain, chromatic offset and blur. Kept GTAO at a smaller physical radius and replaced the static contact capture with fixed-footprint shading on the existing deck decal.
2. **Materials and construction** — materials.ts, PartRow, WorkbenchSurface, ProjectArtifacts and SpecAndContactMeshes. Less roughness variation, satin grain, a thin transparent SPARC cover and instanced contacts, memory packages, traces and cooling fins. The cover trades refraction for clarity and fewer scene submissions. Added cable terminations and clearance for the compressed stack. The teardown remains an illustrative assembly. The vents and traces are surface details.
3. **Motion and access** — CameraRig, ModuleTrayAndDock, BenchExperience, ContactPlateSection and copyContact.ts. Lift precedes lateral travel. A replacement waits for the departing cartridge. The terminal animates two traversals per query then holds. A wide-screen summary uses repository data. Focus follows the inspection panel, copy failure offers manual selection, and the enlarged QR decoded to the supplied Linktree URL in the rendered view. The authentic portrait and certificate are unchanged on disk.
4. **Performance** — Desktop internal targets have a 2.5 megapixel ceiling and adapt after sustained low frame rates. The HTML stays at native resolution. A context-loss event switches to recruiter mode. Additional screen-space reflection, GI, WebGPU and path-tracing passes were considered but not benchmarked or enabled. The existing WebGL passes, moving subjects and high-DPI stalls make their cost difficult to justify. No new station, external assets or dependencies.

## Measurements

Windows, Chrome 158 headless, ANGLE Direct3D 11 on RTX 5050 Laptop GPU. Local development server, 1280 × 800, DPR 1, same navigation order, no pointer parallax. Each sample followed a 2.8 s settle and used 44 requestAnimationFrame intervals. Calls and triangles are one frame across passes with renderer.info auto-reset disabled. T/G counts are allocated textures and geometries at that stop. These short samples include scheduling noise and are not GPU timings. System GPU utilization varied and reached 99% even outside the test. Treat submission counts as stronger evidence than timing deltas.

| View | Median / p95 ms before → after | Calls | Triangles | T/G |
|---|---|---|---|---|
| A | 4.2 / 4.3 → 4.2 / 8.5 | 523 → 501 | 327731 → 324297 | 62/700 → 47/238 |
| B | 8.3 / 12.6 → 8.3 / 12.5 | 1714 → 1119 | 672739 → 538377 | 95/706 → 67/529 |
| C SPARC | 8.4 / 29.3 → 8.3 / 8.4 | 1479 → 985 | 563573 → 465601 | 113/713 → 71/558 |
| D | 4.2 / 8.3 → 8.3 / 12.5 | 841 → 659 | 431485 → 383601 | 145/727 → 75/618 |
| Clipboard | 4.2 / 8.4 → 8.2 / 8.4 | 709 → 569 | 394003 → 359381 | 151/730 → 75/618 |
| Stack | 4.2 / 8.4 → 8.3 / 8.5 | 694 → 559 | 395311 → 359317 | 167/738 → 75/619 |
| E | 4.2 / 8.3 → 8.3 / 12.3 | 527 → 499 | 323271 → 315541 | 185/745 → 79/657 |

Time to 50 renderer passes including startup was 8.15 s before and 5.34 s after. Cache state was not controlled. D and E medians rose despite fewer submissions. The more detailed stack and area lights add shading work. C p95 reached 50.2 ms during tuning. Requesting CPU-backed terminal canvas uploads gave 8.5 and 8.4 ms in the final two DPR 1 samples. GPU contention prevents isolating the effect.

At DPR 1.5 a production SPARC sample went from 50.2 / 79.2 ms before adaptation to 16.6 / 54.1 ms with adaptation, before the final canvas change. A pre-adaptation production rail transition had a 429 ms p95 during first traversal. Cold shader compilation and contention were not isolated. High-DPI consistency remains unverified.

## Checks and limits

- Production build, ESLint, TypeScript no-emit and whitespace checks passed. No test script is defined.
- Browser runs covered A–E, SPARC pointer docking and query selection, opening the console, rapid VYOM/OPTIC/SAKSHAM requests, repeated Escape, leaving during SANCTUARY docking and pressing Enter on all six layers. Inspected a 1024 × 768 clipboard capture. Tested reduced motion to Access, a synthetic context-loss event and zero-canvas recruiter content at 390 and 1280 CSS pixels.
- Mocked successful and unavailable clipboard APIs. Real OS permission prompts, phone-camera scanning, external destinations, Safari, physical mobile GPUs and genuine driver resets were not verified. Dense in-world labels remain small at laptop resolutions. A Three.Clock deprecation warning appeared in development. An initial baseline resource 404 was not reproduced in the final sweep.
- Local review bundle includes fixed captures and browser scripts. Running the scripts requires Playwright Core and installed Chrome outside the app. No design score assigned.
