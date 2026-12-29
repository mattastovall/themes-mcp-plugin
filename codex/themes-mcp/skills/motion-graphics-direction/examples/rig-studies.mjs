import { rig } from "../scripts/rig-sdk.mjs";

// Each function takes a document and an existing guide layer ID.
// Change one driving relationship and compare both outputs at the same tick.
export const studies = {
  repel(r, id) {
    const edge = r.path(id, { maskIndex: 0 });
    const strength = r.number("push", 36, -100, 100);
    return r
      .grid(16, 9, { shape: "ellipse" })
      .field(edge, {
        radius: 125,
        strength,
        softZone: 32,
        falloff: r.number("falloff", 1, 0.2, 4),
        smoothness: r.number("smoothness", 0.6, 0, 1),
      });
  },
  grid(r, id) {
    const guide = r.path(id);
    const radius = r.number("reach", 120, 1, 600);
    return r
      .grid(16, 9, { w: 16, radius: 2 })
      .field(guide, {
        radius,
        strength: 10,
        scale: 0.55,
        spin: 65,
        softZone: 30,
      });
  },
  anchors(r, id) {
    const focus = r.number("focus", 0, 0, 1, [
      [0, 0],
      [1, 1],
    ]);
    const gap = r.number("gap", 6, 0, 32);
    return r
      .grid(11, 1, { w: 20, h: 26, radius: 5 })
      .slide(r.path(id), { focus, gap, radius: 150, scale: 1.6 });
  },
  response(r, id) {
    const progress = r.number("inputValue", 0, 0, 1, [
      [0, 0],
      [0.5, 1],
      [1, 0],
    ]);
    const handles = {
      x1: r.number("x1", 0.25, 0, 1),
      y1: r.number("y1", 0, -2, 3),
      x2: r.number("x2", 0.72, 0, 1),
      y2: r.number("y2", 1.3, -2, 3),
    };
    return r
      .grid(12, 6, { w: 24, h: 6 })
      .field(r.path(id), {
        drive: "progress",
        progress,
        ...handles,
        spin: 90,
        scale: 0.7,
        opacity: -0.45,
      });
  },
  spring(r, id) {
    const kick = r.number("pluck", 85, -200, 200);
    return r
      .path(id)
      .spring({
        pinStart: 1,
        pinEnd: 1,
        kick,
        tension: r.number("tension", 1.2, 0.2, 3),
        damping: r.number("damping", 3, 0.5, 8),
        trail: 0.2,
      })
      .stroke(5);
  },
  orient(r, id) {
    const align = r.number("alignment", 1, 0, 1);
    return r
      .grid(18, 10, { w: 22, h: 4 })
      .field(r.path(id), { orientation: "tangent", align, radius: 400 });
  },
};

export function study(doc, kind, guide, range = {}) {
  const r = rig(doc, { id: kind, ...range });
  return r.build(studies[kind](r, guide));
}
