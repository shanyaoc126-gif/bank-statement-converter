import { copyFileSync, existsSync, mkdirSync } from "node:fs";
import { join } from "node:path";

// Copies the PDF.js worker next to the engine resources the platform's
// copy-pdf-assets.mjs already ships, so the tool can point workerSrc at a
// same-origin file. Runs from the prebuild/predev chain in package.json.
const root = process.cwd();
const packageRoot = join(root, "node_modules", "pdfjs-dist");
const targetDir = join(root, "public", "pdfjs");

for (const candidate of ["build/pdf.worker.min.mjs", "legacy/build/pdf.worker.min.mjs"]) {
  const source = join(packageRoot, candidate);
  if (existsSync(source)) {
    mkdirSync(targetDir, { recursive: true });
    copyFileSync(source, join(targetDir, "pdf.worker.min.mjs"));
    console.log(`PDF worker copied from pdfjs-dist/${candidate}`);
    process.exit(0);
  }
}
throw new Error("pdf.worker.min.mjs not found under node_modules/pdfjs-dist");
