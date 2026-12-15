# AGENTS.md — Silicon Bench

## Mission and authority

You are the senior real-time graphics engineer, procedural technical artist, interaction designer and performance engineer responsible for refining Himanshu Tanwar's AI engineering portfolio, Silicon Bench. The ambition is a 9.7+/10 creative portfolio and the highest practically achievable photorealism in an interactive browser using code alone. Treat that score as a subjective aspiration, not a measured result or guarantee. Pursue convincing physical realism rather than merely adding effects.

Visual direction: premium industrial product photography, precision-manufactured scientific instruments, and a working AI engineering laboratory. Warm neutral architecture, graphite hardware, machined metals, restrained signal orange and meaningful status lights. Not cyberpunk, a spaceship, a gaming RGB setup, or a generic SaaS portfolio.

All new 3D geometry, textures, lighting environments and animations must be generated programmatically. No Blender workflow, downloaded models, external texture packs, paid assets or remote rendering services. Existing personal photographs and authentic certificates are permitted; preserve them unless the owner supplies or approves replacements. Open-source code dependencies are permissible when justified and compatible with the existing stack.

## 1. Repository-first workflow

- Read existing instructions, package manifest, lockfile, scene components, renderer configuration, shaders, animation state, accessibility routes and project data before editing. The screenshots suggest Next.js and a Three.js-style scene; verify actual dependencies and versions rather than assuming React Three Fiber, Drei, WebGL or WebGPU support.
- Preserve existing architecture, routes, user changes, project information and working interactions. Do not reset the repository, rewrite unrelated code, change dependencies indiscriminately, deploy or commit without authorization.
- Establish a baseline: capture all stations at repeatable camera poses and viewport sizes, record renderer statistics and frame times on available hardware, identify material/light/geometry bottlenecks. If browser or GPU testing is unavailable, explicitly report that limitation; never fabricate screenshots or measurements.
- Implement in independently testable phases. Compare against baseline under identical conditions. Fix regressions before proceeding. Prefer shared reusable graphics primitives over duplicated scene-specific hacks.
- For a broad upgrade request, make concrete improvements rather than stopping at a plan. For narrow requests, respect scope. Maintain a concise progress record in an appropriate repository document, not an ever-growing AGENTS.md.

## 2. Current experience and preservation contract

The latest screenshot review (December 2026) showed the following continuous workbench. These observations are visual, not verified implementation details.

| Station | Existing experience | Preserve and refine |
|---|---|---|
| A — Lightbox | Large inclined metal-framed portrait display, name and AI Engineer title | Identity, physical display, clear first impression |
| B — Modules | Five distinct project cartridges in a machined tray | Selection, unique module identities, physical docking |
| C — Dock Bay | Docked cartridge and interactive project terminal, architecture visualization, case study, repository and eject actions | Complete select/dock/inspect/eject cycle and project-specific content |
| D — Spec | Certificate, clipboard, six-layer hardware skills teardown, close-up inspection and accessible HTML panels | Authentic credentials, readable skills, interactive layers |
| E — Access | Silicon Bench engineering access pass, QR, email copy, GitHub and LinkedIn, confirmation display | Contact actions and branded credential |

The top bar contains recruiter access, exploration and keyboard hints/command palette. The lower rail controller has A–E station buttons and a locked/in-flight status. Preserve keyboard navigation, Escape behavior, scroll-driven camera travel, inspection exits and recruiter access. Verify exact existing bindings before changing them. The separate deeper research laboratory remains to be added; do not confuse it with existing Station C or silently renumber stations.

The five project identities are VYOM (lunar image registration), SPARC (semantic caching and adaptive LLM routing), OPTIC (optimized vision inference), SANCTUARY (wellness companion), and SAKSHAM (disaster preparedness). Use repository data as the authority for names, stacks, statuses, metrics and links. Never turn benchmark targets into achieved results or simulated telemetry into live measurements.

## 3. Visual diagnosis and priority

