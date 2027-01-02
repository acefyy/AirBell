// Rasterize on the device so only the visible page can be sent to cloud AI.
export async function renderPage(
  file: File,
  page: number,
  canvas: HTMLCanvasElement,
) {
  if (/\.pdf$/i.test(file.name)) {
    const pdf = await import("pdfjs-dist");
    pdf.GlobalWorkerOptions.workerSrc = "/scanner/pdf.worker.min.mjs";
    const task = pdf.getDocument({
      data: await file.arrayBuffer(),
      maxImageSize: 24000000,
    });
    try {
      const doc = await task.promise;
      const sheet = await doc.getPage(page);
      const box = sheet.getViewport({ scale: 1 });
      const viewport = sheet.getViewport({
        scale: 2000 / Math.max(box.width, box.height),
      });
      canvas.width = viewport.width;
      canvas.height = viewport.height;
      await sheet.render({ canvas, viewport }).promise;
      return doc.numPages;
    } finally {
      await task.destroy();
    }
  }
  const image = await createImageBitmap(file);
  try {
    const scale = Math.min(2, 2000 / Math.max(image.width, image.height));
    canvas.width = image.width * scale;
    canvas.height = image.height * scale;
    const context = canvas.getContext("2d")!;
    context.fillStyle = "white";
    context.fillRect(0, 0, canvas.width, canvas.height);
    context.drawImage(image, 0, 0, canvas.width, canvas.height);
    return 1;
  } finally {
    image.close();
  }
}

export async function readPage(canvas: HTMLCanvasElement, signal: AbortSignal) {
  const { createWorker, PSM } = await import("tesseract.js");
  signal.throwIfAborted();
  const worker = await createWorker("eng", 1, {
    workerPath: "/scanner/worker.min.js",
    corePath: "/scanner/tesseract-core-lstm.wasm.js",
    langPath: "/scanner",
    workerBlobURL: false,
  });
  const stop = () => void worker.terminate();
  signal.addEventListener("abort", stop, { once: true });
  try {
    signal.throwIfAborted();
    await worker.setParameters({ tessedit_pageseg_mode: PSM.SINGLE_BLOCK });
    const result = await worker.recognize(canvas);
    return result.data.text;
  } finally {
    signal.removeEventListener("abort", stop);
    stop();
  }
}
