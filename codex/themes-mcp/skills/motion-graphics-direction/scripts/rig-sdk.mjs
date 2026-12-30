// Matching a reference? Read ../references/rig-review.md first.
// Use ./rig-review.mjs for readRig, saveRig and synchronized native render
// comparisons. Inspect frames.jpg, correct visible errors and render again.
// Keep edits live. Track the driver, then compute followers with Fields.
// Use readRig before trying to parse the project file or using a legacy CLI.
// Dependency-free authoring. Only JSON Fields definitions travel with the cut.
import { effectTools } from "./effect-sdk.mjs";
import { effectPrefix, mixId } from "./effect-core.mjs";
export { slider, integer } from "./effect-sdk.mjs";
const scalar = (value) => ({ value, keys: [] });
const clear = [0, 0, 0, 0];
const white = [1, 1, 1, 1];
function check(ok, message) {
  if (!ok) throw new Error(message);
}
const valid = (id) =>
  typeof id === "string" &&
  /^[A-Za-z0-9][A-Za-z0-9_.:-]{0,139}$/.test(id) &&
  !["constructor", "prototype"].includes(id);

function keyedScalar(id, value, min, max, keys, duration) {
  const channel = scalar(value);
  let last = -1;
  for (const [fraction, v, interpolation = "linear"] of keys) {
    check(
      interpolation === "linear" || interpolation === "hold",
      "Choose linear or hold interpolation for " + id,
    );
    const time = Math.round(fraction * duration);
    check(
      Number.isFinite(fraction) &&
        fraction >= 0 &&
        fraction <= 1 &&
        time > last &&
        Number.isFinite(v) &&
        v >= min &&
        v <= max,
      "Invalid key for " + id,
    );
    channel.keys.push({ time, value: v, interpolation });
    last = time;
  }
  return channel;
}

// Return a native patch so a later edit preserves the bindings, other keys
// and all graph nodes, including artwork that may have changed since creation.
export function keyRig(doc, rigId, tracks) {
  const compositionId = doc.rootCompositionId;
  const spec = Object.values(doc.compositions[compositionId].layers).find(
    (l) => l.rig?.id === rigId,
  )?.rig?.spec;
  check(
    spec?.kind === "saved-construction",
    "Missing saved control panel " + rigId,
  );
  const controls = doc.visualPrograms[spec.definition.programId].controls;
  const edits = Object.entries(tracks).map(([controlId, keys]) => {
    const c = controls.find((c) => c.id === controlId);
    check(
      c?.type === "scalar" && Object.hasOwn(spec.inputs, controlId),
      "Missing scalar " + controlId,
    );
    check(
      Array.isArray(keys) && keys.length,
      "Supply at least one key for " + controlId,
    );
    const channel = keyedScalar(
      controlId,
      keys[0][1],
      c.min,
      c.max,
      keys,
      spec.range.end - spec.range.start,
    );
    return { type: "setSavedConstructionInput", controlId, channel };
  });
  check(edits.length, "Choose at least one control");
  return {
    operations: [
      {
        type: "rigCommand",
        action: "patch",
        request: { compositionId, rigId, edits },
      },
    ],
  };
}

