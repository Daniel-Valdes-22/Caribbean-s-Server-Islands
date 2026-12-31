# Caribbean's Server Islands

Interactive 3D website and bilingual (**English / Español**) join guide for our private **ARK: Survival Evolved** Steam PC server on `TheIsland` (always running the **latest version** — update your game to the latest version in Steam before joining).

- **Live site (GitHub Pages):** https://daniel-valdes-22.github.io/Caribbeans-Many-Islands/
- **Repository:** https://github.com/Daniel-Valdes-22/Caribbeans-Many-Islands

## Server Quick Connect

- **Server Address (IP : Port):** `147.185.221.222:15401`
- **Password:** `JoinPass` *(case-sensitive)*
- **Map:** `TheIsland`
- **Platform:** Steam PC
- **Version:** **Latest version** — make sure ARK: Survival Evolved is fully updated in Steam (`Properties → Betas → None`) before joining.

### How to Join (EN / ES)

1. **Add to Steam Favorites:** Open Steam → **View → Game Servers** → **Favorites** → **+** → paste `147.185.221.222:15401` → **OK**.
2. **Update & Join in ARK:** Update **ARK: Survival Evolved** to the **latest version** in Steam, launch it, click **Join ARK**, set **Session Filter** to **Favorites**, select the server, and enter `JoinPass`.

*(Español: Actualiza **ARK: Survival Evolved** a la **última versión** en Steam (`Propiedades → Betas → Ninguna`), agrega `147.185.221.222:15401` en Favoritos de Steam, y únete desde **Unirse a ARK → Filtro de sesión: Favoritos** con la contraseña `JoinPass`.)*

## Stack

- **Vite + React + TypeScript**
- **Tailwind CSS v4**
- **React Three Fiber + Three.js + Drei** (interactive 3D tropical island powered by CC0 PBR dinosaurs with articulated GPU wing-flapping & breathing, swaying palms, photogrammetry boulders & ferns, procedural mood lighting, heightmap ocean caustics, living campfire, and Vice Sunset / Neon Dusk / Lagoon Day moods)
- **Framer Motion** & **Lucide Icons**

## 3D Asset Credits (All CC0 1.0 Public Domain)

- Dinosaurs, palms & campfire GLB models (`public/models/*.glb`): [`mintdotgg/free-3d-models`](https://github.com/mintdotgg/free-3d-models)
- PBR sand maps (`public/textures/`), coastal boulders (`rock_07`), and tropical ferns (`fern_02`): [Poly Haven](https://polyhaven.com/)

## Local Development

```bash
npm install
npm run dev
```

Build and preview the production bundle:

```bash
npm run build
npm run preview
```

## GitHub Pages & Social Preview Setup (One-Time)

1. **Enable GitHub Actions deployment:** After merging into `main`, go to **Repo Settings → Pages → Build and deployment → Source** and choose **GitHub Actions**. Future pushes to `main` automatically build and deploy `dist/` via `.github/workflows/deploy.yml`.
2. **GitHub repo link thumbnail:** HTML Open Graph tags handle rich previews for the **GitHub Pages URL** (`og-preview.jpg`, 1280×720, ~251 KB). If you also share the `github.com/...` repo URL directly, upload `public/og-preview.jpg` under **Repo Settings → General → Social preview**.
