// Serve the PDF worker from the app's own origin.
import { copyFileSync, mkdirSync } from "node:fs";
const dest = "public/scanner";
mkdirSync(dest, { recursive: true });
copyFileSync(
  "node_modules/pdfjs-dist/build/pdf.worker.min.mjs",
  dest + "/pdf.worker.min.mjs",
);
