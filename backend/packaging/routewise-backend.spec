# -*- mode: python ; coding: utf-8 -*-
"""
PyInstaller --onedir build specification for the RouteWise AI desktop sidecar.
Excludes MongoDB/Web drivers, tests, .env files, and developer artifacts.
"""

from pathlib import Path
from PyInstaller.utils.hooks import collect_data_files

spec_dir = Path(SPECPATH).resolve()
backend_dir = spec_dir.parent

datas = [
    (str(backend_dir / "app" / "db_trains.json"), "app"),
]
datas += collect_data_files("certifi")

hiddenimports = [
    "app.main_desktop",
    "app.core.logging_desktop",
    "app.desktop_protocol",
    "app.db.sqlite_app",
    "app.db.sqlcipher_vault",
    "sqlcipher3",
    "sqlcipher3.dbapi2",
    "uvicorn.logging",
    "uvicorn.loops.auto",
    "uvicorn.loops.asyncio",
    "uvicorn.protocols.http.auto",
    "uvicorn.protocols.http.h11_impl",
    "uvicorn.lifespan.on",
    "pydantic_core",
    "httpx",
]

excludes = [
    "motor",
    "pymongo",
    "dnspython",
    "pytest",
    "_pytest",
    "pygments",
    "tkinter",
    "test",
    "tests",
]

a = Analysis(
    [str(backend_dir / "app" / "main_desktop.py")],
    pathex=[str(backend_dir)],
    binaries=[],
    datas=datas,
    hiddenimports=hiddenimports,
    hookspath=[],
    hooksconfig={},
    runtime_hooks=[],
    excludes=excludes,
    noarchive=False,
)

pyz = PYZ(a.pure)

exe = EXE(
    pyz,
    a.scripts,
    [],
    exclude_binaries=True,
    name="routewise-backend",
    debug=False,
    bootloader_ignore_signals=False,
    strip=False,
    upx=False,
    console=True,
)

coll = COLLECT(
    exe,
    a.binaries,
    a.datas,
    strip=False,
    upx=False,
    name="routewise-backend",
)
