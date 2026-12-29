import { rig } from "../scripts/rig-sdk.mjs";

const red = [1, 0.008, 0.04, 1],
  clear = [0, 0, 0, 0],
  gold = [0.6, 0.55, 0.18, 1];
const t = "6.283185307";
const outline = (r, source, stroke, width) =>
  r.node("instances", "paint", {
    source,
    fill: clear,
    stroke,
    strokeWidth: width,
  });
const turn = (a, b, c) => [
  [0, a],
  [0.28, b],
  [0.56, c],
  [0.84, b],
  [1, a],
];
const copies = (r, count, size) =>
  r.node("instances", "sprites", {
    count,
    size,
    stepX: 0,
    stepY: 0,
    columns: 1,
  });
// Upright digits are taller than their baseline advances. Leave room on
// vertical turns by scaling the ink about each measured station.
function upright(r, row, capHeight) {
  r.number("ink", 0.7, 0.45, 1, [], "Digit size");
  return row.map({
    x: "lerp(attr_pathX,x,ink)",
    y: "lerp(attr_pathY,y+" + capHeight / 2 + "*attr_pathScale,ink)",
    scaleX: "attr_pathScale*ink",
    scaleY: "attr_pathScale*ink",
  });
}

// Evaluate an identical set of stations for each digit, select one digit
// per station, then reflow the chosen glyphs by their measured advances.
function numerals(r, guide, levels, count, measure) {
  const digits = Array.from({ length: levels }, (_, i) =>
    measure(
      r
        .text(String(i), 68, "inter-regular")
        .repeat({ count, stepX: 0, stepY: 0 }),
    )
      .capture({
        station: "index",
        level: "floor(" + (levels - 0.51) + "*clamp(attr_pathWeight,0,1))",
        zoom: "1+boost*attr_pathWeight",
      })
      .range("level", i, i),
  );
  const row = r
    .stack(...digits)
    .sort("station")
    .map({ scaleX: "attr_zoom", scaleY: "attr_zoom" })
    .slide(guide, {
      align: 0,
      fitMode: "fill",
      gap: r.number("spacing", 6, 0, 40),
    });
  return r.stack(guide.stroke(1, gold), upright(r, row, 50));
}

