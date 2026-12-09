# THE FORGOTTEN PLANET

**Phase 03 — The lost civilization.**

An immersive, scroll-driven science-fiction sequence built with **React**, **Three.js** and **GSAP ScrollTrigger**.
A nearly black space, a repeating signal, a continuous orbital approach — and a descent into an abandoned civilization on the planet below.

![Opening](docs/stills/01-opening-the-signal.jpg)

## Run it

```bash
npm install
npm run dev        # http://localhost:5173
npm run build      # production bundle → dist/
npm run preview    # serve dist/ → http://localhost:4173
```

## The sequence

Everything after the opening is **one scroll-scrubbed timeline**: the same GSAP timeline drives the Three.js
camera / lighting parameters *and* the typography, so the 3D move and the copy can never drift apart.

| Beat | What happens |
| --- | --- |
| **Opening — THE SIGNAL** | Stars and cosmic dust fade in; `UNKNOWN SIGNAL DETECTED` types in; thin emission wavefronts expand from a planet that is almost invisible; the title, the quote and `ENTER THE UNKNOWN` arrive on one GSAP timeline. Scroll is locked. A small cratered moon hangs upper-right of the limb. |
| **Opening exit** (scroll, 0 → 130 vh) | `ENTER` (or a wheel / touch scroll after ENTER) glides through a content-free spacer: the title lifts out through its masks, the quote and CTA fade, the overlay releases; meanwhile the camera has already started to close in, the planet drifts toward centre, the exposure rises. No cut — the opening *becomes* scene 02. |
| **01 — SIGNAL** (pinned) | Wide shot, planet right of centre at ~52 % of the frame height, copy on the left. The pulse fades as the camera closes in; the moon slides along the limb. |
| **02 — APPROACH** (pinned) | The planet grows from ~64 % to ~98 % of the frame while the camera banks (roll), the sun swings round to reveal the surface and a second, faster cirrus layer; the atmosphere rim, the inner limb haze and the night-side veins intensify; near-field dust drifts past the lens. Minimal editorial copy on the right over a soft scrim. A monotonic ease shapes a measured approach, faster middle and settling arrival without stopping at the endpoints. |
| **03 — DISCOVERY** (pinned) | The original planet-horizon composition, headline and telemetry are preserved. |
| **Surface continuation** (pinned) | After discovery, the same camera makes a slower descent into the Etherian city: a stepped Grand Sanctum with a bevelled, deeply carved arch, offset obsidian spires, broken bridges, interlocking rings, crystalline clusters and a smoothed volcanic landscape. The transition has 240 vh of scroll room; the following surface glide has 290 vh. |
| **Footer** | Credits and a working “Return to the signal”. |
| **Back to top** | The scrub is fully reversible: scrolling (or the brand glyph) back to progress 0 restores the opening typography over the scene. |

Earlier Phase 02 reference stills are in [`docs/stills/`](docs/stills). Current Etherian desktop and mobile captures are in [`docs/stills/etherians/`](docs/stills/etherians). Earlier surface captures in `docs/stills/phase03/` predate the redesign.

## Architecture

```
src/
  three/                 WebGL layer — no React, no DOM
    Experience.js        renderer, scene, camera, render loop, adaptive pixel ratio; exposes `params`
    Civilization.js      procedural Etherian sanctum, spires, rings, crystals, terraces, mineral textures, merged geometry and surface camera path
    CameraRig.js         orbital camera (distance / azimuth / elevation / look-at offset / roll) + idle drift + pointer parallax
    choreography.js      every camera & lighting keyframe (intro, opening, progress 0, scroll keyframes) — plain numbers GSAP animates
    Planet.js            procedural planet: fbm terrain, oceans + specular, ice, bump normal, cloud shell + cloud shadows,
                         high-altitude cirrus shell, night-side veins, outer atmosphere rim + inner limb haze,
                         violet terminator tint (two quality tiers)
    Moon.js              cratered companion on an inclined orbit; its orbital angle is a choreographed parameter
    Starfield.js         8 600 stars in three depth layers with a galactic band, twinkle and diffraction spikes on the bright ones
    Nebula.js            faint navy / violet haze sprites behind the stars
    DustField.js         cosmic particles: a far field + a sparse near field of soft motes for parallax during the approach
    SignalPulse.js       the signal: billboarded wavefronts, depth-tested against the planet
  gsap/                  motion layer
    gsap.js              plugin registration (ScrollTrigger, ScrollToPlugin)
    introTimeline.js     opening choreography (environment + typography in one timeline)
    scrollTimeline.js    ONE scrubbed timeline: opening exit + camera keyframes + chrome + typography beats, anchored to duration 1
    useScrollSequence.js React bridge: gsap.matchMedia (desktop / mobile / reduced-motion) with full cleanup
  components/            React UI
    IntroOverlay.jsx     opening scene (SplitText masks, ENTER button); never unmounted — the scrub owns its exit and return
    Navigation.jsx       01 / 02 / 03 with active state; scrolls with ScrollToPlugin
    Chapters.jsx         exit spacer + sticky stages for the three chapters + footer
    Chrome.jsx           scroll hint, progress line, vignette + film grain
    SplitText.jsx        char / word splitter with aria-label for assistive tech
    ExperienceCanvas.jsx mounts the Experience, surfaces WebGL / shader errors
    ErrorBoundary.jsx    graceful fallback
  lib/
    chapters.js          single source of truth: exit height, section heights, pinned ranges, beat positions (vh → progress)
    noise.glsl.js        3D simplex noise shared by every shader
    useMediaQuery.js
  styles/global.css      design tokens, typography, layout, responsive, reduced-motion rules
scripts/                 headless visual test harness (Playwright + SwiftShader) — see below
```

