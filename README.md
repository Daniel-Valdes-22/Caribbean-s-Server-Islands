# Caribbean's Server Islands

Interactive 3D website and bilingual (**English / Español**) join guide for our private **ARK: Survival Evolved** Steam PC server on `TheIsland`.

- **Live site (GitHub Pages):** https://daniel-valdes-22.github.io/Caribbeans-Many-Islands/
- **Repository:** https://github.com/Daniel-Valdes-22/Caribbeans-Many-Islands

## Stack

- **Vite + React + TypeScript**
- **Tailwind CSS v4**
- **React Three Fiber + Three.js + Drei** (interactive procedural 3D tropical island, glowing Obelisk, swaying palms, T-Rex, Triceratops, soaring pteranodons, campfire, animated lagoon, and Vice Sunset / Neon Dusk / Lagoon Day moods)
- **Framer Motion** & **Lucide Icons**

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