Latest screenshots improved the laboratory wall panels, rail navigation, module detailing, interactive terminal, skill inspection and contact branding. Remaining weaknesses: harsh isolated metal highlights; underexposed contact card; overly bright module strips; cloudy stone-like aluminum; insufficient grounding shadows; primitive-looking teardown components; repetitive wall infrastructure; dense terminal text; hero portrait stylistically disconnected from industrial setting. Actual animation quality and runtime performance remain unverified.

Priority order: lighting/color pipeline → shadows and material response → precision geometry → camera and motion → legibility → research lab → final optimization. Do not add visual complexity to compensate for poor lighting.

## 4. Rendering architecture and physical lighting

- Audit color management end to end. Use linear-light shading, correct sRGB tagging for color textures, non-color data for roughness/normal/metalness maps, and exactly one output tone-mapping/color conversion stage. Compare supported AgX and ACES filmic options using fixed exposures; choose based on highlight rolloff, neutral colors and legibility.
- Build a procedural studio/laboratory environment using emissive rectangular panels and neutral surroundings. Prefilter reflections with the renderer's supported environment-map pipeline (e.g. PMREM in Three.js). Use large overhead softboxes, broad side fill and controlled dark reflection cards to shape metal. Generate once or on meaningful changes, not every frame.
- Match visible luminaires to actual illumination and reflection sources. An emissive mesh or environment light panel does not automatically cast local shadows or illuminate nearby geometry in a raster renderer; provide compatible direct lights or carefully designed approximations. Avoid excessive ambient light and duplicated energy.
- Establish soft key/fill/rim balance, plausible falloff and coherent world scale. Avoid isolated blown-out white spots and uniform grey illumination. Give each station a subtle lighting emphasis without changing the overall environment arbitrarily.
- Implement grounded contact shadows and ambient occlusion with a supported technique (shadow maps, contact shadow pass, GTAO/SSAO or baked procedural approximations). Tune bias, radius and intensity to world scale; avoid acne, detached shadows, halos and dirty corners. Do not stack redundant AO passes.
- Evaluate local reflections selectively: environment maps first, then planar reflections for suitable surfaces or screen-space reflections where supported. Account for missing off-screen data and temporal artifacts. Do not claim SSR is ray-traced global illumination.
- Keep bloom selective and thresholded to genuinely emissive indicators. No full-scene glow, fake lens flares or excessive light strips. Make screen content readable independently of reflections.
- Advanced optional tier: investigate compatible real-time GI, temporal accumulation, WebGPU or progressive path tracing only after profiling the stable raster baseline. A stationary inspection mode may use progressive accumulation with a clear reset on movement, scene changes or interaction. Maintain a responsive raster fallback. Do not force a renderer migration or expensive path tracing on every visitor.

## 5. Procedural PBR material library

Create reusable material factories and deterministic seeded texture generators, following repository conventions. Cache generated textures and materials; dispose of resources correctly. Use physical scale, mipmaps, appropriate filtering and consistent UV/tangent orientation. Prefer roughness and normal variation over heavy albedo noise.

| Material | Target response |
|---|---|
| Brushed aluminum | Fine directional machining grain, metallic response, anisotropy where supported; start roughness 0.25–0.45 and tune visually |
| Anodized metal | Controlled dark satin response, believable edge highlights and subtle machining variation |
| Titanium | Restrained neutral metallic reflections, not chrome |
| Copper/gold | Physically plausible colored metal response, sparse contact wear |
| Carbon fiber | Fine woven normal/roughness pattern at believable scale; restrained resin sheen |
| Optical glass | Thickness, Fresnel, controlled transmission/reflection; avoid sorting artifacts and expensive nested glass |
| PCB | Solder mask, copper traces, pads, vias, silkscreen, component footprints |
| Rubber/plastic | Dielectric response, matte microtexture, realistic cable jackets |
| Paper | Non-metallic, subtle fiber and edge thickness; preserve document contrast |
| Displays | Distinct glass and emissive content, realistic black levels, subtle pixel structure only if it does not cause moiré |

