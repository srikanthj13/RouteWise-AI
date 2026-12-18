<div align="center">

<a href="https://github.com/srikanthj13/RouteWise-AI">
  <img src="./assets/banner.svg" alt="RouteWise AI — Standalone Encrypted Desktop Travel Decision Engine" width="100%" />
</a>

<br /><br />

# RouteWise AI

**A standalone, privacy-first desktop travel decision engine built with Tauri 2, React 18, FastAPI, and per-profile SQLCipher 4 encryption.**

Compare multi-modal routes (trains, flights, buses, and transfers), score trade-offs with Pareto optimization, generate personalized itineraries, and keep every profile, saved journey, and avatar locked inside an isolated local encrypted vault — with **zero cloud accounts, zero email/OTP logins, and zero analytics or tracking telemetry**.

<p>
  <img src="https://img.shields.io/badge/Version-0.1.0--pre-0f766e?style=for-the-badge" alt="Version 0.1.0 pre-release" />
  <a href="./LICENSE">
    <img src="https://img.shields.io/badge/License-Apache--2.0-7c3aed?style=for-the-badge" alt="Apache 2.0 License" />
  </a>
  <img src="https://img.shields.io/badge/Tauri%202-Rust-d97706?style=for-the-badge&logo=tauri&logoColor=white" alt="Tauri 2 + Rust" />
  <img src="https://img.shields.io/badge/React%2018-Vite%205-0284c7?style=for-the-badge&logo=react&logoColor=white" alt="React 18 + Vite 5" />
  <img src="https://img.shields.io/badge/Sidecar-FastAPI%20%7C%20Python%203.11-059669?style=for-the-badge&logo=fastapi&logoColor=white" alt="FastAPI + Python 3.11 Sidecar" />
  <img src="https://img.shields.io/badge/Vault-SQLCipher%204%20%7C%20Argon2id-4338ca?style=for-the-badge" alt="SQLCipher 4 + Argon2id" />
</p>

<p>
  <a href="#features">Features</a> &nbsp;·&nbsp;
  <a href="#screenshots">Screenshots</a> &nbsp;·&nbsp;
  <a href="#architecture">Architecture</a> &nbsp;·&nbsp;
  <a href="#installation--platform-support">Installation &amp; OS Support</a> &nbsp;·&nbsp;
  <a href="#development--build">Development</a> &nbsp;·&nbsp;
  <a href="#security-model">Security</a> &nbsp;·&nbsp;
  <a href="#license-and-attribution">License</a>
</p>

</div>

---

## Features

<table>
  <tr>
    <td width="50%" valign="top">
      <h3>🧭 Multi-Modal Travel Intelligence</h3>
      <ul>
        <li><strong>Route Comparison:</strong> Evaluates train corridors (via bundled <code>db_trains.json</code> catalog), flights, buses, and multimodal transfers side-by-side.</li>
        <li><strong>Pareto Strategy Scoring:</strong> Rank journeys by <em>Balanced</em>, <em>Fast</em>, or <em>Affordable</em> preferences with transparent decision indices.</li>
        <li><strong>Financial &amp; Carbon Insights:</strong> Breakdown of estimated transit fares, door-to-door timing, and corridor CO₂ savings comparisons.</li>
        <li><strong>Personalized Itineraries:</strong> Offline deterministic day-by-day 1–14 day itinerary synthesis, culinary radar highlights, and Leaflet route visualization.</li>
      </ul>
    </td>
    <td width="50%" valign="top">
      <h3>🔐 Isolated Encrypted Desktop Profiles</h3>
      <ul>
        <li><strong>Minimal Profile Picker:</strong> Streaming-inspired <em>&ldquo;Who's using RouteWise?&rdquo;</em> grid with profile tiles, password unlock, and friction-free profile creation.</li>
        <li><strong>Strict Per-Profile Vaults:</strong> Every profile gets its own encrypted <code>SQLCipher 4</code> database (<code>profile.db</code>) for saved journeys, itineraries, and cached searches.</li>
        <li><strong>Encrypted Profile Media:</strong> Profile photos are encrypted on disk with <code>XChaCha20-Poly1305</code> and AAD-bound to the owning profile &amp; avatar ID.</li>
        <li><strong>Local-First &amp; Private:</strong> Zero cloud database, zero Brevo/email OTP, and zero browser <code>localStorage</code> token/auth storage.</li>
      </ul>
    </td>
  </tr>
