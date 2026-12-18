# RouteWise AI Desktop v0.1.0 — Release Notes

RouteWise AI v0.1.0 is the standalone cross-platform desktop release built with Tauri 2, React 18, and a bundled FastAPI + SQLCipher 4 sidecar.

## Highlights

- **Standalone Desktop Application:** Single self-contained desktop app with no web account backend, no email login, no OTP verification, no Brevo integration, and no MongoDB dependency.
- **Encrypted Multi-Profile Vaults & Selector UI:**
  - Netflix-style centered profile picker (`"Who's using RouteWise?"`) with rounded-square avatar tiles (encrypted uploaded photo or color-accented initials fallback), `"Add Profile"` tile, minimal unlock prompt, and minimal profile creation flow.
  - Create multiple isolated local profiles protected by passwords (`Argon2id` KDF + `XChaCha20-Poly1305` authenticated key wrapping).
  - Per-profile encrypted `SQLCipher 4` databases (`profile.db`) storing saved trips, itineraries, and profile-scoped route search caches.
  - Per-profile encrypted profile photos (`avatars/*.enc` under `XChaCha20-Poly1305` with profile/avatar AAD binding).
  - Progressive unlock rate limiting, profile locking, and instant switching.
- **Desktop Profile Management:**
  - Update profile display name, upload/replace encrypted profile photo, or permanently delete a profile with explicit `DELETE` confirmation (preserving all other local profiles).
- **Local-First Travel Intelligence:**
  - Offline multi-modal route comparison across Indian trains (`db_trains.json`), flights, buses, and multimodal transfers with Pareto scoring, CO2 estimates, financial modeling, culinary radar, and 1–14 day itineraries.
- **Defense-in-Depth IPC Security:**
  - Loopback-only dynamic-port sidecar (`127.0.0.1:0`), Rust-only `X-RouteWise-Sidecar-Token`, strict `Host` validation, persistent NDJSON `stdin` parent-death watchdog, and automatic secret redaction in logs.

## Architecture & OS Compatibility

| Platform | Architecture | Target Formats | Validation Status |
| :--- | :--- | :--- | :--- |
| macOS | Apple Silicon (`arm64` / `aarch64`) | `.dmg`, `.app.zip` | Built & sidecar/DMG verified locally on `arm64` |
| macOS | Intel (`x86_64`) | `.dmg`, `.app.zip` | Configured via `macos-15-intel` CI workflow (pending runner execution) |
| Windows | `x86_64` / AMD64 | `.msi`, `.exe` (NSIS) | Configured via `windows-latest` CI workflow (pending runner execution) |
| Windows | `ARM64` (`aarch64`) | `.exe` (NSIS) | Configured via `windows-11-arm` CI workflow (pending runner execution; WiX v3 MSI omitted) |
| Linux | `x86_64` | `.deb`, `.AppImage` | Configured via `ubuntu-22.04` CI workflow (pending runner execution) |
| Linux | `ARM64` (`aarch64`) | `.deb` | Configured via `ubuntu-24.04-arm` CI workflow (pending runner execution; AppImage omitted) |

> **macOS Universal Binary Note:** A merged `universal2` macOS binary is omitted in v0.1.0 because `pydantic_core==2.33.2` publishes separate `arm64` and `x86_64` macOS wheels rather than a `universal2` wheel. Dedicated native `arm64` and `x86_64` macOS builds ensure native C/Rust extension compatibility.

## SHA-256 Checksums (Locally Built macOS ARM64 Artifacts)

```text
d3ceef0dc7c38bd0c3c46ed9c8606a8c04224b6f5ab378469e6d9fd2fa823add  RouteWise-AI-0.1.0-macos-arm64.dmg
8e415935485762c86e567076d53a9f79e6434956df08806c925fd61a20989e6e  RouteWise-AI-0.1.0-macos-arm64.app.zip
```

*(Multi-platform checksums for Windows, macOS Intel, and Linux are generated per platform by `.github/workflows/release-desktop.yml` as `SHA256SUMS-<platform_id>.txt`.)*

## Installation Instructions

### macOS (`arm64` / `x86_64`)
1. Download `RouteWise-AI-0.1.0-macos-<arch>.dmg` and verify its SHA-256 checksum (`shasum -a 256 <file>`).
2. Open the DMG and drag **RouteWise AI.app** into `/Applications`.
3. Note for unsigned pre-release builds: Right-click **RouteWise AI.app** -> **Open** (or allow via **System Settings -> Privacy & Security**) until Apple Developer ID notarization is applied.
4. Uninstalling **RouteWise AI.app** from `/Applications` preserves your encrypted user profiles in `~/Library/Application Support/ai.routewise.desktop/` unless manually removed.

### Windows (`x64` / `ARM64`)
1. Download the `.msi` or `-setup.exe` installer matching your architecture (`x64` or `arm64`) and verify its SHA-256 checksum (`Get-FileHash <file> -Algorithm SHA256`).
2. Run the installer (WebView2 runtime is bootstrapped automatically if missing on Windows 10; preinstalled on Windows 11).
3. Uninstalling via Windows **Installed Apps** removes the program binaries while preserving user profile vaults in `%LOCALAPPDATA%\ai.routewise.desktop\` unless manually deleted.

### Linux (`x64` / `ARM64`)
1. **Debian / Ubuntu (`.deb`):**
   ```bash
   sudo apt update
   sudo apt install ./RouteWise-AI_0.1.0_<amd64|arm64>.deb
   ```
   Requires `libwebkit2gtk-4.1-0` and `libgtk-3-0`.
2. **AppImage (`x64`):**
   ```bash
   chmod +x RouteWise-AI_0.1.0_amd64.AppImage
   ./RouteWise-AI_0.1.0_amd64.AppImage
   ```
   If WebKitGTK WebGL/compositing shows blank panes on certain Wayland or NVIDIA drivers, launch with `WEBKIT_DISABLE_DMABUF_RENDERER=1`.
3. Uninstalling the `.deb` or removing the AppImage preserves user vaults in `~/.local/share/ai.routewise.desktop/`.

## Known Limitations

- **Code Signing & Notarization:** Local macOS `arm64` artifacts are unsigned (`Developer ID` / Authenticode certificates are required before public distribution).
- **Physical Device & Cross-Platform QA:** On macOS `arm64`, automated pytest (16 tests), Rust/E2E sidecar tests (24 tests), binary architecture/`otool -L` checks (72 Mach-O binaries), `hdiutil verify`, DMG mount/install, and live sidecar startup/shutdown inside `RouteWise AI.app` (`trains_routes=201`) have been verified. Interactive end-to-end GUI testing across clean machines and installers for macOS `x86_64`, Windows (`x64`/`ARM64`), and Linux (`x64`/`ARM64`) remain unverified until `.github/workflows/release-desktop.yml` is dispatched and tested on target devices.
- **Offline vs. Online Features:** Core route comparison, scoring, itineraries, cost modeling, and encrypted profiles work 100% offline; OpenStreetMap map tiles, OSRM highway geometry, external booking links, Google Fonts, and About/Team Cloudinary portraits require internet access when viewed.
