// Serve the browser workers and English OCR data from the app's own origin.
import { copyFileSync, mkdirSync } from "node:fs";
const dest = "public/scanner";
mkdirSync(dest, { recursive: true });
for (const path of [
  "pdfjs-dist/build/pdf.worker.min.mjs",
  "tesseract.js/dist/worker.min.js",
  "tesseract.js-core/tesseract-core-lstm.wasm.js",
  "@tesseract.js-data/eng/4.0.0_best_int/eng.traineddata.gz",
])
  copyFileSync("node_modules/" + path, dest + "/" + path.split("/").pop());
