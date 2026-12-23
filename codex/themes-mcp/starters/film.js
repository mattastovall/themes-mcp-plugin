"use strict";
var ThemesFilm = (() => {
  var __defProp = Object.defineProperty;
  var __getOwnPropDesc = Object.getOwnPropertyDescriptor;
  var __getOwnPropNames = Object.getOwnPropertyNames;
  var __hasOwnProp = Object.prototype.hasOwnProperty;
  var __export = (target, all) => {
    for (var name in all)
      __defProp(target, name, { get: all[name], enumerable: true });
  };
  var __copyProps = (to, from, except, desc) => {
    if (from && typeof from === "object" || typeof from === "function") {
      for (let key of __getOwnPropNames(from))
        if (!__hasOwnProp.call(to, key) && key !== except)
          __defProp(to, key, { get: () => from[key], enumerable: !(desc = __getOwnPropDesc(from, key)) || desc.enumerable });
    }
    return to;
  };
  var __toCommonJS = (mod) => __copyProps(__defProp({}, "__esModule", { value: true }), mod);

  // packages/three/creative/film.mjs
  var film_exports = {};
  __export(film_exports, {
    cadence: () => cadence,
    carry: () => carry,
    clearance: () => clearance,
    curve: () => curve,
    cyclorama: () => cyclorama,
    drop: () => drop,
    floorCheck: () => floorCheck,
    grains: () => grains,
    inspect: () => inspect,
    join: () => join,
    lens: () => lens,
    light: () => light,
    mark: () => mark,
    project: () => project,
    review: () => review,
    settle: () => settle,
    surface: () => surface,
    turned: () => turned,
    watch: () => watch,
    watchFile: () => watchFile,
    wrap: () => wrap
  });

  // packages/three/creative/review.mjs
  function validate({ frames, fps }) {
    if (!Number.isInteger(frames) || frames < 2 || !Number.isFinite(fps) || fps <= 0)
      throw Error("Supply frame count and positive fps for a constant-rate film");
  }
  function cadence(settings, samples, elapsed, ended) {
    validate(settings);
    const { frames, fps } = settings;
    const missing = [];
    let next = 0, longestGap = 0, last = 0;
    for (const [frame, time] of samples) {
      if (!Number.isInteger(frame) || frame < next || frame >= frames || !Number.isFinite(time) || time < last) throw Error("Invalid playback order");
      if (frame > next) missing.push([next, frame]);
      next = frame + 1;
      longestGap = Math.max(longestGap, time - last);
      last = time;
    }
    if (next < frames) missing.push([next, frames]);
    const duration = frames / fps;
    return {
      ended,
      elapsed,
      duration,
      presented: samples.length,
      missing,
      longestGap,
      onTime: !!ended && Math.abs(elapsed - duration) <= Math.max(2 / fps, duration * 0.02),
      samples,
      creativeReview: "unverified"
    };
  }
  function pictureChange(before, after, width) {
    if (!Number.isInteger(width) || width < 1 || !after.length || after.length !== before.length || after.length % (4 * width)) throw Error("Invalid RGBA frames");
    const height = after.length / (4 * width);
    let sum = 0, x = 0, y = 0;
    for (let i = 0; i < after.length; i += 4) {
      const delta = Math.abs(after[i] - before[i]) + Math.abs(after[i + 1] - before[i + 1]) + Math.abs(after[i + 2] - before[i + 2]);
      sum += delta;
      x += (i / 4 % width + 0.5) * delta;
      y += (Math.floor(i / 4 / width) + 0.5) * delta;
    }
    return { change: sum / (width * height * 765), center: sum ? [x / (sum * width), y / (sum * height)] : null };
  }
  function pictureReader() {
    const canvas = document.createElement("canvas");
    let previous, last;
    const ctx = canvas.getContext("2d", { willReadFrequently: true });
    return (video, i) => {
      if (!previous) {
        const scale = 96 / Math.max(video.videoWidth, video.videoHeight);
        canvas.width = Math.max(1, Math.round(video.videoWidth * scale));
        canvas.height = Math.max(1, Math.round(video.videoHeight * scale));
      }
      ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
      const pixels = ctx.getImageData(0, 0, canvas.width, canvas.height).data;
      const diff = last === i - 1 ? pictureChange(previous, pixels, canvas.width) : null;
      previous = pixels;
      last = i;
      return diff;
    };
  }
  async function watch(video, settings, { signal, pixels = true } = {}) {
    validate(settings);
    if (!video.paused || video.currentTime !== 0 || !video.requestVideoFrameCallback || video.loop || video.playbackRate !== 1 || video.error)
      throw Error("Load a non-looping video at zero, paused at 1x with frame callbacks");
    signal?.throwIfAborted();
    const samples = [], picture = [];
    let measure = pixels ? pictureReader() : null;
    let pictureError = null;
    const start = performance.now();
    const elapsed = () => (performance.now() - start) / 1e3;
    return new Promise((resolve, reject) => {
      let id, done = false;
      const events = ["ended", "error", "seeking", "ratechange", "abort", "emptied"];
      function finish(event) {
        if (done) return;
        done = true;
        clearTimeout(timeout);
        video.cancelVideoFrameCallback(id);
        for (const type of events) video.removeEventListener(type, finish);
        signal?.removeEventListener("abort", finish);
        if (event?.type !== "ended") {
          video.pause();
          reject(event instanceof Error ? event : Error("Interrupted playback: " + event?.type));
          return;
        }
        try {
          resolve({
            ...cadence(settings, samples, elapsed(), true),
            picture,
            pictureError,
            dropped: video.getVideoPlaybackQuality?.().droppedVideoFrames,
            muted: video.muted || video.volume === 0
          });
        } catch (e) {
          reject(e);
        }
      }
      function read(now, meta) {
        const i = Math.round(meta.mediaTime * settings.fps);
        if (i !== samples.at(-1)?.[0]) {
          samples.push([i, elapsed()]);
          if (measure) {
            try {
              picture.push({ frame: i, delta: measure(video, i) });
            } catch (error) {
              pictureError = error.message;
              measure = null;
            }
          }
        }
        id = video.requestVideoFrameCallback(read);
      }
      const timeout = setTimeout(() => finish(Error("Playback timed out")), 1e4 + 1500 * settings.frames / settings.fps);
      for (const type of events) video.addEventListener(type, finish);
      signal?.addEventListener("abort", finish);
      id = video.requestVideoFrameCallback(read);
      video.play().catch(finish);
    });
  }
  async function* inspect(player, settings, { start = 0, end = settings.frames, signal } = {}) {
    validate(settings);
    if (![start, end].every(Number.isInteger) || start < 0 || end > settings.frames || start >= end)
      throw Error("Invalid inspection range");
    const { canvas } = player;
    const frame = player.frame, resume = player.playing;
    const w = Math.max(1, Math.round(160 * canvas.width / Math.max(canvas.width, canvas.height)));
    const h = Math.max(1, Math.round(160 * canvas.height / Math.max(canvas.width, canvas.height)));
    const cols = Math.ceil(Math.sqrt(48 * (h + 18) / Math.max(w, 70)));
    const cell = Math.max(w, 70);
    let previous;
    player.pause();
    try {
      for (let first = start; first < end; first += 48) {
        const stop = Math.min(first + 48, end);
        const sheet = document.createElement("canvas");
        sheet.width = cell * cols;
        sheet.height = (h + 18) * Math.ceil((stop - first) / cols);
        const g = sheet.getContext("2d", { willReadFrequently: true });
        g.fillStyle = "#111";
        g.fillRect(0, 0, sheet.width, sheet.height);
        g.fillStyle = "#fff";
        g.font = "11px monospace";
        const changes = [];
        for (let i = first; i < stop; i++) {
          signal?.throwIfAborted();
          player.seek(i);
          if (player.frame !== i) throw Error("Player busy");
          const x = (i - first) % cols * cell, y = Math.floor((i - first) / cols) * (h + 18);
          g.drawImage(canvas, x, y, w, h);
          const bytes = g.getImageData(x, y, w, h).data;
          let delta = 0;
          if (previous) for (let j = 0; j < bytes.length; j += 4)
            delta += Math.abs(bytes[j] - previous[j]) + Math.abs(bytes[j + 1] - previous[j + 1]) + Math.abs(bytes[j + 2] - previous[j + 2]);
          changes.push(previous ? delta / (w * h * 765) : null);
          previous = bytes;
          g.fillText(i + " " + (i / settings.fps).toFixed(2), x + 1, y + h + 13, cell - 2);
        }
        yield { start: first, end: stop, changes, image: sheet.toDataURL("image/jpeg", 0.93) };
      }
    } finally {
      player.seek(frame);
      if (resume) player.play();
    }
  }
  async function watchFile(movie, settings, { signal, muted = true } = {}) {
    validate(settings);
    signal?.throwIfAborted();
    if (!(movie instanceof Blob)) throw Error("Select a movie file or pass an exported Blob");
    const video = document.createElement("video");
    video.muted = muted;
    video.playsInline = true;
    video.src = URL.createObjectURL(movie);
    video.style.cssText = "position:fixed;inset:0;width:100%;height:100%;background:black;z-index:2147483647";
    document.body.append(video);
    try {
      return await watch(video, settings, { signal });
    } finally {
      video.remove();
      URL.revokeObjectURL(video.src);
    }
  }
  async function review(player, settings, receive, { signal, muted = true } = {}) {
    validate(settings);
    if (typeof receive !== "function") throw Error("Supply an inspection page receiver");
    signal?.throwIfAborted();
    const movie = await player.export({ signal });
    const playback = await watchFile(movie, settings, { signal, muted });
    const changes = [];
    for await (const page of inspect(player, settings, { signal })) {
      changes.push(...page.changes);
      await receive(page);
    }
    return { movie, playback, changes, ...floorCheck(player, settings) };
  }
  function floorCheck(player, { frames, shots = [] }) {
    const { scene } = player.ctx;
    const unknown = { floor: [], floorY: null };
    if (!scene || !globalThis.Themes3D) return unknown;
    const candidates = scene.children.filter((o) => o.visible && o.receiveShadow && !o.castShadow);
    let ground = candidates.find((o) => o.userData.themesFloor);
    if (!ground && globalThis.ThemesFilm?.cyclorama) {
      const sweep = globalThis.ThemesFilm.cyclorama(1);
      const shape = sweep.attributes.position.array;
      ground = candidates.find((o) => {
        const vertices = o.geometry?.attributes?.position?.array;
        if (vertices?.length !== shape.length) return false;
        const span = vertices[0] / shape[0];
        return span > 0 && shape.every((v, i) => Math.abs(vertices[i] - v * span) < 1e-5 * span);
      });
      sweep.dispose();
    }
    if (!ground || ground.rotation.x || ground.rotation.z) return unknown;
    const floorY = ground.position.y;
    const poses = /* @__PURE__ */ new Set([0, ...shots.map((s) => s.start)]);
    for (let n = 0; n < 12; n++) poses.add(Math.round((frames - 1) * n / 11));
    const floor = [];
    const original = player.frame, resume = player.playing;
    const box = new Themes3D.THREE.Box3();
    try {
      for (const i of [...poses].sort((a, b) => a - b)) {
        player.seek(i);
        scene.updateMatrixWorld();
        let below = 0, crossing = 0, meshes = 0;
        scene.traverseVisible((o) => {
          if (!o.isMesh || o === ground || o.isInstancedMesh) return;
          box.setFromObject(o, true);
          if (box.isEmpty()) return;
          meshes++;
          if (box.max.y < floorY - 1e-3) below++;
          else if (box.min.y < floorY - 1e-3) crossing++;
        });
        if (below + crossing) floor.push({ frame: i, below, crossing, meshes });
      }
    } finally {
      player.seek(original);
      if (resume) player.play();
    }
    return { floor, floorY };
  }

  // packages/three/creative/film.mjs
  function curve(keys) {
    const vector = Array.isArray(keys[0]?.[1]);
    const size = vector ? keys[0][1].length : 1;
    const components = (value) => {
      const v = vector ? value : [value];
      if (!Array.isArray(v) || v.length !== size || !v.every(Number.isFinite))
        throw Error("Expected equal, finite key dimensions");
      return v.slice();
    };
    if (keys.length < 2 || !size) throw Error("Supply two or more poses");
    const poses = keys.map(([t, value, slope], i) => {
      if (!Number.isFinite(t) || i && t <= keys[i - 1][0]) throw Error("Use increasing seconds");
      return { t, v: components(value), d: slope == null ? null : components(slope) };
    });
    poses.forEach((p, i) => {
      const a = poses[i - 1], b = poses[i + 1];
      p.d ??= p.v.map((v, j) => {
        if (!a || !b) return 0;
        const l = (v - a.v[j]) / (p.t - a.t), r = (b.v[j] - v) / (b.t - p.t);
        return l * r <= 0 ? 0 : 2 * l * r / (l + r);
      });
    });
    return (t) => {
      if (!Number.isFinite(t)) throw Error("Expected seconds");
      let i = 1;
      while (i < poses.length - 1 && poses[i].t < t) i++;
      const a = poses[i - 1], b = poses[i], h = b.t - a.t;
      const u = Math.min(1, Math.max(0, (t - a.t) / h)), v = 1 - u;
      const out = a.v.map((x, j) => x * v * v * (1 + 2 * u) + b.v[j] * u * u * (1 + 2 * v) + h * u * v * (v * a.d[j] - u * b.d[j]));
      return vector ? out : out[0];
    };
  }
  function settle(t, hz = 3, decay = 10) {
    if (!(hz > 0 && decay > 0)) throw Error("Use positive frequency and decay");
    if (t <= 0) return 0;
    const w = 2 * Math.PI * hz;
    return 1 - Math.exp(-decay * t) * (Math.cos(w * t) + decay / w * Math.sin(w * t));
  }
  function drop(t, height, g = 9.81, restitution = 0.32) {
    if (!(height >= 0 && g > 0 && restitution >= 0 && restitution < 1)) throw Error("Invalid drop");
    const impact = Math.sqrt(2 * height / g);
    if (t < impact) return height - 0.5 * g * Math.max(0, t) ** 2;
    t -= impact;
    const rise = impact * restitution;
    if (!rise || t >= 2 * rise / (1 - restitution)) return 0;
    const n = Math.floor(Math.log1p(-t * (1 - restitution) / (2 * rise)) / Math.log(restitution));
    const k = restitution ** n;
    t -= 2 * rise * (1 - k) / (1 - restitution);
    return Math.max(0, g * t * (rise * k - t / 2));
  }
  function lens(camera, { eye, aim, roll = 0, fov = () => camera.fov }) {
    const sampler = (value) => typeof value === "function" ? value : () => value;
    const position = sampler(eye), target = sampler(aim), tilt = sampler(roll), angle = sampler(fov);
    return (t) => {
      camera.position.fromArray(position(t));
      camera.lookAt(...target(t));
      camera.rotateZ(tilt(t));
      camera.fov = angle(t);
      camera.updateProjectionMatrix();
      camera.updateMatrixWorld();
    };
  }
  function project(camera, object, from, to) {
    const T = Themes3D.THREE;
    camera.updateWorldMatrix(true, false);
    object.updateWorldMatrix(true, false);
    const [a, b] = [from, to].map((v) => {
      const p = new T.Vector3(...v).applyMatrix4(object.matrixWorld).project(camera);
      if (Math.abs(p.z) > 1 || !Number.isFinite(p.z)) throw Error("Anchor outside clip range");
      return p;
    });
    const dx = (b.x - a.x) * camera.aspect, dy = a.y - b.y;
    return [(2 + a.x + b.x) * camera.aspect / 4, (2 - a.y - b.y) / 4, Math.log(Math.hypot(dx, dy) / 2), Math.atan2(dy, dx)];
  }
  function join([a, b, c, d], fps) {
    if (!(fps > 0) || ![a, b, c, d].every((v) => v?.length === 4 && v.every(Number.isFinite)))
      throw Error("Supply four visible edge samples and a frame rate");
    const wrap2 = (x, i) => i === 3 ? Math.atan2(Math.sin(x), Math.cos(x)) : x;
    const diff = (p, q) => p.map((v, i) => wrap2(v - q[i], i));
    const before = diff(b, a).map((x) => x * fps), after = diff(d, c).map((x) => x * fps);
    const gap = diff(c, b.map((v, i) => v + before[i] / fps));
    const velocityJump = after.map((x, i) => x - before[i]);
    const denom = Math.hypot(...before.slice(0, 2)) * Math.hypot(...after.slice(0, 2));
    return { before, after, gap, velocityJump, directionCos: denom ? (before[0] * after[0] + before[1] * after[1]) / denom : null };
  }
  var finishes = {
    metal: { metalness: 1, roughness: 0.28 },
    glass: { transmission: 1, roughness: 0.08, ior: 1.5, thickness: 0.12, attenuationDistance: 1 },
    lacquer: { clearcoat: 0.9, clearcoatRoughness: 0.18, roughness: 0.42 },
    ceramic: { metalness: 0, roughness: 0.32, clearcoat: 0.45, clearcoatRoughness: 0.19 },
    rubber: { roughness: 0.78 }
  };
  function surface(name, overrides = {}) {
    if (!Object.hasOwn(finishes, name)) throw Error("Use glass, metal, lacquer, ceramic or rubber");
    return new Themes3D.THREE.MeshPhysicalMaterial({ ...finishes[name], ...overrides });
  }
  function turned(profile, material, bevel = 0.015, segments = 192) {
    const T = Themes3D.THREE;
    const points = profile.map(([r, y]) => new T.Vector2(r, y));
    const path = [points[0]];
    for (let i = 1; i < points.length - 1; i++) {
      const p = points[i];
      const toward = (q) => p.clone().lerp(q, Math.min(0.45, bevel / (q.distanceTo(p) || 1)));
      if (bevel > 0 && p.x > 0)
        path.push(...new T.QuadraticBezierCurve(toward(points[i - 1]), p, toward(points[i + 1])).getPoints(6));
      else path.push(p);
    }
    path.push(points.at(-1));
    return new T.Mesh(new T.LatheGeometry(path, segments), material);
  }
  function light(ctx, { floor = 0, color = 8750727, span = 6, key = [3, 5, 2], exposure = 1, sweep = true, fill = 0.52 } = {}) {
    const T = Themes3D.THREE;
    const { renderer, scene } = ctx;
    renderer.toneMapping = T.ACESFilmicToneMapping;
    renderer.toneMappingExposure = exposure;
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = T.PCFShadowMap;
    const rim = ctx.studio(16777215, fill);
    scene.environmentIntensity = fill;
    const sun = new T.DirectionalLight(16774375, 2);
    sun.position.fromArray(key);
    sun.castShadow = true;
    sun.shadow.mapSize.set(2048, 2048);
    Object.assign(sun.shadow.camera, { left: -span, right: span, top: span, bottom: -span, far: span * 4 + sun.position.length() });
    sun.shadow.camera.updateProjectionMatrix();
    sun.shadow.normalBias = 2e-3 * span;
    const geometry = sweep ? cyclorama(span) : new T.PlaneGeometry(span * 12, span * 12).rotateX(-Math.PI / 2);
    const ground = new T.Mesh(geometry, new T.MeshStandardMaterial({ color, roughness: 0.87 }));
    ground.userData.themesFloor = true;
    ground.position.y = floor;
    ground.receiveShadow = true;
    scene.add(sun, ground);
    return { sun, ground, rim };
  }
  async function mark(parent, url, width, height, geometry) {
    if (!/^data:image\//.test(url)) throw Error("Embed approved artwork as a data URL");
    const T = Themes3D.THREE;
    const map = await new T.TextureLoader().loadAsync(url);
    map.colorSpace = T.SRGBColorSpace;
    const mesh = new T.Mesh(
      geometry ?? new T.PlaneGeometry(width, height),
      new T.MeshStandardMaterial({ map, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -1 })
    );
    parent.add(mesh);
    return mesh;
  }
  function grains(count, geometry, material, seed, pose) {
    const T = Themes3D.THREE;
    const mesh = new T.InstancedMesh(geometry, material, count);
    const data = Array.from({ length: count }, (_, i) => seed(i));
    const obj = new T.Object3D();
    mesh.frustumCulled = false;
    const sample = (t) => {
      data.forEach((s, i) => {
        obj.position.set(0, 0, 0);
        obj.quaternion.identity();
        obj.scale.setScalar(1);
        pose(obj, s, t, i);
        obj.updateMatrix();
        mesh.setMatrixAt(i, obj.matrix);
      });
      mesh.instanceMatrix.needsUpdate = true;
    };
    return { mesh, sample };
  }
  function cyclorama(span) {
    const T = Themes3D.THREE;
    const positions = [], indices = [];
    const row = (y, z) => {
      const i = positions.length / 3;
      positions.push(-span * 6, y, z, span * 6, y, z);
      if (i) indices.push(i - 2, i - 1, i, i, i - 1, i + 1);
    };
    row(0, span * 6);
    for (let step = 0; step <= 48; step++) {
      const theta = Math.PI * step / 96;
      row(span * 0.45 * (1 - Math.cos(theta)), -span * (0.65 + 0.45 * Math.sin(theta)));
    }
    row(span * 6, -span * 1.1);
    const g = new T.BufferGeometry();
    g.setAttribute("position", new T.Float32BufferAttribute(positions, 3));
    g.setIndex(indices);
    g.computeVertexNormals();
    return g;
  }
  function clearance(camera, root, margin = 0.08) {
    if (!camera.isPerspectiveCamera || !(margin >= 0 && margin < 0.5)) throw Error("Expected perspective camera and margin in [0,.5)");
    const T = Themes3D.THREE;
    camera.updateWorldMatrix(true, false);
    root.updateWorldMatrix(true, true);
    const local = new T.Matrix4();
    const box = new T.Box3();
    const y = Math.tan(camera.getEffectiveFOV() * Math.PI / 360) * (1 - 2 * margin), x = y * camera.aspect;
    root.traverseVisible((o) => {
      if (!o.isMesh) return;
      const shape = o.isInstancedMesh ? o : o.geometry;
      if (!shape.boundingBox || o.isInstancedMesh) shape.computeBoundingBox();
      local.multiplyMatrices(camera.matrixWorldInverse, o.matrixWorld);
      box.union(shape.boundingBox.clone().applyMatrix4(local));
    });
    if (box.isEmpty()) throw Error("Include visible product geometry");
    const tx = Math.max(Math.abs(box.max.x), Math.abs(box.min.x)) / x;
    const ty = Math.max(Math.abs(box.max.y), Math.abs(box.min.y)) / y;
    return Math.max(0, box.max.z + Math.max(tx, ty, camera.near));
  }
  async function wrap(parent, url, radius, width, height, angle = 0) {
    if (!(radius > 0 && width > 0 && height > 0 && width <= 2 * Math.PI * radius)) throw Error("Invalid label dimensions");
    const arc = width / radius;
    const T = Themes3D.THREE;
    const geo = new T.CylinderGeometry(radius, radius, height, Math.ceil(192 * arc / (2 * Math.PI)) + 8, 1, true, angle - arc / 2, arc);
    return mark(parent, url, width, height, geo);
  }
  function carry(camera, shoot, readEdge, { at, fps, pose, velocity, blend = 0.3 }) {
    if (!camera.isPerspectiveCamera || camera.view?.enabled || camera.filmOffset || !Number.isFinite(at) || !Number.isFinite(fps) || fps <= 0 || !Number.isFinite(blend) || blend <= 2 / fps || ![pose, velocity].every((a) => Array.isArray(a) && a.length === 4 && a.every(Number.isFinite)))
      throw Error("Supply a centered perspective camera, projected feature pose, velocity and blend longer than two frames");
    const zoom = camera.zoom, fov = camera.fov;
    return (t) => {
      if (!Number.isFinite(t)) throw Error("Expected seconds");
      camera.zoom = zoom;
      camera.fov = fov;
      camera.clearViewOffset();
      shoot(t);
      const dt = t - at;
      if (Math.abs(dt) >= blend) return;
      const u = Math.max(0, (Math.abs(dt) - 2 / fps) / (blend - 2 / fps));
      const w = 1 - u * u * (3 - 2 * u);
      const goal = pose.map((p, i) => p + velocity[i] * dt);
      const edge = () => {
        const a = readEdge(t);
        if (a?.length !== 4 || !a.every(Number.isFinite)) throw Error("Need a visible projected edge");
        return a;
      };
      const base = edge();
      const roll = goal[3] - base[3];
      camera.rotateZ(w * Math.atan2(Math.sin(roll), Math.cos(roll)));
      const factor = Math.exp(w * (goal[2] - base[2]));
      if (!Number.isFinite(factor) || factor <= 0) throw Error("Invalid projected size");
      camera.zoom *= factor;
      camera.updateProjectionMatrix();
      const adjusted = edge();
      const offsets = [0, 1].map((i) => adjusted[i] - base[i] - w * (goal[i] - base[i]));
      camera.setViewOffset(camera.aspect, 1, offsets[0], offsets[1], camera.aspect, 1);
    };
  }
  return __toCommonJS(film_exports);
})();