</table>

---

## Screenshots

All screenshots below were captured from the compiled RouteWise AI desktop frontend backed by the live FastAPI + SQLCipher 4 sidecar.

<table>
  <tr>
    <td width="50%" align="center" valign="top">
      <img src="./assets/screenshots/profile-selector.png" alt="RouteWise AI Desktop — Netflix-style Profile Selector" width="100%" />
      <br />
      <sub><strong>Profile Selector Gate</strong> — Minimal centered profile picker with <code>Add Profile</code> tile.</sub>
    </td>
    <td width="50%" align="center" valign="top">
      <img src="./assets/screenshots/profile-unlock.png" alt="RouteWise AI Desktop — Profile Password Unlock" width="100%" />
      <br />
      <sub><strong>Password Unlock Screen</strong> — Selected profile avatar with Argon2id vault unlock.</sub>
    </td>
  </tr>
  <tr>
    <td width="50%" align="center" valign="top">
      <img src="./assets/screenshots/route-dashboard.png" alt="RouteWise AI Desktop — Multi-Modal Route Comparison Dashboard" width="100%" />
      <br />
      <sub><strong>Route Comparison Dashboard</strong> — Multi-modal scoring, fares, duration, and corridor CO₂ analysis.</sub>
    </td>
    <td width="50%" align="center" valign="top">
      <img src="./assets/screenshots/saved-trips.png" alt="RouteWise AI Desktop — Profile-Scoped Saved Journeys" width="100%" />
      <br />
      <sub><strong>Saved Journeys Vault</strong> — Saved trips persisted inside the active profile's encrypted database.</sub>
    </td>
  </tr>
  <tr>
    <td colspan="2" align="center">
      <img src="./assets/screenshots/profile-settings.png" alt="RouteWise AI Desktop — Local Profile Vault Settings" width="76%" />
      <br />
      <sub><strong>Local Profile Management</strong> — Update display name, upload encrypted avatars, lock/switch profiles, or permanently delete isolated profile storage.</sub>
    </td>
  </tr>
</table>

---

## Architecture

RouteWise AI separates untrusted UI rendering, cryptographic key custody, backend computation, and storage across strict OS and process boundaries:

<div align="center">
  <img src="./assets/architecture.svg" alt="RouteWise AI Architecture — Tauri 2 WebView, Rust Security Core, Bundled FastAPI Sidecar, and Isolated SQLCipher Vaults" width="100%" />
</div>

### Component Breakdown

| Layer | Technologies | Responsibilities |
| :--- | :--- | :--- |
| **Desktop Shell** | Tauri 2, Rust (`vault.rs`, `crypto.rs`, `proxy.rs`, `sidecar.rs`) | Spawns bundled PyInstaller sidecar, enforces loopback-only dynamic port + ephemeral `X-RouteWise-Sidecar-Token`, derives KDF keys, manages `DEK` memory with `ZeroizeOnDrop`. |
| **Presentation UI** | React 18, Vite 5, Tailwind CSS, Framer Motion, Three.js, Leaflet | Renders desktop views (`DesktopVaultGate.jsx`, Dashboard, Saved Trips, Profile Settings) strictly over allowlisted Tauri IPC commands (`backendBridge.js`). |
| **Sidecar Runtime** | FastAPI, Uvicorn, Pydantic v2, Python 3.11 (PyInstaller `--onedir`) | Listens on `127.0.0.1:0` with `Host` + token validation, receives locked/unlocked DB keys solely via private NDJSON `stdin` pipe, executes route & itinerary engines. |
| **Encrypted Storage** | `SQLCipher 4` (`sqlcipher3`), SQLite (`app_meta.db`), `XChaCha20-Poly1305` | Stores non-sensitive picker summaries in `shared/app_meta.db` and isolates each profile's journeys, caches, wrapped DEK, and encrypted photos under `profiles/<profile_id>/`. |

