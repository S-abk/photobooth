# LumiStudio 3D — Portrait & Beauty Lighting Simulator

An interactive 3D studio lighting simulator and on-set reference tool for **portrait and beauty photography**—featuring 6 physically grounded key-light sources (**Shoot-Through**, **White Bounce**, and **Silver Bounce Umbrellas**, **22" Beauty Dish**, **40" Octabox**, and **Zero-Strobe Window Natural Light**), a **My Kit** equipment matcher & auto-adaptation engine, 10 classic beauty & portrait lighting presets, a drag-and-drop custom `.glb`/`.gltf` subject loader, and realistic skin, eyelid, cornea catchlight, and eyelash shaders.

![LumiStudio 3D Portrait & Beauty Workspace](docs/preview.png)

## Features

- **10 One-Click Studio Lighting Presets** (smoothly animated transitions)
  - **Beauty / Lash:**
    1. **Classic Clamshell Beauty** — Centered 3.5 ft white-bounce umbrella (`28°` down), low white chin reflector (`45°` up), rear 50mm backdrop vignette speedlight (`25%`).
    2. **Sculpted 45° + Rim** — 45° camera-right key umbrella (`3.5 ft`), camera-left white fill reflector (`2.5 ft`), rear camera-left 105mm rim speedlight (`20%`), head turned `35°` toward key.
    3. **Beauty Dish Editorial** — Centered high 22" Beauty Dish (`3.2 ft`, `30°` down, `85%`), low silver chin reflector (`48°` up), rear camera-left 90mm rim speedlight (`20%`) on Dark Gray backdrop.
    4. **Bright High-Key** — Pure White sweep blown out with 24mm backdrop speedlight (`90%`), close 3 ft white-bounce key near lens axis, low silver chin reflector (`50°` up).
    5. **1-Light Feathered Beauty** — Minimal-gear single white-bounce umbrella feathered `+18°` at `3.2 ft`, Speedlight Off (`0%`), Reflector Off, Warm Beige backdrop.
  - **Portrait:**
    6. **Rembrandt Portrait** — Dark Gray backdrop, elevated 45° camera-right white-bounce umbrella (`38°` down) carving the classic shadow-cheek triangle, white reflector back at 4.5 ft camera-left, 70mm hair/rim speedlight (`20%`), head turned `-15°` away from key.
    7. **Loop Headshot** — Warm Beige backdrop lit by 50mm speedlight (`35%`), ~30° camera-right white-bounce umbrella for a clean downward loop nose shadow, white reflector camera-left at 3 ft, head facing camera.
    8. **Dramatic Split + Rim** — Dark Gray backdrop, 90° camera-right silver-bounce umbrella feathered slightly back (`-14°`), reflector **Off** for deep shadow contrast, rear camera-left 105mm snoot speedlight (`30%`) carving shadow-side hair, jaw, and lashes.
    9. **1-Light + Reflector Clamshell** — Centered 3.5 ft white-bounce umbrella (`26°` down) + low under-chin white reflector (`45°` up), Speedlight Off (`0%`), Dark Gray backdrop.
    10. **Window Natural Light** — Zero-strobe 5600K vertical studio window at 60° camera-right (`4.0 ft`, `80%`) + camera-left white reflector (`2.5 ft`), Speedlight Off (`0%`), Warm Beige backdrop.
- **"My Kit" Equipment Selector & Auto-Adaptation Engine**
  - Check the exact gear you own (Strobe + Umbrella surfaces, Beauty Dish, Octabox, Window Natural Light, Speedlight, Reflector surfaces, and Seamless Backdrops — persisted automatically in `localStorage`).
  - Presets automatically badge as **Ready**, **Adapted**, or **Needs Gear**, with a compact **My Kit Only** filter toggle and dismissible 1-line on-set **Kit Adapted** tips inside Camera Preview.
  - Supports **Zero-Strobe** natural-light workflows (e.g., only Window Light + Reflector checked) by keeping **Window Natural Light** `Ready` and adapting compatible setups cleanly.
