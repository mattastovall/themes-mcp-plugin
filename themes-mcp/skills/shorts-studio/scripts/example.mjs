// Replace with original drawing code. One unit of phase per shot.
export default {
  title: "An eclipse",
  look: "vector",
  shots: [
    { frames: 54, caption: "The moon crosses." },
    { frames: 36, caption: "The corona appears." },
  ],
  paint(c, time, phase, { painter }) {
    const { sky, stars, glow, ellipse } = painter(c);
    sky("#101433", "#232853", "#130f21");
    stars(time);
    const slide = Math.min(1, phase / 1.3);
    glow(270, 418, 200 + slide * 70, "#ffaa4dea");
    ellipse(270, 418, 129, 129, "#fff4cb");
    ellipse(
      -120 + 390 * Math.sin((slide * Math.PI) / 2),
      418,
      126,
      126,
      "#121027",
    );
  },
};
