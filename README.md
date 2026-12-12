# LumiLash Studio — Portrait & Beauty Studio Lighting Simulator

An interactive 3D studio lighting simulator and reference tool for **portrait and beauty photography**—built around a compact 3-piece lighting kit (1 strobe + umbrella, 1 speedlight, 1 reflector), 6 classic beauty & portrait lighting setups, a drag-and-drop custom `.glb`/`.gltf` subject loader, and realistic skin, eyelid, cornea catchlight, and eyelash shaders.

![LumiLash Studio Portrait & Beauty Workspace](docs/preview.png)

## Features

- **6 One-Click Studio Lighting Presets** (smoothly animated transitions)
  - **Beauty / Lash:**
    1. **Classic Clamshell Beauty** — Centered 3.5 ft white-bounce umbrella (`28°` down), low white chin reflector (`45°` up), rear 50mm backdrop vignette speedlight (`25%`).
    2. **Sculpted 45° + Rim** — 45° camera-right key umbrella (`3.5 ft`), camera-left white fill reflector (`2.5 ft`), rear camera-left 105mm rim speedlight (`20%`), head turned `35°` toward key.
    3. **Bright High-Key** — Pure White sweep blown out with 24mm backdrop speedlight (`90%`), close 3 ft white-bounce key near lens axis, low silver chin reflector (`50°` up).
  - **Portrait:**
    4. **Rembrandt Portrait** — Dark Gray backdrop, elevated 45° camera-right white-bounce umbrella (`38°` down) carving the classic shadow-cheek triangle, white reflector back at 4.5 ft camera-left, 70mm hair/rim speedlight (`20%`), head turned `-15°` away from key.
    5. **Loop Headshot** — Warm Beige backdrop lit by 50mm speedlight (`35%`), ~30° camera-right white-bounce umbrella for a clean downward loop nose shadow, white reflector camera-left at 3 ft, head facing camera.
    6. **Dramatic Split + Rim** — Dark Gray backdrop, 90° camera-right silver-bounce umbrella feathered slightly back (`-14°`), reflector **Off** for deep shadow contrast, rear camera-left 105mm snoot speedlight (`30%`) carving shadow-side hair, jaw, and lashes.
- **Drag-and-Drop Custom `.glb` / `.gltf` Subject Loader**
  - Drop or browse any local `.glb` / `.gltf` head or bust in the **Subject** tab (processed locally in the browser with automatic blob URL cleanup and inline error handling).
  - Automatically normalizes bounding-box scale, faces `+Z`, aligns eye level near `y = 4.50 ft`, enables studio shadow casting/receiving, and exposes live **Custom Model Scale** (`0.5×–2.0×`), **Eye-Line Height Offset** (`-0.5 ft` to `+0.5 ft`), **Head Rotation**, **Chin Tilt**, and **Reset to Procedural Subject**.
- **Procedural Beauty Subject & Upgraded PBR Shaders**
  - Sculpted brow ridge, nose bridge, recessed orbital sockets, glossy dark irises/corneas (real-time `CubeCamera` single & dual catchlights), and tapered clearcoat-sheen 3D lashes (**Classic**, **Wispy**, **Volume**).
  - Calibrated `MeshPhysicalMaterial` skin across 4 tones (**Light**, **Medium**, **Tan**, **Deep**) with warm undertone `sheen` scatter and UV-weighted `clearcoat` / `roughness` maps emphasizing eyelids, nose bridge, forehead, and cheekbones so **Skin Oil / Specular Glare** and umbrella feathering visibly control glare.
  - Independent pose controls: **Head Rotation** (`-45°` to `+45°`), **Chin Tilt** (`-15°` to `+15°`), and **Eyelid / Downward Gaze** (`0%` Open to `75%` Relaxed Lowered Lid for lash mapping).
- **Interactive 3-Piece Studio Lighting Kit**
  - **Strobe + Umbrella (Key Light):** Power (`0–100%`), 3D Position & Height, **Vertical Tilt**, **Horizontal Feathering** (`-30°` to `+30°`), and **Shoot-Through** / **White Bounce** / **Silver Bounce** optics.
  - **Speedlight (Accent / Backdrop):** Power (`0–100%`), 3D Position, Aim Target (**Backdrop** vs. **Subject Rim**), and Fresnel Zoom (`24mm–105mm`).
  - **Reflector (Fill):** Curved clamshell reflector (**Off**, **White**, **Silver**, **Gold**) driving a physically linked bounce fill light whose output & warmth dynamically scale with Key Strobe power, distance, and incidence/reflection angles.
  - Click any stand or modifier in 3D space to drag or tilt directly (`W` = Move, `E` = Tilt/Rotate, `Esc` = Deselect).
- **Split-Screen Workspace, 2D Floorplan & Camera Preview**
  - Orbitable **3D Studio View** with toggleable light cones and an interactive **2D Top-Down Floorplan** inset with 1-ft grid and distance rings.
  - **Live Camera Preview** (Split-Screen or Picture-in-Picture) with **Headshot**, **Beauty Close-Up**, and **Tight Eye Macro** framing presets, **35mm / 50mm / 85mm / 105mm** focal lengths, **Camera Height** (`Slightly Low`, `Eye-Level`, `High`), **Exposure / ISO** compensation, and **Export Setup Card** (`PNG` & `JSON`).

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
