# RouteWise AI — Cross-Platform Packaging & Signing Guide

## 1. Local Release Build Pipeline (Per Native Host)

1. **Create a clean desktop Python virtual environment** (Python `3.11`):
   ```bash
   python3 -m venv backend/.venv
   backend/.venv/bin/python -m pip install --upgrade pip
   backend/.venv/bin/pip install --only-binary=:all: -r backend/requirements-desktop.txt
   backend/.venv/bin/pip install --only-binary=:all: pyinstaller==6.22.3
   ```
2. **Build the PyInstaller `--onedir` sidecar**:
   ```bash
   backend/.venv/bin/pyinstaller \
     --noconfirm \
     --clean \
     --distpath backend/packaging/dist \
     --workpath backend/packaging/build \
     backend/packaging/routewise-backend.spec
   ```
3. **Stage sidecar and legal notices into `src-tauri/resources/`**:
   ```bash
   npm --prefix frontend ci
   npm --prefix frontend run stage:resources
   ```
   This populates:
   - `src-tauri/resources/sidecar/routewise-backend/` (`routewise-backend` / `routewise-backend.exe` + `_internal/`)
   - `src-tauri/resources/legal/` (`LICENSE`, `NOTICE`, `THIRD_PARTY_LICENSES.md`)
4. **Build the Tauri desktop installers**:
   ```bash
   npm --prefix frontend run tauri build -- --bundles <platform-bundles>
   ```

---

## 2. Automated CI Pipeline (`.github/workflows/release-desktop.yml`)

- Triggered **exclusively via `workflow_dispatch`** (never publishes to GitHub Releases automatically).
- Matrix runners:
  - `macos-15` (`aarch64-apple-darwin` -> `app,dmg`)
  - `macos-15-intel` (`x86_64-apple-darwin` -> `app,dmg`)
  - `windows-latest` (`x86_64-pc-windows-msvc` -> `msi,nsis`)
  - `windows-11-arm` (`aarch64-pc-windows-msvc` -> `nsis`)
  - `ubuntu-22.04` (`x86_64-unknown-linux-gnu` -> `deb,appimage`)
  - `ubuntu-24.04-arm` (`aarch64-unknown-linux-gnu` -> `deb`)
- Each job runs PyInstaller in a clean venv, smoke-tests the frozen sidecar binary, audits `dist-desktop`, staged resources, and `resources/legal` notices, runs `pytest` in a separate test venv and `cargo test`, builds installers, computes `SHA256SUMS-<platform_id>.txt`, and uploads installers + checksums + build/test logs as workflow artifacts.

---

## 2A. Release Validation Checklist & Platform Status

| Target | Build Validation | Runtime Validation Status |
| :--- | :--- | :--- |
| `macos-arm64` (`aarch64-apple-darwin`) | Built locally (`.dmg` + `.app.zip`), SHA-256 verified | Sidecar lifecycle, `otool -L` (72 Mach-O binaries, 0 dev paths), `hdiutil verify`, DMG copy & clean launch/quit verified (`trains_routes=201`); full interactive GUI walkthrough pending |
| `macos-x64` (`x86_64-apple-darwin`) | Workflow configured (`macos-15-intel`) | Pending `workflow_dispatch` CI run and Intel macOS QA |
| `windows-x64` (`x86_64-pc-windows-msvc`) | Workflow configured (`windows-latest`) | Pending `workflow_dispatch` CI run and Windows x64 QA |
| `windows-arm64` (`aarch64-pc-windows-msvc`) | Workflow configured (`windows-11-arm`) | Pending `workflow_dispatch` CI run and Windows ARM64 QA |
| `linux-x64` (`x86_64-unknown-linux-gnu`) | Workflow configured (`ubuntu-22.04`) | Pending `workflow_dispatch` CI run and Linux x64 QA |
| `linux-arm64` (`aarch64-unknown-linux-gnu`) | Workflow configured (`ubuntu-24.04-arm`) | Pending `workflow_dispatch` CI run and Linux ARM64 QA |

On macOS after installing from the `.dmg`, sidecar startup and shutdown logs can be inspected at `~/Library/Logs/ai.routewise.desktop/sidecar-stderr.log`.

---

## 3. Code Signing & Notarization Requirements

### macOS (`Developer ID Application` + Notarization)
1. **Do NOT use `com.apple.security.cs.disable-library-validation` (`backend/packaging/entitlements.plist`) in production.** That entitlement is solely for local ad-hoc testing.
2. Sign every nested Mach-O binary (`*.so`, `*.dylib`, `Python.framework` binaries, `routewise-backend`) **bottom-up** using the same `Developer ID Application` identity with `--options runtime --timestamp`, then sign `RouteWise AI.app`:
   ```bash
   IDENTITY="Developer ID Application: <Your Name / Org> (<TEAM_ID>)"
   APP="RouteWise AI.app"

   find "$APP/Contents/Resources/sidecar/routewise-backend" -type f \( -name "*.so" -o -name "*.dylib" -o -name "Python" \) -print0 | \
     xargs -0 -I{} codesign --force --options runtime --timestamp --sign "$IDENTITY" "{}"

   codesign --force --options runtime --timestamp --sign "$IDENTITY" \
     "$APP/Contents/Resources/sidecar/routewise-backend/routewise-backend"

   codesign --force --options runtime --timestamp --sign "$IDENTITY" "$APP"
   codesign --verify --deep --strict --verbose=2 "$APP"
   ```
3. Recreate and sign the `.dmg`, submit to Apple Notary service, and staple:
   ```bash
   xcrun notarytool submit "RouteWise-AI-0.1.0-macos-arm64.dmg" \
     --keychain-profile "AC_PASSWORD" --wait
   xcrun stapler staple "RouteWise-AI-0.1.0-macos-arm64.dmg"
   ```
4. Note: Tauri's `bundle.resources` copy dereferences `Python.framework` symlinks (`Versions/Current`). If `codesign` or `notarytool` requires standard macOS framework symlinks inside `_internal/Python.framework`, restore the framework symlinks (`Versions/Current -> 3.11`, top-level `Python -> Versions/Current/Python`, `Resources -> Versions/Current/Resources`) inside `$APP/Contents/Resources/sidecar/routewise-backend/_internal/` before bottom-up signing.

### Windows (`Authenticode` Signing)
- Obtain an EV or OV Code Signing certificate (or Azure Trusted Signing / hardware HSM token).
- Sign both the bundled sidecar binary (`routewise-backend.exe`) before `stage:resources` and the main executable / NSIS `.exe` / `.msi` installer via `signtool.exe`:
  ```powershell
  signtool sign /fd SHA256 /tr http://timestamp.digicert.com /td SHA256 /a "RouteWise-AI-setup.exe"
  ```
- Unsigned Windows installers trigger Microsoft Defender SmartScreen warnings until signed and reputation-established.

### Linux
- Distribute `.deb` and `.AppImage` alongside published `SHA256SUMS-*.txt` checksums (and optionally GPG-sign `.deb` repositories or `.asc` checksum manifests).