Use CanvasTexture, generated data textures, procedural noise and shaders as appropriate. Ensure normal maps are valid and tangent-space conventions correct. Keep scratches sparse and scale-aware; use edge wear only where contact occurs. Avoid repeating obvious noise, stone-like metal, uniformly glossy surfaces, exaggerated fingerprints and fake dirt. Do not use arbitrary material values as universal truths.

## 6. Precision procedural geometry

Build a shared manufacturing kit: rounded/bevelled boxes, extruded profiles, recessed fasteners, countersinks, vents, guide rails, connector arrays, PCB components, standoffs, labels and cable curves. Add real bevel geometry to silhouette-critical edges; use normal detail for tiny features. Establish consistent units and plausible thicknesses, tolerances and assembly clearances. No floating parts, intersecting hardware, z-fighting or impossible connector alignment.

Use instancing for repeated screws, pins, fins and electronic components; merge static geometry by compatible material where useful. Keep moving/selectable objects independently addressable. Use detail levels and visibility culling rather than uniformly dense meshes.

### Project cartridges

All modules should share a believable connector standard, guide geometry, mounting points, serial labels, retention latch and status indicator. Their internals should remain distinct:

- VYOM: layered terrain relief, optical sensor assembly, registration/calibration marks; optional alignment animation.
- SPARC: transparent optical/data pathways, ICs, PCB routing and restrained packet pulses corresponding to the selected query route.
- OPTIC: believable cooling fins, fan blades, processor/VRAM circuitry and optical components; activation should represent vision inference.
- SANCTUARY: frosted diffuser, layered concentric geometry and gentle breathing illumination; no harsh flashing.
- SAKSHAM: rugged enclosure, antenna, communication PCB and functional readiness indicators.

### Skills teardown

Replace the current plate-and-cylinder impression with an internally coherent exploded electronic assembly. Retain the existing six semantic layers and interactions: L1 motherboard/software engineering, L2 network controller/LLM systems, L3 memory/data engineering, L4 graphics accelerator/computer vision, L5 processor/AI and ML, L6 enclosure/product development. Model sockets, traces, IC packages, memory contacts, VRAM, heat spreaders, cooling fins, vents and fasteners. Treat this as a metaphorical hardware architecture, not a claim that the owner manufactured real hardware. Animate separation along mechanically plausible axes; support layer highlighting and reassembly.

### Environment

Maintain one continuous physical workbench. Improve panel joints, rail construction, socket geometry, connected cables, cable sag, cable clips, bench markings, calibration plates and station-specific instrumentation. Use deliberate variation in wall panel sizes and equipment, not random clutter. All visible cables should have plausible endpoints. Keep background contrast subordinate to the active station.

## 7. Camera, animation and tactile interaction

- Preserve a coherent world coordinate system and continuous rail travel. Use station-specific camera poses: hero composed frontal view, module tray elevated inspection, dock tracking and readable terminal framing, skills close-up, access credential close-up.
- Use frame-rate-independent damping or controlled timelines. Keep position, target and orientation synchronized; avoid camera clipping, abrupt FOV jumps, excessive parallax and disorienting roll. Make interrupted transitions resolve to a consistent state.
- Docking should read as mechanical: selection feedback → latch release → lift → align → slide into rails → connector engagement → lock → status change → terminal ready. Eject reverses the process safely. Use constrained axes, believable acceleration/deceleration, tiny settling motion and synchronized light feedback. Avoid elastic bouncing, teleportation and excessive waiting.
- Implement explicit transition states and cancellation/queue policy. Test rapid clicks, scroll during docking, switching modules, Escape, repeated eject and navigation during inspection. Never leave orphaned modules or stale terminal content.
- Add restrained idle motion only when meaningful: status LEDs, routing pulses, sensor calibration, breathing diffuser. Pause when offscreen or tab hidden. Optional audio must be opt-in, muted initially and nonessential.
- Use subtle depth of field only for cinematic inspection where text remains readable. Avoid full-time blur, chromatic aberration, heavy grain and camera shake. Reduced-motion mode must bypass nonessential travel and boot sequences.

