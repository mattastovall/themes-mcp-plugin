// Call only after matching the lead, frame clock, cue and measurement rules.
export function compareFlight(current, previous) {
  const measure = r => {
    if (r?.firstClip == null || r.firstAbsent == null || r.timing?.deltaFrames == null) return null;
    return { clippedFrames: r.firstAbsent - r.firstClip, cueError: Math.abs(r.timing.deltaFrames),
      clearFrame: r.firstAbsent, beatFrames: r.beats?.map(b => b.reopen - b.open) };
  };
  const now = measure(current), prior = measure(previous);
  const delta = now && prior && {
    clippedFrames: now.clippedFrames - prior.clippedFrames,
    cueError: now.cueError - prior.cueError,
    clearFrame: now.clearFrame - prior.clearFrame,
  };
  return { current: now, delta, checkPace: !!delta && delta.clippedFrames > 0 && delta.cueError > 0 };
}

// The local reader, themes_validate_motion and themes_review_motion share measurements.
// Compare centered, uniformly scaled masks. Keep aspect ratio and orientation.
export function measureSilhouette(gray, width, height, threshold = 128) {
  if (gray.length !== width * height || !Number.isInteger(threshold) || threshold < 1 || threshold > 255)
    throw Error("Expected a grayscale frame and a threshold from 1 to 255");
  let x = width, y = height, right = -1, bottom = -1;
  for (let row = 0, i = 0; row < height; row++) {
    for (let col = 0; col < width; col++, i++) {
      if (gray[i] < threshold) continue;
      x = Math.min(x, col);
      y = Math.min(y, row);
      right = Math.max(right, col);
      bottom = row;
    }
  }
  if (right < 0) return null;
  const w = right - x + 1, h = bottom - y + 1, side = Math.max(w, h);
  const bins = new Uint32Array(256);
  for (let j = 0; j < h; j++) {
    const v = Math.floor(8 + (2 * j + 1 - h) * 8 / side);
    for (let i = 0; i < w; i++) {
      if (gray[(y + j) * width + x + i] < threshold) continue;
      const u = Math.floor(8 + (2 * i + 1 - w) * 8 / side);
      bins[16 * v + u]++;
    }
  }
  // Ignore subpixel coverage, but keep thin edges on a narrow fold.
  const minimum = Math.min((side / 16) ** 2 / 4, Math.max(...bins));
  let mask = "";
  for (let i = 0; i < bins.length; i += 4) {
    let bits = 0;
    for (let j = i; j < i + 4; j++) bits = bits * 2 + Number(bins[j] >= minimum);
    mask += bits.toString(16);
  }
  return { x, y, w, h, mask };
}

const counts = [0, 1, 1, 2, 1, 2, 2, 3, 1, 2, 2, 3, 2, 3, 3, 4];
function difference(a, b) {
  let changed = 0, union = 0;
  for (let i = 0; i < 64; i++) {
    const u = parseInt(a[i], 16), v = parseInt(b[i], 16);
    changed += counts[u ^ v];
    union += counts[u | v];
  }
  return changed / union;
}

// Follow only cells where the two endpoint contours disagree. Counting
// changes outside this set would let an unrelated flash stand in for a fold.
function transformation(boxes, end, first, flag) {
  const from = boxes[0]?.mask, to = boxes[end]?.mask;
  if (!from || !to) {
    flag("incompleteTransform", end, "Show the source and resolved form on one uninterrupted, uncropped track.");
    return null;
  }
  const endpointChange = difference(from, to);
  if (endpointChange < 0.30)
    flag("weakTransform", end, "Start with the actual source shape. Resolve a distinct outline before any wingbeat.");
  const progress = boxes.slice(0, end + 1).map(({ mask }) => {
    let arrived = 0, changed = 0;
    for (let j = 0; j < 64; j++) {
      const a = parseInt(from[j], 16), delta = a ^ parseInt(to[j], 16);
      changed += counts[delta];
      arrived += counts[delta & (a ^ parseInt(mask[j], 16))];
    }
    return arrived / Math.max(1, changed);
  });
  let intermediate = null, high = 0;
  const midway = p => p >= 0.15 && p <= 0.85;
  for (let i = 1; i <= end; i++) {
    const p = progress[i];
    if (p - progress[i - 1] > 0.60)
      flag("transformSwap", i, "Spread the change over several poses. Keep the source edge on the same pivot.");
    if (high - p > 0.20)
      flag("transformReversal", i, "Check for a return to the source pose. End this interval before the first flap.");
    high = Math.max(high, p);
    if (midway(p) && midway(progress[i - 1]) && intermediate === null) intermediate = first + i - 1;
  }
  if (intermediate === null)
    flag("missingIntermediate", end, "Show at least two consecutive intermediate silhouettes before the resolved pose.");
  return { endpointChange, intermediate, progress };
}