// Each recipe consumes live guide ports. Replace a supplied guide with any
// r.path(layerId, options), including a single mask on an existing layer.
export const pathStudies = {
  waveform(r, { guide, mask }) {
    const field = guide.frame(880).field(mask);
    r.number("cycles", 9, 2, 16, [], "Waves");
    r.number("amplitude", 40, 0, 80, [], "Height");
    r.number("falloff", 120, 15, 240, [], "Falloff (px)");
    r.number("speed", 0.55, -2, 2, [], "Cycles per second");
    r.number("thickness", 5, 2, 10, [], "Weight");
    const samples = field.capture({
      gain: "smooth(clamp(-attr_pathSigned/falloff,0,1))",
      hue: "(x-480)/230",
    });
    const strands = [0, 1, 2].map((i) =>
      samples
        .displace(
          "amplitude*attr_gain*sin(" +
            t +
            "*(cycles*attr_u-time*speed+" +
            i +
            "/3))",
        )
        .map({
          scaleX: "thickness",
          scaleY: "thickness",
          red: "1.2-attr_hue",
          green: "0.6+attr_hue",
          blue: "0.03",
        }),
    );
    return r.stack(...strands);
  },
  diffraction(r, { guide, mask }) {
    const width = r.number("thickness", 10, 2, 18, [], "Line weight");
    r.number("amplitude", 55, 0, 110, [], "Height");
    r.number("wavelength", 245, 75, 480, [], "Wavelength (px)");
    r.number("speed", 0.56, -2, 2, [], "Cycles per second");
    r.number("falloff", 145, 10, 260, [], "Falloff (px)");
    r.number("phaseGap", 1 / 3, 0, 0.5, [], "Phase separation");
    const gated = guide
      .frame(380)
      .field(mask)
      .capture({ gain: "smooth(clamp(-attr_pathSigned/falloff,0,1))" });
    const strands = [
      [1, 0, 0, 1],
      [0, 0, 1, 1],
      [0, 1, 0, 1],
    ].map((color, i) =>
      gated
        .displace(
          "amplitude*attr_gain*sin(" +
            t +
            "*(attr_arc/wavelength-time*speed+phaseGap*" +
            i +
            "))",
        )
        .curve()
        .sections(mask, { strokeWidth: width, color }),
    );
    return r.stack(
      ...strands,
      guide.sections(mask, { outside: true, strokeWidth: width }),
      mask.stroke(1, gold),
    );
  },
  autosize(r, { guide }) {
    const focus = r.number("focus", 0.5, 0, 1, turn(0.5, 0.42, 0.59), "Focus");
    r.number("boost", 12, 0, 20, [], "Magnification");
    const radius = r.number("reach", 135, 35, 300);
    return numerals(r, guide, 10, 11, (items) =>
      items.field(guide, {
        mode: "spring",
        drive: "distance",
        focus,
        radius,
        smoothness: 1,
      }),
    );
  },
  rove(r, { guide, mask }) {
    const reach = r.number("reach", 148, 30, 280);
    r.number("boost", 4.5, 0, 5, [], "Magnification");
    return numerals(r, guide, 4, 13, (items) =>
      items
        .field(guide, { mode: "spring", drive: "progress" })
        .field(mask, { radius: reach, smoothness: 1, y1: 0.05, y2: 1.5 }),
    );
  },
  aim(r, { guide, artwork }) {
    const arrows = artwork
      .repeat({ count: 16, columns: 8, stepX: 106, stepY: 142 })
      .map({
        x: "109+(index-8*floor(index/8))*106",
        y: "199+floor(index/8)*142",
      })
      .field(guide, {
        orientation: "toward",
        align: r.number("aim", 1, 0, 1),
        spin: r.number("turn", 0, -180, 180),
        drive: "progress",
      });
    return r.stack(guide.stroke(2, gold), arrows);
  },
  spiral(r) {
    r.number("revolutions", 3.25, 1, 5, [], "Turns");
    r.number("inner", 31, 10, 85, [], "Inner radius");
    r.number("radius", 214, 140, 228, [], "Outer radius");
    r.number("growth", 1, 0.4, 1.5, turn(1, 0.52, 0.93), "Radius multiplier");
    r.number("phase", 0, -6.29, 6.29, [], "Rotation (rad)");
    const a = "(" + t + "*revolutions*attr_u+phase)",
      rad = "lerp(inner,radius*growth,attr_u)";
    const guide = r.trace(256, {
      x: "480+" + rad + "*cos" + a,
      y: "270+" + rad + "*sin" + a,
    });
    const digits = r.text("01".repeat(17), 42).slide(guide, {
      fitMode: "fill",
      gap: r.number("spacing", 34, 10, 75),
      align: 1,
    });
    return r.stack(guide.stroke(1, gold), digits);
  },
  repeller(r, { mask }) {
    r.number("travel", 0, -320, 320, [
      [0, -297],
      [0.18, -280],
      [0.46, 294],
      [0.62, 294],
      [0.93, -290],
      [1, -297],
    ]);
    const points = r.grid(6, 6, { w: 22, shape: "ellipse" }).map({
      x: "336+54*(index-6*floor(index/6))+travel",
      y: "124+54*floor(index/6)",
    });
    r.number("push", 27, 14, 65, [], "Clearance (px)");
    const rings = outline(r, points, [1, 1, 1, 1], 3)
      .field(mask, {
        direction: "outward",
        radius: r.number("reach", 74, 15, 180),
        smoothness: r.number("smoothing", 0.65, 0, 1),
      })
      .capture({
        shift:
          "1.28*max(0,-attr_pathSigned)+push*max(attr_pathWeight,clamp(-attr_pathSigned*2,0,1))",
      })
      .map({ x: "x+attr_pathNX*attr_shift", y: "y+attr_pathNY*attr_shift" });
    return r.stack(mask.stroke(1.5, red), rings);
  },
  lens(r, { mask }) {
    r.number("boost", 2.85, 0, 5, [], "Magnification");
    r.number("taper", 90, 5, 200, [], "Inside falloff");
    const field = copies(r, 112, 12)
      .map({
        x: "213+71*(index-8*floor(index/8))+35*(floor(index/8)-2*floor(index/16))",
        y: "39+35*floor(index/8)",
        red: "1-(index-2*floor(index/2))",
        green: "1",
        blue: "1-(index-2*floor(index/2))",
      })
      .field(mask, {
        strength: r.number("pull", -18, -64, 40),
        radius: r.number("reach", 72, 1, 160),
        softZone: 18,
        smoothness: 0.75,
      })
      .capture({ zoom: "1+boost*smooth(clamp(-attr_pathSigned/taper,0,1))" });
    return r.stack(
      mask.stroke(2, red),
      field.map({ scaleX: "attr_zoom", scaleY: "attr_zoom" }),
    );
  },
  braid(r, { guide }) {
    // Orbit in projected space. A Frenet normal reverses on a tight fold,
    // which would pop the second strand to the opposite side.
    const samples = guide
      .frame(200)
      .repeat({ count: 4, columns: 1, stepX: 0, stepY: 0 });
    r.number("turns", 1, 0.25, 3);
    r.number("gather", 0, -0.3, 0.3, [
      [0, 0],
      [0.235, 0],
      [0.29, 0.236],
      [0.43, 0.236],
      [0.5, 0.06],
      [0.63, 0],
      [0.763, 0],
      [0.8, 0.11],
      [1, 0.11],
    ]);
    r.number("twist", 0.48, 0.1, 3, [
      [0, 0.48],
      [0.075, 0.48],
      [0.26, 0.68],
      [0.28, 1.04],
      [0.44, 1.04],
      [0.5, 1.24],
      [0.59, 1.28],
      [0.65, 2],
      [0.76, 2],
      [0.785, 1.42],
      [1, 1.41],
    ]);
    r.number("separation", 34, 8, 70);
    r.number("diameter", 39, 10, 68);
    r.number("spin", -0.018, -1, 1);
    const strands = [0, 0.5].map((shift, i) => {
      const orbit = i ? "0.16" : "0.84";
      const size = "diameter*(1+0.055*attr_depth)*(1-0.45*attr_glint)";
      return samples
        .capture({
          angle:
            t +
            "*(attr_u*turns*twist+gather*sin(6.2831853*attr_u)+time*spin+0.46+" +
            shift +
            ")",
          glint: "floor(index/200)/3",
        })
        .capture({
          depth: "sin(attr_angle+0.5)+0.42*attr_glint",
          light: "0.58+0.09*sin(attr_angle+0.5)+0.59*attr_glint",
        })
        .map({
          x: "x+separation*" + orbit + "*cos(attr_angle)-1.5*attr_glint",
          y: "y+separation*" + orbit + "*sin(attr_angle)-4*attr_glint",
          scaleX: size,
          scaleY: size,
          red: i ? "0.007*attr_light" : "0.91*attr_light",
          green: i ? "0.049*attr_light" : "0.35*attr_light",
          blue: i ? "0.12*attr_light" : "0.002*attr_light",
        });
    });
    return r.stack(...strands).sort("depth");
  },
  contacts(r, { guide }) {
    const focus = r.number("focus", 0.5, 0, 1, turn(0.5, 0, 1));
    const variation = r.number("boost", 2.9, 0, 6, [], "Size change");
    const marks = outline(r, r.grid(7, 1, { w: 80, shape: "ellipse" }), red, 3);
    return r.stack(
      guide.stroke(1, [0.21, 0.28, 0.49, 1]),
      marks.slide(guide, {
        fitMode: "centers",
        align: 0,
        focus,
        scale: variation,
        radius: r.number("reach", 190, 10, 450),
        smoothness: 1,
      }),
    );
  },
  coil(r, { guide }) {
    // Key how much has paid out, never interpolate straight to coiled vertices.
    const keys = [
      [0, 0.975],
      [0.1, 0.86],
      [0.2, 0.59],
      [0.3, 0.245],
      [0.418, 0.001],
      [0.58, 0.055],
      [0.71, 0.002],
      [0.9, 0.065],
      [1.12, 0.094],
      [1.29, 0.03],
      [1.44, 0.008],
      [1.6, 0.13],
      [1.8, 0.34],
      [2, 0.5],
      [2.2, 0.66],
      [2.4, 0.81],
      [2.61, 0.985],
      [2.68, 1],
      [2.76, 1],
      [2.8, 0.96],
      [2.9, 0.785],
      [3, 0.55],
      [3.1, 0.2],
      [3.22, 0.001],
      [3.44, 0.06],
      [3.57, 0.002],
      [3.79, 0.068],
      [4, 0.18],
    ];
    const curve = guide
      .spring({
        samples: 96,
        pinStart: 1,
        pinEnd: 1,
        lag: r.number("lag", 0.016, 0, 0.16),
        rebound: r.number("rebound", 0.14, 0, 1),
        kick: r.number("kick", 5, 0, 75),
        frequency: 2,
        tension: r.number("tension", 1, 0.1, 3),
        damping: r.number("damping", 3, 0.5, 8),
        trail: 0.15,
      })
      .curl({
        progress: r.number(
          "unroll",
          0.975,
          0.001,
          1,
          keys.map(([s, value]) => [s / 4, value]),
        ),
        radius: r.number("radius", 0.132, 0.06, 0.24),
        taper: r.number("taper", 0.51, 0, 0.9),
      });
    const ink = [0.93, 0.001, 0.002, 1];
    const place = (source) =>
      source.field(curve, { mode: "spring", drive: "progress", kick: 0 });
    const points = place(
      r.stack(
        r.node("instances", "sprites", { count: 1, shape: "square", size: 38 }),
        copies(r, 4, 37),
      ),
    ).paint([1, 1, 1, 1]);
    const labels = place(r.text("12345", 29)).paint(ink).map({ y: "y+10" });
    return r.stack(
      guide.stroke(1, gold),
      curve.stroke(20, ink),
      points,
      labels,
    );
  },
};

export function pathStudy(doc, kind, { id = kind, guide, mask, artwork } = {}) {
  if (!Object.hasOwn(pathStudies, kind)) throw Error("Unknown path study");
  const r = rig(doc, { id });
  const read = (ref) =>
    typeof ref === "string" ? r.path(ref) : r.path(ref.layerId, ref);
  const out = pathStudies[kind](r, {
    guide: guide && read(guide),
    mask: mask && read(mask),
    artwork: artwork && r.layer(artwork),
  });
  return r.build(out);
}
