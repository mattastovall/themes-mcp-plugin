// Browser module. Serve only files from speech-assets.json at the same origin.
export async function createRecognizer(mode, device = "wasm") {
  if (mode === "sano") {
    const { RatnaEngine, CHUNK } = await import("/sano/engine.js");
    const model = await fetch("/sano/models/sanoasr-5m.i8.rtw");
    const engine = await RatnaEngine.create(await model.arrayBuffer());
    return (pcm) => {
      engine.begin();
      for (let i = 0; i < pcm.length; i += CHUNK)
        engine.accept(pcm.subarray(i, i + CHUNK));
      const { secondPass } = engine.finish();
      return [{ text: secondPass, start: 0, end: pcm.length / 16000 }];
    };
  }
  const { pipeline, env } = await import("/dist/transformers.min.js");
  env.allowRemoteModels = false;
  env.allowLocalModels = true;
  env.localModelPath = "/";
  env.useBrowserCache = false;
  env.backends.onnx.wasm.wasmPaths = location.origin + "/dist/";
  env.backends.onnx.wasm.numThreads = 1;
  const asr = await pipeline("automatic-speech-recognition", "whisper", {
    device,
    dtype: "q8",
  });
  return async (pcm) => {
    const { chunks } = await asr(pcm, { return_timestamps: "word" });
    return chunks.flatMap(({ text, timestamp: [start, end] }) =>
      Number.isFinite(start) && Number.isFinite(end) && end > start
        ? [{ text, start, end }]
        : [],
    );
  };
}
