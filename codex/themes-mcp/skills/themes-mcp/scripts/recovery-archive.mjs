import { createHash } from "node:crypto";

// Renderer 1.0 requires Content-Length on signed JSON imports. Fonts may arrive
// compressed or chunked. Use its portable archive reader, which verifies every digest again.
export async function recoveryArchive({ id, document, importedMedia }, signal) {
  if (id !== document.id) throw Error("Invalid cut identity.");
  const files = new Map(
    [document.assets, document.fontAssets, document.projectFiles]
      .flatMap((group) => Object.values(group ?? {}))
      .map((file) => [file.sha256, file.mime]),
  );
  const media = [],
    chunks = [];
  let total = 0;
  for (const { sha256, url } of importedMedia) {
    const source = new URL(url);
    if (
      !files.has(sha256) ||
      source.protocol !== "https:" ||
      source.port ||
      source.username ||
      source.password ||
      !/^(?:[a-z0-9-]+\.)?[a-f0-9]{32}\.r2\.cloudflarestorage\.com$/.test(source.hostname) ||
      !source.searchParams.has("X-Amz-Signature")
    )
      throw Error("Invalid source manifest.");
    const response = await fetch(source, {
      redirect: "error",
      headers: { "Accept-Encoding": "identity" },
      signal: AbortSignal.any([signal, AbortSignal.timeout(120000)]),
    });
    if (!response.ok || !response.body) throw Error("Source unavailable. Refresh recovery.");
    const digest = createHash("sha256");
    let size = 0;
    for await (const chunk of response.body) {
      size += chunk.length;
      total += chunk.length;
      if (size > 128 * 1024 ** 2 || total > 2 ** 31 - 2 ** 24 - 12)
        throw Error("Source exceeds local limits.");
      digest.update(chunk);
      chunks.push(chunk);
    }
    if (!size || digest.digest("hex") !== sha256) throw Error("Source integrity check failed.");
    media.push({ sha256, mime: files.get(sha256), size });
    files.delete(sha256);
  }
  if (files.size) throw Error("Source manifest incomplete.");
  // ADCUT001 = magic, little-endian header size, JSON manifest, ordered media bytes.
  const header = Buffer.from(JSON.stringify({ document, media }));
  if (header.length > 2 ** 24) throw Error("Source document exceeds local limits.");
  const length = Buffer.alloc(4);
  length.writeUInt32LE(header.length);
  return new Blob(["ADCUT001", length, header, ...chunks]);
}