// Horizontal wings, upright body. Ratios cancel a uniform push-in. Require two
// frames per pose so a single bad mask cannot masquerade as a wingbeat.
function articulation(boxes, start, first) {
  const spans = boxes.map(b => b.w / b.h);
  const beats = [];
  let open = start, fold = null;
  const wide = i => Math.min(spans[i], spans[i + 1]);
  const narrow = i => Math.max(spans[i], spans[i + 1]);
  for (let i = start + 1; i + 1 < boxes.length; i++) {
    if (fold === null) {
      if (wide(i) > wide(open)) open = i;
      if (narrow(i) <= wide(open) * 0.70) fold = i;
    } else if (narrow(i) < narrow(fold)) {
      fold = i;
    } else if (narrow(fold) <= wide(i) * 0.70 &&
        difference(boxes[fold].mask, boxes[open].mask) >= 0.20 &&
        difference(boxes[fold].mask, boxes[i].mask) >= 0.20) {
      beats.push({ open: first + open, fold: first + fold, reopen: first + i,
        contraction: 1 - narrow(fold) / Math.min(wide(open), wide(i)) });
      open = i;
      fold = null;
    }
  }
  // A visible reopening can be cut short by the crop. Keep it out of the count.
  const last = boxes.length - 1;
  if (fold !== null && narrow(fold) <= spans[last] * 0.70 &&
      difference(boxes[fold].mask, boxes[open].mask) >= 0.20 &&
      difference(boxes[fold].mask, boxes[last].mask) >= 0.20) {
    return { beats, unconfirmedReopen: first + last };
  }
  return { beats };
}

function approachRates(sizes, start) {
  const last = sizes.length - 1, half = Math.floor((last - start) / 2);
  return {
    growth: sizes[last] / sizes[start],
    earlyRate: (sizes[start + half] - sizes[start]) / half,
    lateRate: (sizes[last] - sizes[last - half]) / half,
  };
}

/**
 * @typedef {{event:"firstClip"|"firstAbsent", cueMs:number, offsetFrames?:number,
 *   toleranceFrames?:number, clearBy?:number}} Timing
 */
export function validPerformance({ transformEnd, wingbeats, timing, firstFrame, exitEdge }, count) {
  const integer = (v, min, max) => Number.isInteger(v) && v >= min && v <= max;
  if (transformEnd !== undefined && !integer(transformEnd, firstFrame + 3, firstFrame + count - 1)) return false;
  if (wingbeats !== undefined && !integer(wingbeats, 1, 20)) return false;
  if (timing === undefined) return true;
  return !!exitEdge && !!timing && ["firstClip", "firstAbsent"].includes(timing.event) &&
    integer(timing.cueMs, 0, 1e10) &&
    (timing.offsetFrames === undefined || integer(timing.offsetFrames, -1000, 1000)) &&
    (timing.toleranceFrames === undefined || integer(timing.toleranceFrames, 0, 60)) &&
    (timing.clearBy === undefined || integer(timing.clearBy, 0, 1e8)) &&
    Object.keys(timing).every(k => ["event", "cueMs", "offsetFrames", "toleranceFrames", "clearBy"].includes(k));
}

/**
 * @param {{label:string, firstFrame:number, width:number, height:number,
 *   frames:({x:number,y:number,w:number,h:number,mask:string}|null)[],
 *   exitEdge?:"left"|"right"|"top"|"bottom",
 *   tolerance?:number, minChange?:number, minGrowth?:number,
 *   transformEnd?:number, wingbeats?:number, timing?:Timing}} track
 */