---

## Installation & Platform Support

> [!IMPORTANT]
> **Release Availability Status (`v0.1.0`)**
> - **No public GitHub Release binaries are published yet.**
> - **macOS Apple Silicon (`arm64`)** `.dmg` and `.app.zip` packages have been built and runtime-verified locally (DMG integrity, architecture, resource bundling, and live sidecar startup/shutdown).
> - **macOS Intel, Windows, and Linux** targets are configured in [`.github/workflows/release-desktop.yml`](./.github/workflows/release-desktop.yml) via manual `workflow_dispatch` and await CI runner execution and device QA.

### Target Compatibility Matrix

| Platform | Architecture | Target Format(s) | Status | Notes |
| :--- | :--- | :--- | :--- | :--- |
| **macOS** | Apple Silicon (`arm64`) | `.dmg`, `.app.zip` | **Locally Built & Sidecar-Verified** | Unsigned pre-release (`Developer ID` notarization pending); interactive GUI click-through QA pending. |
| **macOS** | Intel (`x86_64`) | `.dmg`, `.app.zip` | **CI Configured (`macos-15-intel`)** | Pending workflow dispatch and hardware verification. Merged `universal2` omitted because `pydantic_core==2.33.2` ships separate arch wheels. |
| **Windows** | `x86_64` / AMD64 | `.msi`, `.exe` (NSIS) | **CI Configured (`windows-latest`)** | Pending workflow dispatch and Windows QA (Authenticode signing pending). |
| **Windows** | `ARM64` (`aarch64`) | `.exe` (NSIS) | **CI Configured (`windows-11-arm`)** | Pending workflow dispatch and ARM64 QA. WiX v3 MSI omitted on ARM64; NSIS targets ARM64 natively. |
| **Linux** | `x86_64` | `.deb`, `.AppImage` | **CI Configured (`ubuntu-22.04`)** | Pending workflow dispatch and Linux x64 QA. `.deb` dependencies are auto-resolved by Tauri (`libwebkit2gtk-4.1-0`, `libgtk-3-0`, etc.); AppImage requires FUSE (`libfuse2`). |
| **Linux** | `ARM64` (`aarch64`) | `.deb` | **CI Configured (`ubuntu-24.04-arm`)** | Pending workflow dispatch and ARM64 QA. AppImage omitted until `linuxdeploy` ARM64 validation. |

See [`docs/RELEASE_NOTES_v0.1.0.md`](./docs/RELEASE_NOTES_v0.1.0.md) and [`docs/PACKAGING_AND_RELEASE.md`](./docs/PACKAGING_AND_RELEASE.md) for verified SHA-256 checksums, clean install/uninstall behavior, code-signing instructions, and CI pipeline details.

---

## Development & Build

### Prerequisites

- **Rust & Cargo** — Stable toolchain (`rustup` / `cargo --version`)
- **Python 3.11** — Virtual environment matching the CI/PyInstaller target with binary wheels for `sqlcipher3` and `pydantic_core`
- **Node.js 20+ & npm** — Frontend bundling (`vite`) and resource staging
- **Linux System Packages (for Tauri builds):** `libwebkit2gtk-4.1-dev`, `build-essential`, `curl`, `wget`, `file`, `libssl-dev`, `libxdo-dev`, `libayatana-appindicator3-dev`, `librsvg2-dev`, `patchelf` (plus `libfuse2` when bundling AppImage)

### 1. Set Up Python Sidecar Environment

```bash
cd backend
python3 -m venv .venv
source .venv/bin/activate
pip install --upgrade pip
pip install --only-binary=:all: -r requirements-desktop.txt
pip install --only-binary=:all: pyinstaller==6.22.3
```

### 2. Install Frontend & Launch Desktop Development Mode

```bash
npm --prefix frontend ci
npm --prefix frontend run tauri dev
```