export function rig(doc, { id, name = id, startFrame = 0, endFrame }) {
  const compositionId = doc.rootCompositionId,
    comp = doc.compositions[compositionId];
  const { width, height, fps } = comp,
    programId = id + "-fields",
    layerId = id + "-ink";
  check(name.trim() && name.length <= 80, "Use a rig name of 1–80 characters");
  check(
    !doc.visualPrograms?.[id + "-controls"] &&
      !Object.values(comp.layers).some((l) => l.rig?.id === id) &&
      valid(id) &&
      !comp.layers[layerId] &&
      !doc.visualPrograms?.[programId] &&
      !comp.layers[id + "-owner"],
    "Choose an unused rig id",
  );
  const tick = (frame) =>
    Math.floor((frame * doc.ticksPerSecond * fps.denominator) / fps.numerator);
  const start = tick(startFrame),
    end = endFrame === undefined ? comp.duration : tick(endFrame),
    duration = end - start;
  check(
    start >= 0 && duration > 0 && end <= comp.duration,
    "Invalid frame range",
  );
  const nodes = [],
    controls = [],
    channels = {},
    refs = new WeakMap(),
    diameters = new WeakMap(),
    strokeColors = new Map(),
    guides = new Map(),
    plainPaths = new Map();
  // Wireframes often have dozens of paths but only two or three inks.
  function strokeColor(value) {
    if (value instanceof Port) {
      link(value, "color");
      return value;
    }
    check(
      Array.isArray(value) &&
        value.length === 4 &&
        value.every(Number.isFinite),
      "Use an RGBA array or a color port",
    );
    const key = value.join(",");
    if (!strokeColors.has(key))
      strokeColors.set(key, node("color", "color", { value }));
    return strokeColors.get(key);
  }
  function link(ref, kind) {
    const entry = refs.get(ref);
    check(
      entry && (!kind || kind === entry.kind),
      "Expected " + (kind ?? "node") + " from this rig",
    );
    return entry.id;
  }
  // A reference becomes a graph edge. All other data stays literal.
  function node(kind, op, options = {}) {
    const id = "n" + nodes.length,
      inputs = {},
      sockets = {},
      params = {};
    for (const [key, v] of Object.entries(options)) {
      if (v === undefined) continue;
      if (v instanceof Port) {
        inputs[key] = link(v);
        const { socket } = refs.get(v);
        if (socket) sockets[key] = socket;
      } else params[key] = structuredClone(v);
    }
    const result =
      kind === "curve"
        ? new Curve()
        : kind === "instances"
          ? new Items()
          : new Port();
    refs.set(result, { id, kind });
    const entry = { id, op, params, inputs };
    if (Object.keys(sockets).length) entry.inputSockets = sockets;
    nodes.push(entry);
    return result;
  }
  // Absolute frame samples for an existing, flat circle. Keep its top-left
  // transform and both diameters synchronized as a tracked center changes.
  function circleTrack(id, poses) {
    const source = comp.layers[id];
    check(
      source?.content.kind === "shape" &&
        source.content.shape === "ellipse" &&
        !source.parentId &&
        !source.pivot &&
        !source.spatial?.enabled &&
        !source.skew &&
        ["scaleX", "scaleY"].every(
          (k) =>
            source.transform[k].value === 1 && !source.transform[k].keys.length,
        ),
      "Track a flat, unparented ellipse with default scale and pivot",
    );
    check(
      Array.isArray(poses) && poses.length,
      "Provide [frame, centerX, centerY, diameter] samples",
    );
    const layer = structuredClone(source);
    let last = -1;
    const values = poses.map(([frame, x, y, d]) => {
      const time = tick(frame) - layer.start + (layer.animationOffset ?? 0);
      check(
        Number.isSafeInteger(frame) &&
          frame >= 0 &&
          tick(frame) >= layer.start &&
          tick(frame) < layer.start + layer.duration &&
          time > last &&
          [x, y, d].every(Number.isFinite) &&
          d > 0,
        "Use increasing frames on the layer and a positive diameter",
      );
      last = time;
      return { time, x: x - d / 2, y: y - d / 2, width: d, height: d };
    });
    for (const key of ["x", "y", "width", "height"]) {
      const channel = scalar(values[0][key]);
      if (values.some((v) => v[key] !== channel.value)) {
        channel.keys = values
          .filter(
            (v, i) =>
              v[key] !== values[i - 1]?.[key] ||
              v[key] !== values[i + 1]?.[key],
          )
          .map((v) => ({
            time: v.time,
            value: v[key],
            interpolation: "linear",
          }));
      }
      layer.transform[key] = channel;
    }
    return layer;
  }
  function bounds(layerId) {
    check(comp.layers[layerId], "Missing layer");
    const id = link(node("vec2", "layerBounds", { layerId }));
    const output = {};
    for (const socket of ["x", "y", "width", "height"]) {
      const port = new Port();
      refs.set(port, { id, kind: "scalar", socket });
      output[socket] = port;
    }
    return output;
  }
  function number(id, value, min, max, keys = [], label = id) {
    check(
      valid(id) &&
        !Object.hasOwn(channels, id) &&
        [value, min, max].every(Number.isFinite) &&
        min < max &&
        value >= min &&
        value <= max,
      "Bad control " + id,
    );
    const channel = keyedScalar(id, value, min, max, keys, duration);
    controls.push({ id, label, type: "scalar", default: value, min, max });
    channels[id] = channel;
    return node("scalar", "control", { controlId: id });
  }
  function scalarName(value, min, max, method = "curl") {
    if (value instanceof Port) {
      const id = link(value, "scalar");
      const key = nodes.find((n) => n.id === id).params.controlId;
      const control = controls.find((c) => c.id === key);
      check(
        control && /^[A-Za-z_]\w*$/.test(key),
        "Use a named numeric control with a simple identifier for this curve",
      );
      check(
        control && control.min >= min && control.max <= max,
        "Curve control range must stay within " + min + "…" + max,
      );
      return key;
    }
    check(
      Number.isFinite(value) && value >= min && value <= max,
      "Invalid " + method + " parameter",
    );
    return String(value);
  }
  class Curve extends Port {
    sweep({ samples = 160, ...options } = {}) {
      return this.frame(samples).sweep(options);
    }
    // Opposite stations bisect a centrally symmetric closed handle.
    center() {
      return node("instances", "sprites", { count: 1, size: 1 }).atCenter(this);
    }
    // Supply ONE point sprite (e.g. handle.center()). Keep projection and
    // reveal separate so snapping a label doesn't pay for a sampled trim.
    project(point, { closed = false, seam = 0 } = {}) {
      link(point, "instances");
      check(
        Number.isFinite(seam) &&
          seam >= 0 &&
          seam < 1 &&
          (closed || seam === 0),
        "Use a seam in [0,1) on closed guides only",
      );
      const distance = (v) =>
        closed
          ? "max(0," +
            v +
            "-" +
            seam +
            "-floor(" +
            v +
            "-" +
            seam +
            "+0.00000001))"
          : v;
      const probe = point
        .field(this)
        .capture({ travel: distance("attr_pathU") });
      const hit = probe.map({ x: "attr_pathX", y: "attr_pathY" });
      return {
        probe,
        hit,
        reveal: (samples = 192) => {
          check(
            Number.isInteger(samples) && samples >= 2 && samples <= 256,
            "Use 2–256 reveal samples",
          );
          const start = probe.follow(this, { progress: seam, spread: 0 });
          const body = probe
            .repeat({ count: samples, stepX: 0, stepY: 0 })
            .follow(this)
            .capture({
              station: distance(closed ? "(index/count)" : "(index/(count-1))"),
            })
            .capture({ remaining: "attr_travel-attr_station" })
            .range("remaining", 0, 1)
            .sort("station");
          // Preserve a valid tangent even for exactly zero travel.
          return stack(start.map({ x: "x-0.0001" }), start, body, hit).curve();
        },
      };
    }
    // Follow the guide up to progress and wind the unused length into a
    // tangent spiral. Radius is a fraction of the full length, so scaling
    // the guide preserves turn count. Integrate the unit tangent in arc
    // space, with radius of curvature decreasing linearly per radian.
    curl({
      progress,
      radius = 0.12,
      taper = 0.65,
      side = 1,
      samples = 128,
      turnRate = 1,
      settleAlong = 0,
      settleAcross = 0,
      settleAngle = 2.3,
    }) {
      const u = scalarName(progress, 0.001, 1);
      const scale = scalarName(radius, 0.02, 2);
      const decay = scalarName(taper, 0, 0.95);
      const rate = scalarName(turnRate, 0.05, 4);
      const along = scalarName(settleAlong, -1, 1);
      const across = scalarName(settleAcross, -1, 1);
      const angle = scalarName(settleAngle, 0.05, 32);
      check(side === 1 || side === -1, "Choose curl side 1 or -1");
      check(
        Number.isInteger(samples) && samples >= 8 && samples <= 256,
        "Use 8–256 curl samples",
      );
      const head = this.trim(0, progress, samples).frame(samples);
      let tail = head
        .range("u", 0.999999, 1.000001)
        .repeat({ count: samples, columns: 1, stepX: 0, stepY: 0 })
        .capture({
          lengthFull: "attr_pathLength/" + u,
          fraction: "(1-" + u + ")*(index+1)/" + samples,
        })
        .capture({
          outer: "attr_lengthFull*" + scale,
          fall: decay + "*(2-" + decay + ")",
        })
        .capture({
          inner: "attr_outer*sqrt(1-attr_fall*attr_fraction)",
          pitch: "0.5*attr_outer*attr_fall*" + scale,
        })
        .capture({
          angle:
            (turnRate === 1 ? "" : rate + "*") +
            "2*attr_fraction*attr_lengthFull/max(0.000001,attr_outer+attr_inner)",
        })
        .capture({
          along: "attr_inner*sin(attr_angle)+attr_pitch*(1-cos(attr_angle))",
          across:
            "(attr_outer-attr_inner*cos(attr_angle)-attr_pitch*sin(attr_angle))*" +
            side,
        });
      // Settle in the local frame, easing in with zero derivative at the
      // tangent join. Keep the default length-preserving graph unchanged.
      if (settleAlong !== 0 || settleAcross !== 0) {
        tail = tail
          .capture({
            coilShift:
              "attr_lengthFull*smooth(clamp(attr_angle/" + angle + ",0,1))",
          })
          .capture({
            along: "attr_along+attr_coilShift*(" + along + ")",
            across: "attr_across+attr_coilShift*(" + across + ")",
          });
      }
      tail = tail.map({
        x: "x+attr_pathTX*attr_along+attr_nx*attr_across",
        y: "y+attr_pathTY*attr_along+attr_ny*attr_across",
      });
      return stack(head, tail).curve();
    }
    roll({ restLength, heading = 0, side = "auto", dx = 0, dy = 0 }) {
      check(
        restLength instanceof Port ||
          (Number.isFinite(restLength) && restLength > 0),
        "Set restLength in pixels before moving the endpoint",
      );
      return node("curve", "curveRoll", {
        curve: this,
        restLength,
        heading,
        side,
        dx,
        dy,
      });
    }
    sections(
      mask,
      { strokeWidth = 3, color = white, opacity = 1, outside = false } = {},
    ) {
      link(mask, "curve");
      const stroke =
        color instanceof Port
          ? color
          : node("color", "color", { value: color });
      return node("instances", "curveSections", {
        curve: this,
        mask,
        stroke,
        strokeWidth,
        opacity,
        outside,
      });
    }
    samples(count) {
      check(
        Number.isInteger(count) && count >= 2 && count <= 4096,
        "Use 2–4096 samples",
      );
      return node("instances", "sprites", {
        count,
        size: 1,
        columns: 1,
        stepX: 0,
        stepY: 0,
      }).field(this, { mode: "spring", drive: "progress", kick: 0 });
    }
    // A later field replaces path* attributes. Retain the source frame so that
    // an independent mask can gate displacement along the original normal.
    frame(count) {
      return this.samples(count).capture({
        u: "attr_pathU",
        arc: "attr_pathArc",
        nx: "attr_pathNX",
        ny: "attr_pathNY",
      });
    }
    trim(start, end, samples = 256) {
      return node("curve", "curveTrim", { curve: this, start, end, samples });
    }
    segments(count, { start = 0, end = 1, inset = 0 } = {}) {
      check(
        Number.isInteger(count) &&
          count > 0 &&
          count <= 64 &&
          start >= 0 &&
          start < end &&
          end <= 1 &&
          inset >= 0 &&
          inset < 0.5,
        "Invalid slice range",
      );
      const step = (end - start) / count;
      return Array.from({ length: count }, (_, i) =>
        this.trim(start + step * (i + inset), start + step * (i + 1 - inset)),
      );
    }
    smooth(options) {
      return node("curve", "curveSmooth", { ...options, curve: this });
    }
    wave(options) {
      return node("curve", "curveWave", { ...options, curve: this });
    }
    // Measure stations on the rest guide before combining any masks.
    // Closed curves blend adjacent whole modes to keep the seam continuous.
    oscillate({
      frequency,
      amplitude,
      phase = 0,
      profile = 0,
      speed = 0,
      closed = false,
      masks = [],
      samples = closed ? 512 : 256,
    }) {
      const f = scalarName(frequency, 0, 32, "wave");
      const a = scalarName(amplitude, 0, 1000000, "wave");
      const p = scalarName(phase, -36000, 36000, "wave");
      const rate = scalarName(speed, -60, 60, "wave");
      const shape = scalarName(profile, 0, 0.5, "wave");
      check(Array.isArray(masks), "Expected an array of masks");
      let points = this.frame(samples);
      if (masks.length) points = points.inside(masks);
      const phaseAtTime = "(" + p + ")/360-time*(" + rate + ")";
      const wave = (cycles) =>
        "cos(6.283185307179586*(attr_u*(" + cycles + ")+attr_turn))";
      const low = "floor(" + f + ")";
      const carrier = closed
        ? "lerp(" +
          wave(low) +
          "," +
          wave(low + "+1") +
          "," +
          f +
          "-" +
          low +
          ")"
        : wave(f);
      return points
        .capture({ turn: phaseAtTime })
        .capture({ carrier })
        .displace(
          a +
            (masks.length ? "*attr_inside" : "") +
            "*attr_carrier*(1+" +
            shape +
            "*(1-attr_carrier*attr_carrier))",
        )
        .curve(closed);
    }
    transform(options) {
      return node("curve", "curveTransform", { ...options, curve: this });
    }
    stroke(strokeWidth = 3, color = white, samples) {
      return node("instances", "curveToPath", {
        curve: this,
        samples,
        strokeWidth,
        fill: strokeColor(clear),
        stroke: strokeColor(color),
      });
    }
    spring({ samples = 64, closed = false, ...options } = {}) {
      check(
        Number.isInteger(samples) && samples >= 3 && samples <= 256,
        "Use 3–256 spring samples",
      );
      const points = node("instances", "sprites", {
        count: samples,
        columns: 1,
        stepX: 0,
        stepY: 0,
        size: 1,
      });
      return points
        .field(this, {
          kick: 50,
          ...options,
          mode: "spring",
          drive: "progress",
        })
        .curve(closed);
    }
  }
  function expressions(fields) {
    return Object.fromEntries(
      Object.entries(fields).map(([name, value]) => {
        check(
          Number.isFinite(value) || (typeof value === "string" && value.trim()),
          "Use a finite number or Fields expression for " + name,
        );
        return [name, String(value)];
      }),
    );
  }
  class Items extends Port {
    // Start at a projected hit. Share one pin-relative basis across every
    // corner of an attached shape. At coincidence use the contour normal.
    contactFrame(pinX, pinY) {
      const scalarOrExpression = (v) =>
        v instanceof Port ? scalarName(v, -1e6, 1e6, "contactFrame") : v;
      const pin = expressions({
        x: scalarOrExpression(pinX),
        y: scalarOrExpression(pinY),
      });
      const axes = this.capture({
        pinDX: "(" + pin.x + ")-x",
        pinDY: "(" + pin.y + ")-y",
      })
        .capture({ pinLength: "distance(attr_pinDX,attr_pinDY,0,0)" })
        .capture({
          contactX:
            "attr_pinDX/max(.00001,attr_pinLength)+attr_pathNX*(1-clamp(attr_pinLength*100000,0,1))",
          contactY:
            "attr_pinDY/max(.00001,attr_pinLength)+attr_pathNY*(1-clamp(attr_pinLength*100000,0,1))",
        });
      return (across = 0, toward = 0) => {
        const { a, t } = expressions({
          a: scalarOrExpression(across),
          t: scalarOrExpression(toward),
        });
        return axes.map({
          x: "x+attr_contactX*(" + t + ")-attr_contactY*(" + a + ")",
          y: "y+attr_contactY*(" + t + ")+attr_contactX*(" + a + ")",
        });
      };
    }
    // Carry an existing stream between corresponding stations on two
    // curves. Sample by index, so a crossing can't steal a nearby point.
    bindGuide(rest, guide, { strength = 1 } = {}) {
      const sample = { mode: "spring", drive: "progress", kick: 0 };
      return this.capture({
        bindX: "x",
        bindY: "y",
        bindMix:
          strength instanceof Port
            ? scalarName(strength, -100, 100, "strength")
            : strength,
      })
        .field(rest, sample)
        .capture({
          bindAlong: "(attr_bindX-x)*attr_pathTX+(attr_bindY-y)*attr_pathTY",
          bindAcross: "(attr_bindY-y)*attr_pathTX-(attr_bindX-x)*attr_pathTY",
        })
        .field(guide, sample)
        .map({
          x: "lerp(attr_bindX,x+attr_bindAlong*attr_pathTX-attr_bindAcross*attr_pathTY,attr_bindMix)",
          y: "lerp(attr_bindY,y+attr_bindAcross*attr_pathTX+attr_bindAlong*attr_pathTY,attr_bindMix)",
        });
    }
    // A contiguous stream of station attributes survives graph edits, keying,
    // save/reopen and composition evaluation. Mesh topology stays out of JSON.
    sweep({
      radius = 10,
      z = 0,
      aspect = 1,
      roll = 0,
      orbit = 0,
      angle = 0,
      closed = false,
      extrude,
      cap = extrude ? "flat" : "round",
      sides = 20,
      focal = 0,
      color,
      light = [-0.45, -0.65, 0.65],
      ambient = 0.32,
      gloss = 0.08,
      pitch = 0,
      ribs = 0,
      lineWidth = 1.35,
      ink = 0.7,
      outline = 0,
      cast = true,
      receive = true,
      contact = 0,
      contactSoftness,
      bevel,
      bevelSteps = 3,
      bevelEdges = "both",
      faceAmbient,
      sideColor,
      bevelColor,
      gradient,
      groupSize,
      ridge = 0,
      ...extra
    } = {}) {
      check(
        !Object.keys(extra).length,
        "Unknown sweep option " + Object.keys(extra).join(", "),
      );
      check(
        Number.isInteger(sides) && sides >= 3 && sides <= 48,
        "Use 3–48 sweep sides",
      );
      check(
        typeof closed === "boolean" && ["none", "flat", "round"].includes(cap),
        "Choose sweep closure and cap",
      );
      check(
        Array.isArray(light) && light.length === 3,
        "Use [x,y,z] for light",
      );
      if (extrude !== undefined)
        check(
          Array.isArray(extrude) && extrude.length === 3 && cap !== "round",
          "Use extrude: [dx,dy,dz] with a flat or open end",
        );
      check(
        typeof cast === "boolean" && typeof receive === "boolean",
        "Pass booleans for cast and receive",
      );
      const material = {};
      function rgb(name, value) {
        check(
          Array.isArray(value) &&
            [3, 4].includes(value.length) &&
            (value.length === 3 || value[3] === 1),
          "Use opaque linear RGB for " + name,
        );
        for (let i = 0; i < 3; i++) material[name + i] = value[i];
      }
      if (groupSize !== undefined)
        check(
          Number.isInteger(groupSize) && groupSize >= (closed ? 3 : 2),
          "Use a whole number of stations per group",
        );
      if (contactSoftness !== undefined) material.swFeather = contactSoftness;
      if (faceAmbient !== undefined) material.swFaceAmbient = faceAmbient;
      check(
        ["both", "front", "back"].includes(bevelEdges),
        "Choose both, front or back bevel edges",
      );
      if (bevelEdges !== "both")
        material.swEdges = bevelEdges === "front" ? 1 : 2;
      if (bevel !== undefined) {
        check(
          extrude !== undefined || (!closed && cap === "flat"),
          "Use bevel on an extrusion or flat tube caps",
        );
        check(
          Number.isInteger(bevelSteps) && bevelSteps >= 1 && bevelSteps <= 8,
          "Use 1–8 bevel steps",
        );
        check(
          typeof bevel !== "number" || bevel >= 0,
          "Use a nonnegative bevel",
        );
        material.swBevel = bevel;
        material.swSteps = bevelSteps;
      }
      if (sideColor !== undefined) rgb("swSide", sideColor);
      if (bevelColor !== undefined) rgb("swRim", bevelColor);
      if (gradient !== undefined) {
        const {
          type = "linear",
          space = "world",
          from,
          to,
          colors,
          positions,
          power = 1,
          ...unknown
        } = gradient;
        check(
          !Object.keys(unknown).length &&
            ["linear", "radial"].includes(type) &&
            ["world", "local", "screen"].includes(space),
          "Choose a linear or radial gradient in world, local or screen space",
        );
        check(
          [from, to].every(
            (v) => Array.isArray(v) && [2, 3].includes(v.length),
          ) &&
            from.length === to.length &&
            (space !== "screen" || from.length === 2),
          "Use matching XY or XYZ gradient endpoints, XY only on screen",
        );
        check(
          Array.isArray(colors) && colors.length >= 2 && colors.length <= 4,
          "Supply 2–4 gradient colors",
        );
        if (positions !== undefined) {
          check(
            Array.isArray(positions) &&
              positions.length === colors.length &&
              positions[0] === 0 &&
              positions.at(-1) === 1 &&
              Array.from(positions).every(
                (p, i) => Number.isFinite(p) && (!i || p > positions[i - 1]),
              ),
            "Use one strictly increasing position per color from 0 to 1",
          );
          for (let i = 1; i < positions.length - 1; i++)
            material["swPos" + i] = positions[i];
        }
        material.swGrad = type === "radial" ? 2 : 1;
        material.swSpace = ["world", "local", "screen"].indexOf(space);
        material.swCount = colors.length;
        material.swPower = power;
        for (let i = 0; i < from.length; i++) {
          material["swFrom" + i] = from[i];
          material["swTo" + i] = to[i];
        }
        colors.forEach((c, i) => rgb("swStop" + i, c));
      }
      const station = {
        ...material,
        ...(!cast ? { swCast: 0 } : {}),
        ...(!receive ? { swReceive: 0 } : {}),
        ...(extrude
          ? { swSolid: 1, swDX: extrude[0], swDY: extrude[1], swDZ: extrude[2] }
          : {}),
        swRadius: radius,
        swZ: z,
        swAspect: aspect,
        swRoll: roll,
        swOrbit: orbit,
        swAngle: angle,
        swFocal: focal,
        swLX: light[0],
        swLY: light[1],
        swLZ: light[2],
        swAmbient: ambient,
        swGloss: gloss,
        swPitch: pitch,
        swRibs: ribs,
        swLine: lineWidth,
        swInk: ink,
        swOutline: outline,
        swContact: contact,
        swRidge: ridge,
      };
      for (const [key, value] of Object.entries(station))
        if (value instanceof Port)
          station[key] = scalarName(value, -1e9, 1e9, key);
      return (color ? this.paint(color) : this).capture({
        themesSweep: 1,
        swIndex: groupSize
          ? "index-" + groupSize + "*floor(index/" + groupSize + ")"
          : "index",
        swClosed: Number(closed),
        swCap: ["none", "flat", "round"].indexOf(cap),
        swSides: extrude ? 8 : sides,
        ...station,
      });
    }
    // Measure all influences at the same position and apply the result once.
    // Signed distance is negative inside a closed contour. Do not clamp the
    // sum: two fully overlapping masks can reinforce or cancel each other.
    inside(masks) {
      check(
        Array.isArray(masks) && masks.length > 0,
        "Pass at least one closed mask",
      );
      return masks.reduce((items, { curve, falloff = 40, gain = 1 }, i) => {
        const radius = scalarName(falloff, 0.001, 1000000, "falloff");
        const weight = scalarName(gain, -100, 100, "gain");
        return items.field(curve).capture({
          inside:
            (i ? "attr_inside+" : "") +
            "(" +
            weight +
            ")*smooth(clamp(-attr_pathSigned/" +
            radius +
            ",0,1))",
        });
      }, this);
    }
    // Keep a local artwork point on the current station under rotation and scale.
    place({
      anchorX = 0,
      anchorY = 0,
      rotation = 0,
      scaleX = 1,
      scaleY = scaleX,
    } = {}) {
      const expression = (v) => {
        check(
          Number.isFinite(v) || (typeof v === "string" && v.trim()),
          "Use a number or Fields expression for placement",
        );
        return String(v);
      };
      return this.capture({
        placeAngle: expression(rotation),
        placeWidth: expression(scaleX),
        placeHeight: expression(scaleY),
        placeX: expression(anchorX),
        placeY: expression(anchorY),
      })
        .capture({
          placeCos: "cos(attr_placeAngle*0.017453292519943295)",
          placeSin: "sin(attr_placeAngle*0.017453292519943295)",
        })
        .map({
          x: "x-attr_placeX*attr_placeWidth*attr_placeCos+attr_placeY*attr_placeHeight*attr_placeSin",
          y: "y-attr_placeX*attr_placeWidth*attr_placeSin-attr_placeY*attr_placeHeight*attr_placeCos",
          rotation: "attr_placeAngle",
          scaleX: "attr_placeWidth",
          scaleY: "attr_placeHeight",
        });
    }
    atCenter(handle) {
      link(handle, "curve");
      // Reuse the opposite-station diameter across independent followers.
      // Do not share the follower instances or their captured attributes.
      if (!diameters.has(handle))
        diameters.set(handle, handle.samples(2).curve());
      return this.follow(diameters.get(handle), {
        progress: 0.5,
        spread: 0,
      }).map({ rotation: "0" });
    }
    // At a rail endpoint the nearest-point normal may be radial or
    // undefined. Derive the frame from two handles, independent of the hit.
    offsetFrom(origin, target, { along = 0, normal = 0 } = {}) {
      const u = scalarName(along, -1000000, 1000000, "along");
      const v = scalarName(normal, -1000000, 1000000, "normal");
      return this.atCenter(origin)
        .capture({ baseX: "x", baseY: "y" })
        .atCenter(target)
        .capture({ axisD: "distance(x,y,attr_baseX,attr_baseY)" })
        .capture({
          axisX:
            "(x-attr_baseX+0.0001*(1-ceil(clamp(attr_axisD,0,1))))/max(attr_axisD,0.0001)",
          axisY: "(y-attr_baseY)/max(attr_axisD,0.0001)",
        })
        .map({
          x: "attr_baseX+(" + u + ")*attr_axisX-(" + v + ")*attr_axisY",
          y: "attr_baseY+(" + u + ")*attr_axisY+(" + v + ")*attr_axisX",
        });
    }
    displace(distance) {
      return this.capture({ normalOffset: distance }).map({
        x: "x+attr_nx*attr_normalOffset",
        y: "y+attr_ny*attr_normalOffset",
      });
    }
    // Repeat a sampled spine around its local normal. Keep depth unsorted
    // until the caller has stacked every paint pass of every strand.
    strands({
      samples,
      count = 2,
      radius,
      phase = 0,
      depth = 0,
      nx = "attr_nx",
      ny = "attr_ny",
    } = {}) {
      check(
        Number.isInteger(samples) &&
          samples > 0 &&
          Number.isInteger(count) &&
          count >= 2 &&
          count * samples <= 100000,
        "Specify the samples per strand and at least two strands (100000 points total)",
      );
      for (const v of [radius, phase, depth, nx, ny])
        check(
          Number.isFinite(v) || (typeof v === "string" && v.trim()),
          "Use numbers or Fields expressions for strand parameters",
        );
      return this.capture({
        strandNX: String(nx),
        strandNY: String(ny),
        strandRadius: String(radius),
        strandPhase: String(phase),
        strandBase: String(depth),
      })
        .repeat({ count, columns: 1, stepX: 0, stepY: 0 })
        .capture({ strand: "floor(index/" + samples + ")" })
        .capture({
          strandAngle: "attr_strandPhase+attr_strand*6.28318530718/" + count,
        })
        .capture({
          front: "sin(attr_strandAngle)",
          strandOffset:
            "attr_strandRadius*cos(attr_strandAngle)/max(0.000001,distance(attr_strandNX,attr_strandNY,0,0))",
        })
        .capture({ depth: "attr_strandBase+attr_front" })
        .map({
          x: "x+attr_strandNX*attr_strandOffset",
          y: "y+attr_strandNY*attr_strandOffset",
        });
    }
    // Build an open seam instead of tracing the entire disk. Each mark
    // follows the local tangent, independently of the direction of depth
    // change. Use unit point sprites and sort with the tube after painting.
    beadSeams({ points, diameter, lift = 0.44 } = {}) {
      check(
        Number.isInteger(points) && points > 0 && 7 * points <= 100000,
        "Use the total strand point count (1–14285)",
      );
      for (const v of [diameter, lift])
        check(
          Number.isFinite(v) ? v >= 0 : typeof v === "string" && v.trim(),
          "Use nonnegative numbers or Fields expressions for seam diameter and lift",
        );
      // The existing strand normal is (-dy,dx). Recover the heading by
      // reducing each half-plane to a bounded half-angle slope.
      return this.capture({
        seamLen: "distance(attr_strandNX,attr_strandNY,0,0)+0.000001",
        seamD: String(diameter),
        seamZ: String(lift),
      })
        .capture({
          seamSlope: "-attr_strandNX/(attr_seamLen+abs(attr_strandNY))",
          seamWest: "ceil(clamp(-attr_strandNY,0,1))",
        })
        .capture({
          seamAngle: "attr_seamSlope*(45+15.64*(1-abs(attr_seamSlope)))",
        })
        .repeat({ count: 7, columns: 1, stepX: 0, stepY: 0 })
        .capture({
          seamStep: "floor(index/" + points + ")-3",
          depth: "attr_depth+attr_seamZ",
        })
        .capture({
          seamX:
            "(0.101-attr_seamStep*attr_seamStep*0.026)*attr_seamD/attr_seamLen",
          seamY: "attr_seamStep*0.13*attr_seamD/attr_seamLen",
        })
        .map({
          rotation:
            "180*attr_seamWest+(1-2*attr_seamWest)*2*attr_seamAngle+attr_seamStep*18",
          scaleX: "max(0.0001,attr_seamD*0.069)",
          scaleY:
            "max(0.0001,attr_seamD*(0.197+attr_seamStep*attr_seamStep*0.010))",
          x: "x+attr_strandNY*attr_seamX+attr_strandNX*attr_seamY",
          y: "y-attr_strandNX*attr_seamX+attr_strandNY*attr_seamY",
          opacity:
            "clamp(attr_seamD*10000,0,1)*clamp((attr_seamLen-0.000001)*10000,0,1)",
        });
    }
    sort(key, descending = false) {
      return node("instances", "sort", { source: this, key, descending });
    }
    range(key, minimum, maximum) {
      return node("instances", "filter", {
        source: this,
        key,
        minimum,
        maximum,
      });
    }
    crossings(curve, mask, { align = 1, turn = 0 } = {}) {
      link(curve, "curve");
      link(mask, "curve");
      return node("instances", "curveCrossings", {
        source: this,
        curve,
        mask,
        align,
        turn,
      });
    }
    field(curve, settings = {}) {
      link(curve, "curve");
      return node("instances", "pathEffector", {
        ...settings,
        source: this,
        curve,
      });
    }
    // Project live drivers onto the disk before deriving depth or filtering
    // visible curves. Leave their editable source keys untouched.
    clampRadius({ centerX, centerY, radius }) {
      for (const v of [centerX, centerY, radius])
        check(
          Number.isFinite(v) || (typeof v === "string" && v.trim()),
          "Use numbers or Fields expressions for the center and radius",
        );
      check(
        typeof radius !== "number" || radius >= 0,
        "Use a nonnegative radius",
      );
      const factor =
        "max(0,attr_limitR)/max(0.000001,max(attr_limitR,distance(x,y,attr_limitX,attr_limitY)))";
      return this.capture({
        limitX: String(centerX),
        limitY: String(centerY),
        limitR: String(radius),
      }).map({
        x: "attr_limitX+(x-attr_limitX)*" + factor,
        y: "attr_limitY+(y-attr_limitY)*" + factor,
      });
    }
    // Map a centered unit disk through the two displacement vectors
    // (a,b) and (c,d). Eigenvectors of J Jᵀ give the projected ellipse.
    affineDisk({ a = 1, b = 0, c = 0, d = 1, diameter = 1 } = {}) {
      for (const v of [a, b, c, d, diameter])
        check(
          Number.isFinite(v) || (typeof v === "string" && v.trim()),
          "Use numbers or Fields expressions for the disk projection",
        );
      check(
        typeof diameter !== "number" || diameter >= 0,
        "Use a nonnegative diameter",
      );
      // Fields has no atan2. Reduce the half angle to a slope in [-1,1]
      // and approximate atan there, then restore the vertical quadrant.
      const atan =
        "attr_diskR*(0.999866+attr_diskZ*(-0.3302995+attr_diskZ*(0.180141+attr_diskZ*(-0.085133+0.0208351*attr_diskZ))))*57.29577951";
      return this.capture({
        diskA: String(a),
        diskB: String(b),
        diskC: String(c),
        diskD: String(d),
        diskSize: String(diameter),
      })
        .capture({
          diskXX: "attr_diskA*attr_diskA+attr_diskC*attr_diskC",
          diskYY: "attr_diskB*attr_diskB+attr_diskD*attr_diskD",
          diskXY: "attr_diskA*attr_diskB+attr_diskC*attr_diskD",
          diskDet: "abs(attr_diskA*attr_diskD-attr_diskB*attr_diskC)",
        })
        .capture({
          diskDiff: "attr_diskXX-attr_diskYY",
          diskGap: "distance(attr_diskXX,2*attr_diskXY,attr_diskYY,0)",
        })
        .capture({
          diskMajor: "sqrt((attr_diskXX+attr_diskYY+attr_diskGap)/2)",
          diskR:
            "2*attr_diskXY/max(0.000000001,attr_diskGap+abs(attr_diskDiff))",
          diskFlip: "ceil(clamp(-attr_diskDiff,0,1))",
          diskSign: "1-2*ceil(clamp(-attr_diskXY,0,1))",
        })
        .capture({ diskZ: "attr_diskR*attr_diskR" })
        .map({
          scaleX: "max(0.0001,attr_diskSize*attr_diskMajor)",
          scaleY:
            "max(0.0001,attr_diskSize*attr_diskDet/max(0.000000001,attr_diskMajor))",
          rotation:
            "90*attr_diskFlip*attr_diskSign+(1-2*attr_diskFlip)*" + atan,
        });
    }
    // A unit sprite represents one interval. The slide solver already
    // measures the rail and normalizes advances in source order each frame.
    fitIntervals(curve, { weight = 1, height = 1 } = {}) {
      for (const v of [weight, height])
        check(
          Number.isFinite(v) ? v > 0 : typeof v === "string" && v.trim(),
          "Use a positive number or Fields expression for each interval dimension",
        );
      return this.capture({
        intervalWeight: String(weight),
        intervalHeight: String(height),
      })
        .map({ scaleX: "max(0.0001,attr_intervalWeight)", scaleY: "1" })
        .slide(curve, { gap: 0, fitMode: "fill" })
        .capture({
          spanStart: "clamp(attr_pathU-0.5*attr_pathScale/attr_pathLength,0,1)",
          spanEnd: "clamp(attr_pathU+0.5*attr_pathScale/attr_pathLength,0,1)",
        })
        .map({ scaleY: "max(0.0001,attr_intervalHeight)" });
    }
    slide(curve, settings = {}) {
      check(
        ["shrink", "fill", "centers"].includes(settings.fitMode ?? "shrink"),
        "Choose shrink, fill or centers for fitMode",
      );
      return this.field(curve, { align: 1, ...settings, mode: "slide" });
    }
    follow(curve, options = {}) {
      link(curve, "curve");
      return node("instances", "followCurve", {
        duplicateClosedEndpoint: false,
        ...options,
        source: this,
        curve,
      });
    }
    curve(closed = false) {
      return node("curve", "instancesToCurve", { source: this, closed });
    }
    // Deposit translated impressions behind the face before the film pass.
    // Sample on the original stream so index and position stay local.
    inkTrail({
      dx = 0,
      dy = 0,
      density = 0.55,
      falloff = 1,
      samples = 6,
    } = {}) {
      check(
        Number.isInteger(samples) && samples > 0 && samples <= 16,
        "Use 1–16 ink trail samples",
      );
      check(
        Number.isFinite(falloff) && falloff >= 0 && falloff <= 8,
        "Use an ink trail falloff of 0–8",
      );
      const value = (v, lo, hi) =>
        typeof v === "string" ? v : scalarName(v, lo, hi, "inkTrail");
      const impressions = this.capture({
        trailDX: value(dx, -1e6, 1e6),
        trailDY: value(dy, -1e6, 1e6),
        trailInk: value(density, 0, 1),
      });
      const weights = Array.from({ length: samples }, (_, i) =>
        Math.pow((i + 1) / samples, falloff),
      );
      const total = weights.reduce((a, b) => a + b, 0);
      const layers = weights.map((w, i) => {
        const u = (samples - i) / samples;
        return impressions.map({
          x: "x+attr_trailDX*" + u,
          y: "y+attr_trailDY*" + u,
          opacity: "clamp(attr_trailInk,0,1)*" + (w / total).toFixed(10),
        });
      });
      return stack(...layers, this);
    }
    // Offset a shared clock per item. Negative delay starts at the right.
    stagger({
      clock = "time",
      delay = 0,
      rank = "index",
      last = "count-1",
      period,
    } = {}) {
      const value = (v) =>
        typeof v === "string" ? v : scalarName(v, -1e6, 1e6, "stagger");
      const items = this.capture({
        localTime:
          "(" +
          value(clock) +
          ")-max(0," +
          value(delay) +
          ")*(" +
          value(rank) +
          ")-max(0,-(" +
          value(delay) +
          "))*((" +
          value(last) +
          ")-(" +
          value(rank) +
          "))",
      });
      if (period == null) return items;
      check(
        Number.isFinite(period) && period > 0,
        "Use a positive stagger period",
      );
      return items.capture({
        phase:
          "attr_localTime/" + period + "-floor(attr_localTime/" + period + ")",
      });
    }
    // Deform a row of adjacent shapes by moving each shared boundary once.
    // Ink bounds are measured before fitting. Endpoints stay pinned and
    // neighboring slots cannot invert, even on a large negative delay.
    stretchSpans({
      edges,
      widths,
      bearings,
      axis = "x",
      gap = 0,
      offset = 0,
      clock = "time",
      period,
      delay = 0,
      amplitude = 0,
    } = {}) {
      const n = widths?.length;
      check(Array.isArray(widths) && n >= 2 && n <= 16, "Supply 2–16 widths");
      const gaps = Array.isArray(gap) ? gap : Array(n + 1).fill(gap);
      const inset = (i) => (gaps[i] + gaps[i + 1]) / 2;
      check(
        widths.every((v) => Number.isFinite(v) && v > 0) &&
          Array.isArray(edges) &&
          edges.length === n + 1 &&
          edges.every(Number.isFinite) &&
          gaps.length === n + 1 &&
          gaps.every((v) => Number.isFinite(v) && v >= 0) &&
          widths.every((_, i) => edges[i + 1] - edges[i] > inset(i)) &&
          (bearings == null ||
            (Array.isArray(bearings) &&
              bearings.length === n &&
              bearings.every(Number.isFinite))) &&
          (axis === "x" || axis === "y") &&
          Number.isFinite(period) &&
          period > 0,
        "Supply 2–16 positive widths, increasing edges, optional bearings, a valid gap, axis and positive period",
      );
      const scalar = (v) =>
        v instanceof Port ? scalarName(v, -1e6, 1e6, "stretchSpans") : v;
      const at = (values) =>
        values
          .map((v, i) => "(" + v + ")*max(0,1-abs(index-" + i + "))")
          .join("+");
      const limits = edges.map((edge, i) =>
        !i || i === n
          ? 0
          : 0.47 *
            Math.min(
              edge - edges[i - 1] - inset(i - 1),
              edges[i + 1] - edge - inset(i),
            ),
      );
      const slots = this.capture({
        spanPad: at(gaps.slice(0, -1).map((v) => v * 0.5)),
        spanGap: at(widths.map((_, i) => inset(i))),
        spanWidth: at(widths),
        spanBearing: bearings ? at(bearings) : 0,
        spanA: at(edges.slice(0, -1)),
        spanB: at(edges.slice(1)),
        spanLimitA: at(limits.slice(0, -1)),
        spanLimitB: at(limits.slice(1)),
        spanAmplitude: scalar(amplitude),
        spanDelay: scalar(delay),
        spanClock: scalar(clock),
        spanOffset: scalar(offset),
      });
      const boundary = (side, rank) => {
        const limit = "attr_spanLimit" + side;
        const phase = `attr_spanClock-max(0,attr_spanDelay)*(${rank})-max(0,-attr_spanDelay)*(${n}-(${rank}))`;
        return `attr_span${side}+clamp(attr_spanAmplitude,-${limit},${limit})*sin(6.283185307179586*(${phase})/${period})`;
      };
      return slots
        .capture({
          spanLeft: boundary("A", "index"),
          spanRight: boundary("B", "index+1"),
        })
        .capture({
          spanScale:
            "(attr_spanRight-attr_spanLeft-attr_spanGap)/max(0.00001,attr_spanWidth)",
        })
        .map({
          [axis]:
            "attr_spanOffset+attr_spanLeft+attr_spanPad-attr_spanBearing*attr_spanScale",
          [axis === "x" ? "scaleX" : "scaleY"]: "attr_spanScale",
        });
    }
    // One uniform pass per ink layer. Capture only supplied values so
    // ordinary drawings pay no cost and unused controls are pruned.
    distort(options = {}) {
      link(this, "instances");
      const { ink, ...params } = options;
      const fields = { themesFilm: 1 };
      if (ink !== undefined) {
        check(
          Array.isArray(ink) &&
            ink.length === 2 &&
            ink.every((v) => /^#[a-f0-9]{6}$/i.test(v)),
          "Use two #rrggbb ink colors",
        );
        fields.fxLeft = parseInt(ink[0].slice(1), 16);
        fields.fxRight = parseInt(ink[1].slice(1), 16);
        fields.fxFront = 0.5;
        fields.fxSoftness = 0.2;
      }
      const names = [
        "waveX",
        "waveY",
        "frequency",
        "phase",
        "roughness",
        "tear",
        "smear",
        "smearEnd",
        "trailGain",
        "mix",
        "bias",
        "grain",
        "streak",
        "dust",
        "scratches",
        "exposure",
        "seed",
        "front",
        "frontEnd",
        "softness",
      ];
      for (const [key, value] of Object.entries(params)) {
        check(names.includes(key), "Unknown distortion " + key);
        check(
          ink || !["front", "frontEnd", "softness"].includes(key),
          "A color front requires two ink colors",
        );
        fields["fx" + key[0].toUpperCase() + key.slice(1)] =
          value instanceof Port ? scalarName(value, -1e9, 1e9, key) : value;
      }
      fields.fxExposure ??= `floor(time*${fps.numerator}/${fps.denominator}+0.5)`;
      return this.capture(fields);
    }
    // Centered scaling of an unrotated unit-scale rectangle/ellipse.
    // The field samples its center, while map() positions its corner.
    scaleFromCenter(width, height, scaleX, scaleY = scaleX) {
      check(
        [width, height].every((v) => Number.isFinite(v) && v > 0),
        "Supply positive unscaled dimensions",
      );
      const factors = expressions({ scaleX, scaleY });
      return this.map({
        x: "x+" + width / 2 + "*(1-(" + factors.scaleX + "))",
        y: "y+" + height / 2 + "*(1-(" + factors.scaleY + "))",
        ...factors,
      });
    }
    map(fields) {
      return node("instances", "map", {
        source: this,
        fields: expressions(fields),
      });
    }
    capture(fields) {
      return node("instances", "capture", {
        source: this,
        fields: expressions(fields),
      });
    }
    paint(fill, opacity = 1) {
      return node("instances", "paint", { source: this, fill, opacity });
    }
    repeat(options) {
      return node("instances", "repeat", { ...options, source: this });
    }
  }
  // New tracked rails are data in the document, never a mutation of the
  // input sketch. Keys use absolute composition frames and pixel handles.
  function morphGuide(
    layerId,
    poses,
    { closed = false, name = layerId, interpolation = "linear", maxError } = {},
  ) {
    check(
      valid(layerId) &&
        !comp.layers[layerId] &&
        !guides.has(layerId) &&
        layerId !== id + "-owner" &&
        layerId !== id + "-ink",
      "Choose an unused guide id",
    );
    const count = poses?.[0]?.[1]?.length;
    check(
      Array.isArray(poses) &&
        count >= (closed ? 3 : 2) &&
        typeof closed === "boolean",
      "Provide guide samples",
    );
    let last = -1;
    // Path morphs interpolate linearly. Pin the last visible frame of a
    // held segment to the outgoing pose, including its Bezier handles.
    const samples = [];
    for (const [i, [frame, points, mode = interpolation]] of poses.entries()) {
      check(
        mode === "linear" || mode === "hold",
        "Choose linear or hold interpolation",
      );
      samples.push([frame, points]);
      const next = poses[i + 1]?.[0];
      if (mode === "hold" && next > frame + 1) samples.push([next - 1, points]);
    }
    let keys = samples.map(([frame, points]) => {
      const time = tick(frame);
      check(
        Number.isSafeInteger(frame) &&
          time > last &&
          time < comp.duration &&
          points.length === count,
        "Use increasing composition frames and a fixed vertex count",
      );
      last = time;
      return {
        time,
        vertices: points.map((point) => {
          check(
            Array.isArray(point) &&
              [2, 6].includes(point.length) &&
              point.every(Number.isFinite),
            "Each point needs x, y and optional relative in and out handles",
          );
          const [x, y, inX = 0, inY = 0, outX = 0, outY = 0] = point;
          return {
            x: x / width,
            y: y / height,
            inX: inX / width,
            inY: inY / height,
            outX: outX / width,
            outY: outY / height,
          };
        }),
      };
    });
    if (keys.length > 128) {
      // Preserve the two ends of each plateau. Equal positions alone are
      // insufficient because the tangent handles may still be moving.
      const signatures = keys.map((key) => JSON.stringify(key.vertices));
      keys = keys.filter(
        (_, i) =>
          signatures[i] !== signatures[i - 1] ||
          signatures[i] !== signatures[i + 1],
      );
    }
    // Opt in to spatial simplification with an explicit pixel tolerance.
    // A Bezier segment lies inside its control hull. Checking both handle
    // endpoints as well as the anchors bounds every point at the same u.
    if (maxError !== undefined) {
      check(
        Number.isFinite(maxError) && maxError >= 0,
        "Use a pixel tolerance",
      );
      check(
        poses.every(([, , mode = interpolation]) => mode === "linear"),
        "Do not simplify across held guide poses",
      );
      const selected = new Set([0, keys.length - 1]);
      const spans = [];
      function inspect(a, b) {
        if (b <= a + 1) return;
        let error = maxError,
          at;
        for (let i = a + 1; i < b; i++) {
          const t =
            (keys[i].time - keys[a].time) / (keys[b].time - keys[a].time);
          for (let j = 0; j < count; j++) {
            const delta = (k) =>
              keys[i].vertices[j][k] -
              ((1 - t) * keys[a].vertices[j][k] + t * keys[b].vertices[j][k]);
            const x = delta("x"),
              y = delta("y");
            const distance = (dx, dy) => Math.hypot(width * dx, height * dy);
            const e = Math.max(
              distance(x, y),
              distance(x + delta("inX"), y + delta("inY")),
              distance(x + delta("outX"), y + delta("outY")),
            );
            if (e > error) {
              error = e;
              at = i;
            }
          }
        }
        if (at !== undefined) spans.push({ a, b, at, error });
      }
      inspect(0, keys.length - 1);
      while (spans.length && selected.size < 128) {
        spans.sort((a, b) => a.error - b.error);
        const { a, at, b } = spans.pop();
        selected.add(at);
        inspect(a, at);
        inspect(at, b);
      }
      if (spans.length) {
        const peak = Math.max(...spans.map((s) => s.error));
        throw Error(
          "Guide " +
            layerId +
            " still differs by " +
            peak.toFixed(3) +
            " px at 128 keys. Split the motion or review a larger maxError.",
        );
      }
      keys = keys.filter((_, i) => selected.has(i));
    }
    if (keys.length > 128) {
      check(
        keys.length <= 128,
        "Guide " +
          layerId +
          " needs " +
          keys.length +
          " morph keys after removing duplicate poses. The limit is 128. " +
          "Keep the turns and hold boundaries, then simplify continuous motion.",
      );
    }
    const transform = {
      x: scalar(0),
      y: scalar(0),
      scaleX: scalar(1),
      scaleY: scalar(1),
      rotation: scalar(0),
    };
    const group = {
      id: "rail",
      closed,
      vertices: keys[0].vertices,
      ...(keys.length > 1 ? { morph: { keys } } : {}),
      transform,
      trim: { start: scalar(0), end: scalar(1), offset: scalar(0) },
      repeater: {
        count: 1,
        x: scalar(0),
        y: scalar(0),
        rotation: scalar(0),
        scale: scalar(1),
        opacity: scalar(1),
      },
    };
    guides.set(layerId, {
      id: layerId,
      name,
      start: 0,
      duration: comp.duration,
      hidden: true,
      content: {
        kind: "shape",
        shape: "path",
        fill: clear,
        stroke: white,
        strokeWidth: 1,
        radius: 0,
        groups: [group],
      },
      transform: {
        ...transform,
        width: scalar(width),
        height: scalar(height),
        opacity: scalar(1),
      },
    });
    return path(layerId);
  }
  function path(layerId, options = {}) {
    const {
      compositionId: source = compositionId,
      groupId = "",
      maskIndex = -1,
      maskId,
      contourIndex = 0,
      copyIndex = 0,
      ignoreTrim = true,
      geometryOnly = true,
      strokeIndex,
    } = options;
    const layer =
      doc.compositions[source]?.layers[layerId] ??
      (source === compositionId ? guides.get(layerId) : undefined);
    check(
      layer &&
        [!!groupId, maskIndex !== -1, !!maskId].filter(Boolean).length <= 1,
      "Choose an existing path or a single mask",
    );
    if (maskIndex !== -1)
      check(
        Number.isInteger(maskIndex) && layer.masks?.[maskIndex],
        "Missing mask",
      );
    else if (!maskId) {
      check(layer.content.kind === "shape", "Choose a shape layer");
      const groups = layer.content.groups ?? [];
      if (groupId || layer.content.shape === "path")
        check(
          groupId ? groups.some((g) => g.id === groupId) : groups.length === 1,
          "Choose a valid groupId",
        );
    }
    const plain = Object.keys(options).length === 0;
    if (plain && plainPaths.has(layerId)) return plainPaths.get(layerId);
    const curve = node("curve", "pathSource", {
      compositionId: source,
      layerId,
      groupId,
      maskIndex,
      maskId,
      strokeIndex,
      contourIndex,
      copyIndex,
      ignoreTrim,
      geometryOnly,
      space: "composition_pixels",
    });
    if (plain) plainPaths.set(layerId, curve);
    return curve;
  }
  // Sprite positions are centers. Stagger rows before sampling any mask.
  function dotGrid(
    columns,
    rows,
    {
      size = 8,
      stepX = width / columns,
      stepY = height / rows,
      staggerX = 0,
      x = stepX / 2,
      y = stepY / 2,
    } = {},
  ) {
    check(
      [columns, rows].every((v) => Number.isInteger(v) && v > 0) &&
        columns * rows <= 100000,
      "Use 1–100000 dots",
    );
    check(
      [x, y, stepX, stepY, staggerX, size].every(Number.isFinite) &&
        size >= 0.001 &&
        size <= 4096,
      "Invalid dot layout",
    );
    const points = node("instances", "sprites", {
      count: columns * rows,
      columns,
      size,
      x,
      y,
      stepX,
      stepY,
    });
    if (!staggerX) return points;
    return points.map({
      x:
        "x+(" +
        staggerX +
        ")*(floor(index/" +
        columns +
        ")-2*floor(index/" +
        columns * 2 +
        "))",
    });
  }
  function grid(
    columns,
    rows,
    { w = 12, h = w, shape = "rectangle", radius = 0 } = {},
  ) {
    check(
      [columns, rows].every((v) => Number.isInteger(v) && v > 0) &&
        columns * rows <= 256,
      "Use 1–256 grid cells",
    );
    check(["rectangle", "ellipse"].includes(shape), "Unknown grid shape");
    const stepX = width / columns,
      stepY = height / rows;
    return node("instances", shape, {
      width: w,
      height: h,
      x: (stepX - w) / 2,
      y: (stepY - h) / 2,
      radius: shape === "rectangle" ? radius : undefined,
    }).repeat({ count: columns * rows, columns, stepX, stepY });
  }
  let sceneFields;
  function scene(key, options) {
    check(
      !sceneFields &&
        typeof key === "string" &&
        /^[A-Za-z][a-zA-Z0-9_]{0,47}$/.test(key),
      "Choose one short scene identifier per rig",
    );
    sceneFields = { ["themesWorld_" + key]: 1 };
    if (options === undefined) return;
    const {
      yaw = 0,
      pitch = 0,
      roll = 0,
      zoom = 1,
      focal = 0,
      target = [width / 2, height / 2, 0],
      pan = [0, 0],
      light = [-0.45, -0.65, 0.65],
      shadow = 0.5,
      softness = 1,
      bias = 1,
      ...extra
    } = options;
    check(
      !Object.keys(extra).length,
      "Unknown scene option " + Object.keys(extra).join(", "),
    );
    check(
      Array.isArray(target) &&
        target.length === 3 &&
        Array.isArray(pan) &&
        pan.length === 2 &&
        Array.isArray(light) &&
        light.length === 3,
      "Use XYZ target, XY pan and XYZ light",
    );
    const fields = {
      scCamera: 1,
      scYaw: yaw,
      scPitch: pitch,
      scRoll: roll,
      scZoom: zoom,
      scFocal: focal,
      scX: target[0],
      scY: target[1],
      scZ: target[2],
      scPanX: pan[0],
      scPanY: pan[1],
      scLX: light[0],
      scLY: light[1],
      scLZ: light[2],
      scShadow: shadow,
      scSoft: softness,
      scBias: bias,
    };
    for (const [k, value] of Object.entries(fields))
      sceneFields[k] =
        value instanceof Port ? scalarName(value, -1e9, 1e9, k) : value;
  }
  // A straight, flat rectangular receiver. The rear face can be given depth.
  function plane({
    x = 0,
    y = 0,
    w = width,
    h = height,
    z = 0,
    depth = 0.01,
    color = white,
    cast = false,
    receive = true,
    ambient = 1,
    gradient,
    bevel,
    bevelSteps,
    bevelEdges,
    faceAmbient,
    bevelColor,
    sideColor,
    contactSoftness,
  } = {}) {
    check(
      [x, y, w, h, depth].every(Number.isFinite) && w > 0 && h > 0 && depth > 0,
      "Use a positive plane size and depth",
    );
    return node("curve", "polylineCurve", {
      points: [
        [x, y + h / 2],
        [x + w, y + h / 2],
      ],
      closed: false,
    }).sweep({
      gradient,
      bevel,
      bevelSteps,
      bevelEdges,
      faceAmbient,
      bevelColor,
      sideColor,
      contactSoftness,
      samples: Math.min(256, Math.max(2, Math.ceil(w / 32))),
      radius: h / 2,
      extrude: [0, 0, -depth],
      color,
      ambient,
      gloss: 0,
      z,
      cast,
      receive,
    });
  }
  let effect;
  const programmable = effectTools({
    node,
    stack,
    number,
    link,
    width,
    height,
    binding: (value) => scalarName(value, -1e9, 1e9, "effect"),
    install(output, recipe) {
      check(!effect, "Use passes for a chain of effects");
      effect = { output, recipe: structuredClone(recipe) };
    },
  });
  function build(output, { animatePanel = !!effect, index } = {}) {
    check(
      !effect || (output === effect.output && !sceneFields),
      "Apply a programmable effect once to the final stack outside a shared scene",
    );
    check(
      index === undefined ||
        (Number.isSafeInteger(index) &&
          index >= 0 &&
          index <= comp.layerOrder.length),
      "Choose a layer index within the composition",
    );
    if (sceneFields) output = output.capture(sceneFields);
    const outputNodeId = link(output, "instances");
    const reachable = new Set([outputNodeId]);
    for (const n of [...nodes].reverse())
      if (reachable.has(n.id))
        for (const edge of Object.values(n.inputs)) reachable.add(edge);
    const active = nodes.filter((n) => reachable.has(n.id));
    // A stack can overflow even when each individual grid is valid.
    // Count only proven non-sprite instances. Dynamic counts, filtered
    // streams, glyph shaping and unknown operators stay renderer checks.
    const minimum = new Map();
    for (const { id, op, inputs, params } of active) {
      const source = minimum.get(inputs.source) ?? 0;
      let count = 0;
      if (["rectangle", "ellipse", "curveToPath", "text"].includes(op))
        count = 1;
      if (["capture", "map", "paint", "sort"].includes(op)) count = source;
      if (op === "repeat" && Number.isSafeInteger(params.count))
        count = source * params.count;
      if (op === "stack")
        count = (minimum.get(inputs.a) ?? 0) + (minimum.get(inputs.b) ?? 0);
      check(
        count <= 256,
        `visual_instance_budget at ${id} (${op}). At least ${count} vector instances exceed 256. Reduce repeats, reuse one artwork layer, or use sprites for particles.`,
      );
      minimum.set(id, count);
    }
    const finishes = active.filter((n) => n.params.fields?.themesFilm === "1");
    check(
      !finishes.length ||
        (finishes.length === 1 && finishes[0].id === outputNodeId),
      "Apply distort once to the final stack, or use separate rig layers",
    );
    const used = new Set(
      active.filter((n) => n.op === "control").map((n) => n.params.controlId),
    );
    for (const n of active)
      if (["map", "capture"].includes(n.op))
        for (const field of Object.values(n.params.fields))
          for (const token of String(field).match(/[a-zA-Z_]\w*/g) ?? [])
            used.add(token);
    check(
      active.length <= 128,
      "Exceeds 128 Fields nodes (" +
        active.length +
        "). Reuse handle paths and branch from one shared capture before painting.",
    );
    const connected = controls.filter((c) => used.has(c.id));
    const title = effect && name === id ? effect.recipe.name : name;
    const program = {
      schemaVersion: "adcut-visual-program/v1",
      id: programId,
      name: title,
      controls: connected.map((c) =>
        effect && c.id === mixId
          ? { ...c, description: effectPrefix + JSON.stringify(effect.recipe) }
          : c,
      ),
      nodes: active,
      outputNodeId,
    };
    const layer = {
      id: layerId,
      name: title,
      start,
      duration,
      locked: false,
      hidden: false,
      blend: "normal",
      effects: [],
      content: {
        kind: "visualProgram",
        definitionId: programId,
        controls: Object.fromEntries(
          connected.map((c) => [c.id, channels[c.id]]),
        ),
      },
      transform: Object.fromEntries(
        Object.entries({
          x: 0,
          y: 0,
          width,
          height,
          scaleX: 1,
          scaleY: 1,
          rotation: 0,
          opacity: 1,
        }).map(([k, v]) => [k, scalar(v)]),
      ),
    };
    const targets = connected
      .filter((c) => animatePanel || !channels[c.id].keys.length)
      .map((c) => ({ ...c, targets: [{ layerId }] }));
    check(targets.length <= 32, "Expose at most 32 sliders");
    const operations = [
      ...Array.from(guides.values())
        .filter((layer) =>
          active.some(
            (n) =>
              n.op === "pathSource" &&
              n.params.compositionId === compositionId &&
              n.params.layerId === layer.id,
          ),
        )
        .map((layer) => ({ type: "putLayer", compositionId, layer })),
      { type: "putVisualProgram", program },
      {
        type: "putLayer",
        compositionId,
        layer,
        ...(index === undefined ? {} : { index }),
      },
    ];
    const panel = targets.length
      ? { type: "createControlRig", rigId: id, name: title, controls: targets }
      : undefined;
    // A saved construction binds static targets. Once bound, the owner
    // carries the keys so the editor can still animate the same sliders.
    if (animatePanel && panel) {
      const edits = [];
      for (const c of targets) {
        if (!channels[c.id].keys.length) continue;
        edits.push({
          type: "setSavedConstructionInput",
          controlId: c.id,
          channel: channels[c.id],
        });
        layer.content.controls[c.id] = scalar(c.default);
      }
      if (edits.length)
        return structuredClone({
          operations,
          panel,
          animation: {
            type: "rigCommand",
            action: "patch",
            request: { compositionId, rigId: id, edits },
          },
        });
    }
    return structuredClone({ operations, panel });
  }
  function trace(count, fields, closed = false) {
    check(
      Number.isInteger(count) && count >= 3 && count <= 256,
      "Use 3–256 trace samples",
    );
    return node("instances", "sprites", {
      count,
      columns: 1,
      stepX: 0,
      stepY: 0,
      size: 1,
    })
      .capture({ u: "index/" + (closed ? count : count - 1) })
      .map(fields)
      .curve(closed);
  }
  // Build the heading in the graph so that moving any target recomputes
  // the winning direction. Use the first target for ties. At coincidence
  // keep a tiny +X tangent so a zero-length path cannot break the frame.
  function sightline(origin, ...targets) {
    link(origin, "curve");
    check(targets.length > 0, "Choose at least one target");
    const start = origin.center();
    let tip = start.capture({ aimX: "x", aimY: "y" });
    for (const [i, target] of targets.entries()) {
      tip = tip
        .atCenter(target)
        .capture({ aimD: "distance(x,y,attr_aimX,attr_aimY)" });
      tip =
        i === 0
          ? tip.capture({ aimBest: "attr_aimD", aimTX: "x", aimTY: "y" })
          : tip
              .capture({ aimWin: "ceil(clamp(attr_aimBest-attr_aimD,0,1))" })
              .capture({
                aimBest: "min(attr_aimD,attr_aimBest)",
                aimTX: "lerp(attr_aimTX,x,attr_aimWin)",
                aimTY: "lerp(attr_aimTY,y,attr_aimWin)",
              });
    }
    return stack(
      start,
      tip.map({
        x: "attr_aimTX+0.001*(1-ceil(clamp(attr_aimBest,0,1)))",
        y: "attr_aimTY",
      }),
    ).curve();
  }
  // Shape before transforming. A box is opt-in, so compressing a run
  // cannot move a second word onto a new line before the map executes.
  function text(copy, size, font = "inter-bold", options = {}) {
    if (font && typeof font === "object") {
      options = font;
      font = options.font ?? "inter-bold";
    }
    const {
      width = 0,
      tracking = 0,
      wrap = false,
      unit = "character",
    } = options;
    check(
      Number.isFinite(width) &&
        width >= 0 &&
        width <= 8192 &&
        Number.isFinite(tracking) &&
        Math.abs(tracking) <= 1000 &&
        !(wrap && (width || tracking)),
      "Use point width and tracking or wrap:true",
    );
    return node("instances", "glyphs", {
      text: copy,
      size,
      font,
      unit,
      layoutId: wrap ? undefined : `themes-line:${width}:${tracking}`,
    });
  }
  function frameFraction(frame) {
    const elapsed = tick(frame) - start;
    check(
      Number.isSafeInteger(frame) && elapsed >= 0 && elapsed <= duration,
      "Choose a frame in this rig",
    );
    return elapsed / duration;
  }
  function stack(first, ...others) {
    link(first, "instances");
    return others.reduce((a, b) => {
      link(b, "instances");
      return node("instances", "stack", { a, b });
    }, first);
  }
  return {
    ...programmable,
    bounds,
    circleTrack,
    scene,
    plane,
    morphGuide,
    sightline,
    trace,
    path,
    grid,
    dotGrid,
    number,
    build,
    node,
    text,
    frameFraction,
    // Map an observed scalar or a custom relationship into native keys.
    // Preserve observations on the source clock, with gaps explicit by default.
    signalKeys(
      rows,
      read,
      {
        map = (v) => v,
        tolerance = 0,
        mode = "linear",
        missing = "error",
        originMs = 0,
        period,
      } = {},
    ) {
      check(
        Array.isArray(rows) &&
          rows.length &&
          (typeof read === "function" || typeof read === "string") &&
          typeof map === "function" &&
          Number.isFinite(originMs) &&
          Number.isFinite(tolerance) &&
          tolerance >= 0 &&
          (period === undefined || (Number.isFinite(period) && period > 0)) &&
          (typeof mode === "function" || ["hold", "linear"].includes(mode)) &&
          ["hold", "error"].includes(missing),
        "Use timed samples, a measurement name or reader, and a nonnegative tolerance",
      );
      let last = -Infinity,
        raw,
        phase,
        gap = false;
      const keys = [];
      for (const row of rows) {
        const ms = row.ms - originMs;
        const frame = Math.round(
          (ms * fps.numerator) / (fps.denominator * 1000),
        );
        // Decoded timestamps are rounded to microseconds. Recover the editor's
        // floor convention for aligned exposures without snapping VFR samples.
        const stamp =
          Math.abs(ms - (frame * fps.denominator * 1000) / fps.numerator) <
          0.001
            ? tick(frame)
            : Math.round((ms * doc.ticksPerSecond) / 1000);
        const localTick = stamp - start;
        check(
          Number.isFinite(row.ms) &&
            localTick > last &&
            localTick >= 0 &&
            localTick <= duration,
          "Choose a strictly increasing sample clock within this rig",
        );
        last = localTick;
        const value = typeof read === "string" ? row.values?.[read] : read(row);
        if (value == null) {
          check(
            missing === "hold" && keys.length,
            "Missing measurement at " +
              row.ms +
              "ms. Select a valid window or request hold after a known value",
          );
          keys.at(-1)[2] = "hold";
          gap = true;
          continue;
        }
        check(Number.isFinite(value), "Expected finite measurement");
        const step = value - raw;
        phase =
          raw === undefined || !period
            ? value
            : phase + step - period * Math.round(step / period);
        raw = value;
        const v = map(phase, row);
        check(Number.isFinite(v), "Expected finite mapped value");
        const style = typeof mode === "function" ? mode(row) : mode;
        check(
          style === "linear" || style === "hold",
          "Use linear or hold for each outgoing segment",
        );
        keys.push([localTick / duration, v, style, gap]);
        gap = false;
      }
      // Always retain the two sides of a gap and both ends of any plateau.
      const keep = new Set([0, keys.length - 1]);
      for (let i = 1; i < keys.length; i++) {
        if (keys[i][2] !== keys[i - 1][2]) keep.add(i);
        if (keys[i][3] || (keys[i - 1][2] === "hold" && keys[i][2] !== "hold")) {
          keep.add(i - 1);
          keep.add(i);
        }
        if (keys[i][1] === keys[i - 1][1]) {
          if (i > 1 && keys[i - 2][1] !== keys[i][1]) keep.add(i - 1);
          if (i + 1 < keys.length && keys[i + 1][1] !== keys[i][1]) keep.add(i);
        }
      }
      const anchors = [...keep].sort((a, b) => a - b);
      const work = anchors.slice(1).map((end, i) => [anchors[i], end]);
      while (work.length) {
        const [a, b] = work.pop(),
          [t, x, style] = keys[a],
          [u, y] = keys[b];
        let worst = tolerance,
          split;
        for (let i = a + 1; i < b; i++) {
          const expected =
            style === "hold" ? x : x + ((y - x) * (keys[i][0] - t)) / (u - t);
          const error = Math.abs(expected - keys[i][1]);
          if (error > worst) {
            worst = error;
            split = i;
          }
        }
        if (split !== undefined) {
          keep.add(split);
          work.push([a, split], [split, b]);
        }
      }
      return keys.filter((_, i) => keep.has(i)).map((k) => k.slice(0, 3));
    },
    // Absolute composition frames. Keep holds as native key interpolation
    // so an edit to one exposure also updates the last frame of the hold.
    frameKeys(samples, interpolation = "linear") {
      check(Array.isArray(samples) && samples.length, "Supply frame samples");
      let last = -1;
      return samples.map(([frame, value, mode = interpolation]) => {
        const fraction = frameFraction(frame);
        check(
          frame > last &&
            Number.isFinite(value) &&
            (mode === "linear" || mode === "hold"),
          "Use increasing frames, finite values and linear or hold interpolation",
        );
        last = frame;
        return [fraction, value, mode];
      });
    },
    line: (points, closed = false) =>
      node("curve", "polylineCurve", { points, closed }),
    layer: (layerId) => {
      check(comp.layers[layerId], "Missing layer");
      return node("instances", "repeat", {
        source: node("source", "layerSource", { layerId }),
        count: 1,
      });
    },
    stack,
  };
}
class Port {}
