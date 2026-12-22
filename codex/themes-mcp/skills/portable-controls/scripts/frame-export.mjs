// Serialized into both MCP Apps. Keep this function self-contained.
/** @param {null | ((params: unknown) => Promise<{isError?: boolean}>)} [download] */
export async function exportFrame(render, name, copy, download = null) {
  if (copy) {
    if (!navigator.clipboard?.write || typeof ClipboardItem === "undefined")
      throw Error("Clipboard unavailable. Save the PNG instead.");
    const png = render();
    try {
      await navigator.clipboard.write([new ClipboardItem({ "image/png": png })]);
    } catch {
      await png;
      throw Error("Clipboard blocked. Save the PNG instead.");
    }
    return "Frame copied";
  }
  const blob = await render();
  const movie = blob.type.startsWith("video/webm");
  const filename = (name.replace(/[^a-z0-9_-]+/gi, "-").slice(0, 100) || "frame") + (movie ? ".webm" : ".png");
  if (download) {
    const data = await new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(String(reader.result).split(",")[1]);
      reader.onerror = () => reject(Error("Could not prepare PNG"));
      reader.readAsDataURL(blob);
    });
    const result = await download({ contents: [{ type: "resource", resource: {
      uri: "file:///" + filename, mimeType: blob.type, blob: data,
    } }] });
    if (result?.isError) throw Error("Download cancelled or blocked");
  } else {
    const link = document.createElement("a");
    link.href = URL.createObjectURL(blob);
    link.download = filename;
    document.body.append(link);
    link.click();
    link.remove();
    setTimeout(() => URL.revokeObjectURL(link.href), 60000);
  }
  return "Download requested";
}
