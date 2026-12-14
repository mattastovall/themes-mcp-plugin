// A continuous descent, an optical match into a gear train, then a change of scale.
// Coordinates in the world of the bells. Positive Y points down.
import { createCanvas } from '@napi-rs/canvas';
import { writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
const tau = 2 * Math.PI,
  { sin, cos, exp, pow } = Math;
const clamp = (x) => Math.min(1, Math.max(0, x));
const ease = (x) => clamp(x) ** 2 * (3 - 2 * clamp(x));
const S = (t, a, b) => ease((t - a) / (b - a));
const rand = (n) => {
  let x = sin(n * 24.173 + 43.1) * 42301.729;
  return x - Math.floor(x);
};
const hits = [
  [0.6, -127, 0, 76],
  [1.5, 120, 235, 79],
  [2.3, -123, 475, 83],
  [3, 104, 678, 86],
  [3.6, -99, 849, 88],
  [4.1, 78, 1007, 86],
  [4.6, -86, 1159, 83],
  [5.2, 114, 1340, 79],
  [6, -106, 1550, 74],
  [7, 0, 1880, 76],
];
const path = [[-0.35, 174, -684, 0], ...hits.map(([t, x, y, n], i) => [t, x, y - (i === 9 ? 0 : 14), n])];
function point(t) {
  const i = Math.max(
    1,
    path.findIndex((p) => p[0] >= t),
  );
  const [a, x, y] = path[i - 1],
    [b, X, Y] = path[i],
    q = (t - a) / (b - a);
  return [x + (X - x) * q, y + (Y - y) * q - 858 * (b - a) ** 2 * q * (1 - q)];
}
let c;
const ink = '#071329',
  gold = '#f6bb68',
  cream = '#fff3bb';
function local(x, y, r, s, plot) {
  c.save();
  c.translate(x, y);
  c.rotate(r);
  c.scale(s, s);
  plot();
  c.restore();
}
function color(x, y, X, Y, ...stops) {
  const g = c.createLinearGradient(x, y, X, Y);
  stops.forEach((v, i) => g.addColorStop(i / (stops.length - 1), v));
  return g;
}
function dot(x, y, r, f, ry = r) {
  c.fillStyle = f;
  c.beginPath();
  c.ellipse(x, y, r, ry, 0, 0, tau);
  c.fill();
}
function box(x, y, w, h, f) {
  c.fillStyle = f;
  c.fillRect(x, y, w, h);
}
function line(points, f, w = 1, fill = false) {
  c.beginPath();
  c.moveTo(points[0], points[1]);
  for (let i = 2; i < points.length; i += 2) c.lineTo(points[i], points[i + 1]);
  if (fill) {
    c.closePath();
    c.fillStyle = f;
    c.fill();
  } else {
    c.strokeStyle = f;
    c.lineWidth = w;
    c.stroke();
  }
}
function ring(x, y, r, f, w = 1) {
  c.beginPath();
  c.arc(x, y, r, 0, tau);
  c.lineWidth = w;
  c.strokeStyle = f;
  c.stroke();
}
function glow(x, y, r, hue, a = 1) {
  const g = c.createRadialGradient(x, y, 0, x, y, r);
  g.addColorStop(0, hue + 'ff');
  g.addColorStop(0.28, hue + '68');
  g.addColorStop(1, hue + '00');
  c.save();
  c.globalAlpha *= clamp(a);
  c.globalCompositeOperation = 'lighter';
  dot(x, y, r, g);
  c.restore();
}
function spark(x, y, r, f) {
  line(
    [
      x - r * 0.48,
      y,
      x - r * 0.1,
      y - r * 0.14,
      x,
      y - r,
      x + r * 0.1,
      y - r * 0.14,
      x + r * 0.48,
      y,
      x + r * 0.1,
      y + r * 0.14,
      x,
      y + r,
      x - r * 0.1,
      y + r * 0.14,
    ],
    f,
    0,
    true,
  );
}
function sparks(x, y, d, n, power, seed) {
  if (d < 0 || d > 1.55) return;
  c.save();
  c.globalCompositeOperation = 'lighter';
  for (let j = 0; j < n; j++) {
    const k = j * 45 + seed,
      angle = rand(k) * tau,
      speed = power * (0.25 + rand(k + 1)),
      age = d / (0.3 + rand(k + 2) * 1.25);
    if (age >= 1) continue;
    const vx = cos(angle) * speed,
      vy = sin(angle) * speed - 0.42 * power;
    const pos = (z) => [x + vx * z, y + vy * z + power * 0.88 * z * z];
    const p = pos(d);
    c.globalAlpha = clamp((1 - age) * 2);
    line(
      [...pos(Math.max(0, d - 0.04)), ...p],
      j % 3 ? '#ffad44' : '#ffec96',
      (power > 180 ? 4.2 : 1.85) * (1 - age),
    );
    if (power > 180) dot(...p, 2.1 * (1 - age), cream);
    if (j % 6 === 0) spark(...p, 8 * (1 - age), '#ffec9c');
  }
  c.restore();
}
function gear(r, n, angle, light, shadow = ink) {
  local(0, 0, angle, 1, () => {
    const pts = [];
    for (let j = 0; j < n; j++)
      for (const [p, q] of [
        [0, 0.89],
        [0.12, 1],
        [0.46, 1],
        [0.58, 0.89],
      ]) {
        const a = ((j + p) * tau) / n;
        pts.push(r * q * cos(a), r * q * sin(a));
      }
    const rim = color(-r, -r, r, r, light, shadow, light, shadow);
    function face(f) {
      c.beginPath();
      c.moveTo(pts[0], pts[1]);
      for (let i = 2; i < pts.length; i += 2) c.lineTo(pts[i], pts[i + 1]);
      c.closePath();
      c.moveTo(0.68 * r, 0);
      c.arc(0, 0, 0.68 * r, 0, tau);
      c.fillStyle = f;
      c.fill('evenodd');
      for (let i = 0; i < 6; i++)
        local(0, 0, (tau * i) / 6, 1, () => box(-r * 0.048, 0, r * 0.096, r * 0.76, f));
      dot(0, 0, 0.2 * r, f);
    }
    c.save();
    c.translate(1, r * 0.04);
    face('#060d1d');
    c.restore();
    face(rim);
    ring(0, 0, 0.85 * r, light, r * 0.008);
    ring(0, 0, 0.715 * r, shadow, r * 0.018);
    for (let i = 0; i < 12; i++)
      dot(0.784 * r * cos((i * tau) / 12), 0.784 * r * sin((i * tau) / 12), r * 0.021, shadow);
    dot(0, 0, 0.119 * r, ink);
    ring(0, 0, 0.114 * r, light, r * 0.012);
  });
}
function sky(t, scroll, end) {
  const lit = S(t, 8.6, 11);
  box(
    0,
    0,
    540,
    960,
    color(0, 0, 0, 960, '#061129', '#10335a', '#226579', end ? '#fb9970' : '#968592', '#232446'),
  );
  glow(235, 520, 440, '#257995', 0.52);
  for (let j = 0; j < 220; j++) {
    const x = rand(3 * j) * 540,
      y = ((rand(3 * j + 1) * 1120 - scroll * 0.055 + 1120) % 1120) - 60;
    const r = (0.34 + rand(3 * j + 2) * 0.85) * (0.84 + 0.4 * sin(j + t * 2));
    dot(x, y, r, '#d6eefacf');
    if (j % 10 === 0) spark(x, y, r * 3.8, cream);
  }
  const mx = end ? 417 : 357,
    my = end ? 159 : 206 - scroll * 0.14;
  glow(mx, my, 140, '#7cebe2', 0.5);
  dot(mx, my, 43, '#ffefbf');
  dot(mx + 14, my - 11, 40, '#123051');
  for (let i = 0; i < 9; i++) {
    const off = rand(i) * 600 - 180 + sin(i) * t * 3,
      y = 126 + i * 73 - scroll * 0.11;
    for (let k = 0; k < 8; k++)
      dot(off + k * 23, y + sin(k) * 9, 27 + rand(i + k) * 35, '#88b9da0a', 6 + rand(i * 8 + k) * 11);
  }
  for (let j = 0; j < 3; j++) {
    const pts = [-25, 990];
    for (let k = -1; k < 30; k++)
      pts.push(k * 24, 500 + j * 75 + cos(k * 0.43 + j) * 60 + rand(k + j * 35) * 54 - scroll * 0.085);
    line([...pts, 590, 990], ['#314970', '#1e3b5c', '#0e243d'][j], 0, true);
  }
  for (let j = 0; j < 35; j++) {
    let x = j * 17,
      y = 674 + sin(j * 0.48) * 25 + rand(j) * 80 - scroll * 0.078;
    box(x, y, 19, 360, '#091a31');
    for (let k = 0; k < 6; k++)
      if (rand(j + k * 600) > 0.5)
        box(x + 4 + (k % 2) * 7, y + 4 + k * 9, 2, 4, lit > rand(j) ? gold : '#265170');
  }
}
function bell(i, t) {
  const [at, x, y] = hits[i],
    d = t - at,
    side = x > 0 ? 1 : -1;
  const wave = d < 0 ? 0 : exp(-d * 5),
    size = 0.95 - (0.21 * i) / 9;
  const bronze = i % 3 === 0 ? '#ba4f39' : i % 3 === 1 ? '#2d928e' : '#4364a5';
  local(x, y, 0, size, () => {
    const arm = side * 248;
    line([arm, 174, 0, 59, arm, 59], '#061124', 17);
    line([arm, 170, 0, 55, arm, 55], '#29506a', 7);
    line([arm, 167, 0, 52, arm, 52], '#ba865e', 1.6);
    for (let j = 1; j <= 4; j++) dot(j * side * 41, 56, 2.4, gold);
    local(0, 61, -side * wave * sin(d * 23) * 0.36, 1, () => {
      c.translate(0, -61);
      const shell = color(-58, 0, 58, 0, '#341932', bronze, '#f89558', bronze, '#122242');
      c.beginPath();
      c.moveTo(-61, 58);
      c.bezierCurveTo(-40, 47, -50, 1, 0, 1);
      c.bezierCurveTo(50, 1, 40, 47, 61, 58);
      c.closePath();
      c.fillStyle = shell;
      c.fill();
      for (let j = -2; j <= 2; j++) line([j * 7, 6, j * 14, 48], '#230e3566', 2);
      dot(0, 58, 64, ink, 11);
      dot(0, 56, 64, color(-64, 0, 64, 0, '#80432b', '#f59854', cream, '#c26936', '#673442'), 7);
      dot(0, 59, 58, '#391c32', 4);
      for (let j = -3; j <= 3; j++) dot(14 * j, 45 - Math.abs(j), 2.3, cream);
      dot(0, 4, 12, gold, 5);
      dot(0, 2, 7, cream, 2);
      line([0, 60, 0, 80], ink, 6);
      dot(0, 81, 10, '#d88442');
      dot(-3, 78, 4, cream);
      if (wave) {
        glow(0, 22, 115, '#ff9e38', wave);
        glow(0, 54, 59, '#ff7e32', wave * 0.75);
      }
    });
  });
  if (d >= 0 && d < 0.45) ring(x, y, 7 + 117 * d, '#ffdc8855', 2 * (1 - d / 0.45));
  sparks(x, y, d, 37, 165, i * 924);
}
function falling(t) {
  const [x, y] = point(t);
  const target = t < 0.65 ? -90 + t * 130 : 0;
  const camY = t < 0.6 ? -320 + 510 * t : t < 6 ? -14 + (t - 0.6) * 290 : 1552 + (t - 6) * 328;
  const zoom = 1.12 - 0.26 * S(t, 0.25, 3.5) + 0.09 * S(t, 4.8, 6) + 0.65 * S(t, 6.7, 7);
  const cx = x * 0.28 + target * (1 - S(t, 0, 0.6)),
    cy = camY - 60 + 60 * S(t, 6.3, 7);
  sky(t, camY, false);
  local(270 - cx * 0.4 * zoom, 480 - cy * 0.52 * zoom, 0, zoom, () => {
    for (let j = 0; j < 12; j++) {
      const side = j % 2 ? -1 : 1,
        gy = (j >> 1) * 308 - 370;
      if (Math.abs(gy - cy * 0.52) > 780) continue;
      local(side * (300 + sin(j) * 38), gy, 0, 1, () =>
        gear(161 + (j % 3) * 25, 32, side * (t * 0.28 + j), '#36657a', '#112441'),
      );
    }
  });
  local(270 - cx * zoom, 480 - cy * zoom, 0, zoom, () => {
    for (const side of [-1, 1]) {
      const edge = side * 260;
      box(
        edge - 25,
        -890,
        50,
        3500,
        color(edge - 25, 0, edge + 25, 0, '#071b35', '#376379', '#122439', '#041225'),
      );
      for (let j = -10; j < 27; j++) {
        const gy = j * 101;
        if (Math.abs(gy - cy) > 740) continue;
        box(edge - 29, gy, 58, 11, '#0b1b29');
        box(edge - 28, gy, 56, 3, '#8b7251');
        dot(edge, gy + 8, 4, '#976043');
      }
    }
    for (let i = 0; i < 9; i++) if (Math.abs(hits[i][2] - cy) < 660) bell(i, t);
    if (cy > 1120)
      local(0, 1880, 0, 1, () => {
        gear(172, 32, t * 0.45, '#f5aa4d', '#562842');
        gear(119, 24, -t * 0.6, '#73c6c2', '#112742');
        ring(0, 0, 46, gold, 4);
        dot(0, 0, 30, ink);
      });
    c.save();
    c.globalCompositeOperation = 'lighter';
    for (let j = 45; j > 0; j--) {
      const a = point(t - j / 188),
        b = point(t - (j - 1) / 188),
        f = 1 - j / 46;
      c.globalAlpha = f * f;
      line([...a, ...b], '#ff9e32', 1 + f * 15);
      dot(a[0] + (rand(j + t) * 2 - 1) * 19, a[1] + sin(j * 5) * 13, rand(j) * 2, cream);
    }
    c.restore();
    glow(x, y, 106, '#ff761a', 0.77);
    glow(x, y, 47, '#ffb326');
    dot(x, y, 14, '#ffe060');
    dot(x - 1, y - 1, 11, '#fffde5');
    spark(x - 4, y - 5, 11, 'white');
  });
  // Soft foreground chains cross the lens at a different rate.
  for (const s of [-1, 1])
    for (let k = 0; k < 20; k++) {
      const travel = camY * 1.26,
        link = k + Math.floor(travel / 62);
      let u = 270 + s * 257 + 15 * sin(link * 0.17 + t) - cx * 0.44,
        v = link * 62 - travel - 85;
      c.save();
      c.translate(u, v);
      c.scale(link % 2 ? 0.23 : 0.6, 1);
      ring(0, 0, 38, '#040c1ceb', 11);
      c.restore();
    }
  if (t > 6.88) glow(270, 480, 650, '#ffd36e', S(t, 6.88, 7));
}
function tunnel(t) {
  const u = (t - 7) / 1.6;
  box(0, 0, 540, 960, color(0, 0, 0, 960, '#1b0f26', '#733524', '#130c20'));
  const camera = 2100 * u,
    px = 42 * sin(tau * u),
    py = 32 * sin(2 * tau * u);
  local(270, 480, 0.46 * sin(tau * u), 1, () => {
    for (let i = 8; i >= 0; i--) {
      const z = 460 + i * 288 - camera;
      if (z < 40) continue;
      const mag = 465 / z;
      local(-px * mag, -py * mag, 0, mag, () => {
        const r = 244 + (i % 3) * 48,
          n = 24,
          ang = (i % 2 ? 1 : -1) * (u * 1.6 + i);
        for (let j = 0; j < 12; j++) {
          const theta = (j * tau) / 12 + ang;
          const a = cos(theta),
            b = sin(theta),
            back = z / (z + 68);
          const X = r * a,
            Y = r * b;
          line([X, Y, (X - px) * back + px, (Y - py) * back + py], '#cf6d32', 27);
        }
        // Machined collars recede past the eye; the center remains open.
        local(px, py, 0, z / (z + 68), () => {
          ring(-px, -py, r, '#4d2130', 48);
          ring(-px, -py, r - 21, '#f6a340', 4);
        });
        ring(0, 0, r, color(-r, 0, r, 0, '#291329', '#ec863e', '#fdd386', '#76312b'), 43);
        ring(0, 0, r + 17, '#ffde95', 2);
        for (let j = 0; j < n; j++)
          local(0, 0, (j * tau) / n + ang, 1, () => {
            box(-11, r - 6, 22, 51, i % 2 ? '#a75529' : '#633444');
            box(-10, r - 5, 20, 4, cream);
            dot(0, r + 7, 5, ink);
          });
      });
    }
    for (let i = 0; i < 95; i++) {
      const z = 30 + ((i * 321 - camera + 4680) % 1560),
        a = i * 5.238,
        r = 48 + rand(i) * 130;
      const X = cos(a) * r - px,
        Y = sin(a) * r - py;
      line([(X * 465) / z, (Y * 465) / z, (X * 465) / (z + 50), (Y * 465) / (z + 50)], '#ffce7970', 2);
    }
  });
  glow(270, 480, 255, '#ff8524', 0.82);
  dot(270, 480, 25 - 10 * u, cream);
  const f = Math.max(1 - S(u, 0, 0.12), S(u, 0.8, 1));
  glow(270, 480, 830, '#ffdb8f', f);
}
function house(x, y, w, h, j, t) {
  const wall = ['#28465d', '#293753', '#154552', '#4d3c54', '#393455'][j % 5];
  const roof = ['#8d423f', '#104351', '#69364e', '#214262'][j % 4];
  const slope = w * (0.42 + rand(66 + j) * 0.72);
  local(x, y, 0, 1, () => {
    box(0, 0, w, h, color(0, 0, w, 0, wall, ink));
    box(0.7 * w, -slope * 0.75, w * 0.1, slope, wall);
    box(w * 0.68, -slope * 0.75, w * 0.14, 7, ink);
    line([-6, 2, w * 0.42, -slope, w + 7, 2], roof, 1, true);
    line([w * 0.42, -slope, w + 7, 2, w * 0.42, 2], '#030d2099', 1, true);
    line([-6, 2, w * 0.42, -slope, w + 7, 2], '#d5986b88', 2);
    dot(w * 0.42, -slope * 0.28, w * 0.067, '#090f28');
    ring(w * 0.42, -slope * 0.28, w * 0.067, '#b07058', 2);
    box(-4, 1, w + 8, 8, '#080f22');
    const cols = Math.max(2, Math.floor(w / 32)),
      dw = w / cols;
    for (let row = 0; row < Math.min(7, h / 46); row++) {
      for (let k = 0; k < cols; k++) {
        const u = dw * (k + 0.5),
          v = 29 + row * 46;
        const dt = t - 8.9 - Math.abs(x + u) / 310 - (y - 2180) / 1350 - rand(j * 84 + row * 6 + k) * 0.37;
        const on = dt > 0 && rand(j * 762 + k + row * 12) > 0.17;
        box(u - 8, v - 1, 16, 23, ink);
        dot(u, v, 8, ink);
        if (on) {
          const f = clamp(dt * 8);
          c.save();
          c.globalAlpha = f;
          const light = rand(j * 34 + k + row * 8) > 0.5 ? '#ffbd51' : '#ffed94';
          box(u - 6, v, 12, 18, light);
          dot(u, v, 6, light);
          box(u - 0.8, v - 5, 1.6, 25, '#934929');
          box(u - 6, v + 5, 12, 2, '#934929');
          glow(u, v + 6, 39, '#ff8b24', 0.53 + 0.23 * exp(-dt * 3));
          c.restore();
        }
        box(u - 10, v + 20, 20, 3, '#b5ad8238');
      }
    }
  });
}
function clock(t) {
  const u = t - 8.6,
    wind = S(u, 0, 1.35),
    light = S(u, 0.16, 0.4);
  local(0, 1880, 0, 1, () => {
    box(-119, -94, 238, 1120, color(-119, 0, 119, 0, '#141d33', '#3b5362', '#162337'));
    for (const x of [-108, -89, 89, 108]) box(x, -85, 5, 960, '#906044');
    for (let i = 0; i < 4; i++) {
      const y = 192 + i * 115;
      for (const x of [-50, 0, 50]) {
        const f = u > 0.4 + i * 0.126;
        dot(x, y, 14, f ? gold : ink);
        box(x - 14, y, 28, 48, f ? gold : ink);
        box(x - 1, y - 14, 2, 63, ink);
        box(x - 14, y + 8, 28, 2, ink);
        if (f) glow(x, y, 52, '#ff8915', 0.5);
      }
      box(-124, y + 68, 248, 11, ink);
    }
    line([-137, -91, 0, -443, 137, -91], '#0c2236', 0, true);
    for (let j = -2; j <= 2; j++) line([0, -443, 62 * j, -105], '#4a7680', 3);
    for (let j = 0; j < 8; j++) {
      const y = -143 - j * 35,
        w = (y + 443) * 0.395;
      line([-w, y, w, y], '#a66744', 4);
    }
    line([0, -524, 0, -430], gold, 5);
    dot(0, -453, 13, gold);
    spark(0, -525, 32, cream);
    glow(0, -525, 96, '#ffb03d', 0.3 + wind * 0.7);
    for (let i = 0; i < 2; i++) box(-134, -123 + i * 13, 268, 8, '#b67246');
    dot(0, 0, 153, ink);
    ring(0, 0, 146, '#a1643a', 7);
    gear(140, 42, wind * 1.2, '#fed88b', '#ab522b');
    dot(0, 0, 119, '#092037');
    ring(0, 0, 119, gold, 4);
    ring(0, 0, 91, '#a8784b', 1.8);
    for (let j = 0; j < 60; j++)
      local(0, 0, (j * tau) / 60, 1, () => {
        const major = j % 5 === 0;
        box(major ? -2.8 : -0.9, -113, major ? 5.6 : 1.8, major ? 19 : 6, light > 0.5 ? cream : '#867352');
        if (major) dot(0, -83, 2.5, gold);
      });
    for (let j = 0; j < 4; j++) local(0, 0, (j * tau) / 4, 1, () => spark(0, -66, 10, gold));
    const overshoot = u > 1.31 ? 0.09 * exp(-(u - 1.31) * 8) * sin((u - 1.31) * 24) : 0;
    for (const [len, ang] of [
      [55, -0.524 + wind * 0.524],
      [98, tau * (wind - 1) + overshoot],
    ])
      local(0, 0, ang, 1, () => {
        line([-4, 19, -3, -len * 0.8, 0, -len, 4, -len * 0.8, 4, 19], cream, 0, true);
        dot(0, 18, 5, gold);
      });
    dot(0, 0, 16, gold);
    dot(0, 0, 11, cream);
    glow(0, 0, 54, '#ff9f23');
    if (light > 0) {
      ring(0, 0, 123, '#ffea94', 2);
      glow(0, 0, 239, '#ff992c', 0.36);
    }
  });
}
function town(t) {
  const u = t - 8.6,
    zoom = 0.547 + 1.13 * (1 - S(u, -0.14, 2.24)) + 0.025 * cos(u * 2);
  sky(t, 0, true);
  local(270, 480 - zoom * (1880 - 77 * S(u, 0.65, 2.3)), 0, zoom, () => {
    for (let i = -6; i <= 6; i++) house(i * 100, 2100 + sin(i) * 115, 102, 1200, i + 11, t);
    clock(t);
    for (let i = -5; i < 5; i++) house(i * 132, 2320 - Math.abs(i + 0.5) * 87, 134, 960, i + 6, t);
    for (let j = 0; j < 3; j++) {
      const d = u - 1.35 - j * 0.53,
        x = [0, -270, 275][j],
        y = [1355, 1555, 1470][j];
      if (d < 0) continue;
      glow(x, y, 300, '#ff9f24', exp(-d * 4));
      sparks(x, y, d, 138, 205, j * 78);
    }
  });
  if (u < 0.35) glow(270, 480, 830, '#ffdb8f', 1 - S(u, 0, 0.35));
}
let grain;
function paint(ctx, t) {
  c = ctx;
  c.lineCap = 'round';
  c.lineJoin = 'round';
  if (t < 7) falling(t);
  else if (t < 8.6) tunnel(t);
  else town(t);
  const shade = c.createRadialGradient(270, 450, 135, 270, 450, 563);
  shade.addColorStop(0, '#04071900');
  shade.addColorStop(1, '#010318a6');
  box(0, 0, 540, 960, shade);
  if (!grain) {
    const sheet = createCanvas(256, 256),
      cc = sheet.getContext('2d'),
      img = cc.createImageData(256, 256);
    for (let i = 0; i < img.data.length; i += 4) {
      img.data[i] = img.data[i + 1] = img.data[i + 2] = rand(i) < 0.5 ? 255 : 0;
      img.data[i + 3] = Math.floor(rand(i + 1) * 14);
    }
    cc.putImageData(img, 0, 0);
    grain = c.createPattern(sheet, 'repeat');
  }
  c.fillStyle = grain;
  c.fillRect(0, 0, 540, 960);
}
const mix = resolve('night-shift.wav');
export default {
  title: 'The night shift',
  look: 'miniature',
  shots: [{ frames: 210 }, { frames: 48 }, { frames: 102 }],
  mix,
  paint,
};

// The attack, impact and tail are tied to the same clock as the picture.
function soundtrack() {
  const rate = 48000,
    count = rate * 12,
    data = new Float32Array(count * 2);
  const hz = (n) => 440 * 2 ** ((n - 69) / 12);
  let seed = 637;
  function voice(at, len, pan, sample) {
    const start = Math.round(at * rate);
    for (let j = 0; j < len * rate && j + start < count; j++) {
      const t = j / rate;
      seed = (1664525 * seed + 1013904223) >>> 0;
      const v = sample(t, seed / 2147483648 - 1) * clamp((len - t) * 25);
      data[2 * (j + start)] += v * Math.sqrt(1 - pan);
      data[2 * (j + start) + 1] += v * Math.sqrt(1 + pan);
    }
  }
  function chime(t, n, p, amp) {
    const f = hz(n) * tau;
    voice(
      t,
      2.8,
      p,
      (a, k) =>
        amp *
        clamp(a * 740) *
        (sin(f * a) * exp(-3.8 * a) +
          0.45 * sin(f * 2.008 * a) * exp(-5 * a) +
          0.21 * sin(f * 2.717 * a) * exp(-8 * a) +
          0.16 * sin(f * 4.08 * a) * exp(-10 * a) +
          0.31 * sin(f * 0.5 * a) * exp(-2.7 * a) +
          0.45 * k * exp(-120 * a)),
    );
  }
  for (const [at, x, , n] of hits) {
    chime(at, n, x / 290, 0.36);
    chime(at + 0.195, n, -x / 290, 0.042);
    voice(at, 0.19, x / 480, (a, k) => 0.15 * (k * 0.19 + sin(630 * a + 5 * sin(44 * a))) * exp(-32 * a));
  }
  for (const [t, notes] of [
    [0, [40, 47, 55, 59]],
    [3, [36, 43, 52, 55]],
    [5.2, [38, 45, 50, 54]],
    [7, [35, 47, 54, 57]],
    [8.6, [40, 47, 52, 55, 59, 62]],
    [9.95, [36, 43, 48, 52, 55, 59, 64]],
  ]) {
    notes.forEach((n, i) =>
      voice(
        t,
        3.8,
        0.42 * sin(i * 7),
        (a) =>
          0.075 *
          clamp(a * 2.5) *
          exp(-0.89 * a) *
          (sin(hz(n) * tau * a) + 0.53 * sin(hz(n) * tau * 1.004 * a)),
      ),
    );
  }
  for (let i = 0; i < 15; i++) {
    const at = 7 + 0.114 * i;
    voice(
      at,
      0.15,
      0.42 * sin(i * 4),
      (a, k) => 0.086 * (sin((i % 2 ? 1410 : 2270) * a) + 0.52 * k) * exp(-49 * a),
    );
  }
  let noise = 0;
  voice(6.5, 2.18, 0, (a, k) => {
    noise = noise * 0.95 + k * 0.05;
    return sin((Math.PI * a) / 2.18) * (0.38 * noise + 0.049 * sin(310 * a + 95 * a * a));
  });
  voice(0, 0.63, 0, (a) => 0.042 * sin((Math.PI * a) / 0.63) * sin(6610 * a - 2999 * a * a));
  for (const t of [8.6, 9.96]) {
    chime(t, t < 9 ? 52 : 48, 0, 0.4);
    voice(
      t,
      1.55,
      0,
      (a) => 0.24 * clamp(a * 160) * exp(-3.1 * a) * sin(tau * (65 * a + 3 * (1 - exp(-33 * a)))),
    );
  }
  [72, 79, 83, 88, 91, 95, 100].forEach((n, i) => chime(9.95 + i * 0.151, n, 0.44 * sin(i * 2), 0.185));
  const wav = Buffer.alloc(44 + 4 * count);
  wav.write('RIFF');
  wav.writeUInt32LE(wav.length - 8, 4);
  wav.write('WAVEfmt ', 8);
  wav.writeUInt32LE(16, 16);
  wav.writeUInt16LE(1, 20);
  wav.writeUInt16LE(2, 22);
  wav.writeUInt32LE(rate, 24);
  wav.writeUInt32LE(rate * 4, 28);
  wav.writeUInt16LE(4, 32);
  wav.writeUInt16LE(16, 34);
  wav.write('data', 36);
  wav.writeUInt32LE(count * 4, 40);
  for (let j = 0; j < count * 2; j++)
    wav.writeInt16LE(
      Math.round(21500 * Math.tanh(data[j] * 1.52) * clamp((count * 2 - j) / 52000)),
      44 + j * 2,
    );
  writeFileSync(mix, wav, { flag: 'wx' });
}
if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) soundtrack();
