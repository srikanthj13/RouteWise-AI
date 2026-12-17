# Third-Party Licenses & Attribution Status

This document records the verified third-party software dependencies, external runtime services, and non-code assets referenced in the RouteWise AI repository, along with items that still require verification before distributing desktop installers.

> **Verification Scope Note:**
> In the current repository state, `frontend/node_modules/` and `backend/.venv/` are not installed locally, and no Python lockfile (`requirements.lock`, `poetry.lock`, `uv.lock`, or `pyproject.toml`) is present. Consequently:
> - **Frontend npm dependency licenses** below are verified solely from `frontend/package.json` and `frontend/package-lock.json` metadata. Full upstream `LICENSE` notice texts inside `node_modules/` could not be extracted locally.
> - **Backend Python dependency licenses** could **not** be verified against pinned `backend/requirements.txt` installations locally and are flagged for verification in a clean virtual environment.
> - **Non-code assets** are documented strictly from files and URLs present in the repository; uncertain origins are explicitly flagged.

---

## 1. Frontend Dependencies (`frontend/package.json` & `frontend/package-lock.json`)

### 1.1 Direct Runtime Dependencies

| Package | Declared Range | Locked Version | License (`package-lock.json`) | Notes / Verification Status |
| :--- | :--- | :--- | :--- | :--- |
| `@react-three/drei` | `^9.122.0` | `9.122.0` | `MIT` | Verified in `package-lock.json` |
| `@react-three/fiber` | `^8.18.0` | `8.18.0` | `MIT` | Verified in `package-lock.json` |
| `framer-motion` | `^14.9.0` | `14.9.0` | `MIT` | Verified in `package-lock.json` |
| `gsap` | `^3.15.0` | `3.15.0` | `Standard 'no charge' license: https://gsap.com/standard-license.` | **Special license**: Review GSAP Standard License terms for your specific desktop distribution model (verified imports in source: core `gsap` in `circular-gallery.tsx`, and core `gsap` + `gsap/ScrollTrigger` in `staggered-grid.tsx`). |
| `imagesloaded` | `^5.0.0` | `5.0.0` | `MIT` | Verified in `package-lock.json` |
| `leaflet` | `^1.9.4` | `1.9.4` | `BSD-2-Clause` | Verified in `package-lock.json`; requires copyright/license retention on redistribution. |
| `lucide-react` | `^1.66.0` | `1.66.0` | `ISC` | Verified in `package-lock.json` |
| `react` | `^18.3.1` | `18.3.1` | `MIT` | Verified in `package-lock.json` |
| `react-dom` | `^18.3.1` | `18.3.1` | `MIT` | Verified in `package-lock.json` |
| `react-router-dom` | `^6.30.1` | `6.30.3` | `MIT` | Verified in `package-lock.json` |
| `three` | `^0.187.0` | `0.187.0` | `MIT` | Verified in `package-lock.json` |

### 1.2 Direct Development Dependencies

| Package | Declared Range | Locked Version | License (`package-lock.json`) | Notes |
| :--- | :--- | :--- | :--- | :--- |
| `@types/imagesloaded` | `^4.1.7` | `4.1.7` | `MIT` | Dev dependency |
| `@vitejs/plugin-react` | `^4.7.0` | `4.7.0` | `MIT` | Dev dependency |
| `autoprefixer` | `^10.4.21` | `10.5.0` | `MIT` | Dev dependency |
| `postcss` | `^8.5.6` | `8.5.10` | `MIT` | Dev dependency |
| `tailwindcss` | `^3.4.17` | `3.4.19` | `MIT` | Dev dependency |
| `vite` | `^5.4.19` | `5.4.21` | `MIT` | Dev dependency |

### 1.3 Transitive Frontend Dependencies Summary (`frontend/package-lock.json`)

Out of **267** total package entries in `frontend/package-lock.json` (**95** runtime entries, **172** dev entries):

- **Runtime entries by `package-lock.json` license field:**
  - `MIT`: 81 entries
  - `Apache-2.0`: 5 entries (`@dimforge/rapier3d-compat@0.12.0`, `@mediapipe/tasks-vision@0.10.17`, `draco3d@1.5.9`, `hls.js@1.7.4`, `promise-worker-transferable@1.0.4`)
  - `ISC`: 4 entries (`anymatch`, `glob-parent`, `lru-cache`, `which` — check exact scope when `node_modules` is installed)
  - `BSD-2-Clause`: 1 entry (`leaflet@1.9.4`, direct)
  - `BSD-3-Clause`: 1 entry (`ieee754@1.2.1`)
  - `0BSD`: 1 entry (`tslib@2.9.1`)
  - `Standard 'no charge' license: https://gsap.com/standard-license.`: 1 entry (`gsap@3.15.0`, direct)
  - **Unspecified in `package-lock.json`**: 1 entry (`webgl-constants@1.1.1`, pulled in by `detect-gpu`) — **NEEDS VERIFICATION** once `npm ci` is run in `frontend/`.