### 3. Build a Standalone Release Installer

```bash
# Build native PyInstaller --onedir sidecar
backend/.venv/bin/pyinstaller \
  --noconfirm --clean \
  --distpath backend/packaging/dist \
  --workpath backend/packaging/build \
  backend/packaging/routewise-backend.spec

# Stage sidecar binary & legal notices into src-tauri/resources/
npm --prefix frontend run stage:resources

# Build frontend desktop bundle + Tauri native installers
npm --prefix frontend run tauri build
```

### Automated Test Suites

```bash
# Backend Python, SQLCipher vault & sidecar protocol tests
cd backend && .venv/bin/python -m pytest tests -v

# Rust cryptography, IPC proxy & E2E sidecar/vault tests
cargo test --manifest-path src-tauri/Cargo.toml

# Desktop Vite production bundle build
npm --prefix frontend run build:desktop
```

---

## Security Model

- **Key Derivation & Wrapping:** Passwords never touch disk or Python memory. Rust derives a 256-bit `KEK` via `Argon2id` (`m=64 MiB`, `t=3`, `p=4`) with a 16-byte random salt to wrap the random 256-bit `DEK` using `XChaCha20-Poly1305` (`vault.meta.json`). From the unwrapped `DEK`, Rust derives domain-separated 256-bit subkeys via `HKDF-SHA256`: `sqlcipher-db:v1` (`SQLCipher 4` key), `avatar-aead:v1` (`XChaCha20-Poly1305` encrypted `avatars/*.enc`), and `vault-meta-mac:v1` (`HMAC-SHA256` metadata integrity tag).
- **Progressive Brute-Force Protection:** Failed unlock attempts trigger escalating cooldown backoff (`5s`, `15s`, `30s`) inside `VaultManager`.
- **Zero-Exposure IPC:** The React WebView never learns the sidecar localhost port, `X-RouteWise-Sidecar-Token`, or SQLCipher key (`k_db_hex`). All sidecar logs apply automated regex redaction for bearer tokens, hex database keys, and passwords.
- **Process Lifecycle Watchdog:** The Python sidecar reads control commands from `stdin` and exits cleanly on `shutdown` or parent `EOF` without leaving orphaned background processes.
- **External Network Boundaries (CSP):** Core routing, Pareto scoring, itineraries, and encrypted vaults run offline without accounts or analytics/crash telemetry. When map tiles, highway geometry, web fonts, or About/Team gallery views are rendered, Tauri's Content Security Policy permits direct HTTPS requests only to OpenStreetMap (`tile.openstreetmap.org`), OSRM (`router.project-osrm.org`), Google Fonts (`fonts.googleapis.com` / `fonts.gstatic.com`), and Cloudinary (`res.cloudinary.com`).

---

## Contributing

1. Fork or branch from `main` without committing build artifacts (`release-staging/`, `src-tauri/resources/`, `build-logs/`, `.venv/`).
2. Preserve desktop-only isolation (no web authentication fallbacks, external account telemetry, or browser password storage).
3. Ensure `pytest`, `cargo test`, and `npm --prefix frontend run build:desktop` pass cleanly before opening a pull request.
4. For third-party notices, CI matrix changes, or release signing adjustments, update [`docs/PACKAGING_AND_RELEASE.md`](./docs/PACKAGING_AND_RELEASE.md) and [`THIRD_PARTY_LICENSES.md`](./THIRD_PARTY_LICENSES.md).

---

## License and Attribution

**RouteWise AI** is open-source software licensed under the **Apache License, Version 2.0** (Copyright 2026 Srikanth J.). See [`LICENSE`](./LICENSE) and [`NOTICE`](./NOTICE) for full license text and notices, and [`THIRD_PARTY_LICENSES.md`](./THIRD_PARTY_LICENSES.md) for audited Python, Rust, and npm dependency disclosures.

**Requested Attribution:** If you fork or build derivative projects from this repository, please acknowledge **RouteWise AI** in your `README` or documentation (community attribution request; adds no legal restrictions beyond Apache License 2.0).
