// Inline with the SDK. No media or network requests are made at load time.
window.ThemesStudio = (() => {
  function rig(renderer, scene, { intensity = 1, seed = 7 } = {}) {
    const T = Themes3D.THREE;
    // Linear HDR softboxes. PMREM prefilters the same light field for every finish.
    const w = 512,
      h = 256,
      data = new Float32Array(w * h * 4);
    const strip = (x, y, width, height) =>
      Math.exp(-((x / width) ** 8 + (y / height) ** 8));
    for (let y = 0; y < h; y++)
      for (let x = 0; x < w; x++) {
        const u = x / w,
          v = y / h;
        const top = strip(u - 0.5, v - 0.84, 0.48, 0.065) * 3;
        const warm = strip(u - 0.37, v - 0.59, 0.055, 0.27) * 6;
        const cool =
          strip(u - 0.69, v - 0.51, 0.018, 0.29) * 9 +
          strip(u - 0.08, v - 0.47, 0.045, 0.17) * 5;
        const gray = 0.03 + top + 0.44 * strip(u - 0.5, v - 0.21, 0.49, 0.095);
        data.set(
          [
            gray + warm + 0.76 * cool,
            gray + 0.91 * warm + 0.9 * cool,
            gray + 0.79 * warm + cool,
            1,
          ],
          4 * (y * w + x),
        );
      }
    const src = new T.DataTexture(data, w, h, T.RGBAFormat, T.FloatType);
    src.mapping = T.EquirectangularReflectionMapping;
    src.needsUpdate = true;
    const pm = new T.PMREMGenerator(renderer);
    const env = pm.fromEquirectangular(src);
    pm.dispose();
    src.dispose();
    const old = scene.environment,
      prev = scene.environmentIntensity,
      previousYaw = scene.environmentRotation.y;
    scene.environment = env.texture;
    scene.environmentIntensity = intensity;
    const materials = [],
      textures = [];
    function finish(kind, overrides = {}) {
      const presets = {
        chrome: { color: 0xe9ebee, metalness: 1, roughness: 0.16 },
        brushed: {
          color: 0xc3c7ce,
          metalness: 0.95,
          roughness: 0.31,
          anisotropy: 0.62,
        },
        resin: {
          color: 0xff750f,
          roughness: 0.21,
          metalness: 0,
          ior: 1.49,
          transmission: 0.38,
          thickness: 0.24,
          attenuationColor: 0xf45b09,
          attenuationDistance: 0.62,
          clearcoat: 1,
          clearcoatRoughness: 0.1,
        },
        enamel: {
          color: 0xeff1f5,
          roughness: 0.29,
          metalness: 0,
          clearcoat: 0.85,
          clearcoatRoughness: 0.16,
        },
      };
      if (!Object.hasOwn(presets, kind)) throw Error("Unknown finish");
      const grain = new Uint8Array(256 * 256 * 4);
      const rand = () =>
        (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296;
      for (let line = 0; line < 256; line++) {
        const streak = rand();
        for (let x = 0; x < 256; x++) {
          const n = kind === "brushed" ? 0.8 * streak + 0.2 * rand() : rand();
          grain.set(
            [110 + 36 * n, 207 + 48 * n, 255, 255],
            4 * (line * 256 + x),
          );
        }
      }
      const map = new T.DataTexture(grain, 256, 256, T.RGBAFormat);
      map.wrapS = map.wrapT = T.RepeatWrapping;
      map.repeat.set(3, 5);
      map.generateMipmaps = true;
      map.minFilter = T.LinearMipmapLinearFilter;
      map.magFilter = T.LinearFilter;
      map.needsUpdate = true;
      const m = new T.MeshPhysicalMaterial({
        ...presets[kind],
        roughnessMap: map,
        bumpMap: map,
        bumpScale: kind === "brushed" ? 0.0015 : 0.00035,
        ...overrides,
      });
      textures.push(map);
      materials.push(m);
      return m;
    }
    return {
      finish,
      turn(radians) {
        scene.environmentRotation.y = radians;
      },
      dispose() {
        scene.environment = old;
        scene.environmentIntensity = prev;
        scene.environmentRotation.y = previousYaw;
        env.dispose();
        for (const t of [...textures, ...materials]) t.dispose();
      },
    };
  }
  async function load({ photos = {}, sounds = {}, footage = {} }) {
    const images = {},
      clips = {},
      context = new OfflineAudioContext(2, 1, 48000);
    await Promise.all(
      Object.entries(photos).map(async ([id, jpg]) => {
        const img = new Image();
        img.src = "data:image/jpeg;base64," + jpg;
        await img.decode();
        images[id] = img;
      }),
    );
    await Promise.all(
      Object.entries(sounds).map(async ([id, wav]) => {
        clips[id] = await context.decodeAudioData(
          Uint8Array.from(atob(wav), (v) => v.charCodeAt(0)).buffer,
        );
      }),
    );
    const reels = {};
    let total = 0;
    for (const [id, frames] of Object.entries(footage)) {
      if (
        !Array.isArray(frames) ||
        frames.length < 2 ||
        (total += frames.length) > 420
      )
        throw Error(
          "Use 2 or more frames per shot and at most 420 frames total",
        );
      const decoded = [];
      for (let i = 0; i < frames.length; i += 8) {
        decoded.push(
          ...(await Promise.all(
            frames.slice(i, i + 8).map(async (data) => {
              const image = new Image();
              image.src = "data:image/jpeg;base64," + data;
              await image.decode();
              return image;
            }),
          )),
        );
      }
      reels[id] = {
        duration: decoded.length / 24,
        frame(seconds) {
          if (!Number.isFinite(seconds)) throw Error("Invalid footage time");
          return decoded[
            Math.min(
              decoded.length - 1,
              Math.max(0, Math.floor(seconds * 24 + 1e-7)),
            )
          ];
        },
      };
    }
    return { images, clips, footage: reels };
  }
  function place(
    buffer,
    clip,
    at,
    {
      gain = 1,
      pan = 0,
      rate = 1,
      offset = 0,
      length = Infinity,
      fade = 0.005,
    } = {},
  ) {
    if (
      !clip ||
      !buffer ||
      buffer.numberOfChannels !== 2 ||
      ![at, gain, pan, rate, offset, fade].every(Number.isFinite) ||
      rate <= 0 ||
      at < 0 ||
      offset < 0 ||
      fade < 0 ||
      Math.abs(pan) > 1 ||
      !(length > 0)
    )
      throw Error("Invalid sound placement");
    const sr = buffer.sampleRate,
      start = Math.round(at * sr),
      step = (rate * clip.sampleRate) / sr;
    const n = Math.min(
      buffer.length - start,
      Math.floor(length * sr),
      Math.floor(((clip.duration - offset) * sr) / rate),
    );
    if (n < 1) throw Error("Empty sound placement");
    for (let c = 0; c < 2; c++) {
      const dst = buffer.getChannelData(c),
        src = clip.getChannelData(c % clip.numberOfChannels);
      const amp = gain * Math.sqrt(1 + (c ? pan : -pan));
      for (let i = 0; i < n; i++) {
        const p = offset * clip.sampleRate + i * step,
          j = Math.floor(p);
        const v = src[j] + ((src[j + 1] ?? src[j]) - src[j]) * (p - j);
        dst[start + i] +=
          v *
          amp *
          (fade ? Math.min(1, i / (fade * sr), (n - 1 - i) / (fade * sr)) : 1);
      }
    }
  }
  // Timed camera orbit in world space. Unwrapped angles allow deliberate full turns.
  // Interpolate projected frame height instead of zoom and distance independently.
  function rail(camera, keys, { through = false } = {}) {
    if (
      !camera?.isPerspectiveCamera ||
      camera.zoom !== 1 ||
      !Array.isArray(keys) ||
      keys.length < 2
    )
      throw Error("Use a perspective camera at zoom 1 and at least two poses");
    const poses = keys.map(
      ({
        t,
        aim = [0, 0, 0],
        yaw = 0,
        pitch = 0,
        roll = 0,
        distance,
        fov = 45,
      }) => {
        if (
          !Array.isArray(aim) ||
          aim.length !== 3 ||
          ![...aim, yaw, pitch, roll, distance, fov].every(Number.isFinite) ||
          Math.abs(pitch) >= Math.PI / 2 ||
          distance <= camera.near ||
          distance >= camera.far ||
          fov <= 0 ||
          fov >= 179
        )
          throw Error("Invalid camera rail pose");
        return [
          t,
          [
            ...aim,
            yaw,
            pitch,
            roll,
            Math.log(distance),
            Math.log(distance * Math.tan((fov * Math.PI) / 360)),
          ],
        ];
      },
    );
    // A through move enters/exits at the adjacent secant velocity instead of resting.
    if (through)
      for (const i of [0, poses.length - 1]) {
        const [time, values] = poses[i];
        const [other, adjacent] = poses[i === 0 ? 1 : i - 1];
        poses[i].push(values.map((v, j) => (adjacent[j] - v) / (other - time)));
      }
    const path = ThemesFilm.curve(poses);
    return (seconds) => {
      const [x, y, z, yaw, pitch, roll, logDistance, logHalfHeight] =
        path(seconds);
      const r = Math.exp(logDistance),
        h = r * Math.cos(pitch);
      camera.position.set(
        x + h * Math.sin(yaw),
        y + r * Math.sin(pitch),
        z + h * Math.cos(yaw),
      );
      camera.lookAt(x, y, z);
      camera.rotateZ(roll);
      camera.fov =
        (360 / Math.PI) * Math.atan(Math.exp(logHalfHeight - logDistance));
      camera.updateProjectionMatrix();
      camera.updateMatrixWorld();
      return camera;
    };
  }

  // Bend a continuous sheet along an arc of fixed centreline length. Twist each
  // cross section about its local tangent. UVs never change as the mesh deforms.
  function ribbon({
    width = 5,
    height = 2.8125,
    resolution = 1280,
    lit = false,
  } = {}) {
    if (
      ![width, height].every((x) => Number.isFinite(x) && x > 0) ||
      !Number.isInteger(resolution) ||
      resolution < 16 ||
      resolution > 4096 ||
      Math.round((resolution * height) / width) > 4096
    )
      throw Error("Invalid ribbon dimensions");
    const T = Themes3D.THREE;
    const surface = document.createElement("canvas");
    surface.width = resolution;
    surface.height = Math.max(1, Math.round((resolution * height) / width));
    const ctx = surface.getContext("2d");
    const texture = new T.CanvasTexture(surface);
    texture.colorSpace = T.SRGBColorSpace;
    texture.anisotropy = 4;
    const options = {
      map: texture,
      side: T.DoubleSide,
      transparent: true,
      alphaTest: 0.01,
    };
    const material = lit
      ? new T.MeshStandardMaterial({ ...options, roughness: 0.54 })
      : new T.MeshBasicMaterial({ ...options, toneMapped: false });
    const geometry = new T.PlaneGeometry(width, height, 96, 8);
    const mesh = new T.Mesh(geometry, material);
    const { position, uv } = geometry.attributes;
    position.setUsage(T.DynamicDrawUsage);
    let previousBend, previousTwist;
    function update(image, bend = 0, twist = 0) {
      if (!Number.isFinite(bend) || !Number.isFinite(twist))
        throw Error("Use finite ribbon angles");
      const w = image?.naturalWidth || image?.videoWidth || image?.width;
      const h = image?.naturalHeight || image?.videoHeight || image?.height;
      if (!(w > 0 && h > 0)) throw Error("Supply decoded ribbon media");
      const scale = Math.max(surface.width / w, surface.height / h);
      ctx.clearRect(0, 0, surface.width, surface.height);
      ctx.drawImage(
        image,
        (surface.width - w * scale) / 2,
        (surface.height - h * scale) / 2,
        w * scale,
        h * scale,
      );
      texture.needsUpdate = true;
      if (bend === previousBend && twist === previousTwist) return mesh;
      for (let i = 0; i < position.count; i++) {
        const u = uv.getX(i) - 0.5,
          v = (uv.getY(i) - 0.5) * height;
        const a = u * bend,
          b = u * twist,
          side = v * Math.sin(b);
        const arcX = bend === 0 ? width * u : (width * Math.sin(a)) / bend;
        const arcZ = bend === 0 ? 0 : (2 * width * Math.sin(a / 2) ** 2) / bend;
        position.setXYZ(
          i,
          arcX - side * Math.sin(a),
          v * Math.cos(b),
          arcZ + side * Math.cos(a),
        );
      }
      position.needsUpdate = true;
      geometry.computeVertexNormals();
      geometry.computeBoundingSphere();
      previousBend = bend;
      previousTwist = twist;
      return mesh;
    }
    return {
      mesh,
      update,
      dispose() {
        geometry.dispose();
        texture.dispose();
        material.dispose();
      },
    };
  }
  // Shape-preserving retiming. Preserve source speed at the trim boundaries.
  function take(reel, keys) {
    if (
      typeof reel?.frame !== "function" ||
      !Number.isFinite(reel.duration) ||
      !Array.isArray(keys) ||
      keys.length < 2
    )
      throw Error("Provide a decoded reel and at least two time pairs");
    const points = keys.map((pair, i) => {
      if (
        !Array.isArray(pair) ||
        pair.length !== 2 ||
        !pair.every(Number.isFinite) ||
        pair[1] < 0 ||
        pair[1] > reel.duration ||
        (i && pair[0] <= keys[i - 1][0])
      )
        throw Error("Use increasing output times and in-range source times");
      return pair.slice();
    });
    const slopes = points
      .slice(1)
      .map(([t, v], i) => (v - points[i][1]) / (t - points[i][0]));
    const rates = points.map((_, i) => {
      if (i === 0) return slopes[0];
      if (i === slopes.length) return slopes[i - 1];
      const left = slopes[i - 1],
        right = slopes[i];
      return left * right <= 0 ? 0 : (2 * left * right) / (left + right);
    });
    return (time) => {
      if (!Number.isFinite(time)) throw Error("Invalid edit time");
      let i = 0;
      while (i < points.length - 2 && time > points[i + 1][0]) i++;
      const [t, a] = points[i],
        [end, b] = points[i + 1],
        dt = end - t;
      const u = Math.max(0, Math.min(1, (time - t) / dt)),
        v = 1 - u;
      return reel.frame(
        a +
          (b - a) * u * u * (1 + 2 * v) +
          dt * u * v * (v * rates[i] - u * rates[i + 1]),
      );
    };
  }
  function cover(g, image, x, y, w, h) {
    const iw = image?.naturalWidth || image?.videoWidth || image?.width;
    const ih = image?.naturalHeight || image?.videoHeight || image?.height;
    if (!(iw > 0 && ih > 0)) throw Error("Use a decoded image");
    const scale = Math.max(w / iw, h / ih),
      sw = w / scale,
      sh = h / scale;
    g.drawImage(image, (iw - sw) / 2, (ih - sh) / 2, sw, sh, x, y, w, h);
  }
  function panels(
    g,
    images,
    { axis = "x", weights = images.map(() => 1), gap = 0 } = {},
  ) {
    const { width: w, height: h } = g.canvas;
    const span = (axis === "x" ? w : h) - gap * (images.length - 1);
    if (
      !["x", "y"].includes(axis) ||
      !Number.isFinite(gap) ||
      gap < 0 ||
      span <= 0 ||
      weights.length !== images.length ||
      !weights.every((x) => Number.isFinite(x) && x >= 0)
    )
      throw Error("Invalid split layout");
    const sum = weights.reduce((a, b) => a + b, 0);
    if (!Number.isFinite(sum) || sum <= 0)
      throw Error("At least one panel must be visible");
    let cursor = 0;
    images.forEach((image, i) => {
      const start = Math.round((span * cursor) / sum) + i * gap;
      cursor += weights[i];
      const size = Math.round((span * cursor) / sum) + i * gap - start;
      if (size <= 0) return;
      if (axis === "x") cover(g, image, start, 0, size, h);
      else cover(g, image, 0, start, w, size);
    });
  }
  const masks = new WeakMap();
  function matte(g, image, paintMask) {
    const { width: w, height: h } = g.canvas;
    let layer = masks.get(g);
    if (!layer) {
      layer = document.createElement("canvas").getContext("2d");
      masks.set(g, layer);
    }
    if (layer.canvas.width !== w || layer.canvas.height !== h) {
      layer.canvas.width = w;
      layer.canvas.height = h;
    }
    layer.clearRect(0, 0, w, h);
    layer.save();
    layer.beginPath();
    try {
      paintMask(layer, w, h);
    } finally {
      layer.restore();
    }
    layer.save();
    try {
      layer.globalCompositeOperation = "source-in";
      cover(layer, image, 0, 0, w, h);
    } finally {
      layer.restore();
    }
    g.drawImage(layer.canvas, 0, 0);
  }
  // Closed form for linear drag and gravity. No frame history or redraw jitter.
  function burst({
    count = 40,
    seed = 1,
    speed = 450,
    spread = 1.2,
    angle = -Math.PI / 2,
    gravity = 900,
    drag = 1.2,
    life = 0.8,
  } = {}) {
    if (
      !Number.isInteger(count) ||
      count < 1 ||
      count > 4096 ||
      !Number.isInteger(seed) ||
      ![speed, spread, angle, gravity, drag, life].every(Number.isFinite) ||
      speed < 0 ||
      spread < 0 ||
      drag < 0 ||
      life <= 0
    )
      throw Error("Invalid particle settings");
    const random = () =>
      (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296;
    const particles = Array.from({ length: count }, () => {
      const dir = angle + (random() - 0.5) * spread,
        v = speed * (0.45 + 0.55 * random());
      return {
        dx: v * Math.cos(dir),
        dy: v * Math.sin(dir),
        end: life * (0.55 + 0.45 * random()),
      };
    });
    return (age) => {
      if (!Number.isFinite(age)) throw Error("Invalid particle time");
      if (age < 0 || age >= life) return [];
      const decay = Math.exp(-drag * age);
      const travel = drag === 0 ? age : -Math.expm1(-drag * age) / drag;
      const fall =
        drag * age < 1e-5
          ? age * age * (0.5 - (drag * age) / 6)
          : (age - travel) / drag;
      const active = [];
      for (const { dx, dy, end } of particles)
        if (age < end)
          active.push({
            x: dx * travel,
            y: dy * travel + gravity * fall,
            vx: dx * decay,
            vy: dy * decay + gravity * travel,
            alpha: Math.min(1, 4 * (1 - age / end)),
          });
      return active;
    };
  }
  // One fixed aperture, staggered by grapheme. Recompute from absolute progress
  // so scrubbing backwards gives the same layout as linear playback.
  function kinetic(
    g,
    text,
    { x, y, width, height, progress, stagger = 0.45, tracking = 0, rise = 1 },
  ) {
    if (
      typeof text !== "string" ||
      !text.trim() ||
      ![x, y, width, height, progress, stagger, tracking, rise].every(
        Number.isFinite,
      ) ||
      width <= 0 ||
      height <= 0 ||
      stagger < 0 ||
      stagger >= 1
    )
      throw Error("Invalid kinetic line");
    const glyphs = Array.from(
      new Intl.Segmenter(undefined, { granularity: "grapheme" }).segment(text),
      (part) => part.segment,
    );
    g.save();
    try {
      g.textAlign = "left";
      g.textBaseline = "alphabetic";
      let left = 0,
        right = 0,
        top = 0,
        bottom = 0,
        cursor = 0;
      const origins = glyphs.map((letter) => {
        const m = g.measureText(letter),
          origin = cursor;
        left = Math.min(left, cursor - m.actualBoundingBoxLeft);
        right = Math.max(right, cursor + m.actualBoundingBoxRight);
        top = Math.max(top, m.actualBoundingBoxAscent);
        bottom = Math.max(bottom, m.actualBoundingBoxDescent);
        cursor += m.width + tracking;
        return origin;
      });
      if (!(right > left && top + bottom > 0)) throw Error("Empty ink bounds");
      const scale = Math.min(width / (right - left), height / (top + bottom));
      const mask = new Path2D();
      mask.rect(x - width / 2, y - height / 2, width, height);
      g.clip(mask);
      g.translate(x, y);
      g.scale(scale, scale);
      const spread = glyphs.length === 1 ? 0 : stagger;
      glyphs.forEach((letter, i) => {
        const u = Math.min(
          1,
          (progress - (spread * i) / Math.max(1, glyphs.length - 1)) /
            (1 - spread),
        );
        if (u <= 0) return;
        g.fillText(
          letter,
          origins[i] - (left + right) / 2,
          (top - bottom) / 2 + ((rise * height) / scale) * (1 - u) ** 3,
        );
      });
      return {
        width: (right - left) * scale,
        height: (top + bottom) * scale,
        settled: progress >= 1,
      };
    } finally {
      g.restore();
    }
  }
  // Sample closed silhouettes by distance, then register winding and starting
  // point once. Exact corners are retained by merging the two sets of knots.
  function morph(from, to, { samples = 128 } = {}) {
    if (!Number.isInteger(samples) || samples < 8 || samples > 512)
      throw Error("Invalid contour resolution");
    function contour(points) {
      if (
        !Array.isArray(points) ||
        points.length < 3 ||
        points.length > 4096 ||
        points.some(
          (p) =>
            !Array.isArray(p) || p.length !== 2 || !p.every(Number.isFinite),
        )
      )
        throw Error("Invalid contour");
      const closed = points.map(([x, y]) => [x, y]);
      closed.push(closed[0]);
      let area = 0;
      const lengths = [0];
      for (let i = 1; i < closed.length; i++) {
        const [x, y] = closed[i - 1],
          [u, v] = closed[i];
        area += x * v - y * u;
        lengths.push(lengths[i - 1] + Math.hypot(x - u, y - v));
      }
      if (!area || !Number.isFinite(area)) throw Error("Empty contour");
      if (area < 0) return contour(points.slice().reverse());
      const knots = lengths.map((d) => d / lengths.at(-1));
      function at(t) {
        t -= Math.floor(t);
        let i = 0,
          hi = knots.length - 1;
        while (hi - i > 1) {
          const m = (i + hi) >> 1;
          if (knots[m] <= t) i = m;
          else hi = m;
        }
        const u = (t - knots[i]) / (knots[i + 1] - knots[i]);
        return closed[i].map((v, k) => v + (closed[i + 1][k] - v) * u);
      }
      return {
        knots,
        at,
        ring: Array.from({ length: samples }, (_, i) => at(i / samples)),
      };
    }
    const a = contour(from),
      b = contour(to);
    let offset = 0,
      best = Infinity;
    for (let j = 0; j < samples; j++) {
      let cost = 0;
      for (let i = 0; i < samples; i++) {
        const [x, y] = a.ring[i],
          [u, v] = b.ring[(i + j) % samples];
        cost += (x - u) ** 2 + (y - v) ** 2;
      }
      if (cost < best) {
        best = cost;
        offset = j / samples;
      }
    }
    const knots = [
      ...new Set([...a.knots, ...b.knots.map((t) => (1 + t - offset) % 1)]),
    ].sort((x, y) => x - y);
    const pairs = knots.map((t) => [a.at(t), b.at(t + offset)]);
    return (progress) => {
      if (!Number.isFinite(progress)) throw Error("Invalid shape progress");
      const path = new Path2D(),
        t = Math.max(0, Math.min(1, progress));
      pairs.forEach(([[x, y], [u, v]], i) => {
        const px = x + (u - x) * t,
          py = y + (v - y) * t;
        if (i) path.lineTo(px, py);
        else path.moveTo(px, py);
      });
      path.closePath();
      return path;
    };
  }
  const point2 = p => Array.isArray(p) && p.length === 2 && p.every(Number.isFinite);

  // Endpoints are screen positions. Linear travel in camera space makes size
  // and apparent displacement accelerate together, with no ease at the crop.
  function flyby({ from, to, endScale }) {
    if (!point2(from) || !point2(to) || !Number.isFinite(endScale) || endScale <= 1)
      throw Error("Supply two screen points and a final scale greater than one");
    const [x, y] = from, dx = to[0] - x, dy = to[1] - y;
    return t => {
      if (!Number.isFinite(t) || t < 0 || t > 1)
        throw Error("Sample the flyby from 0 through 1");
      const scale = 1 / (1 - t + t / endScale);
      const travel = t * scale / endScale;
      return { x: x + dx * travel, y: y + dy * travel, scale };
    };
  }

  // The first edge is a physical hinge shared by all poses. Keep vertex
  // correspondence so a facet, its highlight and its silhouette turn together.
  function hinge(from, to = from) {
    if (!Array.isArray(from) || !Array.isArray(to) || from.length < 3 ||
        from.length !== to.length || !from.every(point2) || !to.every(point2) ||
        [0, 1].some(i => from[i].some((v, k) => v !== to[i][k])))
      throw Error("Match the vertex count and keep the first two hinge points fixed");
    const [[x, y], [u, v]] = from;
    const length = Math.hypot(u - x, v - y);
    if (!length) throw Error("The hinge needs a nonzero axis");
    const ax = (u - x) / length, ay = (v - y) / length;
    const pairs = from.map(([a,b], i) => [a,b,to[i][0]-a,to[i][1]-b]);
    return ({ angle, progress = 0, distance = 1000 }) => {
      if (![angle, progress, distance].every(Number.isFinite) ||
          progress < 0 || progress > 1 || distance <= 0)
        throw Error("Supply radians, progress from 0 to 1 and positive camera distance");
      const c = Math.cos(angle), s = Math.sin(angle);
      let depth = 0;
      const points = pairs.map(([a,b,da,db]) => {
        const px = a + progress * da, py = b + progress * db;
        const lateral = ax * (py - y) - ay * (px - x);
        const z = lateral * s;
        if (z >= distance) throw Error("Fold crosses the camera plane");
        depth += z;
        const k = distance / (distance - z);
        return [(px + ay * lateral * (1 - c)) * k, (py - ax * lateral * (1 - c)) * k];
      });
      return { points, normal: [ay * s, -ax * s, c], depth: depth / points.length };
    };
  }

  // World positions are canvas pixels at z=0. Positive z is toward the lens.
  function compose(g, layers, { x = 0, y = 0, z = 0, focal = 1000 } = {}) {
    const cx = g.canvas.width / 2,
      cy = g.canvas.height / 2;
    if (
      !Array.isArray(layers) ||
      ![x, y, z, focal].every(Number.isFinite) ||
      focal <= 0
    )
      throw Error("Invalid camera");
    const poses = layers.map(
      ({ x: px = cx, y: py = cy, z: depth = 0, rotate = 0, draw }) => {
        const distance = focal - depth - z;
        if (
          typeof draw !== "function" ||
          ![px, py, depth, rotate, distance].every(Number.isFinite) ||
          distance <= 0
        )
          throw Error("Invalid plane or behind lens");
        const scale = focal / distance;
        return {
          depth,
          rotate,
          draw,
          scale,
          x: cx + (px - cx - x) * scale,
          y: cy + (py - cy - y) * scale,
        };
      },
    );
    for (const pose of poses.slice().sort((a, b) => a.depth - b.depth)) {
      g.save();
      try {
        g.translate(pose.x, pose.y);
        g.rotate(pose.rotate);
        g.scale(pose.scale, pose.scale);
        pose.draw(g);
      } finally {
        g.restore();
      }
    }
    return poses.map(({ x, y, scale }) => ({ x, y, scale }));
  }
  // Use a chord across each glyph for a stable tangent across polyline joints.
  function pathType(
    g,
    text,
    points,
    { tracking = 0, offset = 0, stroke = false } = {},
  ) {
    if (
      typeof text !== "string" ||
      !text.trim() ||
      !Array.isArray(points) ||
      points.length < 2 ||
      ![tracking, offset].every(Number.isFinite) ||
      points.some(
        (p) => !Array.isArray(p) || p.length !== 2 || !p.every(Number.isFinite),
      )
    )
      throw Error("Invalid type path");
    const lengths = [0];
    for (let i = 1; i < points.length; i++) {
      const [x, y] = points[i],
        [u, v] = points[i - 1];
      const d = Math.hypot(x - u, y - v);
      if (!d || !Number.isFinite(d)) throw Error("Invalid path segment");
      lengths.push(lengths[i - 1] + d);
    }
    const total = lengths.at(-1);
    function point(d) {
      let lo = 0,
        hi = points.length - 1;
      while (hi - lo > 1) {
        const m = (lo + hi) >> 1;
        if (lengths[m] <= d) lo = m;
        else hi = m;
      }
      const t = (d - lengths[lo]) / (lengths[hi] - lengths[lo]);
      return points[lo].map((v, i) => v + t * (points[hi][i] - v));
    }
    const glyphs = Array.from(
      new Intl.Segmenter(undefined, { granularity: "grapheme" }).segment(text),
      (entry) => entry.segment,
    );
    const widths = glyphs.map((letter) => g.measureText(letter).width);
    const gaps = glyphs
      .slice(1)
      .map(
        (letter, i) =>
          tracking +
          g.measureText(glyphs[i] + letter).width -
          widths[i] -
          widths[i + 1],
      );
    const span = widths.reduce((sum, w, i) => sum + w + (gaps[i] ?? 0), 0);
    if (
      !(span > 0) ||
      gaps.some((gap, i) => gap + (widths[i] + widths[i + 1]) / 2 <= 0)
    )
      throw Error("Invalid letter spacing");
    const scale = Math.min(1, total / span);
    let cursor = (total - span * scale) / 2 + offset;
    const poses = glyphs.map((glyph, i) => {
      const start = cursor,
        end = start + widths[i] * scale;
      cursor = end + (gaps[i] ?? 0) * scale;
      const [x, y] = point((start + end) / 2),
        [a, b] = point(start),
        [c, d] = point(end);
      const angle = Math.atan2(d - b, c - a);
      g.save();
      try {
        g.translate(x, y);
        g.rotate(angle);
        g.scale(scale, scale);
        g.textAlign = "center";
        g.textBaseline = "alphabetic";
        if (stroke) g.strokeText(glyph, 0, 0);
        else g.fillText(glyph, 0, 0);
      } finally {
        g.restore();
      }
      return { x, y, angle };
    });
    return { scale, poses };
  }

  // A transparent relief map, sampled in material coordinates. Wrap all
  // neighbors so the grain continues across a tile boundary.
  function texture(g, { kind = "paper", seed = 1, strength = 0.2 } = {}) {
    if (
      !["paper", "brushed", "weave"].includes(kind) ||
      !Number.isInteger(seed) ||
      !Number.isFinite(strength) ||
      strength < 0 ||
      strength > 1
    )
      throw Error("Invalid material");
    const size = 256,
      tile = document.createElement("canvas");
    tile.width = tile.height = size;
    const c = tile.getContext("2d"),
      image = c.createImageData(size, size);
    const noise = Float32Array.from(
      { length: size * size },
      () =>
        (seed = (Math.imul(1664525, seed) + 1013904223) >>> 0) / 2147483648 - 1,
    );
    const at = (x, y) => noise[(y & 255) * size + (x & 255)];
    for (let y = 0; y < size; y++)
      for (let x = 0; x < size; x++) {
        const i = (y * size + x) * 4,
          p = at(x, y);
        let value;
        if (kind === "brushed") {
          let sum = 0;
          for (let j = -12; j <= 12; j++) sum += at(x + j, y);
          value = sum * 0.13 + p * 0.12;
        } else if (kind === "weave") {
          const warp = ((x >> 2) + (y >> 2)) % 2 === 0;
          const u = warp ? x : y,
            v = warp ? y : x;
          value =
            0.6 * Math.sin(((u + 0.5) * Math.PI) / 2) +
            0.24 * Math.cos((v * Math.PI) / 2) +
            0.16 * p;
        } else {
          value =
            0.45 * p +
            0.22 * (at(x - 1, y) + at(x + 1, y)) +
            0.12 * (at(x, y + 1) + at(x, y - 1)) +
            0.19 * at(x >> 2, y >> 2);
        }
        image.data.fill(value > 0 ? 255 : 0, i, i + 3);
        image.data[i + 3] = Math.min(1, Math.abs(value)) * strength * 255;
      }
    c.putImageData(image, 0, 0);
    return g.createPattern(tile, "repeat");
  }
  return {
    compose,
    pathType,
    texture,
    morph,
    hinge,
    flyby,
    kinetic,
    rig,
    load,
    place,
    rail,
    ribbon,
    take,
    panels,
    matte,
    burst,
  };
})();