- **Dev entries by `package-lock.json` license field:**
  - `MIT`: 157 entries
  - `ISC`: 10 entries
  - `Apache-2.0`: 3 entries (`baseline-browser-mapping@2.10.19`, `didyoumean@1.2.2`, `ts-interface-checker@0.1.13`)
  - `BSD-3-Clause`: 1 entry (`source-map-js@1.2.1`)
  - `CC-BY-4.0`: 1 entry (`caniuse-lite@1.0.30001788`, build/dev tooling via `browserslist`/`autoprefixer`)

> **Action Required Before Installer Release:**
> Run `npm ci` in `frontend/` and inspect `node_modules/webgl-constants/` and all bundled runtime packages (`license-checker` or `npm sbom`) to extract full upstream copyright lines and license texts for bundled binary distribution.

---

## 2. Backend Dependencies (`backend/requirements.txt`)

The repository lists the following direct dependencies in `backend/requirements.txt`. Because no `.venv` or Python lockfile is present in the repository, **exact license metadata for these pinned versions and their transitive dependencies has NOT been locally verified** and must be audited in a clean Python 3.11+ virtual environment (for example using `pip-licenses`).

| Requirement (`backend/requirements.txt`) | Verification Status |
| :--- | :--- |
| `fastapi==0.116.1` | **Needs verification** in clean `.venv` (no `.venv` or lockfile in repo) |
| `uvicorn[standard]==0.35.0` | **Needs verification** in clean `.venv` (includes `[standard]` extras & transitive packages) |
| `pydantic==2.11.7` | **Needs verification** in clean `.venv` |
| `pydantic-settings==2.10.1` | **Needs verification** in clean `.venv` |
| `motor==3.7.1` | **Needs verification** in clean `.venv` (intended to be replaced before desktop packaging) |
| `python-dotenv==1.1.1` | **Needs verification** in clean `.venv` |
| `httpx==0.28.1` | **Needs verification** in clean `.venv` |
| `python-multipart==0.0.33` | **Needs verification** in clean `.venv` |
| `dnspython>=2.6.0` | **Needs verification** in clean `.venv` (intended to be removed if MongoDB/Motor is removed) |
| `certifi>=2024.7.4` | **Needs verification** in clean `.venv` |

> **Action Required Before Installer Release:**
> Create a clean Python environment from the desktop requirements set, run `pip-licenses --with-authors --with-license-file`, and include verified Python runtime + PyInstaller/bootloader license notices in this file.

---

## 3. Fonts & External Runtime Services

### 3.1 Fonts (Referenced via Remote Google Fonts CSS `@import`, Not Bundled in Repo)

| Font Family | Source Reference in Repo | Local Bundling Status | Verification Status |
| :--- | :--- | :--- | :--- |
| `Manrope` (400, 500, 600, 700, 800) | `frontend/src/index.css:1` (`fonts.googleapis.com`) | Not bundled | **Needs verification**: If downloaded and bundled locally for offline desktop use, verify and include its upstream font license file (typically SIL Open Font License, to be confirmed from the downloaded font package). |
| `Roboto` (300) | `frontend/src/components/ui/kinetic-text-loader.tsx:24` (`fonts.googleapis.com`) | Not bundled | **Needs verification**: Same as above if bundled locally. |
| `Space Grotesk` (300, 500, 700) | `frontend/src/components/ui/morph-text.tsx:117` (`fonts.googleapis.com`) | Not bundled | **Needs verification**: Same as above if bundled locally. |

### 3.2 External Map, Routing & API Services (Runtime Network Calls)

| Service | Reference in Repo | Attribution / Terms Status |
| :--- | :--- | :--- |
| **OpenStreetMap Tiles** (`https://tile.openstreetmap.org/{z}/{x}/{y}.png`) | `frontend/src/components/results/RouteMap.jsx:198-202` | Renders `© OpenStreetMap contributors` attribution in map control. Check OpenStreetMap Tile Usage Policy (`operations.osmfoundation.org/policies/tiles/`) for desktop app User-Agent and rate-limit compliance before shipping installers. |
| **OSRM Public Demo Server** (`https://router.project-osrm.org/...`) | `frontend/src/services/corridorRouting.js:728` | Public OSRM routing endpoint; check OSRM demo server usage policy before shipping a desktop binary that queries it directly. |
| **Cloudinary CDN** (`https://res.cloudinary.com/ruirbbbj/...`) | `frontend/src/config/trailImages.js`, `AboutPage.jsx`, `TeamPage.jsx` | Remote image URLs hosted under account `ruirbbbj`. **Needs verification** for asset provenance and desktop offline packaging. |
| **Brevo Transactional Email API** / **OpenAI API** | `backend/app/services/brevo_email_service.py`, `backend/app/services/ai_service.py` | External API integrations requiring user/deployment credentials; no SDK packages bundled. |