- **Expanded 3D Key Light Modifiers & Authentic Catchlights**
  - **Umbrellas (`Shoot-Through`, `White Bounce`, `Silver Bounce`):** Multi-ribbed parabolic umbrella on telescoping stand.
  - **22" Beauty Dish:** Shallow metallic parabolic dish with central deflector cap for crisp cheekbone sculpting and a distinctive bright ring catchlight with subtle center deflector shadow.
  - **40" Octabox:** 8-sided tapered black shell with recessed spill lip and glowing octagonal front diffuser panel for velvety wrap and clean octagonal cornea catchlights.
  - **Window Natural Light:** 3.5 ft × 5.5 ft 5600K architectural vertical daylight window with mullions (no light stand) for paned natural-light catchlights.
  - **Speedlight & Curved Reflector:** Fresnel zoom (`24mm–105mm`, Backdrop vs. Subject Rim) and physically linked clamshell bounce fill (**Off**, **White**, **Silver**, **Gold**).
  - Click any stand or modifier in 3D space to drag or tilt directly (`W` = Move, `E` = Tilt/Rotate, `Esc` = Deselect).
- **Drag-and-Drop Custom `.glb` / `.gltf` Subject Loader & PBR Skin/Lash Shaders**
  - Drop or browse any local `.glb` / `.gltf` head or bust in the **Subject** tab (auto-normalized, local browser only).
  - Sculpted procedural bust with 4 skin tones (**Light**, **Medium**, **Tan**, **Deep**), UV-weighted **Skin Oil / Specular Glare**, real-time `CubeCamera` cornea catchlights, 3 lash styles (**Classic**, **Wispy**, **Volume**), and independent **Head Rotation**, **Chin Tilt**, and **Eyelid / Downward Gaze** controls.
- **Split-Screen Workspace, 2D Floorplan, WebGL Fallback & Setup Card Exports**
  - Orbitable **3D Studio View**, modifier-aware **2D Top-Down Floorplan** (showing wide flat window edges, octagons, beauty-dish deflector rings, and beam cones), graceful non-WebGL telemetry fallback, and **Export Card** (`PNG` & `JSON` including active modifier, My Kit inventory, and adaptation notes).

## Tech Stack

- [Vite](https://vite.dev/) + [React 18](https://react.dev/) + [TypeScript](https://www.typescriptlang.org/) + [Tailwind CSS](https://tailwindcss.com/)
- [Three.js](https://threejs.org/) via [`@react-three/fiber`](https://r3f.docs.pmnd.rs/) and [`@react-three/drei`](https://drei.docs.pmnd.rs/)
- [Zustand](https://zustand.docs.pmnd.rs/) + [Lucide](https://lucide.dev/)

## Local Development

Requires **Node.js >= 20**.

```bash
npm install
npm run dev
```

Open `http://127.0.0.1:5173` in your browser.

### Scripts

| Command | Description |
| --- | --- |
| `npm run dev` | Start Vite local development server |
| `npm run typecheck` | Run TypeScript type checking |
| `npm run build` | Typecheck and build static production bundle into `dist/` |
| `npm run preview` | Preview the production `dist/` bundle locally |

## Deployment

- **GitHub Pages:** [vite.config.ts](vite.config.ts) automatically uses `base: '/photobooth/'` in GitHub Actions builds (and [deploy-pages.yml](.github/workflows/deploy-pages.yml) sets `VITE_BASE_PATH=/photobooth/`), ensuring static assets resolve cleanly on `https://<user>.github.io/photobooth/`. Enable **Settings → Pages → Source: GitHub Actions**, then run **Actions → Deploy to GitHub Pages → Run workflow**.
- **Vercel / Netlify / Cloudflare Pages:** Connect this repository with build command `npm run build` and output directory `dist` (uses root `/` by default, or set `VITE_BASE_PATH`).

## License

[MIT](LICENSE)