export function checkSilhouette({
  label, firstFrame, width, height, frames, exitEdge,
  transformEnd, wingbeats, timing,
  tolerance = 0.45, minChange = 0.1, minGrowth = 1.2,
}, fps) {
  const issues = [];
  function flag(code, index, repair) {
    if (!issues.some(issue => issue.code === code))
      issues.push({ code, frame: firstFrame + index, repair });
  }
  const sizes = [];
  let maxStep = 0, maxChange = 0, worstFrame = null;
  let firstClip = null, firstAbsent = null, growth = null, earlyRate = null, lateRate = null;
  const horizontal = exitEdge === "left" || exitEdge === "right";
  const extent = box => horizontal ? box.w : box.h;
  const touch = box => ({
    left: box.x === 0, right: box.x + box.w === width,
    top: box.y === 0, bottom: box.y + box.h === height,
  });
  for (let i = 0; i < frames.length; i++) {
    const box = frames[i];
    if (!box) {
      if (firstAbsent === null) {
        firstAbsent = i;
        const last = frames[i - 1];
        if (!last) flag("missingStart", i, "Start with the lead visible and isolated.");
        else if (!exitEdge || !touch(last)[exitEdge])
          flag("disappeared", i, "Keep drawing the lead until it crosses the intended edge.");
        else if (firstClip !== null && firstClip > 0 && extent(last) > Math.max(2, 0.25 * extent(frames[firstClip - 1])))
          flag("truncatedExit", i, "A substantial part was still on screen. Check the last visible slice and extend the motion.");
      }
      continue;
    }
    if (firstAbsent !== null) {
      flag("reappeared", i, "Check for an occlusion, a second subject or a gap in the layer.");
      continue;
    }
    const prev = frames[i - 1];
    if (prev && (Math.abs(box.x + box.w / 2 - prev.x - prev.w / 2) > (box.w + prev.w) / 2 ||
        Math.abs(box.y + box.h / 2 - prev.y - prev.h / 2) > (box.h + prev.h) / 2))
      flag("positionJump", i, "Consecutive bounds do not overlap. Check the lead trajectory at speed.");
    const edges = touch(box);
    if (Object.values(edges).some(Boolean)) {
      if (firstClip === null) firstClip = i;
      if (!exitEdge || !edges[exitEdge])
        flag("unexpectedCrop", i, "Verify the intended exit side or isolate the uncropped change.");
      continue;
    }
    if (firstClip !== null) {
      flag("leftEdgeEarly", i, "The silhouette returned inside the frame before the exit.");
      continue;
    }
    if (Math.max(box.w, box.h) < 16)
      flag("lowResolution", i, "Measure a larger matte or begin when the lead spans at least 16 pixels.");
    const size = Math.sqrt(box.w * box.h);
    if (prev) {
      const step = difference(prev.mask, box.mask);
      if (step > maxStep) {
        maxStep = step;
        worstFrame = firstFrame + i;
      }
      maxChange = Math.max(maxChange, difference(frames[0].mask, box.mask));
      if (step > tolerance)
        flag("shapeJump", i, "Inspect the adjacent contours. Add an intermediate pose at the same pivot.");
      if (Math.max(size / sizes[i - 1], sizes[i - 1] / size) > 1.75)
        flag("sizeJump", i, "Check for a scale reset or a sudden replacement.");
    }
    sizes.push(size);
  }
  const last = sizes.length - 1;
  if (sizes.length < (exitEdge ? 5 : 3)) {
    flag("insufficientTrack", Math.min(sizes.length, frames.length - 1), "Supply more consecutive uncropped frames of the same lead.");
  } else {
    if (maxChange < minChange)
      flag("unchangedShape", last, "Check that the contour opens instead of only translating or growing.");
    if (exitEdge) {
      // Exclude the crop. Compare symmetric intervals in pixels per frame.
      ({ growth, earlyRate, lateRate } = approachRates(sizes, 0));
      if (growth < minGrowth)
        flag("insufficientGrowth", last, "Increase the readable size before the crop.");
      if (lateRate <= Math.max(0, earlyRate))
        flag("noAcceleration", last, "Check projected size through the approach. Avoid easing to rest before the edge.");
    }
  }
  if (exitEdge && firstAbsent === null)
    flag("exitUnverified", frames.length - 1, "Include the first clear frame after the pass.");
  const performance = {};
  const end = (transformEnd ?? firstFrame) - firstFrame;
  const boxes = frames.slice(0, sizes.length);
  if (transformEnd !== undefined) performance.transform = transformation(boxes, end, firstFrame, flag);
  // Unfolding changes the bounding box too. Give the reviewer both windows
  // without clearing the original finding or inferring camera depth.
  if (exitEdge && transformEnd !== undefined && sizes.length - end >= 5) {
    const rates = approachRates(sizes, end);
    performance.approach = { firstFrame: transformEnd, lastFrame: firstFrame + last, ...rates,
      accelerating: rates.lateRate > Math.max(0, rates.earlyRate) };
  }
  if (wingbeats !== undefined) {
    const stroke = articulation(boxes, end, firstFrame);
    Object.assign(performance, stroke);
    if (stroke.beats.length < wingbeats)
      flag("weakArticulation", Math.max(0, last), stroke.unconfirmedReopen !== undefined
        ? "Only one uncropped frame supports the final reopening. Inspect it against the composite and allow two frames per pose."
        : "Drive the outer edges with the hinge. Show open, narrow and open poses before clipping.");
  }
  if (timing) {
    const { event, cueMs, offsetFrames = 0, toleranceFrames = 2, clearBy } = timing;
    const target = Math.round(cueMs * fps / 1000) + offsetFrames;
    const index = event === "firstClip" ? firstClip : firstAbsent;
    const actual = index === null ? null : firstFrame + index;
    const deltaFrames = actual === null ? null : actual - target;
    performance.timing = { event, target, actual, deltaFrames, toleranceFrames, clearBy };
    if (deltaFrames === null) flag("missingAccent", frames.length - 1, "Include the intended visual event in this pass.");
    else if (Math.abs(deltaFrames) > toleranceFrames)
      flag("offCue", index, "Shift the approach by " + (-deltaFrames) + " frames. Keep the chosen sound cue fixed.");
    if (clearBy !== undefined && (firstAbsent === null || firstFrame + firstAbsent > clearBy))
      flag("lateClear", firstAbsent ?? frames.length - 1, "Clear the lead before the next reading or action window.");
  }
  issues.sort((a, b) => a.frame - b.frame);
  return {
    kind: "silhouette", label, pass: !issues.length, issues, ...performance,
    firstFailure: issues[0]?.frame ?? null, worstFrame, maxStep, maxChange,
    unclippedFrames: sizes.length, growth, earlyRate, lateRate,
    firstClip: firstClip === null ? null : firstFrame + firstClip,
    firstAbsent: firstAbsent === null ? null : firstFrame + firstAbsent,
  };
}
