// Original scene studies. Coordinates use a 540 × 960 stage, rendered at 2x.
import { createCanvas, Path2D } from "@napi-rs/canvas";
const { PI, sin, cos, abs, floor, sqrt } = Math,
  T = 2 * PI;
const ink = "#13253b",
  paper = "#fff3d8",
  gold = "#ffc05a",
  red = "#e95938",
  sea = "#308f99";
const ramp = (u) => Math.min(1, Math.max(0, u));
const ease = (u) => 0.5 - 0.5 * cos(PI * ramp(u));
const vary = (n) => {
  const a = sin(n * 123.74 + 43) * 3523;
  return a - floor(a);
};
export const examples = {
  engineering: [
    "Opposite turns",
    "Turn the small gear.",
    "Watch the big one.",
    "Half speed.",
  ],
  miniature: [
    "Last light",
    "The sun slips away.",
    "One window wakes.",
    "Then the whole bay.",
  ],
  block: [
    "Low battery",
    "One bar left.",
    "Share the charge?",
    "Both stay awake.",
  ],
  vector: ["Resonance", "One drop.", "Two ripples.", "One pattern."],
  retro: [
    "The summit",
    "A lonely peak.",
    "The horizon turns.",
    "A whole island.",
  ],
  cel: [
    "Midnight snack",
    "He heard a rattle.",
    "Just one fish.",
    "Make that two.",
  ],
  anatomy: [
    "The iris",
    "Light arrives.",
    "The pupil narrows.",
    "Less light gets in.",
  ],
  diorama: [
    "Night shift",
    "The bakery opens.",
    "The street wakes.",
    "Last stop.",
  ],
};
function painter(c) {
  c.lineJoin = "round";
  c.lineCap = "round";
  function paint(fill, stroke, w = 2, p) {
    if (fill) {
      c.fillStyle = fill;
      p ? c.fill(p) : c.fill();
    }
    if (stroke) {
      c.strokeStyle = stroke;
      c.lineWidth = w;
      p ? c.stroke(p) : c.stroke();
    }
  }
  const path = (d, ...a) => paint(...[a[0], a[1], a[2], new Path2D(d)]);
  function ellipse(x, y, w, h, ...a) {
    c.beginPath();
    c.ellipse(x, y, w, h, 0, 0, T);
    paint(...a);
  }
  function box(x, y, w, h, r, ...a) {
    c.beginPath();
    c.roundRect(x, y, w, h, r);
    paint(...a);
  }
  function poly(pts, ...a) {
    c.beginPath();
    pts.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y)));
    c.closePath();
    paint(...a);
  }
  function line(x, y, X, Y, s, w = 2) {
    c.beginPath();
    c.moveTo(x, y);
    c.lineTo(X, Y);
    paint(null, s, w);
  }
  function at(x, y, r, fn) {
    c.save();
    c.translate(x, y);
    c.rotate(r);
    fn();
    c.restore();
  }
  function grad(y, h, ...colors) {
    let g = c.createLinearGradient(0, y, 0, y + h);
    colors.forEach((v, i) => g.addColorStop(i / (colors.length - 1), v));
    return g;
  }
  function sky(...colors) {
    box(-100, -100, 740, 1160, 0, grad(0, 960, ...colors));
  }
  function glow(x, y, r, col) {
    let g = c.createRadialGradient(x, y, 0, x, y, r);
    g.addColorStop(0, col);
    g.addColorStop(1, col.slice(0, 7) + "00");
    ellipse(x, y, r, r, g);
  }
  function stars(t, n = 85) {
    for (let i = 0; i < n; i++) {
      let r = 0.8 + 0.7 * sin(i + t * 2);
      ellipse(540 * vary(i), 485 * vary(i + 89), r, r, paper);
    }
  }
  return { path, ellipse, box, poly, line, at, grad, sky, glow, stars };
}
function engineering(c, t, p) {
  const { ellipse: e, box: b, poly, line, at, grad, sky } = painter(c);
  sky("#d0e3dc", "#faf0cf", "#ceae82");
  for (let i = 0; i < 1000; i += 25) {
    line(0, i, 540, i, "#517f8622", 1);
    line(i, 0, i, 960, "#517f8622", 1);
  }
  function gear(x, y, n, a, col, dark) {
    const r = n * 6,
      pts = [];
    for (let i = 0; i < n; i++)
      for (let [k, d] of [
        [-0.5, -13],
        [-0.31, -13],
        [-0.18, 10],
        [0.18, 10],
        [0.31, -13],
      ])
        pts.push([
          cos(((i + k) * T) / n) * (r + d),
          sin(((i + k) * T) / n) * (r + d),
        ]);
    e(x + 10, y + 22, r + 10, r + 10, "#1f332839");
    at(x, y + 9, a, () => poly(pts, dark, ink, 3));
    at(x, y, a, () => {
      poly(pts, col, ink, 3);
      e(0, 0, r - 18, r - 18, null, paper, 2);
      e(0, 0, r - 23, r - 23, dark, ink, 2);
      for (let i = 0; i < 6; i++)
        at(0, 0, (i * T) / 6, () => {
          b(-10, -r + 19, 20, r - 10, 5, col);
          line(-9, -r + 25, -9, -25, paper, 2);
          e(0, -r + 12, 3, 3, ink);
        });
      e(0, 0, 32, 32, col, ink, 3);
      e(0, 0, 22, 22, paper, ink, 2);
      e(0, 0, 14, 14, ink);
      line(-8, 0, 8, 0, "#99acaf", 4);
      e(0, -r + 12, 7, 7, paper, ink, 2);
    });
  }
  const a = t * 1.6;
  at(270, 408, -0.34, () => {
    b(-108, -282, 216, 530, 90, grad(-282, 530, "#638087", "#263c4a"), ink, 4);
    b(-92, -265, 184, 494, 76, null, "#c3cbc6", 2);
    for (let y of [-242, 205]) {
      e(0, y, 12, 12, "#a6bab1", ink);
      line(-5, y, 5, y, ink, 3);
    }
    gear(0, 61, 28, -a / 2, red, "#912c25");
    gear(0, -191, 14, a, gold, "#ad6031");
  });
}
function miniature(c, t, p) {
  const {
    ellipse: e,
    box: b,
    poly,
    line,
    at,
    grad,
    sky,
    glow,
    stars,
    path,
  } = painter(c);
  const night = ease(p / 2),
    lit = ease((p - 1) * 3);
  sky("#183659", "#ce8581", "#ffbf76", "#224960");
  stars(t);
  e(364, 310 + night * 215, 97, 97, "#ffe7a2");
  for (let j = 0; j < 3; j++)
    for (let i = 0; i < 10; i++) {
      let x = i * 80 - 100 - j * 40 + t * (3 + j);
      poly(
        [
          [x - 100, 570],
          [x, 415 + 95 * vary(i + j * 77) + j * 24],
          [x + 130, 570],
        ],
        ["#b26868", "#79526a", "#4b455c"][j],
      );
    }
  b(0, 555, 540, 420, 0, grad(555, 405, "#698a9d", "#243754", "#142337"));
  for (let i = 0; i < 180; i++) {
    const x = vary(i) * 570 - 30 + sin(t * 2 + i) * 12,
      y = 558 + vary(i + 61) * 400;
    line(
      x,
      y,
      x + vary(i + 4) * 50,
      y,
      abs(x - 350) < 50 ? "#ffcf9088" : "#dfc5bc44",
      1 + (y - 555) / 200,
    );
  }
  b(0, 0, 540, 960, 0, "rgba(13,25,63," + night * 0.5 + ")");
  for (let i = 0; i < 18; i++) {
    let x = i * 19 - 40,
      y = 555 + vary(i) * 55;
    poly(
      [
        [x - 85, 870],
        [x - 35, y + 45],
        [x, y],
        [x + 30, y + 15],
        [x + 65, 830],
      ],
      i % 2 ? "#253348" : "#1b2a3e",
    );
    poly(
      [
        [x - 35, y + 45],
        [x, y],
        [x + 30, y + 15],
        [x + 4, y + 17],
      ],
      "#7e6258",
    );
  }
  at(158, 375, 0, () => {
    for (let i = 0; i < 5; i++) {
      let y = i * 43,
        w = 29 + i * 4;
      poly(
        [
          [-w, y],
          [w, y],
          [w + 4, y + 44],
          [-w - 4, y + 44],
        ],
        i % 2 ? "#cd4936" : "#ffe7c3",
      );
      poly(
        [
          [-w, y],
          [-4, y],
          [-4, y + 44],
          [-w - 4, y + 44],
        ],
        "#1a203b55",
      );
    }
    for (let i = 0; i < 3; i++)
      b(7, 25 + i * 67, 11, 23, 5, lit > i * 0.35 ? gold : ink, ink);
    b(-53, -8, 106, 12, 2, ink);
    b(-32, -70, 64, 62, 2, lit > 0.2 ? gold : "#703739", ink, 4);
    for (let i = -2; i <= 2; i++) line(i * 15, -70, i * 15, -6, ink, 3);
    poly(
      [
        [-47, -70],
        [0, -106],
        [47, -70],
      ],
      "#ab3831",
      ink,
    );
    line(0, -106, 0, -130, ink, 3);
    c.globalAlpha = lit;
    glow(0, -38, 108, "#ffb046ef");
    at(0, -38, 0.18 + 0.26 * sin(2 * t), () =>
      poly(
        [
          [0, -5],
          [520, -85],
          [520, 85],
          [0, 5],
        ],
        "#ffe7ab60",
      ),
    );
  });
  for (let i = 0; i < 4; i++)
    at(
      337 + i * 44,
      566 + i * 12 + sin(t * 2 + i) * 3,
      0.06 * sin(i + t),
      () => {
        poly(
          [
            [-20, 0],
            [20, 0],
            [13, 8],
            [-13, 8],
          ],
          ink,
        );
        line(0, -30, 0, 0, ink);
        if (p > 2 + i * 0.2) {
          glow(0, -20, 28, "#ffbf4cea");
          e(0, -20, 3, 3, paper);
        }
      },
    );
  for (let i = 0; i < 5; i++)
    at(490 - 36 * t + i * 25, 227 + sin(i) * 25, 0, () =>
      path("M-9 0 Q-3 -3 0 4 Q4 -3 10 0", null, ink, 1.6),
    );
  path("M-5 678L165 653L254 686L320 759L365 960H-5Z", "#121e33");
}
function block(c, t, p) {
  const { ellipse: e, box: b, poly, line, at, grad, sky, glow } = painter(c);
  sky("#4b386b", "#e69487", "#ffe398");
  for (let i = 0; i < 15; i++) {
    let x = i * 41 - 20,
      y = 350 + vary(i) * 175;
    b(x, y, 42, 300, 1, "#544672");
    for (let j = 0; j < 6; j++)
      b(x + 8, y + 12 + 22 * j, 10, 12, 1, j % 3 ? gold : "#75668b");
  }
  b(0, 566, 540, 400, 0, grad(566, 394, "#bd8893", "#463e66"));
  for (let i = -4; i <= 4; i++)
    line(270 + i * 52, 566, 270 + i * 165, 960, "#33254f77");
  for (let i = 0; i < 8; i++)
    line(0, 566 + i * i * 9, 540, 566 + i * i * 9, "#33254f77");
  const share = ease((p - 1) * 1.7);
  function bot(x, dir, col, bars) {
    at(x, 605, 0, () => {
      c.scale(dir, 1);
      e(0, 9, 100, 18, "#221f494d");
      for (let j of [-1, 1]) {
        b(j * 34 - 16, -75, 32, 71, 6, ink);
        b(j * 34 - 24, -22, 54, 25, 6, col, ink, 4);
      }
      const bounce = sin(t * 4 + dir) * 4;
      b(-61, -160 + bounce, 122, 108, 12, col, ink, 5);
      b(-46, -128 + bounce, 92, 44, 7, ink);
      for (let j = 0; j < 4; j++)
        b(
          -38 + j * 20,
          -120 + bounce,
          15,
          28,
          2,
          j < bars ? (bars === 1 ? red : "#98ffce") : "#344059",
        );
      at(
        0,
        -220 + bounce,
        dir === 1 ? 0.15 * (1 - share) : -0.12 * share,
        () => {
          line(0, -70, 0, -110, ink, 6);
          e(0, -110, 11, 11, col, ink, 4);
          b(-89, -74, 178, 144, 20, col, ink, 5);
          b(-79, -67, 148, 9, 4, "#fff8");
          b(-62, -45, 139, 84, 20, ink);
          for (let j of [-1, 1]) {
            e(
              23 + j * 26,
              -7,
              9,
              abs(sin(t * 1.8 + dir)) < 0.1 ? 2 : 19,
              "#a6fff2",
            );
            glow(23 + j * 26, -6, 27, "#8cffee44");
          }
          line(-68, 52, -29, 52, ink, 4);
        },
      );
      for (let j of [-1, 1])
        at(j * 60, -135 + bounce, j === 1 ? -0.3 - 1.27 * share : 0.3, () => {
          b(-18, 0, 36, 68, 12, ink);
          b(-22, 46, 44, 46, 12, col, ink, 4);
        });
    });
  }
  bot(135, 1, gold, 1 + floor(share));
  bot(405, -1, "#5bcbcd", 4 - floor(share));
  if (share > 0.95) glow(270, 470, 54 + sin(8 * t) * 10, "#ffffbbee");
}
function vector(c, t, p) {
  const { sky, ellipse: e, glow, at, line } = painter(c);
  sky("#08172e", "#163a55", "#06162a");
  at(270, 440, 0, () => {
    c.scale(1, 0.78);
    for (let side of [-1, 1]) {
      const age = p - (side === 1 ? 1 : 0);
      if (age < 0) continue;
      const x = side * 104,
        col = side === 1 ? "#ff9563" : "#61f9ec";
      glow(x, 0, 163, col + "55");
      c.globalCompositeOperation = "screen";
      for (let j = 0; j < 29; j++) {
        let r = (age - 0.3) * 192 - j * 18;
        if (r > 0) {
          c.globalAlpha = ramp(1 - r / 520);
          e(x, 0, r, r, null, col, 1.7 + 1.3 * cos(j * 0.7));
        }
      }
      c.globalAlpha = 1;
      e(x, -360 * (1 - ease(age * 3)), 12, 16, col);
      c.globalCompositeOperation = "source-over";
    }
  });
  for (let j = 0; j < 5; j++)
    line(265, 280 + j * 80, 275, 280 + j * 80, paper, 1);
}
function retro(c, t, p) {
  const low = createCanvas(270, 480),
    g = low.getContext("2d");
  const { poly, sky, stars, ellipse: e, line } = painter(g);
  sky("#2a1951", "#fa7b74", "#ffcb6d");
  stars(t);
  e(156, 139, 57, 57, "#ffdb89");
  for (let j = 0; j < 8; j++)
    line(75, 146 + j * 7, 220, 146 + j * 7, "#e7798b", j * 0.52);
  const a = t * 0.79,
    scale = 1.38 - 0.46 * ease((p - 0.35) / 2);
  const project = ([x, y, z]) => [
    Math.round(135 + scale * (x * cos(a) - z * sin(a))),
    Math.round(221 + scale * ((z * cos(a) + x * sin(a)) * 0.38 - y)),
    z * cos(a) + x * sin(a) + 0.38 * y,
  ];
  const faces = [];
  const n = 17;
  const rings = [
    [0, 117],
    [30, 68],
    [71, 12],
    [102, 0],
    [78, -26],
    [25, -76],
    [0, -86],
  ].map(([r, h], i) =>
    Array.from({ length: n }, (_, j) => {
      let angle = (j * T) / n + i * 0.12,
        rad = r * (0.87 + 0.23 * vary(i * n + j));
      return project([
        rad * cos(angle) - h * 0.12,
        h + (r ? 24 * (vary(j + i * 55) - 0.5) : 0),
        rad * sin(angle),
      ]);
    }),
  );
  for (let i = 1; i < rings.length; i++)
    for (let j = 0; j < n; j++) {
      let k = (j + 1) % n,
        A = rings[i - 1],
        B = rings[i];
      for (let tri of [
        [A[j], B[j], A[k]],
        [A[k], B[j], B[k]],
      ]) {
        let shade = 0.5 + 0.5 * cos((j * T) / n + a + 1.3);
        let pal = [
          [],
          ["#8973b2", "#d999ae", "#ffe9be"],
          ["#493578", "#ae597e", "#e78874"],
          ["#115266", "#1ba28f", "#86c480"],
          ["#3d376a", "#864d82", "#ba6a84"],
          ["#2a2050", "#543265", "#8b496b"],
          ["#19173d", "#392254", "#45265c"],
        ];
        faces.push([
          tri.reduce((v, m) => v + m[2], 0),
          tri,
          pal[i][floor(2.99 * shade)],
        ]);
      }
    }
  for (const [, tri, col] of faces.sort((a, b) => a[0] - b[0]))
    poly(tri, col, col, 0.65);
  for (let i = 0; i < 480; i += 2) line(0, i, 270, i, "#1d18451a", 0.6);
  c.imageSmoothingEnabled = false;
  c.drawImage(low, 0, 0, 540, 960);
}
function cel(c, t, p) {
  const { path, ellipse: e, box: b, poly, line, at, grad, sky } = painter(c);
  c.translate(0, -42);
  sky("#416069", "#77a7a2", "#ffa55e");
  for (let i = 0; i < 18; i++)
    at(270, 410, (T * i) / 18, () =>
      poly(
        [
          [0, 0],
          [-75, 710],
          [75, 710],
        ],
        "#f5e1a41c",
      ),
    );
  e(270, 425, 218, 218, "#ffe5b1", ink, 5);
  e(270, 425, 204, 204, null, "#de824d", 3);
  const bob = 5 * sin(5 * t),
    turn = sin(t * 4) * ease(p * 3);
  at(270, 480 + bob, 0.05 * turn, () => {
    e(0, 92, 107, 114, ink, ink, 5);
    e(0, 110, 69, 85, paper);
    path(
      "M-130 -94 Q-171 -260 -127 -225 L-51 -159 Q0 -170 51 -159 L127 -225 Q171 -260 130 -94 C194 127 -194 127 -130 -94Z",
      ink,
      ink,
      6,
    );
    for (let j of [-1, 1])
      at(0, 0, 0, () => {
        c.scale(j, 1);
        poly(
          [
            [91, -157],
            [131, -206],
            [123, -139],
          ],
          "#fc8d73",
        );
        const blink = abs(sin(2.7 * t)) < 0.12 ? 0.08 : 1;
        e(48, -77, 43, 56 * blink, paper);
        e(45 + turn * 11, -66, 16, 29 * blink, ink);
        e(40 + turn * 11, -76, 5, 7 * blink, paper);
        e(31, -7, 43, 31, paper);
        for (let i = 0; i < 3; i++)
          line(78, -12 + 12 * i, 167, -27 + 25 * i, ink, 4);
        path("M0 0Q9 24 26 10", null, ink, 3);
      });
    poly(
      [
        [-14, -18],
        [14, -18],
        [0, -2],
      ],
      "#f16d53",
      ink,
      3,
    );
    b(-78, 60, 156, 20, 8, red, ink, 4);
    e(0, 89, 16, 16, gold, ink, 3);
  });
  b(-5, 617, 550, 410, 0, grad(617, 300, "#cb7245", "#752e38"), ink, 5);
  e(270, 646, 182, 40, "#cce2d2", ink, 4);
  e(270, 639, 145, 25, null, sea, 3);
  for (let j of [-1, 1]) {
    e(270 + j * 124, 612, 40, 27, paper, ink, 5);
    for (let i of [-1, 1])
      line(270 + j * 124 + i * 10, 625, 270 + j * 124 + i * 10, 636, ink, 3);
  }
  for (let i = 0; i < 2; i++) {
    let u = ease((p - 0.88 - i) * 2.1);
    if (!u) continue;
    at(
      270 + (i ? 65 : -65) + (1 - u) * 480,
      636 - sin(PI * u) * 155,
      6 * (1 - u),
      () => {
        poly(
          [
            [25, 0],
            [57, -21],
            [57, 21],
          ],
          gold,
          ink,
          3,
        );
        e(0, 0, 38, 20, sea, ink, 3);
        e(-19, -3, 7, 7, paper, ink);
        e(-20, -3, 3, 3, ink);
        for (let j = 0; j < 3; j++) line(0 + 8 * j, -8, 5 + 8 * j, 6, paper, 2);
      },
    );
  }
}
function anatomy(c, t, p) {
  const { ellipse: e, glow, at, line, sky, grad, path } = painter(c);
  sky("#24192c", "#a24440", "#f39569");
  let light = ease((p - 0.26) * 1.38),
    r = 104 - 65 * ease((p - 1) * 0.92);
  glow(115, 214, 362, "#ffd48f" + Math.floor(32 + 105 * light).toString(16));
  const d = "M-28 442 Q242 84 568 435 Q289 729 -28 442Z";
  c.save();
  c.clip(new Path2D(d));
  e(270, 415, 340, 247, grad(258, 327, "#90859c", "#fff5df", "#cf9186"));
  at(270, 420, 0.04 * sin(t), () => {
    e(0, 0, 153, 153, "#10273d", ink, 5);
    for (let i = 0; i < 880; i++) {
      let a = (i * T) / 880,
        h = 146 - 15 * vary(i),
        s = r + vary(i + 1) * 22;
      line(
        s * cos(a),
        s * sin(a),
        h * cos(a + 0.024),
        h * sin(a + 0.024),
        ["#93d7b7", "#407b7f", "#196776", "#0e4556"][i % 4],
        1 + vary(i + 9) * 2,
      );
      line(
        r * cos(a),
        r * sin(a),
        (r + 26 * vary(i)) * cos(a + 0.04),
        (r + 26 * vary(i)) * sin(a + 0.04),
        i % 2 ? "#c79651" : "#8b6c45",
        1,
      );
    }
    e(0, 0, r, r, "#0a1224");
    e(-48, -60, 18 + light * 16, 18 + light * 16, "#fffbefda");
    e(-7, -85, 8, 8, paper);
  });
  c.restore();
  path(d, null, "#341a2b", 9);
  path("M-30 438 Q232 34 570 428 Q245 99 -30 460", "#2d1929");
  path("M20 354 Q256 67 524 353", null, "#6d3337", 5);
  for (let i = 0; i < 14; i++) {
    let x = i * 36 + 36,
      y = 423 - 164 * sin((PI * x) / 540);
    line(x, y, x + (x - 270) * 0.1, y - 28 - 16 * vary(i), ink, 5);
  }
  glow(36, 241, 200, "#ffeeb5" + Math.floor(200 * light + 20).toString(16));
}
function diorama(c, t, p) {
  const { ellipse: e, poly, at, sky, glow, stars, line } = painter(c);
  sky("#12173b", "#404371", "#dd8274");
  stars(t);
  const pt = (x, z, h = 0) => [270 + (x - z) * 56, 410 + (x + z) * 28 - h];
  function cube(x, z, w, d, h, top, left, right, base = 0) {
    const corners = (y) => [
      pt(x, z, y),
      pt(x + w, z, y),
      pt(x + w, z + d, y),
      pt(x, z + d, y),
    ];
    const a = corners(base),
      b = corners(base + h);
    poly([a[2], a[3], b[3], b[2]], left, ink, 2);
    poly([a[1], a[2], b[2], b[1]], right, ink, 2);
    poly(b, top, ink, 2);
  }
  at(0, 30 + sin(t) * 4, 0, () => {
    cube(-2, -2, 4, 4, 38, "#908979", "#48435e", "#302e55", -38);
    for (let j = -2; j < 2; j++)
      for (let i = -2; i < 2; i++) {
        cube(i, j, 0.99, 0.99, 6, "#589581", "#346677", "#296380");
      }
    for (let i = 0; i < 2; i++)
      cube(-2, -0.4 + i * 1.7, 4, 0.68, 2, "#33405a", ink, ink, 7);
    for (let j = 0; j < 2; j++)
      for (let i = 0; i < 3; i++) {
        let x = -1.87 + i * 1.27,
          z = -1.64 + j * 1.8,
          h = 80 + 50 * vary(i + 3 * j),
          on = p > 0.2 + i * 0.31 + j * 0.6;
        cube(
          x,
          z,
          0.97,
          0.97,
          h,
          "#feb899",
          j ? "#ef875e" : "#ae7991",
          "#714664",
          6,
        );
        cube(
          x - 0.05,
          z - 0.05,
          1.07,
          1.07,
          10,
          "#516383",
          "#29304b",
          ink,
          h + 6,
        );
        cube(
          x + 0.56,
          z + 0.32,
          0.21,
          0.23,
          22,
          "#c2bbc0",
          "#727796",
          "#424667",
          h + 16,
        );
        for (let k = 0; k < 3; k++)
          for (let l = 0; l < 3; l++) {
            const a = x + 0.1 + k * 0.29,
              y = 19 + l * 22;
            poly(
              [
                pt(a, z + 0.99, y),
                pt(a + 0.17, z + 0.99, y),
                pt(a + 0.17, z + 0.99, y + 13),
                pt(a, z + 0.99, y + 13),
              ],
              on ? gold : ink,
            );
            if (on) glow(...pt(a + 0.09, z + 0.99, y + 6), 17, "#ffcc6655");
          }
        if (on)
          for (let k = 0; k < 4; k++) {
            let f = (t * 0.6 + k / 4) % 1;
            let [u, v] = pt(x + 0.64, z + 0.42, h + 42 + f * 68);
            e(u + f * 25, v, 3 + 10 * f, 4 + 10 * f, "#fff4df44");
          }
      }
    let x = -1.96 + 3.31 * ease(p / 2.6);
    cube(x, 1.35, 0.63, 0.49, 22, "#fff1cb", red, "#ae3831", 12);
    cube(x + 0.28, 1.38, 0.32, 0.42, 14, paper, "#364368", ink, 34);
    for (let i of [0, 0.43]) e(...pt(x + i + 0.1, 1.86, 12), 7, 8, ink);
    glow(...pt(x + 0.68, 1.69, 18), 24, "#ffed98ee");
  });
}
export const renderers = {
  engineering,
  miniature,
  block,
  vector,
  retro,
  cel,
  anatomy,
  diorama,
};
export function draw(
  canvas,
  look,
  frame,
  frames,
  phase,
  paint = renderers[look],
) {
  const c = canvas.getContext("2d");
  c.save();
  c.scale(canvas.width / 540, canvas.height / 960);
  paint(c, frame / 30, phase, { frame, frames, painter });
  c.restore();
}
