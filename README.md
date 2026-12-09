# THE FORGOTTEN PLANET

### An interactive cinematic journey through a lost world

**The Forgotten Planet** is a scroll-driven 3D experience built for the web. It takes visitors from the silence of space to an abandoned alien civilization, where architecture, artifacts, light and movement reveal fragments of a forgotten history.

Rather than watching a pre-rendered film, the visitor travels through a real-time Three.js environment. Scrolling guides a continuous camera journey: approaching the planet, descending through smoky clouds, passing through monumental gateways and entering an ancient archive.

![The Forgotten Planet — first sight of the lost civilization](docs/stills/phase03/desktop-arrival.png)

## The idea

What if a website felt less like a page and more like entering a world?

The project explores cinematic storytelling through interaction. Its setting, **Etherian civilization**, is imagined as a place once rich in knowledge and craft, now abandoned. Instead of explaining every detail through narration, the experience lets the visitor read the world through its scale, ruins, pathways and surviving objects.

At the end of the journey stands **The Etherian Core**: a dormant artifact held within interlocking mechanical structures. Its purpose is deliberately left uncertain. It remains still and inactive, allowing the final composition to leave the visitor with a sense of mystery rather than a scripted activation.

## The journey

1. **A signal in space** — the experience opens in orbit, with a distant planet and a quiet invitation to explore.
2. **The descent** — the camera approaches the planet and passes through a procedural smoky cloud layer before the surface emerges beneath a dark planetary sky.
3. **The lost civilization** — a measured flight reveals Etherian structures, gateways, terrain and the inner city.
4. **The Ancient Archive** — the camera enters the existing archive through its opening and explores the atrium, relic galleries and crystalline displays.
5. **The Etherian Core** — the journey settles on the silent artifact at the heart of the archive.

![The Etherian Core](docs/stills/etherian-core/angle.png)

## Creative and technical approach

The project combines **creative development, 3D scene building, camera choreography and visual storytelling**. The environments, artifacts and architectural details are rendered in real time—not a video or an image pretending to be 3D.

- **React** structures the experience and interface.
- **Three.js and WebGL** render the planet, procedural architecture, terrain, relics, materials and lighting.
- **GSAP and ScrollTrigger** coordinate scroll-driven camera movement, transitions and typography.
- **GLSL shaders** create the descent clouds and planetary sky.
- A single renderer, scene and camera are reused across the journey; material reuse and geometry batching help keep the detailed environment manageable.
- Responsive layouts and reduced-motion preferences are considered. Camera routes were checked against solid geometry; this is a scripted experience, not a free-movement game with a general physics system.

The distant ground is a **finite visual horizon**, designed to make the world feel expansive. Crystals use layered transparency and reflections rather than a physically simulated refraction system.

## Run locally

Requirements: Node.js and npm.

```bash
npm install
npm run dev
```

Open the local address printed in the terminal. To build and preview the production version:

```bash
npm run build
npm run preview
```

## Project structure

- `src/three/` — the planet, city, archive, artifacts, atmosphere, terrain and camera scene.
- `src/gsap/` — scroll choreography and animation setup.
- `src/components/` — React interface and experience components.
- `public/` — local fonts, textures and 3D assets.
- `docs/stills/` — screenshots and visual review captures.
- [Technical documentation](docs/TECHNICAL.md) — detailed architecture, implementation notes and development history.

## Asset credits

The project includes locally hosted CC0 textures, an HDR environment and a scanned rock model from [Poly Haven](https://polyhaven.com/). See the [technical documentation](docs/TECHNICAL.md) for additional implementation notes.
