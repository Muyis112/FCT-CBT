# FCTA-CBT — Next.js App Router (PWA)

This is an offline-capable CBT Training & Assessment app built with Next.js 14 (App Router). It includes a service worker (PWA), IndexedDB storage, and separate trainee/admin/superadmin flows. It also supports a Windows desktop build using Electron.

## Local Development

- Prerequisites: Node 18+ (or 20+), package manager (`npm`, `pnpm`, or `yarn`).
- Start dev server:
  - `pnpm dev` (or `npm run dev`)
  - Dev URL: `http://localhost:3200`
- Notes:
  - In development, the service worker auto‑unregisters and clears caches to avoid HMR conflicts.
  - A dev console noise filter reduces common RSC/HMR logs.

## Production Server

- Build: `pnpm build` (or `npm run build`)
- Start:
  - Recommended standalone: `node .next/standalone/server.js` with `PORT=3210` (or your port)
  - CLI alternative: `node node_modules/next/dist/bin/next start -p 3210`
- Open: `http://localhost:3210`

## Windows Desktop (Electron)

- Build desktop assets: `pnpm desktop:build`
- Serve (standalone): `pnpm desktop:serve` (runs `node .next/standalone/server.js`)
- Launch packaged app (portable): open `dist_electron/win-unpacked/FCTA-CBT.exe`
- Build installer (NSIS): `pnpm desktop:package:win`
  - If Windows blocks symlink creation during code signing:
    - Enable Windows Developer Mode (Settings → Privacy & Security → For Developers → On)
    - Or grant “Create symbolic links” to your user (Local Security Policy → Local Policies → User Rights Assignment)
    - Then retry `pnpm desktop:package:win`

## Deploy to GitHub

You can deploy this codebase to GitHub and then use a platform (Vercel/Netlify) or self‑host.

### 1) Install Git (Windows)

- Download and install: https://git-scm.com/download/win
- Reopen your terminal and verify: `git --version`

### 2) Initialize and Push to GitHub

- In project root:
  - `git init`
  - `git add .`
  - `git commit -m "Initial commit: FCTA-CBT"`
  - `git branch -M main`
- Create a new repository on GitHub (web UI):
  - Go to https://github.com/new, name it `FCTA-CBT`, keep it empty (no README/License initially).
- Add remote and push:
  - `git remote add origin https://github.com/<your-username>/FCTA-CBT.git`
  - `git push -u origin main`

If Git prompts for credentials, use your GitHub username and a Personal Access Token (classic) with `repo` scope.

### 3) Optional: Deploy to Vercel

- Go to https://vercel.com/new and import the GitHub repo.
- Framework: auto‑detected (Next.js).
- Environment: Node 18+.
- Vercel builds and deploys on each push. Visit `https://<project>.vercel.app/`.

### 4) Optional: Deploy to Netlify

- Import the GitHub repo.
- Build command: `pnpm build` (or `npm run build`).
- Netlify detects Next.js and configures functions automatically.

## Usage Overview

- Web app:
  - Development: `http://localhost:3200`
  - Production: `http://localhost:3210` (or your chosen port)
  - Roles: `/login?role=trainee`, `/login?role=admin`, `/login?role=superadmin`
- Desktop app:
  - Start standalone server: `pnpm desktop:serve`
  - Open: `dist_electron/win-unpacked/FCTA-CBT.exe`

## Scripts

- `dev` — start Next dev server
- `build` — build Next
- `start` — start Next (CLI)
- `desktop:build` — build Next for desktop
- `desktop:serve` — start standalone server
- `desktop:dev` — run Next dev and Electron together
- `desktop:package:win` — build Windows installer (NSIS)

## Troubleshooting

- Dev noise (`net::ERR_ABORTED`, `?_rsc=`): harmless during Fast Refresh; filtered by `DevConsoleNoiseFilter`.
- Multiple dev servers: ensure only one `next dev` is running.
- Windows PowerShell policies: if scripts are blocked, use direct Node CLI (e.g., `node node_modules/next/dist/bin/next build`).
- Electron install error: if Electron says “failed to install correctly”, run `node node_modules/electron/install.js` to download the binary.

## Project Structure

- `src/app/*` — App Router pages and layouts
- `src/components/*` — UI components (`PWARegistry`, `DevConsoleNoiseFilter`, etc.)
- `src/lib/*` — DB, datasets, and utilities
- `public/sw.js` — Service worker
- `electron/*` — Electron main & preload
- `electron-builder.yml` — Windows packaging config
- `package.json` — scripts for dev/build/start

## License

Proprietary. Do not redistribute without permission.