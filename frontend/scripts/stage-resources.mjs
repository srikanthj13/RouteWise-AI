import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const frontendDir = path.resolve(__dirname, "..");
const repoRoot = path.resolve(frontendDir, "..");

const sourceSidecar = path.join(repoRoot, "backend", "packaging", "dist", "routewise-backend");
const destResources = path.join(repoRoot, "src-tauri", "resources");
const destSidecar = path.join(destResources, "sidecar", "routewise-backend");
const destLegal = path.join(destResources, "legal");

const EXCLUDED_NAMES = new Set([".DS_Store", "__pycache__", ".pytest_cache", ".env"]);

function copyTreePreservingLinks(src, dst) {
  const stat = fs.lstatSync(src);
  if (stat.isSymbolicLink()) {
    const target = fs.readlinkSync(src);
    fs.symlinkSync(target, dst);
    return;
  }
  if (stat.isDirectory()) {
    fs.mkdirSync(dst, { recursive: true });
    for (const entry of fs.readdirSync(src)) {
      if (EXCLUDED_NAMES.has(entry) || entry.endsWith(".pyc")) continue;
      copyTreePreservingLinks(path.join(src, entry), path.join(dst, entry));
    }
    return;
  }
  fs.copyFileSync(src, dst);
  if (process.platform !== "win32") {
    fs.chmodSync(dst, stat.mode & 0o777);
  }
}

if (!fs.existsSync(sourceSidecar)) {
  console.error(
    `Missing PyInstaller sidecar directory at ${sourceSidecar}.\n` +
      `Build it first with PyInstaller using backend/packaging/routewise-backend.spec.`
  );
  process.exit(1);
}

fs.rmSync(destSidecar, { recursive: true, force: true });
fs.mkdirSync(path.dirname(destSidecar), { recursive: true });
copyTreePreservingLinks(sourceSidecar, destSidecar);

const exeName = process.platform === "win32" ? "routewise-backend.exe" : "routewise-backend";
const stagedExe = path.join(destSidecar, exeName);
if (!fs.existsSync(stagedExe)) {
  console.error(`Expected sidecar executable missing after staging: ${stagedExe}`);
  process.exit(1);
}
if (process.platform !== "win32") {
  fs.chmodSync(stagedExe, 0o755);
}

fs.rmSync(destLegal, { recursive: true, force: true });
fs.mkdirSync(destLegal, { recursive: true });
for (const file of ["LICENSE", "NOTICE", "THIRD_PARTY_LICENSES.md"]) {
  const srcFile = path.join(repoRoot, file);
  if (fs.existsSync(srcFile)) {
    fs.copyFileSync(srcFile, path.join(destLegal, file));
  }
}

console.log(`Staged sidecar -> ${destSidecar}`);
console.log(`Staged legal notices -> ${destLegal}`);
