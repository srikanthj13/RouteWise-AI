import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";
import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PUBLIC_ROOT = path.resolve(__dirname, "./public");
const CURATED_PUBLIC_FILES = [
  "apple-touch-icon.png",
  "favicon-16x16.png",
  "favicon-32x32.png",
  "favicon.ico",
  "favicon.png",
  "site.webmanifest",
];
const CURATED_PUBLIC_DIRS = ["favicons", "gallery"];

const CONTENT_TYPES = {
  ".png": "image/png",
  ".webp": "image/webp",
  ".ico": "image/x-icon",
  ".webmanifest": "application/manifest+json",
  ".json": "application/json",
  ".svg": "image/svg+xml",
};

function collectCuratedPublicAssets() {
  const assets = [];

  for (const relPath of CURATED_PUBLIC_FILES) {
    const absPath = path.join(PUBLIC_ROOT, relPath);
    if (fs.existsSync(absPath) && fs.statSync(absPath).isFile()) {
      assets.push({ fileName: relPath, absPath });
    }
  }

  for (const dirName of CURATED_PUBLIC_DIRS) {
    const dirAbs = path.join(PUBLIC_ROOT, dirName);
    if (!fs.existsSync(dirAbs) || !fs.statSync(dirAbs).isDirectory()) continue;

    for (const entry of fs.readdirSync(dirAbs, { withFileTypes: true })) {
      if (!entry.isFile() || entry.name.startsWith(".")) continue;
      if (dirName === "gallery" && !entry.name.toLowerCase().endsWith(".webp")) {
        continue;
      }
      assets.push({
        fileName: `${dirName}/${entry.name}`,
        absPath: path.join(dirAbs, entry.name),
      });
    }
  }

  return assets;
}

/**
 * Ensures index.html resolves the desktop entrypoint (`src/main-desktop.jsx`).
 */
function desktopHtmlEntryPlugin() {
  return {
    name: "routewise-desktop-html-entry",
    transformIndexHtml: {
      order: "pre",
      handler(html) {
        return html.replace(
          'src="/src/main.jsx"',
          'src="/src/main-desktop.jsx"'
        );
      },
    },
  };
}

/**
 * Copies and serves only verified icon/manifest files and optimized gallery WebP
 * assets for desktop bundles so unreferenced directories never bloat installers.
 */
function desktopCuratedPublicAssets() {
  const assets = collectCuratedPublicAssets();
  const assetByUrlPath = new Map(
    assets.map((item) => [`/${item.fileName}`, item.absPath])
  );

  return {
    name: "routewise-desktop-curated-assets",
    configureServer(server) {
      server.middlewares.use((req, res, next) => {
        const reqPath = (req.url || "").split("?")[0];
        const absPath = assetByUrlPath.get(reqPath);
        if (!absPath) {
          next();
          return;
        }
        const ext = path.extname(absPath).toLowerCase();
        if (CONTENT_TYPES[ext]) {
          res.setHeader("Content-Type", CONTENT_TYPES[ext]);
        }
        fs.createReadStream(absPath).pipe(res);
      });
    },
    generateBundle() {
      for (const { fileName, absPath } of assets) {
        this.emitFile({
          type: "asset",
          fileName,
          source: fs.readFileSync(absPath),
        });
      }
    },
  };
}

export default defineConfig({
  plugins: [
    react(),
    desktopHtmlEntryPlugin(),
    desktopCuratedPublicAssets(),
  ],
  base: "./",
  publicDir: false,
  define: {
    "import.meta.env.VITE_APP_TARGET": JSON.stringify("desktop"),
  },
  resolve: {
    alias: {
      "@": path.resolve(__dirname, "./src"),
      "@dashboard": path.resolve(__dirname, "./Dashboard"),
    },
  },
  clearScreen: false,
  server: {
    port: 1420,
    strictPort: true,
    watch: {
      ignored: ["**/src-tauri/**"],
    },
  },
  build: {
    outDir: "dist-desktop",
    emptyOutDir: true,
  },
});