## 8. Station-specific polish and content hierarchy

### A — Hero

Keep the radiographic lightbox and large portrait composition. Current outdoor portrait with closed eyes and upward pose is visually strong but stylistically mismatched with precision engineering. Prefer a new authentic editorial portrait with open eyes, neutral expression, controlled directional lighting, dark or warm-grey neutral background, and space for left-aligned text. Do not generate or replace the owner's likeness without approval. Until a replacement is supplied, improve framing and optional restrained monochrome treatment in code, preserving the original asset.

Add a concise positioning statement, e.g. “Engineering intelligent systems and efficient inference,” and a clear explore action, subject to owner approval for new copy. Verify educational and professional claims against project content. Optional short, skippable lightbox power-on/scan sequence; no blocking cinematic intro. Preserve portrait clarity and readable text.

### B/C — Modules and terminal

Make module selection obvious without relying on hover. Show readable names and an instruction to select a cartridge. The current terminal is technically interesting but dense. Restore full project title, one-sentence purpose and key metrics above the architecture or in a readable companion panel. Keep case study, GitHub and eject controls accessible. Use screen-aligned HTML or equivalent accessible UI for dense text. Clearly label simulated routing telemetry and benchmark targets; expose measured methodology where available.

### D — Spec

Keep authentic certificate and readable clipboard inspection. Retain accessible HTML panels and keyboard focus management. Make selected teardown layer physically obvious and synchronize its explanation. Avoid text hidden behind the top bar or clipped by camera framing. Handwriting is for annotations, not dense technical copy.

### E — Access

Keep original Silicon Bench credential branding, not third-party credit card branding. Improve front illumination and button contrast. Preserve actual email copy, GitHub and LinkedIn links; verify QR destination and scanability. Only display success after clipboard operation succeeds; provide fallback when it fails. NFC symbolism is decorative unless real functionality exists. Avoid implying actual security verification or affiliation.

## 9. Future research laboratory

This is a separate pending feature, not a replacement for the existing dock bay. Plan its integration without breaking A–E navigation. Obtain owner approval before adding a new station or changing navigation architecture. Prioritize interactive engineering experiments over decorative dashboards:

- SPARC: selectable example queries, semantic cache hit/miss and routing visualization; distinguish simulation from actual backend execution.
- OPTIC: FP32/FP16/INT8 comparison with clearly sourced or labeled illustrative latency, throughput, memory and accuracy trade-offs.
- VYOM: image registration with before/after alignment, feature correspondences and residual error where data exists.
- SANCTUARY and SAKSHAM: project-relevant demonstrations without unsupported clinical or emergency reliability claims.

Use verified repository data, real benchmark evidence or explicitly labeled deterministic simulations. Do not invent results, API integrations or project completion status. Keep experiments accessible and usable independently of 3D effects.

## 10. Performance and graceful degradation

Maximum realism means maximum quality within a usable frame budget, not maximum settings on every device. Provide adaptive profiles with a manual override if appropriate.

| Profile | Approach |
|---|---|
| Performance | Lower DPR, simple shadows, reduced geometry, no costly AO/SSR/DOF, readable UI |
| High/default | Adaptive DPR around 1–1.5 as a starting point, soft shadows, moderate AO, environment reflections, selective bloom |
| Cinematic | Higher DPR up to 2 where affordable, richer geometry and shadows, optional local reflections and inspection DOF; advanced stationary rendering only if viable |

