# RouteWise AI Python Sidecar Packaging

## Build Command (macOS Apple Silicon `--onedir`)

From repository root using `backend/.venv`:

```bash
backend/.venv/bin/pyinstaller \
  --noconfirm \
  --clean \
  --distpath backend/packaging/dist \
  --workpath backend/packaging/build \
  backend/packaging/routewise-backend.spec
```

Output directory: `backend/packaging/dist/routewise-backend/` (contains executable `routewise-backend` + `_internal/`).

## Included vs. Excluded Artifacts

- **Included:** `backend/app/main_desktop.py`, `backend/app/db_trains.json`, `certifi` CA roots, and pinned FastAPI/Uvicorn/Pydantic/HTTPX runtime dependencies (`backend/requirements-desktop.txt`).
- **Excluded:** `.env`, `trash/`, `uploads/`, `motor`, `pymongo`, `dnspython`, `pytest`, `tkinter`, and test suites.

## macOS Code Signing Notes

- Per Phase 1.5 validation, ad-hoc signing (`codesign -s - --options runtime`) against PyInstaller `--onedir` fails `dlopen(_internal/Python)` with differing Team IDs unless `com.apple.security.cs.disable-library-validation` (`entitlements.plist`) is applied for **local ad-hoc testing only**.
- Production release builds MUST strip `disable-library-validation` and sign every Mach-O binary inside `_internal/` bottom-up plus the main executable with one consistent `Developer ID Application` Team ID before notarization.

## Cross-Platform Status & Known Limitations

- **Verified:** macOS Apple Silicon (`arm64`, Python 3.11.15, PyInstaller 6.22.3).
- **Not Yet Tested:** Windows (`x86_64`) and Linux (`x86_64`) PyInstaller `--onedir` builds, Windows `CREATE_NO_WINDOW` console suppression, and macOS Intel (`x86_64`) bundles remain unvalidated until CI runners execute those targets.