**Contract between layers.** React never touches three.js objects. GSAP animates `experience.params`
(a plain object of numbers: distance, azimuth, roll, sun angle, exposure, atmosphere, moon angle…); the render loop reads it every frame.
The scroll timeline is the only thing that drives both the camera and the typography. After the original discovery scene it blends that camera into a real surface-space flight path, without another renderer or render loop. A reversible, procedural smoky cloud shell covers the moment the orbital planet surface is exchanged for the surface-scale environment, preventing transparent ruins appearing to float over the planet. A planet-aligned dark sky and horizon replace the space background on the surface.

**Scroll layout.** `lib/chapters.js` defines the document in `vh`: a 130 vh exit spacer, three chapters of
220 / 300 / 220 vh (each chapter's sticky stage is pinned for `height − 100` vh), a 550 vh surface continuation and a 70 vh footer — 1490 vh in
total, determined by the layout constants (currently 5,840 vh of scroll). Earlier beats are scaled to retain their original physical scroll positions. Every beat and camera keyframe is expressed as a fraction of that scroll distance and
derived from the layout constants, so changing a chapter height keeps camera and copy aligned.

## Controls

- **Scroll** — the whole cinematic sequence (opening exit, approach, horizon). Native scroll + `position: sticky`; the scrub is smoothed by 0.8 s.
- **ENTER THE UNKNOWN** — releases the scroll lock and glides through the opening exit to chapter 01 (a plain `scrollTo` tween; the scrubbed timeline performs the transition). A real button (Tab → Enter/Space).
- **Pointer** — subtle camera parallax on desktop (disabled for touch and reduced motion).
- **Navigation** — jump to a chapter; the brand glyph and `Return to the signal` go back to the top.

## Performance

- One render loop; DPR capped at 2 (1.5 on touch) with an **adaptive resolution** scaler that steps the pixel ratio
  down when frame time drops below ~36 fps and cautiously back up when there is headroom.
- Lean shader tier on touch devices (fewer noise octaves), high-detail tier on desktop.
- Geometry: 160² planet, 96² clouds / cirrus / haze, 64² atmosphere and moon; points-based stars and dust; no post-processing passes.
- The planet atmosphere uses additive back-face shells; the surface uses translucent depth layers. A cached shadow map and a prefiltered environment map add render-target costs for the surface.
- Static ruin meshes and procedural rocks are merged by material to limit draw calls; the surface uses CC0 PBR albedo, normal, and roughness maps with physically displaced terrain and an instanced scanned rock. Geometry, textures and materials are disposed with the experience.

## Accessibility

- `prefers-reduced-motion`: the opening resolves instantly, pulses / parallax / drift / roll are disabled, the scrub is unsmoothed,
  ENTER jumps instead of gliding, CSS animations (grain, blink, scroll hint) are stopped.
- Text is real DOM text (selectable, readable by assistive tech); the canvas is `aria-hidden`; the opening overlay is
  `aria-hidden` once it has scrolled away.
- Scroll is locked with `overflow: hidden` while the opening is on screen, unlocked by ENTER.

## Visual test harness (optional)

```bash
npm i -D playwright && npx playwright install chromium
node scripts/shoot.mjs .shots desktop     # intro → ENTER → scroll beats, screenshots + console/shader errors
node scripts/shoot.mjs .shots mobile
node scripts/shoot-frames.mjs 0.47,0.87   # specific scroll-progress frames
```

The harness builds a test bundle (`VITE_TEST_LAG=1` disables GSAP lag smoothing so the ~1 fps software renderer
does not throttle timelines — the flag is compiled out of production builds) and serves it on port 4174.

## Phase 03 hooks

- Add a chapter in `lib/chapters.js` (height) and `components/Chapters.jsx` (copy), then add its beat and
  camera keyframes — everything else (nav, sticky stage, progress) follows from the layout constants.
- The discovery scene frames the horizon with the atmosphere at full strength; a descent can continue from the final keyframe.

## Surface realism assets

The surface continuation uses locally hosted CC0 assets from Poly Haven. No network is needed at runtime:

- [Rocks Ground 02](https://polyhaven.com/a/rocks_ground_02), Rob Tuytel — 1K albedo (desaturated for the art direction), OpenGL normal and roughness.
- [Rock 01](https://polyhaven.com/a/rock_01), Rob Tuytel — 1K albedo, OpenGL normal and roughness for volcanic stone and architecture.
- [Rock 07](https://polyhaven.com/a/rock_07), Jenelle van Heerden — 1K scanned model; albedo desaturated, instanced 8 times on desktop and 4 times on touch devices.
- [Moonlit Golf](https://polyhaven.com/a/moonlit_golf), Greg Zaal — 1K HDR used only for low-intensity surface material reflections, prefiltered with PMREM; not displayed as the background.

The original approved space scenes have no environment-map override or shadow-casting surface light. At the city, one tightly bounded shadow light is enabled once the transition completes; its static shadow map is refreshed if the scanned model finishes loading afterward. Texture colour maps use sRGB, while normal and roughness maps are non-colour data. All assets are CC0.

### Surface rendering

The city and approved orbital scenes render directly through the same renderer with native anti-aliasing and adaptive pixel ratio. The optional HDR post-processing chain was removed because it could produce blank city frames on some WebGL implementations. City masonry retains rounded edges, PBR material detail, a cool rim and a localized warm entrance light.

### Scene 03 camera sequence

After the preserved orbital discovery, an atmospheric transition opens to a high, wide view. The existing camera then follows a scroll-scrubbed centripetal 3D path down the processional avenue and between the existing observatories, settling on the sanctum. The title and later narration line are separately timed by the same GSAP ScrollTrigger timeline. Parallax is attenuated during the close pass and disabled for reduced motion; the orbital atmosphere shells are hidden only at surface scale and restored when scrolling back.

### Inner Etherian city (construction only)

`src/three/InnerCity.js` constructs the interior city beyond the existing exterior: a processional route, gateway, central plaza, layered public halls and residential structures, bridges, terraces, monuments and an inner sanctum. Its geometry shares the existing surface materials and is batched independently by material in `Civilization.js`. The separate group is revealed as the existing exterior gate opens; the formerly static recessed slab is now a real moving mesh. The camera passes through the opening into the district. Three existing backdrop ridges were moved to the sides to clear the physical route, while retaining their geometry and materials. `docs/stills/inner-city/overview.png` is a temporary-camera inspection of the real geometry, not the active camera path.

### Enter the gate

A single GSAP/ScrollTrigger timeline extends Scene 03 beyond its original final view. The existing recessed gate slab rises before the camera crosses the opening. An arc-length-sampled Catmull–Rom path travels through the real geometry and ends outside the inner sanctum. The camera and panel follow scroll in both directions; no second canvas or render loop is used. A small amount of interior haze and shared-material motes add depth. Pointer parallax is strongly limited during the close passage and omitted for reduced motion.

### Ancient Archive exterior

`src/three/AncientArchive.js` constructs the archive as a separate named group in the western inner city, with a forecourt and a paved connection toward the plaza. Its recessed threshold now leads to the existing interior. The archive's meshes are independently merged by shared material while preserving its local transform; the original seal pieces are batched separately for the reversible opening. `docs/stills/archive/exterior.png` was captured with a temporary review camera.

### Hall of Relics interior

`src/three/ArchiveInterior.js` constructs a modular interior in the archive's own local coordinates: a multi-level atrium, galleries and crystal alcoves in the two wings, bridges, stairs, and a small core display chamber. It reuses city materials and has its own material-batched meshes. To create genuine interior volume, the formerly solid main archive masses were replaced by a shell with the same external footprint; the facade and original entry seal remain. The compact existing footprint limits the size of the individual rooms. `docs/stills/hall-of-relics/` contains views captured with a temporary test-only camera, not the production choreography.

### Etherian relic collection

`src/three/EtherianRelics.js` contains a static, named collection integrated with the existing gallery pedestals and crystal repository. Cultural carvings, mechanical regulators, upper-gallery devices and small crystal specimens share the city's existing materials; geometry is merged within each named exhibit to keep the objects independently manageable. The Ancient Core Chamber's central platform is reserved for the independently constructed Etherian Core. The stills under `docs/stills/relics/` were captured using a test-only camera for inspection; they are not a new camera sequence.

### The Etherian Core

`src/three/EtherianCore.js` constructs a static, modular artifact on the existing core pedestal. Three fixed interlocking mechanical frames, supports, bearing plates and a layered faceted crystal use the existing materials. It is batched independently by material and has a small steady local fill; no animation, interaction, camera change or activation is added. The existing chamber is shallow, so the piece is sized to its actual pedestal and walls.

### Archive interior visual refinement

Interior-only material instances retain the existing PBR maps and fade/disposal lifecycle while allowing restrained metallic and crystal tuning without changing the city. A small static, non-shadow-casting light rig provides atrium, gallery and core accents; it is enabled only while the existing camera is inside the archive to avoid lighting the exterior through the walls. Existing ACES tone mapping, PCF shadows and the single renderer remain in place; no composer, global fog, new geometry or animated effects were added during the lighting pass. The crystals use layered transparent surfaces and environment reflections rather than physically simulated refraction. Lighting review stills use temporary test-only cameras; the production camera now enters via the scroll journey described below.

### Archive cinematic entry and exploration

The existing city journey continues into an archive-local, scroll-driven series of position and look-at stops in `Civilization.js`, orchestrated by the existing GSAP/ScrollTrigger timeline. The route first approaches the inner sanctum, crosses its existing open doorway and continues out the back before turning toward the archive. It then approaches the forecourt, waits for the seal, crosses the actual opening, reveals the atrium, visits both gallery wings and the crystal repository, and ends at the dormant Core. No second camera, renderer, render loop or new narrative is used; the Core remains static.

The original entrance had no opening mechanism and was sealed by layered, material-batched meshes. With approval, those exact existing seal pieces were isolated into a separate batched group and move vertically together, returning to their original placement when scrolling back. There is no invented mechanical hardware. The shallow core chamber and dense architectural framing constrain camera placement; the path is deliberately conservative and uses eased straight segments rather than an overshooting spline. The existing inner-city path and the archive path were checked against the current solid meshes with central and 0.45-local-unit offset rays (with the relevant gates open). This validates the scripted route; it is not a general physics or collision system for future player-controlled movement. The seal opens only after the camera stops in front and closes only after it reverses out.

### Descent atmosphere

`src/three/PlanetAtmosphere.js` uses two lightweight camera-centred Three.js sphere shells in the existing scene: a procedural, scroll-driven multi-layer noise shader for the descent and a planet-aligned dark sky gradient for the surface. The cloud is a shader-based volumetric-looking effect, not physical volumetric simulation. It replaces the former CSS veil and covers the existing representation handoff. Space stars, nebula and orbital dust fade during descent; the moon and planetary space shells are hidden on the surface. All changes reverse with scroll; no camera path, renderer, animation loop or city geometry is modified.

### City perimeter

`src/three/CityPerimeter.js` adds a static, terrain-following architectural boundary around the outer city and inner basin to mask the finite terrain edge. It uses existing stone and metal materials, is merged with the existing city batches, and leaves the central route between the two districts open. No existing camera pose, building or interaction is changed. The current scripted inner-city and archive camera routes have been ray-tested against the perimeter and other solid geometry; this is not a general gameplay physics system.

### Surface horizon extension

`src/three/DistantTerrain.js` provides a static, terrain-height-matched continuation outside the existing city footprint, with distant material fading into the sky instead of a visible terrain boundary. The outer city's terrain curvature is reduced; existing terrain-anchored structures follow the adjusted height function while their horizontal layout remains unchanged. A blended gate-area patch retains the original gate height and route clearance. The perimeter remains as architecture, not the world's apparent edge. This is a finite visual horizon, not infinite procedural chunks or a player-controlled gameplay world; all existing camera routes remain unchanged and have been tested with offset collision rays.

### Gate floor continuity

The dark area beneath the first gate was a dark top tier of the existing foundation combined with an abrupt change between the modified outer terrain and the lower inner-city basin. The central terrain now blends down to the inner basin, a stationary stone causeway connects the two, and the original top tier uses the existing stone material so it reads as a floor. The scroll camera route is unchanged and has been checked for clearance.
