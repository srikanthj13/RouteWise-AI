# Third-Party Licenses & Attribution Status

This document records the verified third-party software dependencies, external runtime services, and non-code assets referenced in the RouteWise AI Desktop repository.

---

## 1. Frontend Dependencies (`frontend/package.json` & `frontend/package-lock.json`)

`frontend/package.json` declares `"license": "Apache-2.0"`.

### 1.1 Direct Runtime Dependencies

| Package | Declared Range | Locked Version | Verified License (`node_modules/` & `package-lock.json`) |
| :--- | :--- | :--- | :--- |
| `@react-three/drei` | `^9.122.0` | `9.122.0` | `MIT` |
| `@react-three/fiber` | `^8.18.0` | `8.18.0` | `MIT` |
| `@tauri-apps/api` | `^2.13.0` | `2.13.0` | `Apache-2.0 OR MIT` |
| `framer-motion` | `^14.9.0` | `14.9.0` | `MIT` |
| `gsap` | `^3.15.0` | `3.15.0` | `Standard 'no charge' license` (`https://gsap.com/standard-license`) — core `gsap` and `gsap/ScrollTrigger` only |
| `imagesloaded` | `^5.0.0` | `5.0.0` | `MIT` |
| `leaflet` | `^1.9.4` | `1.9.4` | `BSD-2-Clause` (requires copyright/license retention on redistribution) |
| `lucide-react` | `^1.66.0` | `1.66.0` | `ISC` |
| `react` | `^18.3.1` | `18.3.1` | `MIT` |
| `react-dom` | `^18.3.1` | `18.3.1` | `MIT` |
| `react-router-dom` | `^6.30.1` | `6.30.3` | `MIT` |
| `three` | `^0.187.0` | `0.187.0` | `MIT` |

### 1.2 Direct Development Dependencies

| Package | Declared Range | Locked Version | Verified License |
| :--- | :--- | :--- | :--- |
| `@tauri-apps/cli` | `^2.13.1` | `2.13.1` | `Apache-2.0 OR MIT` |
| `@types/imagesloaded` | `^4.1.7` | `4.1.7` | `MIT` |
| `@vitejs/plugin-react` | `^4.7.0` | `4.7.0` | `MIT` |
| `autoprefixer` | `^10.4.21` | `10.5.0` | `MIT` |
| `postcss` | `^8.5.6` | `8.5.10` | `MIT` |
| `tailwindcss` | `^3.4.17` | `3.4.19` | `MIT` |
| `vite` | `^5.4.19` | `5.4.21` | `MIT` |

### 1.3 Verified Transitive Frontend License Resolution

- `webgl-constants@1.1.1` (previously unspecified in `package-lock.json` metadata): verified directly from `frontend/node_modules/webgl-constants/LICENSE` as **MIT License** (`Copyright (c) 2019 Tim van Scherpenzeel`).
- All remaining runtime npm packages use `MIT`, `Apache-2.0`, `ISC`, `BSD-2-Clause` (`leaflet`), `BSD-3-Clause` (`ieee754`), `0BSD` (`tslib`), or `gsap` Standard License.

---

## 2. Backend Desktop Dependencies (`backend/requirements-desktop.txt`)

Verified directly against installed distributions in `backend/.venv` (Python 3.11.15). MongoDB (`motor`, `pymongo`, `dnspython`) and email/OTP dependencies have been removed.

| Package | Pinned Version | Verified License |
| :--- | :--- | :--- |
| `annotated-types` | `0.8.0` | `MIT` |
| `anyio` | `4.16.0` | `MIT` |
| `certifi` | `2026.11.20` | `MPL-2.0` |
| `click` | `8.5.1` | `BSD-3-Clause` |
| `fastapi` | `0.116.1` | `MIT` |
| `h11` | `0.16.0` | `MIT` |
| `httpcore` | `1.0.9` | `BSD-3-Clause` |
| `httpx` | `0.28.1` | `BSD-3-Clause` |
| `idna` | `3.22` | `BSD-3-Clause` |
| `pydantic` | `2.11.7` | `MIT` |
| `pydantic-settings` | `2.10.1` | `MIT` |
| `pydantic_core` | `2.33.2` | `MIT` |
| `python-dotenv` | `1.1.1` | `BSD-3-Clause` |
| `sqlcipher3` | `0.6.5` | `zlib/libpng` (`dist-info/licenses/LICENSE`) + SQLCipher (`BSD-3-Clause`) + statically linked OpenSSL (`Apache-2.0`) |
| `starlette` | `0.47.3` | `BSD-3-Clause` |
| `typing-extensions` | `4.16.0` | `PSF-2.0` |
| `typing-inspection` | `0.4.5` | `MIT` |
| `uvicorn` | `0.35.0` | `BSD-3-Clause` |

