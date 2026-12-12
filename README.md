# LumiLash Studio — 3D Lash Beauty Lighting Simulator

An interactive 3D studio lighting simulator and reference tool designed for lash-focused beauty photography. Test strobe umbrellas, rim/backdrop speedlights, physically linked clamshell reflectors, catchlights, under-eye shadow fill, and specular skin glare in real time.

![LumiLash Studio Workspace](docs/preview.png)

## Features

- **3D Studio Stage & GLB-Swappable Beauty Subject**
  - Curved cyclorama backdrop sweep (**Dark Gray**, **Warm Beige**, **Pure White**) placed exactly **4.0 ft** behind the subject.
  - Stylized-realistic procedural beauty head/bust with distinct brow ridge, nose bridge, recessed orbital sockets, glossy dark irises/corneas (real-time `CubeCamera` single & dual catchlights), and curved 3D upper/lower lashes (**Classic**, **Wispy**, **Volume**).
  - Independent pose controls: **Head Rotation** (`-45°` to `+45°`), **Chin Tilt / Head Pitch** (`-15°` to `+15°`), and **Eyelid / Downward Gaze** (`0%` Open to `75%` Relaxed Lowered Lid for lash mapping).
  - PBR skin material with 4 skin-tone presets (**Light**, **Medium**, **Tan**, **Deep**) and a **Skin Oil / Specular Glare** slider.
- **Interactive 3-Piece Studio Lighting Kit**
  - **Strobe + Umbrella (Key Light):** Power (`0–100%`), 3D X/Y/Z Position & Stand Height, **Vertical Tilt**, **Horizontal Feathering** (`-30°` to `+30°`), and modifier toggle (**Shoot-Through**, **White Bounce**, **Silver Bounce**).
  - **Speedlight (Accent / Backdrop):** Power (`0–100%`), 3D Position, Aim Target (**Backdrop** vs. **Subject Rim**), and Fresnel Zoom (`24mm` wide to `105mm` tight snoot).
  - **Reflector (Fill):** Curved clamshell reflector with **Off**, **White**, **Silver**, and **Gold** surfaces driving a physically linked bounce fill light whose intensity and color warmth automatically scale with Key Strobe power, distance, and incidence/reflection angles.
  - Click any stand or modifier in 3D space to drag or tilt directly with transform gizmos (`W` = Move, `E` = Tilt/Rotate, `Esc` = Deselect).
- **3 One-Click Lash Shoot Presets** (with smooth animated transitions)
  1. **Classic Clamshell Beauty** — Centered 3.5 ft white-bounce umbrella (`28°` down), low white chin reflector (`45°` up), rear 50mm backdrop vignette speedlight (`25%`).
  2. **Sculpted 45° + Rim** — 45° camera-right key umbrella (`3.5 ft`), camera-left white fill reflector (`2.5 ft`), rear camera-left 105mm rim speedlight (`20%`), head turned `35°` toward key.
  3. **Bright High-Key** — Pure White sweep blown out with 24mm backdrop speedlight (`90%`), close 3 ft white-bounce key near lens axis, low silver chin reflector (`50°` up).
- **Split-Screen & Camera Preview**
  - Orbitable **3D Studio View** with toggleable beam cones and an interactive **2D Top-Down Floorplan** inset (feet grid & distance rings).
  - **Live Camera Preview** (Split-Screen or Picture-in-Picture) with **Portrait vs. Tight Eye Macro** framing toggle, **Focal Length** (`50mm`, `85mm`, `105mm Macro`), **Camera Height** (`Slightly Low`, `Eye-Level`, `High`), **Exposure / ISO** compensation, and **Export Setup Card** (`PNG` & `JSON`).

## Tech Stack

- [Vite](https://vite.dev/) + [React 18](https://react.dev/) + [TypeScript](https://www.typescriptlang.org/) + [Tailwind CSS](https://tailwindcss.com/)
- [Three.js](https://threejs.org/) via [`@react-three/fiber`](https://r3f.docs.pmnd.rs/) and [`@react-three/drei`](https://drei.docs.pmnd.rs/)
- [Zustand](https://zustand.docs.pmnd.rs/) state management + [Lucide](https://lucide.dev/) icons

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

## Swapping in a Custom `.glb` Beauty Head

`BeautySubject` ([src/components/subject/BeautySubject.tsx](src/components/subject/BeautySubject.tsx)) includes a `GlbBeautyHeadAdapter` via `customGlbUrl`. Pass a path or URL to a `.glb` head/bust (using mesh names containing `skin`/`head`/`face` and `cornea` for automatic PBR skin-tone and catchlight envMap binding) to replace the procedural head mesh.

## Deployment

The Vite build uses a relative base path (`base: './'`, overridable via `VITE_BASE_PATH`), so `dist/` deploys cleanly to any static host:

- **Vercel / Netlify / Cloudflare Pages:** Connect this repository with build command `npm run build` and output directory `dist`.
- **GitHub Pages:** Enable **Settings → Pages → Source: GitHub Actions**, then run the included **Deploy to GitHub Pages** workflow (`Actions → Deploy to GitHub Pages → Run workflow`).

## License

[MIT](LICENSE)
