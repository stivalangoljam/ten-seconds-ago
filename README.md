# Ten Seconds Ago

> *Your crew is you, ten seconds ago.*

**Play online:** https://stivalangoljam.github.io/ten-seconds-ago/

A 3D top-down stealth-puzzle heist game built with **Three.js** and vanilla ES modules. Record your movements, rewind time, and cooperate with **Ghosts** of your past runs to hold switches, distract guards, slip past lasers and security cameras, steal the treasure, and escape before the timer runs out.

---

## Gameplay & Mechanics

- **Time-Loop Ghosts (`R`):** Every time you rewind, your previous attempt replays as a cyan Ghost alongside you (up to each level's ghost limit). Use Ghosts to hold pressure plates or coordinate multi-step relays.
- **Buttons & Vault Doors:** Color-coded pressure plates (`a`, `b`, `c`, …) open matching doors or disable connected lasers and cameras while stepped on.
- **Guards:** Patrol routes with red vision cones blocked by walls. Guards get briefly **distracted** when they spot one of your Ghosts.
- **Security Cameras:** Sweep across corridors with amber vision cones. Walls block sightlines, and **cameras ignore Ghosts**.
- **Lasers:** Both button-controlled and timed pulsing red beams—watch for the amber pre-flash warning before a pulsing laser reactivates.
- **Warp Pads:** Linked purple teleporters that warp you (and Ghosts) across solid walls.
- **15 Sequential Vaults:** Begins with an interactive **Tutorial** (Level 1) and unlocks Levels 2–15 one by one as you clear each vault, saving your progress in `localStorage`.

---

## Controls

### Desktop
| Key / Action | Effect |
| :--- | :--- |
| `W` `A` `S` `D` or Arrow Keys | Move |
| Click + Drag | Pan camera to inspect the map |
| `C` | Re-center camera on your thief |
| `R` | Rewind run & spawn a Ghost |
| `X` | Retry current run (keeps existing Ghosts) |
| `T` | Restart level (clears all Ghosts) |
| `P` or `Esc` | Pause / Resume |

### Touch / Mobile
- Automatic on-screen **virtual joystick** (bottom-left) and **Rewind / Retry / Restart** action buttons (bottom-right).

---

## Running Locally

Because the game uses native ES modules (`<script type="module">`) and a Three.js CDN import map, serve it over HTTP rather than opening `index.html` directly via `file://`:

```bash
python3 -m http.server 8000
```

Then open `http://localhost:8000` in your browser.

---

## Hosting (GitHub Pages)

No build step or bundler is required:

1. Push to a public GitHub repository.
2. Go to **Settings → Pages**.
3. Set **Source** to **Deploy from a branch**, select **`main`** and **`/ (root)`**, and save.
4. Share the generated URL (`https://<username>.github.io/ten-seconds-ago/`). Players only need a browser—no GitHub account required.

---

## Project Structure

```text
├── index.html        # Entry point, Three.js import map, HUD & overlay markup/styles
└── src/
    ├── config.js     # Simulation constants, colors, bloom settings, unlock toggle
    ├── levels.js     # 15 vault maps, lasers, guards, cameras, and teleporters
    ├── world.js      # 3D map builder, collision resolution, line-of-sight raycasting
    ├── entities.js   # Player, Ghost, Guard, and Security Camera meshes & behaviors
    ├── recorder.js   # Fixed-tick input/position recording for Ghost playback
    ├── camera.js     # Follow camera, drag-panning, and 3D-to-screen label projection
    ├── input.js      # Keyboard + mobile touch joystick/button input
    ├── ui.js         # Title screen, HUD, level select, pause/win overlays, localStorage
    └── main.js       # Game loop, Three.js EffectComposer/UnrealBloomPass, Web Audio SFX
```