**Packaging Tooling (Build-Time):**
- `pyinstaller==6.22.3`: `GPLv2-or-later` with PyInstaller's bootloader exception permitting distribution of standalone applications under non-GPL licenses (`Apache-2.0`).

---

## 3. Rust Desktop Shell Dependencies (`src-tauri/Cargo.toml`)

Verified via `cargo metadata` across `src-tauri/Cargo.lock`:

| Crate | Version | Verified License |
| :--- | :--- | :--- |
| `argon2` | `0.5.3` | `MIT OR Apache-2.0` |
| `base64` | `0.22.1` | `MIT OR Apache-2.0` |
| `chacha20poly1305` | `0.10.1` | `Apache-2.0 OR MIT` |
| `getrandom` | `0.3.4` | `MIT OR Apache-2.0` |
| `hkdf` | `0.12.4` | `MIT OR Apache-2.0` |
| `hmac` | `0.12.1` | `MIT OR Apache-2.0` |
| `reqwest` | `0.12.28` | `MIT OR Apache-2.0` |
| `serde` / `serde_json` | `1.0.230` / `1.0.157` | `MIT OR Apache-2.0` |
| `sha2` | `0.10.9` | `MIT OR Apache-2.0` |
| `subtle` | `2.6.1` | `BSD-3-Clause` |
| `tauri` / `tauri-build` | `2.13.1` / `2.8.1` | `Apache-2.0 OR MIT` |
| `tauri-plugin-opener` | `2.7.3` | `Apache-2.0 OR MIT` |
| `tokio` | `1.54.2` | `MIT` |
| `url` | `2.5.9` | `MIT OR Apache-2.0` |
| `zeroize` | `1.9.2` | `Apache-2.0 OR MIT` |

All transitive Cargo crates resolve to permissive licenses (`MIT`, `Apache-2.0`, `BSD-3-Clause`, `Zlib`, `ISC`, `MPL-2.0`, `Unicode-3.0`, `Unlicense`, `0BSD`, `CC0-1.0`) or `LGPL-2.1-or-later` dual-licensed `MIT OR Apache-2.0 OR LGPL-2.1-or-later`.

---

## 4. External Services & Non-Code Assets

### 4.1 External Network Services (Optional / Runtime)
- **OpenStreetMap Tiles** (`https://tile.openstreetmap.org/{z}/{x}/{y}.png`): Renders `© OpenStreetMap contributors`; verify OSM Tile Usage Policy compliance for large-scale distribution.
- **OSRM Public Routing** (`https://router.project-osrm.org/`): Used client-side for optional bus road-geometry display with graceful offline fallback.
- **Google Fonts / Cloudinary CDN**: `Manrope`, `Roboto`, `Space Grotesk` and About/Team remote images load remotely when online; desktop builds exclude the unreferenced 495 MB `frontend/public/{gallery,trail-images,team}` PNGs via `vite.config.desktop.js`.

### 4.2 Local Datasets & Assets
- `backend/app/db_trains.json`: Bundled offline Indian rail schedule dataset; origin/redistribution rights should be documented prior to public binary distribution.
- `frontend/public/{favicons,*.png,*.ico,site.webmanifest}` and `src-tauri/icons/`: Application icons bundled into installers.
- `LICENSE`, `NOTICE`, and `THIRD_PARTY_LICENSES.md` are staged into `Contents/Resources/legal/` (macOS) and the application `legal/` resource directory on Windows/Linux.