---

## 4. Local Non-Code Assets & Datasets (`frontend/public/`, `backend/app/`)

| Asset / Dataset | Location | Observed Details | Verification Status |
| :--- | :--- | :--- | :--- |
| **Team portraits** (6 PNGs) | `frontend/public/team/` (`J. Srikanth.png`, `j-srikanth.png`, `Pronay Dutta.png`, `pronay-dutta.png`, `P. Sai Teja.png`, `p-sai-teja.png`) | Team member photographs; no embedded license or release file in repo | **Needs verification / Do not bundle blindly**: Confirm consent/permission for redistributing individual portraits in desktop installers, or exclude/replace for desktop packaging. |
| **Trail & Gallery PNGs** (28 PNGs: 14 in `trail-images/`, 14 identical-size files in `gallery/`) | `frontend/public/trail-images/`, `frontend/public/gallery/` | Filenames follow `<name>-<id>-unsplash.png` (e.g., `dilip-poddar-a4KEI6SYy10-unsplash.png`). No license or attribution metadata file in repo. | **Needs verification**: Confirm actual Unsplash origin and whether all photos comply with Unsplash License terms (and whether any depict identifiable individuals/trademarks). Also note ~500 MB combined disk size for desktop installers. |
| **Cloudinary generic-named gallery images** | `frontend/src/config/trailImages.js` (`puri.jpg`, `Group_of_People.jpg`, `Building_on_Water.jpg`, `Stone_Arch.jpg`, `Temple.jpg`, `Person_in_Doorway.jpg`, `Building_and_Crowd.jpg`, `Hills_and_Trees.jpg`, `Building_with_Flag.jpg`) | Loaded remotely from Cloudinary CDN; origin not documented in repo. | **Needs verification**: Origin, photographer, and license status are unknown from repository files. |
| **Favicons & App Icons** | `frontend/public/favicon*.png`, `favicon.ico`, `apple-touch-icon.png`, `frontend/public/favicons/` | Project icons referenced by `index.html` and `site.webmanifest`; no source/license file in repo. | **Needs verification**: Confirm whether created originally by the RouteWise AI authors or derived from third-party icons/graphics. |
| **SVG Logo & Dashboard Icons** | `frontend/Dashboard/Assets/logo.tsx`, `frontend/Dashboard/Assets/icons.tsx` | Inline React SVG components (`Logo`, `WorkspacesIcon`, `SidebarToggleIcon`); no external third-party copyright notice in file. | **Needs verification**: Confirm whether `WorkspacesIcon` / `SidebarToggleIcon` are original or adapted from an icon set. |
| **UI:UX/ & frontend/Pixelated Hover/** | Referenced in `.gitignore` (lines 90-91) and `README.md` (line 232) | **Not present** in this repository directory. | Not bundled in repo; audit separately if ever reintroduced. |
| **Train schedule JSON** (`db_trains.json`) | `backend/app/db_trains.json` | 2,736-line JSON mapping station pairs to train numbers/names/timings/distances; no source/license metadata in repo. | **Needs verification**: Confirm data source and redistribution rights for bundling in a standalone desktop installer. |

---

## 5. Summary of Unresolved Verification Checklist

Before publishing desktop installers or modified binary distributions, resolve each item flagged above:

1. Install frontend dependencies (`npm ci`) and verify `webgl-constants@1.1.1` plus collect exact `LICENSE` texts for all bundled runtime npm packages (notably `leaflet` `BSD-2-Clause` and `gsap` Standard License).
2. Install backend dependencies in a clean Python 3.11+ virtual environment and audit all direct and transitive Python package licenses (plus PyInstaller/runtime bootloader licenses once introduced).
3. Confirm provenance and redistribution permissions for `frontend/public/team/`, `frontend/public/trail-images/`, `frontend/public/gallery/`, `frontend/src/config/trailImages.js` generic-named Cloudinary images, favicons, `Dashboard/Assets/icons.tsx`, and `backend/app/db_trains.json`.
4. Verify OpenStreetMap tile policy and OSRM public server policy compliance for desktop distribution, and collect licenses for any fonts bundled locally for offline use.
