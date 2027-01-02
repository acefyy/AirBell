// Rasterize on the device so only the visible page can be sent to cloud AI.
export async function renderPage(
  file: File,
  page: number,
  canvas: HTMLCanvasElement,
  signal: AbortSignal,
) {
  if (
    file.size > 8 * 1024 * 1024 ||
    !/\.(png|jpe?g|webp|pdf)$/i.test(file.name)
  )
    throw Error("Invalid attachment");
  if (/\.pdf$/i.test(file.name)) {
    const pdf = await import("pdfjs-dist");
    signal.throwIfAborted();
    pdf.GlobalWorkerOptions.workerSrc = "/scanner/pdf.worker.min.mjs";
    const task = pdf.getDocument({
      data: await file.arrayBuffer(),
      maxImageSize: 24000000,
    });
    try {
      const doc = await task.promise;
      const sheet = await doc.getPage(page);
      signal.throwIfAborted();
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
    signal.throwIfAborted();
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