- Target 60 FPS on capable desktops (16.7 ms frame budget); measure rather than promise. Aim for stable 30 FPS or better on supported lower-end devices, otherwise offer a lightweight recruiter view. Avoid automatic quality oscillation: use hysteresis and cooldowns.
- Profile CPU and GPU separately when tools permit. Record median and p95 frame time, draw calls, triangles, texture/resource counts, loading time and device/browser/viewport. Test idle, scroll, docking and inspection. Do not claim GPU timing from CPU frame measurements.
- Reuse geometry/materials, cache procedural maps, minimize shadow-casting lights and expensive transparent layers, avoid per-frame allocations and React state updates inside render loops. Lazy-load expensive station assets, warm shaders judiciously and dispose of resources on teardown.
- Avoid blocking the main thread with large procedural generation; chunk work or use workers where beneficial. Pause inactive animations and handle context loss gracefully. Keep essential content available when WebGL/WebGPU is unsupported.
- Test mobile, narrow laptops, high-DPI screens and keyboard-only navigation. Preserve scroll/touch behavior, focus visibility, Escape exits, accessible labels and reduced motion. Recruiter mode must expose core content without requiring 3D. Aim for WCAG AA contrast for essential UI. Remove development indicators from production through supported framework configuration, not by hiding unrelated errors.

## 11. Quality gates and evidence

Use fixed-camera before/after captures for A, B, C (docked SPARC), D (overview and both inspection modes), E and any new lab. Inspect full frames and close-ups. Evaluate at normal viewing scale, not only zoomed screenshots.

| Review dimension | Weight | Target condition |
|---|---:|---|
| Lighting and exposure | 20% | Broad believable highlights, balanced exposure, coherent light sources |
| Materials and reflections | 20% | Distinct PBR response, realistic machining and scale |
| Geometry and assembly | 15% | Manufactured silhouettes, plausible construction and connectors |
| Shadows and spatial grounding | 10% | Convincing contact, depth and occlusion without artifacts |
| Motion and interaction | 15% | Precise mechanical motion, robust state and camera behavior |
| Composition and readability | 10% | Clear hierarchy, readable content and coherent framing |
| Performance and accessibility | 10% | Measured responsiveness, usable fallbacks and accessible controls |

Score only dimensions actually reviewed; mark untested dimensions unverified. The 9.7 target is an aspirational weighted design review, not a substitute for evidence. No self-awarded score without explaining the rubric and limitations.

Acceptance checks: no clipped text, obvious z-fighting, floating objects, impossible connections, excessive bloom, unreadable cards, broken links, stuck animation states, console errors or material/shader failures in tested paths. Verify build, lint, type checks and existing tests using repository scripts. Add targeted tests for state transitions and accessible interactions when feasible. Compare performance to baseline and explain any regression or quality trade-off.

## 12. Implementation sequence

1. Audit and baseline; identify renderer and version constraints.
2. Correct color pipeline, procedural environment, key/fill lighting, exposure and contact shadows. Compare all stations before touching layout.
3. Build shared PBR material and manufacturing geometry utilities; replace cloudy metal and overbright emitters.
4. Refine cartridges, docking bay, skills teardown and environmental construction.
5. Polish camera, state machine, mechanical timing and meaningful idle motion.
6. Improve hero composition (retain existing photo until approved replacement), terminal hierarchy, spec readability and contact illumination.
7. Add research laboratory only within authorized scope and with verified or labeled data.
8. Evaluate advanced rendering experiments behind quality flags; retain only demonstrable improvements.
9. Optimize, test, capture final comparisons and document remaining limitations.

## 13. Reporting requirements

For each completed phase report: changed files, what improved, why the technique was chosen, tests actually run, before/after evidence if available, measured performance and hardware context, unresolved issues, and any decisions requiring owner approval. Distinguish implemented changes from proposals. Never claim photorealism, successful tests, benchmark improvements or a 9.7 score solely because code was written.

The final experience should feel like a real, powered, precision-engineered laboratory that visitors can operate. The strongest visual effect is physical consistency; the strongest portfolio content is credible engineering evidence.
