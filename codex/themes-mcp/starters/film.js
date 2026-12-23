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
    clearance: () => clearance,
    curve: () => curve,
    cyclorama: () => cyclorama,
    drop: () => drop,
    grains: () => grains,
    join: () => join,
    lens: () => lens,
    light: () => light,
    mark: () => mark,
    project: () => project,
    settle: () => settle,
    surface: () => surface,
    turned: () => turned,
    wrap: () => wrap
  });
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
  function lens(camera, { eye, aim, roll = () => 0, fov = () => camera.fov }) {
    return (t) => {
      camera.position.fromArray(eye(t));
      camera.lookAt(...aim(t));
      camera.rotateZ(roll(t));
      camera.fov = fov(t);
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
    rubber: { roughness: 0.78 }
  };
  function surface(name, overrides = {}) {
    if (!Object.hasOwn(finishes, name)) throw Error("Use glass, metal, lacquer or rubber");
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
    sample(0);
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
  return __toCommonJS(film_exports);
})();
