// glimreef's drawing for the daylong theme: the shore through a day, the sea that is a field and not water, the
// tender bringing carriers home by night, the far islands, and the contour lines at the foot of the page. The layout of
// the shore follows the game's own (App/Game/GameScene.swift, buildCoast, App/Game/ShoreArt.swift and LandArt.swift).
(() => {
const ART = window.GLIMREEF_ART;
const $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)];
const still = matchMedia("(prefers-reduced-motion: reduce)").matches;
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const smooth = (a, b, v) => { const t = clamp((v - a) / (b - a)); return t * t * (3 - 2 * t); };
const lerp = (a, b, t) => a + (b - a) * t;
const hex = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16));
const mix = (a, b, t) => "#" + hex(a).map((v, i) => Math.round(v + (hex(b)[i] - v) * t).toString(16).padStart(2, "0")).join("");
let surfaceLip;
// Day and night colours: the game's chart colours, with the sea pushed toward violet, as no water is.
const PAIRS = {
  skyTop: ["#bfe0ea", "#050a14"], skyLow: ["#e9efec", "#1d3a58"], seaFar: ["#bdc4ea", "#1d2a66"], seaMid: ["#d6d2ee", "#1c1c4c"], sea: ["#c6e6e2", "#0c1c30"],
  fluxA: ["#4f9ea6", "#5fe6d4"], fluxB: ["#7d6fc4", "#a48cff"], shallow: ["#cdcde8", "#151f4a"], depthLine: ["#8f9fd0", "#4a58a0"],
  land: ["#9bb87a", "#1e3a34"], grass0: ["#5e7e42", "#2f5a48"], grass1: ["#4f6f38", "#2a5042"], grass2: ["#7a9a52", "#39644e"], grass3: ["#9aa25e", "#465e48"],
  leaf0: ["#5f8a45", "#29513f"], leaf1: ["#75a052", "#316048"], leaf2: ["#4c7238", "#214236"], leaf3: ["#8baf5e", "#3a6a4e"], vein: ["#4a6634", "#1c3830"],
  leafShade: ["#587a3e", "#14292a"], bushShade: ["#4e6a38", "#0e2124"], bush0: ["#45672f", "#183029"], bush1: ["#5d8340", "#224037"], bush2: ["#7da253", "#2f5547"],
  fallen0: ["#b9964e", "#45493c"], fallen1: ["#9aa256", "#3a5242"], fallen2: ["#a87b48", "#41423c"], pebble: ["#9c968a", "#363d46"], pebbleTop: ["#bab2a2", "#474f5a"], stalk: ["#5e7e42", "#2a4c40"],
  haze0: ["#7864cd", "#6a58d8"], haze1: ["#5096be", "#3a78c4"], haze2: ["#8c6ed2", "#7860d0"], mote0: ["#4650aa", "#a9d8ea"], mote1: ["#6450aa", "#968ceb"], mote2: ["#327aaa", "#78aae6"],
  foam: ["#dcd8f2", "#5560b8"], surf: ["#e6e2f6", "#6a74c8"], sand: ["#cfc4a6", "#3b404d"], bed: ["#8a857a", "#353a47"],
  shingle0: ["#a69e90", "#4e5360"], shingle1: ["#8d8577", "#343946"], shingle2: ["#e3dbc4", "#575d6a"],
  body0: ["#8d8577", "#3a3e4a"], body1: ["#a09888", "#454a57"], body2: ["#827c72", "#343946"], body3: ["#ada392", "#4e535f"],
  face0: ["#a8a092", "#4a505d"], face1: ["#bab2a2", "#565c6a"], face2: ["#9c968a", "#434957"], face3: ["#c6bcaa", "#5f6572"],
  stoneEdge: ["#6e675b", "#1b1e26"], rock: ["#8d8577", "#3a3e4a"], rim: ["#f4efe6", "#3b4a5c"],
  rimEdge: ["#8a9a9a", "#8fa3b8"], panel: ["#2f6f86", "#1b2a38"], panelLine: ["#bfe3ee", "#34546a"], roofLit: ["#dc8a66", "#5a4450"],
  roofShade: ["#b9573b", "#3f303a"], wall: ["#e8dfcb", "#4a4652"], window: ["#8a9a9a", "#ffd98a"], tower: ["#f4efe6", "#9aaab8"],
  towerShade: ["#cfc6b4", "#66788a"], band: ["#b9573b", "#7a4438"], lampGlass: ["#3d4a52", "#fff1c2"], isle: ["#8fb0bb", "#0d1c33"], isleFar: ["#aecad0", "#152844"], moonlight: ["#ffffff", "#fff1c2"],
  footing: ["#ddd6c8", "#303c4c"], shade: ["#6f969c", "#03080f"],
};

let W = 0, H = 0, S = 1, lamp, mouth, horizon, base, charges = [], night = 0, drawn = false;
const rise = x => 0.30 * smooth(0, 1, (-0.15 - x) / 0.75) + 0.05 * smooth(0, 1, (x - 0.6) / 0.4); // the game's coast curve
const shoreY = px => base - rise(px / W * 2 - 1) * Math.min(W / 2, H * 0.34);
const at = (x, y, s, body, rot = 0, c = [0, 0]) => `<g transform="translate(${x},${y}) rotate(${rot}) scale(${s}) translate(${-c[0]},${-c[1]})">${body}</g>`;
const fill = n => `style="fill:var(--${n})"`;
let seed = 7; const rnd = (a, b) => { seed = (seed * 16807) % 2147483647; return a + (b - a) * seed / 2147483647; };

// The shape of the shore, as the game's (Sources/GlimreefCore/ShoreShape.swift): the same noise, so that the water's
// edge has the same points and coves. Its lengths are in the game's points, `x` counted from the middle of the sea.
const splitMix = seed => { // the game's repeatable random numbers, in 64 bits
  let s = BigInt.asUintN(64, seed);
  return () => {
    s = BigInt.asUintN(64, s + 0x9E3779B97F4A7C15n);
    let z = BigInt.asUintN(64, (s ^ (s >> 30n)) * 0xBF58476D1CE4E5B9n);
    z = BigInt.asUintN(64, (z ^ (z >> 27n)) * 0x94D049BB133111EBn);
    return z ^ (z >> 31n);
  };
};
const knots = new Map();
const knot = (i, seed) => {
  const key = `${seed}:${i}`;
  if (!knots.has(key)) knots.set(key, Number(splitMix(BigInt(seed) * 1000003n + BigInt(i))() % 10000n) / 5000 - 1);
  return knots.get(key);
};
const noise = (t, seed) => {
  const one = (t, seed) => { const i = Math.floor(t), p = t - i, from = knot(i, seed); return from + (knot(i + 1, seed) - from) * p * p * (3 - 2 * p); };
  return .62 * one(t, seed) + .27 * one(t * 2.3 + 5.1, seed + 7) + .11 * one(t * 5.7 + 1.9, seed + 13);
};
const head = x => clamp(1.35 * noise(x / 49, 83), -1, 1); // a point of the land above 0, a cove below
const water = x => 5.5 + 12.5 * Math.max(-.34, head(x)) + 1.6 * noise(x / 11, 85); // where the sea ends, seaward of the shore line
const beachWidth = x => Math.max(7, 13.5 - 4 * head(x) + 4.5 * noise(x / 23, 87));
const rockiness = x => clamp((head(x) + .2) * 3.2);

// The shore itself, as the game draws it (App/Game/ShoreArt.swift): the shallows, the turf, and between them a shingle
// beach with boulders tumbled together on its points, a few of them jagged. Nothing of the beach or its rocks reaches
// past the water's edge. Heights are the game's points above the shore line; S screen points make one of them.
function shoreArt() {
  let state = 104729;
  const random = (a = 0, b = 1) => { state = (state * 16807) % 2147483647; return a + (b - a) * state / 2147483647; };
  const half = W / 2 / S + 3, count = Math.ceil(2 * half / 1.5);
  const px = x => W / 2 + x * S, py = (x, up) => shoreY(px(x)) - up * S;
  const along = up => Array.from({ length: count + 1 }, (_, i) => { const x = -half + 2 * half * i / count; return [px(x), py(x, up(x)), x]; });
  const edge = (offset, size, length, seed) => along(x => offset + size * noise(x / length, seed));
  const joined = p => p.map(([a, b]) => `${a.toFixed(1)},${b.toFixed(1)}`).join(" L");
  const open = p => `M${joined(p)}`, closed = p => `M${joined(p)} Z`;
  const ribbon = (upper, lower) => closed([...upper, ...[...lower].reverse()]);
  const under = upper => closed([...upper, [px(half), H + 4], [px(-half), H + 4]]); // everything below a line
  const broken = (p, piece, gap) => { // a line in pieces of uneven length, as foam lies
    let d = "";
    for (let i = 0; i < p.length - 2;) { const n = Math.max(2, Math.floor(random(...piece) / 1.5)); d += open(p.slice(i, i + n)); i += n + Math.max(2, Math.floor(random(...gap) / 1.5)); }
    return d;
  };
  const filled = (d, name, more = "") => `<path d="${d}" style="fill:var(--${name})"${more}/>`;
  const stroked = (d, name, width, opacity) => `<path d="${d}" style="fill:none;stroke:var(--${name});stroke-width:${(width * S).toFixed(2)};stroke-linejoin:round" opacity="${opacity}"/>`;
  // One stone, no two the same: corners pushed in and out about a middle on the screen, rounded off or left jagged.
  const stone = ([cx, cy], rx, ry, sides, rough, round) => {
    const turn = random(0, 6.28), tilt = random(-.35, .35);
    const corners = Array.from({ length: sides }, (_, k) => {
      const a = turn + 2 * Math.PI * (k + random(-.3, .3)) / sides, f = 1 + random(-rough, rough), u = Math.cos(a) * rx * f, v = Math.sin(a) * ry * f;
      return [cx + (u * Math.cos(tilt) - v * Math.sin(tilt)) * S, cy - (u * Math.sin(tilt) + v * Math.cos(tilt)) * S];
    });
    if (!round) return corners;
    const between = (a, b) => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
    return corners.flatMap((c, k) => {
      const a = between(corners[(k + sides - 1) % sides], c), b = between(c, corners[(k + 1) % sides]);
      return [.25, .5, .75, 1].map(t => [0, 1].map(i => (1 - t) ** 2 * a[i] + 2 * (1 - t) * t * c[i] + t * t * b[i]));
    });
  };

  // The shallows fade into the plasma: many thin layers, each reaching a little less far than the one before (their edges
  // spaced as a cosine), pile up to a colour full at the shore and nothing at the seaward edge, with no line between.
  // The foam on them is rough in its own way.
  let o = filled(ribbon(edge(5, 2, 46, 3), edge(0, 0, 10, 1)), "shallow", ` opacity=".85"`);
  for (let k = 1; k <= 24; k++) o += filled(ribbon(edge(6 + 40 * Math.acos(2 * (k - .5) / 24 - 1) / Math.PI, 7, 46, 3), edge(0, 0, 10, 1)), "shallow", ` opacity=".08"`);
  o += stroked(broken(edge(17, 5, 31, 5), [9, 46], [7, 38]), "depthLine", .8, .8);
  o += stroked(broken(edge(31, 7, 46, 3), [3, 19], [4, 30]), "depthLine", .7, .75);
  o += stroked(broken(edge(8, 4, 17, 9), [3, 13], [14, 60]), "foam", .9, .8);
  // The turf, even here: its rolls and all that grows on it are drawn over it (see `landArt`).
  // It reaches up under the beach wherever the beach ends short of it, so that no sea shows between them, but never
  // past the water's edge.
  o += filled(under(along(x => Math.max(-3 + 2 * noise(x / 19, 15), Math.min(water(x) - .6, water(x) - beachWidth(x) + 2.6 * noise(x / 7, 89) + 1.5)))), "land");
  // Three broken lines once lay across the turf. Their numbers are still taken, so that the stones below lie where they did.
  for (let k = 0; k < 3; k++) broken(edge(0, 0, 1, 21 + k * 2), [30, 130], [12, 70]);
  const ground = o;
  o = "";
  // The beach: shingle, darker under the rocks of the points, with broken surf along the water's edge.
  const sea = along(water);
  o += filled(ribbon(sea, along(x => water(x) - beachWidth(x) + 2.6 * noise(x / 7, 89))), "sand");
  o += filled(ribbon(along(x => water(x) - .7), along(x => water(x) - .7 - rockiness(x) * Math.max(0, beachWidth(x) - 1 + 2.5 * noise(x / 8, 90)))), "bed");
  o += stroked(broken(along(x => water(x) + 1.1), [4, 27], [3, 15]), "surf", .9, .9);

  // The highest on the screen that a thing between two places along the shore may reach without standing in the sea.
  const limit = (from, to) => { let top = -Infinity; for (let x = from; x <= to + 1; x++) top = Math.max(top, py(x, water(x))); return top + .6 * S; };
  const pebbles = ["", "", ""];
  for (let n = Math.floor(2 * half * 1.1); n > 0; n--) {
    const x = random(-half, half), r = .6 + random() ** 2 * 1.3;
    const y = Math.max(py(x, water(x) - random() * beachWidth(x)), limit(x - r * 1.7, x + r * 1.7) + r * 1.3 * S);
    pebbles[Math.floor(random(0, 2.99))] += closed(stone([px(x), y], r * 1.3, r, 6, .25, true));
  }
  pebbles.forEach((d, tone) => o += filled(d, `shingle${tone}`));

  // A boulder `depth` inland of the water's edge, with its lit face; it is drawn back if any of it would reach past
  // that edge.
  const boulders = [];
  const boulder = (x, depth, size, jagged = false) => {
    let up = water(x) - depth;
    const r = jagged ? Math.min(5, size * .85) : size, flat = jagged ? .9 : .77, rough = jagged ? .27 : .17;
    const sides = Math.floor(random(7, 9.99)), tone = Math.floor(random(0, 3.99)), rx = r * random(1, 1.45), ry = r * flat * random(.8, 1.15);
    const cx = px(x), cy = py(x, up);
    let body = stone([cx, cy], rx, ry, sides, rough, !jagged);
    let face = stone([cx - rx * random(.05, .28) * S, cy - ry * random(.16, .34) * S], rx * random(.45, .66), ry * random(.4, .58), Math.max(4, sides - 2), rough, !jagged);
    const xs = body.map(p => p[0]), left = Math.min(...xs), right = Math.max(...xs);
    const over = limit((left - W / 2) / S, (right - W / 2) / S) - Math.min(...body.map(p => p[1]));
    if (over > 0) { const back = ([a, b]) => [a, b + over]; body = body.map(back); face = face.map(back); up -= over / S; }
    boulders.push({ up, body, face, tone, wide: (right - left) / S });
  };
  // The points: boulders tumbled together, bigger the farther out on the point.
  for (let x = -half; x < half;) {
    const p = rockiness(x);
    if (p <= .3) { x += 4; continue; }
    const r = 2.4 + random(0, 2.6) + p * 3, jagged = random() < .17;
    boulder(x, r * .8 + random(0, 3), r, jagged);
    if (random() < .85) boulder(x + random(-5, 5), beachWidth(x) * random(.55, .95), 1.6 + random(0, 2.6) * p);
    if (random() < .4) boulder(x + random(-8, 8), random(1, 4), random(.9, 1.9));
    x += r * random(1.2, 1.9) + (random() < .12 ? random(4, 10) : 0);
  }
  // The coves: shingle, with a small group of rocks here and there.
  for (let x = -half + random(0, 26); x < half; x += random(20, 52)) {
    if (rockiness(x) >= .3) continue;
    const big = random(3, 6.5);
    boulder(x, beachWidth(x) * random(.45, .75), big, random() < .2);
    for (let n = Math.floor(random(1, 4.9)); n > 0; n--) boulder(x + random(-1.9, 1.9) * big, beachWidth(x) * random(.15, .95), random(1.1, big * .5));
  }
  // From the back, so that a nearer rock lies over a farther one.
  for (const rock of boulders.sort((a, b) => b.up - a.up)) {
    o += `<path d="${closed(rock.body)}" style="fill:var(--body${rock.tone});stroke:var(--stoneEdge);stroke-width:${(.5 * S).toFixed(2)};stroke-linejoin:round"/>`;
    if (rock.wide > 5) o += filled(closed(rock.face), `face${rock.tone}`);
  }
  // Turf that comes down over the beach in uneven tongues.
  let clumps = "";
  for (let x = -half; x < half; x += random(9, 34)) {
    const r = random(2, 4.6);
    for (let n = Math.floor(random(1, 4.9)); n > 0; n--) {
      const home = x + random(-r, r) * 1.8;
      clumps += closed(stone([px(home), py(home, water(home) - beachWidth(home) + random(-2.5, 1.5))], r * random(.8, 1.5), r * random(.4, .75), 7, .35, true));
    }
  }
  return { ground, beach: o + filled(clumps, "land") };
}

// The lie of the land, as the game's (Sources/GlimreefCore/LandShape.swift): an uneven height field lit from the upper
// left, so that the ground rolls with no two rises alike. Places are the game's points, `x` from the middle of the sea
// and `y` up, the shore's baseline at 100.
const corners = new Map();
const corner = (i, j, seed) => {
  const key = seed * 1e8 + (i + 5000) * 1e4 + (j + 5000);
  let v = corners.get(key);
  if (v === undefined) {
    let z = BigInt.asUintN(64, BigInt(i) * 374761393n + BigInt(j) * 668265263n + BigInt(seed) * 1442695041n);
    z = BigInt.asUintN(64, (z ^ (z >> 30n)) * 0xBF58476D1CE4E5B9n);
    z = BigInt.asUintN(64, (z ^ (z >> 27n)) * 0x94D049BB133111EBn);
    corners.set(key, v = Number((z ^ (z >> 31n)) % 10000n) / 5000 - 1);
  }
  return v;
};
const lieNoise = (x, y, seed) => {
  const i = Math.floor(x), j = Math.floor(y), across = x - i, up = y - j, u = across * across * (3 - 2 * across), v = up * up * (3 - 2 * up);
  const low = lerp(corner(i, j, seed), corner(i + 1, j, seed), u), high = lerp(corner(i, j + 1, seed), corner(i + 1, j + 1, seed), u);
  return lerp(low, high, v);
};
const ROLLS = 19, HUMMOCKS = 4.5, GRAIN = 1;
const lie = (x, y) => {
  const bend = lieNoise(x / 90, y / 60, 5) * 22, a = x * .96 + y * .28, b = y * .96 - x * .28;
  return ROLLS * lieNoise((a + bend) / 74, (b + bend * .5) / 38, 11) + HUMMOCKS * lieNoise((b + x) / 31, (y - bend) / 17, 23) + GRAIN * lieNoise(x / 8, y / 6, 37);
};
// The ground's rolls as two pictures, by day and by night, a pixel to each of the game's points: from `left` across
// `wide`, from `top` down `tall`, up to a little short of the shore line and fading out at the foot.
function rolls(left, top, wide, tall, shore) {
  const w = Math.ceil(wide), h = Math.ceil(tall), canvas = document.createElement("canvas");
  canvas.width = w; canvas.height = h;
  const paper = canvas.getContext("2d");
  if (!paper) return null;
  const heights = new Float64Array((w + 2) * (h + 2));
  for (let row = 0; row < h + 2; row++) for (let col = 0; col < w + 2; col++) heights[row * (w + 2) + col] = lie(left + col - .5, top - row + .5);
  const pictures = [["#c8dc98", "#66884c"], ["#385e4c", "#102624"]].map(([lit, shade]) => {
    const image = paper.createImageData(w, h), inks = [hex(lit), hex(shade)];
    for (let col = 0; col < w; col++) {
      const x = left + col + .5, edge = shore(x) - 9;
      for (let row = 0; row < h; row++) {
        const y = top - row - .5;
        if (y >= edge) continue;
        const i = (row + 1) * (w + 2) + col + 1;
        const across = (heights[i + 1] - heights[i - 1]) / 2, up = (heights[i - w - 2] - heights[i + w + 2]) / 2;
        const t = clamp((across * .55 - up * .8) * 1.15 + heights[i] / (ROLLS + HUMMOCKS) * .35, -1, 1);
        const alpha = Math.min(1, Math.abs(t)) * .85 * Math.min(1, (edge - y) / 7) * clamp((y - (top - h)) / 22);
        image.data.set([...inks[t > 0 ? 0 : 1], 255 * alpha], (row * w + col) * 4);
      }
    }
    paper.putImageData(image, 0, 0);
    return canvas.toDataURL();
  });
  return { w, h, day: pictures[0], night: pictures[1] };
}

// The land in front of the shore, as the game's (App/Game/LandArt.swift): the rolling ground, tussocks of grass in
// drifts, broad-leaved plants, a few bushes, fallen leaves, flowers and pebbles, and a hem of grass along the back of
// the beach. `built` are the places of the page's buildings, `lamps` those whose light the flowers are seen by.
function landArt(built, harbour, lamps) {
  let state = 31337;
  const random = (a = 0, b = 1) => { state = (state * 16807) % 2147483647; return a + (b - a) * state / 2147483647; };
  const left = -W / 2 / S - 3, span = W / S + 6, bottom = 100 - (H - base) / S - 2;
  const shore = x => 100 + (base - shoreY(W / 2 + x * S)) / S;
  const inside = ([x0, y0, x1, y1], [x, y], r) => x > x0 - r && x < x1 + r && y > y0 - r && y < y1 + r;
  const free = (p, r) => !built.some(box => inside(box, p, r)) && (r < 6 || !inside(harbour, p, r));
  const place = inland => { const x = random(left, left + span); return [x, random(bottom + 1, Math.max(bottom + 2, shore(x) - inland))]; };

  // Shapes are gathered in order, neighbours of one colour into one path.
  const shapes = [];
  const add = (d, style, extra = "") => {
    const last = shapes[shapes.length - 1];
    if (last && last.style === style && last.extra === extra) last.d += d; else shapes.push({ d, style, extra });
  };
  const filled = (d, name, opacity = 1) => add(d, `fill:var(--${name})`, opacity === 1 ? "" : ` opacity="${opacity}"`);
  const stroked = (d, name, width) => add(d, `fill:none;stroke:var(--${name});stroke-width:${width}`);
  const n = v => v.toFixed(1), pt = ([x, y]) => `${n(x)},${n(y)}`;
  const blob = ([cx, cy], rx, ry, sides, rough) => {
    const turn = random(0, 6.28);
    const c = Array.from({ length: sides }, (_, k) => { const a = turn + 2 * Math.PI * (k + random(-.3, .3)) / sides, f = 1 + random(-rough, rough); return [cx + Math.cos(a) * rx * f, cy + Math.sin(a) * ry * f]; });
    const between = (a, b) => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
    return `M${pt(between(c[sides - 1], c[0]))}${c.map((p, k) => `Q${pt(p)} ${pt(between(p, c[(k + 1) % sides]))}`).join("")}Z`;
  };
  const tussock = ([cx, cy], blades, height, ink) => {
    const wind = 1.6 * noise(cx / 70, 211) + .7;
    let dark = "", light = "";
    for (let k = 0; k < blades; k++) {
      const x = cx + random(-height * .45, height * .45), y = cy + random(-1.2, 1.2), h = height * random(.45, 1.15), lean = random(-.65, .65) * h + wind;
      const tip = [x + lean, y + h * random(.75, 1)], isDark = random() < .6;
      const blade = `M${pt([x - .7, y])}Q${pt([x + lean * .12, y + h * .72])} ${pt(tip)}Q${pt([x + lean * .3, y + h * .55])} ${pt([x + .7, y])}Z`;
      if (isDark) dark += blade; else light += blade;
    }
    if (dark) filled(dark, `grass${ink}`);
    if (light) filled(light, `grass${(ink + 2) % 4}`);
  };
  const leaf = ([x, y], angle, length, width, name, rib) => {
    const d = [Math.cos(angle) * length, Math.sin(angle) * length * .75], o = [-Math.sin(angle) * width, Math.cos(angle) * width * .75];
    const tip = [x + d[0], y + d[1]], half = [x + d[0] * .48, y + d[1] * .48];
    filled(`M${pt([x, y])}Q${pt([half[0] + o[0], half[1] + o[1]])} ${pt(tip)}Q${pt([half[0] - o[0], half[1] - o[1]])} ${pt([x, y])}Z`, name);
    if (rib) stroked(`M${pt([x, y])}L${pt([x + d[0] * .82, y + d[1] * .82])}`, "vein", .4);
  };
  const rosette = ([x, y], size) => {
    const count = Math.floor(random(4, 8.9)), turn = random(0, 6.28);
    filled(blob([x + 1, y - 1], size * .9, size * .4, 8, .2), "leafShade", .35);
    for (let k = 0; k < count; k++) {
      const a = turn + 2 * Math.PI * (k + random(-.25, .25)) / count;
      leaf([x, y], a, size * random(.65, 1.25), size * random(.28, .45), `leaf${Math.floor(random(0, 3.99))}`, size > 6);
    }
  };
  // Petals and hearts, coloured by `light`: at night each is seen only as far as the lamps reach it.
  const reached = ([x, y]) => clamp(lamps.reduce((sum, [lx, ly, clear]) => {
    const d = Math.hypot(x - lx, y - ly) / METRE, h2 = .08 * .08;
    return sum + (clear * clear + h2) / (d * d + h2) * Math.exp(-d / 6);
  }, 0)).toFixed(3);
  const blossom = (kind, d, lit) => add(d, "", ` class="${kind}" data-lit="${lit}"`);
  const bush = ([x, y], r, blooming) => {
    filled(blob([x + r * .35, y - r * .12], r * 1.25, r * .36, 10, .25), "bushShade", .45);
    const tall = random(.75, 1.05);
    [[.28, 1, 7], [.55, .8, 7], [.82, .52, 5]].forEach(([lift, spread, count], layer) => {
      let mass = "";
      for (let k = 0; k < count; k++) mass += blob([x + random(-r, r) * spread - r * (lift - .5) * .25, y + r * lift * tall + random(-r, r) * .22 * spread], r * random(.26, .46), r * random(.2, .36), 7, .3);
      filled(mass, `bush${layer}`);
      for (let k = Math.floor(r * spread * 1.1); k > 0; k--) {
        const a = random(-.3, 3.45);
        leaf([x + Math.cos(a) * r * spread * random(.75, 1.15), y + r * lift * tall + Math.sin(a) * r * .34 * spread], a + random(-.7, .7), random(2.2, 3.8), 1.3, `bush${layer}`, false);
      }
    });
    if (!blooming) return;
    let petals = "";
    for (let k = Math.floor(r * 1.3); k > 0; k--) petals += blob([x + random(-r, r) * .8, y + r * random(.3, 1) * tall], random(.8, 1.4), random(.7, 1.2), 6, .2);
    blossom("petal", petals, reached([x, y]));
  };
  const flowers = ([cx, cy], count) => {
    for (let k = 0; k < count; k++) {
      const x = cx + random(-11, 11), y = cy + random(-5, 5);
      if (!free([x, y], 2) || y >= shore(x) - 16) continue;
      stroked(`M${pt([x + random(-1.5, 1.5), y - random(2.5, 5)])}L${pt([x, y])}`, "stalk", .6);
      const r = random(.8, 1.35), turn = random(0, 6.28), lit = reached([cx, cy]);
      let petals = "";
      for (let j = 0; j < 5; j++) {
        const a = turn + j * 2 * Math.PI / 5, px = x + Math.cos(a) * r, py = y + Math.sin(a) * r * .75;
        petals += `M${n(px - r * .7)},${py.toFixed(2)}a${(r * .7).toFixed(2)},${(r * .55).toFixed(2)} 0 1,0 ${(r * 1.4).toFixed(2)},0a${(r * .7).toFixed(2)},${(r * .55).toFixed(2)} 0 1,0 ${(-r * 1.4).toFixed(2)},0Z`;
      }
      blossom("petal", petals, lit);
      blossom("heart", `M${n(x - .5)},${y.toFixed(2)}a.5,.45 0 1,0 1,0a.5,.45 0 1,0 -1,0Z`, lit);
    }
  };
  const pebble = ([x, y], r) => { filled(blob([x, y], r * 1.3, r * .75, 7, .3), "pebble"); filled(blob([x - r * .2, y + r * .25], r * .7, r * .35, 6, .25), "pebbleTop"); };

  // The numbers of things are the game's for 520 of its points of shore; a deeper foreground holds more.
  const share = span / 520 * Math.max(1, (100 - bottom) / 104);
  const things = [];
  const scatter = (count, inland, size, drift, make) => {
    const wanted = Math.floor(count * share);
    for (let made = 0, tries = 0; made < wanted && tries < wanted * 12; tries++) {
      const p = place(inland);
      if (!free(p, size)) continue;
      // Growth keeps to drifts, with bare ground between.
      if (drift && noise(p[0] / 38 + noise(p[1] / 19, drift[0] + 1) * 1.4, drift[0]) + noise(p[1] / 23, drift[0] + 2) * .7 < drift[1]) continue;
      things.push([p[1], () => make(p)]);
      made++;
    }
  };
  scatter(7, 34, 14, null, p => {
    const r = random(8, 15);
    bush(p, r, random() < .35);
    const beside = [p[0] + r * random(.9, 1.5) * (random() < .5 ? -1 : 1), p[1] - random(2, 7)];
    if (free(beside, 7)) bush(beside, r * random(.4, .6), false);
  });
  scatter(44, 26, 8, [421, -.1], p => rosette(p, random(3.5, 8.5)));
  scatter(190, 22, 4, [431, -.1], p => { const h = random(3, 10); tussock(p, Math.floor(random(3, 9.9)), h, Math.floor(random(0, 2.99))); });
  scatter(90, 24, 3, [441, .1], p => leaf(p, random(0, 6.28), random(2.5, 4.5), random(1, 1.8), `fallen${Math.floor(random(0, 2.99))}`, false));
  scatter(9, 26, 6, null, p => flowers(p, Math.floor(random(2, 6.9))));
  scatter(12, 24, 3, null, p => pebble(p, random(1, 3)));
  for (const [, make] of things.sort((a, b) => b[0] - a[0])) make();
  for (let x = left; x < left + span; x += random(3, 17)) {
    const c = [x, shore(x) - random(12, 21)];
    if (free(c, 0)) tussock(c, Math.floor(random(3, 8.9)), random(2.5, 6.5), Math.floor(random(0, 1.99)));
  }

  const top = 170, ground = rolls(left, top, span, top - bottom, shore);
  const frame = `transform="translate(${W / 2},${base + 100 * S}) scale(${S},${-S})"`;
  const pictures = ground ? ["day", "night"].map(when => `<image class="by${when}" href="${ground[when]}" width="${ground.w * S}" height="${ground.h * S}" x="${W / 2 + left * S}" y="${base + (100 - top) * S}" preserveAspectRatio="none"/>`).join("") : "";
  return { rolls: pictures, grown: `<g ${frame}>${shapes.map(p => `<path d="${p.d}"${p.style ? ` style="${p.style}"` : ""}${p.extra}/>`).join("")}</g>` };
}

// The far islands, each with a shape of its own and two fainter ridges behind it, roughened once and for all (the
// numbers are written by scripts/horizon_isles.py) so that they are the same by day and by night, and the same as in the
// game and the main menu (App/Game/SkyNode.swift). Each is in a box 1 wide and 1 high standing on the horizon.
// BEGIN isle shapes (written by scripts/horizon_isles.py: the layers are the island, then two ridges behind it; in thousandths)
const ISLE_SHAPES = {
  steps: [
    [[0,0,19,18,37,39,56,56,74,78,88,112,102,147,116,184,130,220,146,224,162,233,179,229,195,227,211,230,227,230,244,230,260,230,271,263,279,299,289,334,298,369,309,401,318,437,329,469,340,500,354,502,368,503,381,510,395,518,409,521,422,523,436,522,450,520,454,567,459,613,463,660,467,707,473,752,481,797,491,838,500,880,510,887,520,894,529,902,539,909,550,909,560,908,570,905,580,900,586,850,593,801,595,748,596,696,607,652,618,607,629,564,640,520,657,517,673,518,689,524,706,529,722,524,739,518,754,504,770,490,780,453,791,419,797,376,805,337,818,306,830,274,841,239,850,200,870,182,891,169,910,144,928,115,946,84,962,50,982,27,1000,0,875,0,750,0,625,0,500,0,375,0,250,0,125,0]],
    [[-65,0,-32,76,4,138,44,189,82,246,119,244,156,225,192,240,229,257,258,318,284,389,301,474,319,558,350,569,381,590,412,583,444,581,454,685,464,789,481,887,500,983,523,983,545,992,568,996,590,1005,611,900,640,809,647,694,658,581,693,548,731,533,767,552,805,547,825,461,851,386,873,305,896,223,934,150,975,86,1020,40,1065,0,782,0,500,0,218,0]],
    [[-30,0,7,48,43,102,76,163,108,232,142,251,176,266,211,259,246,242,268,313,294,372,316,445,330,527,360,532,389,527,418,542,447,548,455,647,467,744,484,835,500,928,521,943,542,945,563,948,585,949,604,851,614,745,629,644,648,548,683,533,716,501,751,516,786,516,810,444,827,361,852,292,871,211,913,167,950,104,990,53,1030,0,765,0,500,0,235,0]],
  ],
  crag: [
    [[0,0,21,35,41,72,60,110,79,149,89,197,97,246,108,294,120,340,130,330,140,322,150,312,158,299,169,291,179,285,190,278,200,270,207,355,209,440,226,520,237,604,257,681,280,755,307,825,330,900,336,869,340,838,347,808,356,781,367,756,376,728,389,705,400,680,414,719,427,758,439,799,452,838,463,880,475,920,486,961,500,1000,508,942,515,883,523,825,535,769,556,722,575,672,589,617,600,560,612,569,622,581,633,593,644,603,656,611,668,618,679,628,690,640,716,591,741,541,764,488,786,433,803,374,819,312,839,256,860,200,874,168,888,136,905,110,923,84,943,66,964,49,982,24,1000,0,875,0,750,0,625,0,500,0,375,0,250,0,125,0]],
    [[-65,0,-48,111,-18,213,27,296,71,380,91,354,114,336,138,319,161,302,189,486,204,674,246,850,308,1005,333,949,360,895,377,830,387,760,419,845,442,940,471,1029,500,1117,532,997,567,879,586,750,613,626,637,655,660,685,687,701,715,715,759,587,798,454,857,345,907,223,944,163,983,106,1026,58,1065,0,782,0,500,0,218,0]],
    [[-30,0,-7,99,21,193,60,275,97,358,116,331,136,307,158,292,182,285,230,443,283,595,298,773,320,949,329,883,346,821,368,766,394,717,424,797,449,884,477,966,500,1054,520,932,529,805,561,690,606,590,631,608,658,617,680,645,701,675,731,541,773,419,827,314,882,211,920,160,954,102,991,47,1030,0,765,0,500,0,235,0]],
  ],
  arch: [
    [[0,0,7,49,16,96,24,143,30,193,32,244,32,296,31,348,30,400,46,427,60,460,73,493,86,530,93,574,100,618,109,661,120,700,133,712,146,727,159,738,173,744,184,765,197,782,208,803,220,820,235,824,250,825,265,837,280,848,295,847,310,849,325,852,340,860,360,855,381,851,400,835,419,820,440,826,460,825,480,829,500,840,520,819,538,794,559,782,579,765,600,751,621,740,640,721,660,700,674,672,689,650,703,622,715,590,732,576,748,559,765,542,780,520,787,506,795,493,803,483,811,472,818,461,826,450,833,435,840,420,855,356,868,289,886,231,906,176,929,131,952,84,976,41,1000,0,968,0,935,0,903,0,870,0,838,0,805,0,773,0,740,0,740,32,741,64,742,96,744,127,741,158,735,187,732,218,730,250,719,264,708,280,700,302,690,321,683,347,675,372,668,396,660,420,648,431,636,446,624,454,611,461,598,464,586,469,573,471,560,470,547,473,535,480,522,480,510,482,497,474,485,464,473,464,460,460,451,443,442,427,435,407,427,387,422,362,415,340,408,320,400,300,400,262,399,223,399,185,398,147,396,108,392,71,386,35,380,0,332,0,285,0,238,0,190,0,142,0,95,0,48,0]],
    [[-65,0,-59,113,-50,224,-44,338,-31,447,-1,521,31,592,49,689,71,782,100,807,127,847,155,882,184,916,218,922,253,913,286,936,319,961,365,954,409,921,455,919,500,938,545,896,593,878,637,832,681,782,714,730,748,679,782,630,816,581,832,549,847,514,867,497,884,469,932,359,976,238,1017,109,1065,0,992,0,918,0,845,0,771,0,776,71,775,142,767,210,760,279,740,328,722,378,700,420,681,469,652,484,623,482,595,497,568,525,540,544,511,547,482,538,455,514,436,473,419,429,403,382,387,335,381,251,382,165,371,84,364,0,257,0,150,0,42,0]],
    [[-30,0,-16,103,1,204,4,313,2,422,24,503,48,582,74,657,97,738,123,776,150,800,176,834,203,864,235,874,267,886,299,887,330,906,373,892,415,869,457,886,500,885,540,834,583,798,625,759,670,738,699,680,730,630,762,580,797,548,813,525,829,499,844,469,860,443,893,310,936,198,987,110,1030,0,961,0,892,0,823,0,754,0,748,65,741,130,745,196,744,264,724,307,701,337,686,391,670,443,642,450,615,450,589,470,564,495,538,478,511,472,484,475,458,485,441,443,428,395,413,351,394,316,391,235,393,154,383,77,373,0,272,0,171,0,71,0]],
  ],
  stacks: [
    [[20,0,31,78,46,154,65,228,86,300,86,380,79,460,77,540,80,620,90,636,100,652,110,667,121,680,133,691,146,699,158,709,170,720,181,705,190,688,198,669,205,650,214,633,223,616,231,597,240,580,233,507,228,433,229,359,234,285,247,215,258,143,267,71,280,0,248,0,215,0,183,0,150,0,118,0,85,0,52,0], [420,0,426,122,441,242,464,359,485,475,476,597,476,719,462,839,450,960,457,963,463,967,470,972,476,976,482,982,488,989,494,994,500,1000,505,986,512,974,517,959,522,945,529,934,536,923,543,912,550,900,573,791,587,678,611,570,628,458,627,343,619,228,614,113,600,0,577,0,555,0,532,0,510,0,488,0,465,0,442,0], [720,0,728,49,739,97,746,147,754,196,752,247,752,298,749,349,750,400,759,399,769,397,778,394,787,389,795,383,804,376,812,367,820,360,821,376,822,391,824,407,826,422,829,437,833,451,836,466,840,480,849,470,858,458,868,451,878,442,889,437,899,431,909,426,920,420,929,368,938,316,951,266,965,217,964,163,966,108,966,54,970,0,939,0,908,0,876,0,845,0,814,0,782,0,751,0]],
    [[-42,0,-15,170,-5,345,-3,522,25,693,53,713,81,737,103,772,127,804,147,765,169,730,189,690,206,648,193,484,200,318,233,162,251,0,178,0,105,0,31,0], [410,0,429,268,462,533,434,801,444,1072,458,1083,472,1094,486,1105,500,1117,509,1082,522,1052,541,1032,556,1005,611,765,633,510,630,254,613,0,562,0,511,0,460,0], [749,0,769,109,788,219,785,333,782,447,802,435,821,418,842,413,862,402,865,437,870,470,878,503,884,536,908,526,931,508,953,491,975,469,986,351,996,232,1021,119,1031,0,960,0,890,0,819,0]],
    [[-9,0,32,154,54,318,53,486,55,653,78,682,99,716,125,737,150,759,162,714,180,675,203,644,224,611,247,461,254,307,259,153,267,0,198,0,129,0,60,0], [415,0,410,259,373,511,418,758,447,1012,461,1020,475,1029,487,1042,500,1054,511,1025,526,1000,540,976,553,949,586,716,604,478,619,239,606,0,558,0,511,0,463,0], [733,0,746,105,766,207,758,314,765,422,783,406,802,398,821,389,839,379,844,411,849,443,854,475,860,506,882,490,905,482,925,463,945,443,957,331,973,222,981,109,998,0,932,0,866,0,799,0]],
  ],
  mesa: [
    [[0,0,11,56,22,111,36,159,49,209,55,271,61,333,65,397,70,460,80,466,90,474,100,483,110,494,120,504,129,514,140,519,150,520,154,556,158,593,161,631,165,667,170,703,175,738,182,769,190,800,241,788,293,795,343,826,395,837,446,823,497,807,549,803,600,820,606,794,610,765,615,738,620,710,625,682,631,656,636,628,640,600,660,600,681,603,701,619,721,626,741,619,761,607,781,593,800,570,811,520,822,471,834,423,845,372,859,329,871,281,885,238,900,200,911,169,923,143,935,114,947,85,960,64,973,42,986,18,1000,0,875,0,750,0,625,0,500,0,375,0,250,0,125,0]],
    [[-65,0,-41,122,-18,246,-4,382,14,514,36,542,57,572,81,585,105,581,111,666,117,751,134,820,150,894,268,879,382,779,499,820,613,916,626,858,638,798,648,733,658,670,703,642,748,628,794,638,839,637,865,528,899,438,925,331,952,223,984,190,1013,134,1037,58,1065,0,782,0,500,0,218,0]],
    [[-30,0,-2,105,22,220,35,351,44,485,66,491,89,490,110,514,129,548,146,612,159,683,166,763,171,843,280,856,389,874,497,846,606,864,616,804,622,738,633,680,648,632,691,651,734,649,776,627,818,601,851,523,881,431,902,320,924,211,954,174,982,130,1006,65,1030,0,765,0,500,0,235,0]],
  ],
};
// Where along each island its light stands, and how high the island is there.
const ISLE_MASTS = { steps: [540, 909], crag: [500, 1000], stacks: [500, 1000], mesa: [400, 836] };
// END isle shapes
// The path of one layer of an island (0 the island, 1 and 2 the ridges behind it), upright in its box.
const isleLayer = (kind, layer) => ISLE_SHAPES[kind][layer].map(p => { let d = ""; for (let k = 0; k < p.length; k += 2) d += (k ? "L" : "M") + p[k] / 1000 + "," + -p[k + 1] / 1000; return d + "Z"; }).join("");
// How far the mast of a light leans, as in the game (SkyNode.lean).
const lean = at => ((at * 7.3) % 1 - .5) * 3.2;
function islands() {
  const wide = [["steps", .17, .12, .75, 0], ["crag", .33, .11, 1, 1], ["arch", .47, .10, .5, 0], ["stacks", .61, .08, .85, 1], ["mesa", .72, .13, .62, 0], ["crag", .9, .08, .55, 1]];
  const narrow = [["steps", -.04, .30, .72, 1], ["arch", .30, .20, .46, 0], ["stacks", .53, .18, .9, 0], ["mesa", .73, .30, .6, 1]];
  const tall = Math.min(70 * S, horizon * .17), m = 1.8 * S / Math.max(S, 1);
  return (W < 760 ? narrow : wide).map(([kind, fx, fw, fh, near]) => {
    const x = W * fx, w = W * fw, h = tall * fh, ink = `var(--${near ? "isle" : "isleFar"})`;
    const at = `transform="translate(${x},${horizon + 1}) scale(${w},${h})"`;
    // the ridges behind, fainter, then the island, thinning toward its foot as in mist
    let o = `<path ${at} d="${isleLayer(kind, 1)}" style="fill:${ink}" opacity=".1"/><path ${at} d="${isleLayer(kind, 2)}" style="fill:${ink}" opacity=".14"/><path ${at} d="${isleLayer(kind, 0)}" fill="url(#${near ? "foot" : "footFar"})"/>`;
    if (ISLE_MASTS[kind]) {
      const [tx, ty] = ISLE_MASTS[kind].map(n => n / 1000), px = x + tx * w, py = horizon + 1 - ty * h, l = lean(tx) * m, a = m;
      o += `<path d="M${px - 1.7 * a},${py + a} L${px - .9 * a + l * .3},${py - 3 * a} L${px - .5 * a + l},${py - 6.5 * a} L${px + .6 * a + l},${py - 6.2 * a} L${px + .9 * a + l * .3},${py - 3 * a} L${px + 1.7 * a},${py + a} Z" style="fill:${ink}"/><circle cx="${px + l}" cy="${py - 7 * a}" r="${1.3 * a}" fill="#ffd98a" class="dim"/>`;
    }
    return o;
  }).join("");
}

// Two faint curtains of light standing on the horizon by night, as in the game (SkyNode.curtain): where each reaches
// across the sky, as a share of its height, and how bright its ray is there.
function curtain(u, layer) {
  const p = layer ? .37 : 0, w = (k, a) => Math.sin(2 * Math.PI * (k * u + a + p));
  const slow = .5 + .5 * (.5 * w(3, .1) + .3 * w(7, .55) + .2 * w(13, .8));
  return [.25 + .5 * slow, Math.pow(.5 + .5 * Math.sin(2 * Math.PI * (13 * u + .3 + p + .6 * Math.sin(4 * Math.PI * u))), 1.5)];
}
function curtains() {
  const step = 4;
  let o = '<g id="curtains" class="night" opacity="0">';
  [[0, "curtainA", .2], [1, "curtainB", .14]].forEach(([layer, id, strength]) => {
    for (let x = 0; x < W; x += step) {
      const [reach, ray] = curtain((x + step / 2) / W, layer), tall = horizon * .85 * reach;
      o += `<rect x="${x}" y="${(horizon - tall).toFixed(1)}" width="${step + .5}" height="${tall.toFixed(1)}" fill="url(#${id})" opacity="${(strength * (.45 + .55 * ray)).toFixed(3)}"/>`;
    }
  });
  return o + "</g>";
}

// What the sea is made of, a cold plasma (docs/storyline.md, section 1): a faint veil drifting over it, motes of light
// carried in it, and a haze that gathers toward the horizon. It is seen only by its colour, and drifts by CSS, so it costs
// the page nothing. As in the game (App/Game/PlasmaNode.swift).
function plasma(top, bottom) {
  let r = 31; const next = (a, b) => { r = (r * 16807) % 2147483647; return a + (b - a) * r / 2147483647; };
  const deep = bottom - top;
  let o = `<defs>${[0, 1, 2].map(k => `<radialGradient id="haze${k}"><stop offset="0" style="stop-color:var(--haze${k})" stop-opacity=".5"/><stop offset="1" style="stop-color:var(--haze${k})" stop-opacity="0"/></radialGradient>`).join("")}<linearGradient id="horizonHaze" x1="0" y1="0" x2="0" y2="1"><stop offset="0" style="stop-color:var(--haze1)" stop-opacity=".5"/><stop offset="1" style="stop-color:var(--haze1)" stop-opacity="0"/></linearGradient></defs><g id="plasma" clip-path="url(#offing)">`;
  for (let i = 0; i < 11; i++) {
    const x = next(-.1, 1.1) * W, y = top + next(.05, 1) * deep, rad = next(120, 230) * S * (.55 + .45 * (y - top) / deep);
    o += `<ellipse class="haze" cx="${x.toFixed(0)}" cy="${y.toFixed(0)}" rx="${rad.toFixed(0)}" ry="${(rad * .42).toFixed(0)}" fill="url(#haze${i % 3})" opacity=".34" style="animation-delay:${(-next(0, 60)).toFixed(1)}s;animation-duration:${next(50, 90).toFixed(0)}s"/>`;
  }
  o += `<rect y="${top}" width="${W}" height="${90 * S}" fill="url(#horizonHaze)" opacity=".28"/>`;
  for (let i = 0, n = Math.min(170, Math.round(W * deep / 3200)); i < n; i++) {
    const down = next(0, 1), x = next(0, W), y = top + 4 + down * (deep - 4);
    o += `<circle class="mote" cx="${x.toFixed(0)}" cy="${y.toFixed(0)}" r="${((.9 + next(0, .9)) * S * (.5 + .5 * down) * .8).toFixed(2)}" style="fill:var(--mote${i % 3});animation-delay:${(-next(0, 8)).toFixed(1)}s;animation-duration:${next(4, 9).toFixed(1)}s;--peak:${(.25 + .45 * down).toFixed(2)}"/>`;
  }
  return o + "</g>";
}

function draw(width, height) {
  if (drawn && width !== W) moor(); // a new width lays the shore out afresh, so the tender starts again from home
  W = width; H = height;
  S = clamp(Math.min(W / 300, H / 540), 1.1, 2.1);
  base = H * (W < 760 ? 0.76 : 0.81); horizon = H * (W < 760 ? 0.465 : 0.47); seed = 7;
  // The game's layout: the lighthouse by the shore on the left, the cottage beside it and a little inland,
  // the collectors on the land below the cottage, and the harbour mouth in the shore to the right.
  const lx = 46 * S; lamp = { x: lx, y: shoreY(lx) + 19 * S };
  const hx = lx + 40 * S, house = { x: hx, y: shoreY(hx) + 32 * S };
  mouth = { x: W * (W < 700 ? 0.68 : 0.62), half: 28.3 * S }; mouth.y = shoreY(mouth.x); // as wide as the game's, 0.3 m
  const top = { x: lamp.x, y: lamp.y - 108 * S }; lamp.top = top;
  const sea = mouth.y - horizon;
  pictured = false; // a picture is taken afresh for the new size
  // The unseen charges that bend the field.
  const afloat = []; // the water's edge across the page, and over the harbour the seaward side of its footing
  for (let x = -12; x <= W + 12; x += 3) { const edge = shoreY(x) - water((x - W / 2) / S) * S; afloat.push(`${x},${(Math.abs(x - mouth.x) < mouth.half + 17 * S ? Math.min(edge, mouth.y - 19 * S) : edge).toFixed(1)}`); }
  charges = [[W * .22, horizon + sea * .30, 1, 1], [W * .50, horizon + sea * .55, -1, 1.3], [W * .79, horizon + sea * .22, 1, .9], [W * .94, horizon + sea * .72, -1, .8], [W * .06, horizon + sea * .08, -1, .7]];
  let o = `<defs>
    <linearGradient id="sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="var(--skyTop)" style="stop-color:var(--skyTop)"/><stop offset="1" style="stop-color:var(--skyLow)"/></linearGradient>
    <linearGradient id="field" gradientUnits="userSpaceOnUse" x1="0" y1="${horizon}" x2="0" y2="${base}"><stop offset="0" style="stop-color:var(--seaFar)"/><stop offset=".45" style="stop-color:var(--seaMid)"/><stop offset="1" style="stop-color:var(--sea)"/></linearGradient>
    <linearGradient id="flux" gradientUnits="userSpaceOnUse" x1="0" y1="0" x2="${W}" y2="0"><stop offset="0" style="stop-color:var(--fluxA)"/><stop offset=".3" style="stop-color:var(--fluxB)"/><stop offset=".6" style="stop-color:var(--fluxA)"/><stop offset="1" style="stop-color:var(--fluxB)"/></linearGradient>
    <radialGradient id="glow"><stop offset="0" stop-color="#ffd98a" stop-opacity=".8"/><stop offset=".45" stop-color="#ffd98a" stop-opacity=".22"/><stop offset="1" stop-color="#ffd98a" stop-opacity="0"/></radialGradient>
    <linearGradient id="ray" gradientUnits="userSpaceOnUse" x1="${top.x}" y1="0" x2="${top.x + W * 1.1}" y2="0"><stop offset="0" stop-color="#fff1c2" stop-opacity=".75"/><stop offset=".35" stop-color="#ffd98a" stop-opacity=".32"/><stop offset="1" stop-color="#ffd98a" stop-opacity="0"/></linearGradient>
    <linearGradient id="foot" x1="0" y1="0" x2="0" y2="1"><stop offset="0" style="stop-color:var(--isle)"/><stop offset=".5" style="stop-color:var(--isle)"/><stop offset="1" style="stop-color:var(--isle)" stop-opacity=".35"/></linearGradient><linearGradient id="footFar" x1="0" y1="0" x2="0" y2="1"><stop offset="0" style="stop-color:var(--isleFar)"/><stop offset=".5" style="stop-color:var(--isleFar)"/><stop offset="1" style="stop-color:var(--isleFar)" stop-opacity=".35"/></linearGradient>
    <linearGradient id="curtainA" x1="0" y1="1" x2="0" y2="0"><stop offset="0" stop-color="#7fe8c8"/><stop offset=".5" stop-color="#7fe8c8" stop-opacity=".35"/><stop offset="1" stop-color="#7fe8c8" stop-opacity="0"/></linearGradient>
    <linearGradient id="curtainB" x1="0" y1="1" x2="0" y2="0"><stop offset="0" stop-color="#8fa6ff"/><stop offset=".5" stop-color="#8fa6ff" stop-opacity=".35"/><stop offset="1" stop-color="#8fa6ff" stop-opacity="0"/></linearGradient>
    <linearGradient id="curtainSea" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#7fe8c8" stop-opacity=".17"/><stop offset=".4" stop-color="#7fe8c8" stop-opacity=".06"/><stop offset="1" stop-color="#7fe8c8" stop-opacity="0"/></linearGradient>
    <clipPath id="offing"><rect y="${horizon}" width="${W}" height="${H}"/></clipPath>
    <clipPath id="afloat"><path d="M-12,0 L${afloat.join(" L")} L${W + 12},0 Z"/></clipPath>
    <clipPath id="inlet"><rect width="${W}" height="${mouth.y + 26 * S}"/></clipPath>
  </defs>
  <rect width="${W}" height="${horizon + 2}" fill="url(#sky)"/><g id="stars"></g>${curtains()}
  <g id="sun"><circle r="${70 * S}" fill="url(#glow)"/><circle r="${22 * S}" fill="#ffe29a"/></g>
  <g id="moon"><mask id="bite"><circle r="${17 * S}" fill="#fff"/><circle cx="${-8 * S}" cy="${-5 * S}" r="${15 * S}" fill="#000"/></mask><circle r="${16 * S}" style="fill:var(--moonlight)" mask="url(#bite)"/></g>`;
  o += islands();
  o += `<rect y="${horizon}" width="${W}" height="${H - horizon}" fill="url(#field)"/>${plasma(horizon, base)}<rect class="night" y="${horizon}" width="${W}" height="${70 * S}" fill="url(#curtainSea)" opacity="0"/><g id="field-lines" clip-path="url(#offing)"></g>`;
  // The shore, the game's own: the turf, the rolls of the ground, the beach, and all that lies and grows on the land,
  // clear of the buildings.
  const flat = (x, y) => [(x - W / 2) / S, 100 + (base - y) / S];
  const box = (x0, y0, x1, y1) => [...flat(x0, y1), ...flat(x1, y0)];
  const land = landArt(
    [box(lamp.x - 26 * S, lamp.y - 24 * S, lamp.x + 26 * S, lamp.y + 16 * S), box(house.x - 30 * S, house.y - 30 * S, house.x + 30 * S, house.y + 10 * S),
      box(24 * S, house.y + 8 * S, 110 * S, house.y + 60 * S)],
    box(mouth.x - mouth.half - 26 * S, mouth.y - 30 * S, mouth.x + mouth.half + 26 * S, mouth.y + 44 * S),
    [...[-1, 1].map(side => [...flat(mouth.x + side * (mouth.half + 3 * S), mouth.y - 15 * S), .2]), [...flat(house.x - 8 * S, house.y - 5 * S), .18]]);
  const shore = shoreArt();
  o += shore.ground + land.rolls + shore.beach + land.grown;
  // The harbour mouth: a stone footing round three sides of its water, which is shaded under the back wall where there
  // is a way on, a quay arm on either side and a lamp on each tip.
  o += `<rect x="${mouth.x - mouth.half - 17 * S}" y="${mouth.y - 19 * S}" width="${(mouth.half + 17 * S) * 2}" height="${54 * S}" rx="${11 * S}" style="fill:var(--footing);stroke:var(--rimEdge);stroke-width:${S * .8}"/>`;
  o += `<rect x="${mouth.x - mouth.half}" y="${mouth.y - 19.4 * S}" width="${mouth.half * 2}" height="${45.4 * S}" ${fill("sea")}/>`;
  for (const deep of [7, 5.5, 4, 2.8, 1.6]) o += `<rect x="${mouth.x - mouth.half}" y="${mouth.y + (26 - deep) * S}" width="${mouth.half * 2}" height="${deep * S}" ${fill("shade")} opacity=".13"/>`;
  o += `<ellipse class="night" cx="${mouth.x}" cy="${mouth.y - 4 * S}" rx="${53 * S}" ry="${29 * S}" fill="url(#glow)" opacity=".7"/>`;
  for (const side of [-1, 1]) { const x = mouth.x + side * (mouth.half + 3 * S); o += `<rect x="${x - 4 * S}" y="${mouth.y - 18 * S}" width="${8 * S}" height="${42 * S}" rx="${4 * S}" style="fill:var(--rim);stroke:var(--rimEdge);stroke-width:${S * .8}"/><circle class="night" cx="${x}" cy="${mouth.y - 15 * S}" r="${15 * S}" fill="url(#glow)"/><circle cx="${x}" cy="${mouth.y - 15 * S}" r="${3 * S}" style="fill:var(--lampGlass)"/>`; }
  // The tender and the carriers, over the shore so that they can come into the harbour.
  o += `<g id="traffic"></g>`;
  // Fifteen collectors in three rows of five, on the land below the cottage.
  let panels = `<rect width="77" height="44" rx="8" style="fill:var(--rim);stroke:var(--rimEdge);stroke-width:.8"/>`;
  for (let n = 0; n < 15; n++) { const x = 7 + (n % 5) * 12.5, y = 5 + Math.floor(n / 5) * 12; panels += `<path d="M${x + 2.5},${y} h9.5 l-2.5,8 h-9.5 Z" style="fill:var(--panel);stroke:var(--panelLine);stroke-width:.5"/>`; }
  o += at(28 * S, house.y + 12 * S, S, panels);
  // The cottage, two storeys as in the game's house window (the bed upstairs by a window on the sea, the kitchen
  // below), with the sign of a mealtime: steam and a slow ring.
  const pane = (x, y, w, h) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="1" ${fill("window")}/><path d="M${x + w / 2},${y} v${h} M${x},${y + h / 2} h${w}" stroke="#6b5a45" stroke-width=".8" fill="none"/><rect x="${x}" y="${y}" width="${w}" height="${h}" rx="1" fill="none" stroke="#6b5a45" stroke-width=".9"/>`;
  o += at(house.x, house.y, S, `<g id="cue"><circle r="34" cy="-20" fill="none" stroke="#ffb35c" stroke-width="1.4" stroke-dasharray="3 4"><animate attributeName="r" values="32;37;32" dur="2.8s" repeatCount="indefinite"/></circle><path d="M12,-49 q-6,-7 0,-13 q6,-7 0,-14" fill="none" stroke="#ffffff" stroke-width="2.6" stroke-linecap="round" opacity=".65"/></g>
    <rect x="9" y="-47" width="6" height="12" ${fill("roofShade")}/>
    <rect x="-18" y="-32" width="36" height="36" ${fill("wall")}/><rect x="-18" y="-15" width="36" height="2" fill="#8a6a4a"/>
    <path d="M-23,-31 L0,-45 L23,-31 Z" ${fill("roofLit")}/><rect x="-23" y="-32" width="46" height="2.6" ${fill("roofShade")}/>
    <circle class="night" cx="3" cy="-23" r="13" fill="url(#glow)"/><circle class="night" cx="-8" cy="-5" r="13" fill="url(#glow)"/>
    ${pane(-2, -27, 10, 9)}${pane(-13, -9, 8, 7)}<rect x="4" y="-9" width="8" height="13" rx="1.5" ${fill("roofShade")}/>`);
  // The beam leaves the lamp room at the top of the tower and lights whatever it falls on, sea or shore: it is
  // drawn over all but the tower.
  o += `<g id="beam" class="night" style="mix-blend-mode:screen"><path d="M${top.x},${top.y} L${top.x + W * 1.15},${top.y - W * .12} L${top.x + W * 1.15},${top.y + W * .12} Z" fill="url(#ray)" style="filter:blur(${3 * S}px)"/></g>`;
  // The lighthouse; its lamp room is where the beam begins.
  o += `<circle class="night" cx="${top.x}" cy="${top.y}" r="${44 * S}" fill="url(#glow)"/>` + at(lamp.x, lamp.y, S,
    `<ellipse rx="19" ry="5" style="fill:var(--rock)"/><path d="M-13,0 L-8,-96 H8 L13,0 Z" ${fill("tower")}/><path d="M2,0 L1,-96 H8 L13,0 Z" ${fill("towerShade")}/><path d="M-11,-34 L-10,-54 H10 L11,-34 Z" ${fill("band")}/>
     <rect x="-12" y="-100" width="24" height="4" rx="1" fill="#26333f"/><rect x="-7" y="-116" width="14" height="16" ${fill("lampGlass")}/><path d="M0,-116 v16" stroke="#26333f" stroke-width="1"/><path d="M-10,-116 Q0,-132 10,-116 Z" ${fill("band")}/><rect x="-3.5" y="-13" width="7" height="13" rx="3.5" fill="#26333f"/>`);
  $("#scene").setAttribute("viewBox", `0 0 ${W} ${H}`); $("#scene").innerHTML = o;
  let stars = ""; for (let i = 0; i < 150; i++) stars += `<circle cx="${rnd(0, W)}" cy="${rnd(0, horizon - 14)}" r="${rnd(.5, 1.6)}" fill="#fff1c2" opacity="${rnd(.25, .85)}"/>`;
  $("#stars").innerHTML = stars;
}

// The sea is a field, not water: its lines pinch and swell round unseen charges, light runs along them, and
// closed loops stand round some of them.
function fieldLines(now) {
  const t = now / 1000, depth = base - horizon;
  const bend = (x, y) => charges.reduce((sum, [cx, cy, sign, size], k) => {
    const dx = (x - cx) / (70 * S * size), dy = (y - cy) / (depth * .22 * size);
    return sum + sign * 17 * S * size * (1 + .3 * Math.sin(t * .7 + k * 1.9)) * Math.exp(-dx * dx - dy * dy) * Math.sign(y - cy || 1);
  }, 0);
  const path = (i, n) => {
    const y = horizon + 3 + Math.pow(i / n, 1.5) * depth * 1.05; let p = [];
    for (let x = -10; x <= W + 20; x += 16) p.push(`${x},${(y + bend(x, y) + 1.6 * Math.sin(x / (90 + i * 7) - t * .5 + i)).toFixed(1)}`);
    return "M" + p.join(" L");
  };
  let o = "";
  for (const [i, wide] of [[4, 1], [9, .8], [14, 1.2]]) { const d = path(i, 18), a = (.06 + .03 * night) * (1 + .4 * Math.sin(t + i)); for (const w of [34, 18, 7]) o += `<path d="${d}" fill="none" stroke="url(#flux)" stroke-width="${w * S * wide * .6}" opacity="${a.toFixed(3)}"/>`; }
  for (let i = 1; i <= 18; i++) {
    const d = path(i, 18), a = .34 + .12 * night;
    o += `<path d="${d}" fill="none" stroke="url(#flux)" stroke-width="1" opacity="${a}"/>`;
    if (i % 2) o += `<path d="${d}" fill="none" stroke="url(#flux)" stroke-width="${2.4}" stroke-linecap="round" stroke-dasharray="1 ${26 + i * 3}" stroke-dashoffset="${(i % 4 === 1 ? -1 : 1) * t * (14 + i)}" opacity="${.55 + .45 * night}"/>`;
  }
  charges.slice(0, 3).forEach(([cx, cy, sign, size], k) => {
    for (const r of [.5, .8, 1.15]) for (const side of [-1, 1]) {
      let p = []; for (let j = 0; j <= 36; j++) { const a = Math.PI * j / 36, q = 74 * S * size * r * Math.sin(a) ** 2; p.push(`${(cx + side * q * Math.sin(a)).toFixed(1)},${(cy - q * Math.cos(a) * .3).toFixed(1)}`); }
      o += `<path d="M${p.join(" L")}" fill="none" stroke="url(#flux)" stroke-width="1" stroke-dasharray="3 7" stroke-dashoffset="${-sign * side * t * 9}" opacity="${(.2 + .3 * night) * (1.3 - r * .6)}"/>`;
    }
  });
  $("#field-lines").innerHTML = o;
}

// A carrier and the tender as the game draws them by night (App/Game/GameScene.swift: spawnVessel, makeGlimNode,
// styleHull and makeLantern; change them there and here together). Lengths are the game's points about the middle of
// each, and the shapes are written as there, y up.
const METRE = 377 / 2;
// Where the glims of a crew ride: the Lead first.
const CREWS = [[[0, 0]], [[0, 0], [.065, .02]], [[0, 0], [-.05, .03], [.05, .03]], [[0, 0], [-.05, .03], [.05, .03], [0, .06]]]
  .map(crew => {
    const at = crew.map(([x, y]) => [x * METRE, y * METRE]), mean = [0, 1].map(i => at.reduce((sum, p) => sum + p[i], 0) / at.length);
    const spread = [0, 1].map(i => Math.max(...at.map(p => p[i])) - Math.min(...at.map(p => p[i])));
    return { glims: at.map(p => [p[0] - mean[0], p[1] - mean[1]]), w: spread[0] / 2 + 14, h: spread[1] / 2 + 11, radius: .07 * METRE + spread[0] / 2 };
  });
const KINDS = { runner: 4, twin: 2, elder: 1, fleeting: 2, changeling: 1 }; // the other glims of a crew, and how common each is
const n1 = v => +v.toFixed(2);
const gemPath = (points, colour) => `<path d="M${points.map(([x, y]) => `${n1(x)},${n1(-y)}`).join(" L")} Z" fill="${colour}"/>`;
const around = (n, r, turn = 0) => Array.from({ length: n }, (_, i) => [r * Math.cos(turn + 2 * Math.PI * i / n), r * Math.sin(turn + 2 * Math.PI * i / n)]);
function gem(kind) {
  const k = .38, of = points => points.map(([x, y]) => [x * k, y * k]);
  if (kind === "runner") { // a dart pointing along +x, with short speed lines behind it
    const trails = [-1.6, 0, 1.6].map((y, i) => `<path d="M${n1((-14 - i * 5) * k)},${-y} H${n1((-24 - i * 3) * k)}" stroke="#ff6a2b" stroke-opacity="${n1(.7 - .2 * i)}" stroke-width=".9" stroke-linecap="round"/>`).join("");
    return trails + gemPath(of([[-12, 9], [14, 0], [-12, -9], [-6, 0]]), "#ff6a2b") + gemPath(of([[-6, 0], [14, 0], [-12, -9]]), "#d94a10");
  }
  if (kind === "twin") return [-9, 9].map(x => gemPath(of([[x, 9], [x + 7, 0], [x, -9], [x - 7, 0]]), "#2fa8ff") + gemPath(of([[x, 0], [x + 7, 0], [x, -9]]), "#1b78c4")).join("");
  if (kind === "elder") return gemPath(around(6, 14 * k), "#b57a05") + gemPath(around(6, 10 * k), "#eaa317") + gemPath(around(6, 5 * k), "#b57a05");
  if (kind === "fleeting") { const r = 15 * k, q = 3.5 * k; return gemPath([[0, r], [q, q], [r, 0], [q, -q], [0, -r], [-q, -q], [-r, 0], [-q, q]], "#c6f432"); }
  const corners = around(3, 15 * k, Math.PI / 2); // the changeling, a triangle in three colours
  return ["#b24bff", "#ff5fb0", "#3fd0ff"].map((colour, i) => gemPath([[0, 0], corners[i], corners[(i + 1) % 3]], colour)).join("");
}
const GEMS = Object.fromEntries(Object.keys(KINDS).map(kind => [kind, gem(kind)]));
const GEM_GLOW = { runner: "#ff6a2b", twin: "#2fa8ff", elder: "#eaa317", fleeting: "#c6f432", changeling: "#b24bff" };
// The Lead: a ringed ivory disc with a ^ ^ face.
const LEAD = `<circle r="12" fill="#fff1c2" opacity=".22"/><circle r="8.5" fill="none" stroke="#fff1c2" stroke-opacity=".9"/><circle r="6.2" fill="#fff1c2"/><path d="M-3.8,-.3 L-2.4,-1.9 L-1,-.3 M1,-.3 L2.4,-1.9 L3.8,-.3" fill="none" stroke="#3a3328" stroke-width=".9" stroke-linecap="round" stroke-linejoin="round"/>`;
const oval = (w, h) => `M${n1(-w)},0 A${n1(w)},${n1(h)} 0 1 0 ${n1(w)},0 A${n1(w)},${n1(h)} 0 1 0 ${n1(-w)},0 Z`;
// The paper-lantern cage round a crew. The cage never turns; only a runner's darts point the way it goes (`travel`).
// Going in (`inward`, how far out its middle still is, in points) each glim is lost from view at the back of the mouth.
function carrierArt(c, travel, inward = null) {
  const crew = CREWS[c.crew];
  const cage = `<path d="${oval(crew.w, crew.h)} ${oval(crew.w * .55, crew.h)}" fill="#3b4a5c" fill-opacity=".35" stroke="#8fa3b8" stroke-width="1.1"/><rect x="-3" y="${n1(-crew.h - 3)}" width="6" height="3" rx="1" fill="#3b4a5c" fill-opacity=".35" stroke="#8fa3b8" stroke-width="1.1"/>`;
  return cage + crew.glims.map(([x, y], i) => `<g transform="translate(${n1(x)},${n1(-y)})"${inward === null ? "" : ` opacity="${n1(clamp((inward + y + 21) / 8))}"`}>${i === 0 ? LEAD : `<circle r="9" fill="${GEM_GLOW[c.glim]}" opacity=".22"/><g${c.glim === "runner" ? ` transform="rotate(${n1(travel)})"` : ""}>${GEMS[c.glim]}</g>`}</g>`).join("");
}
// The tender, a leaf boat with its lantern lit and the ring about it.
const TENDER = `<circle r="21" fill="none" stroke="#ffd98a" stroke-opacity=".45"/><path d="M0,-14 Q22,1 0,16 Q-22,1 0,-14 Z" fill="#3b4a5c" stroke="#8fa3b8"/><path d="M0,-11 V13 M0,2 Q4,1 5,-3 M0,6 Q-4,4 -5,1" fill="none" stroke="#8fa3b8" stroke-width=".8"/><circle r="3.6" fill="#ffd98a"/>`;

// Carriers wait out at sea, somewhere new on every visit: one in each third of the water, each with a crew of its own.
const fleet = [];
const arrival = (third, born) => {
  const others = fleet.filter(c => c && c.third !== third);
  const crews = [0, 1, 2, 3].filter(i => !others.some(c => c.crew === i));
  const kinds = Object.keys(KINDS).filter(k => !others.some(c => c.glim === k));
  let pick = Math.random() * kinds.reduce((sum, k) => sum + KINDS[k], 0);
  return { third, born, u: Math.random(), v: Math.random(), crew: crews[Math.floor(Math.random() * crews.length)],
    glim: kinds.find(k => (pick -= KINDS[k]) < 0) || kinds[0], phase: Math.random() * 6, way: (Math.random() < .5 ? 180 : 0) + 40 * Math.random() - 20,
    state: "waiting", p: null, goingIn: false };
};
for (let third = 0; third < 3; third++) fleet[third] = arrival(third, -1e9);

// How many screen points one of the game's takes on a thing afloat: S in the harbour, less out toward the horizon.
const size = y => S * (.62 + .38 * clamp((y - horizon) / (mouth.y - horizon)));
const heading = (a, b) => Math.atan2(b.y - a.y, b.x - a.x) * 180 / Math.PI;
const turnBy = (a, b) => ((b - a) % 360 + 540) % 360 - 180; // the shorter way round from one angle to another
const spotOf = c => {
  const left = Math.max(W * .16, lamp.x + 56 * S), right = W > 1000 ? W - 260 : W * (W < 760 ? .92 : .88);
  return { x: lerp(left, right, (c.third + .25 + .5 * c.u) / 3), y: horizon + (mouth.y - horizon) * (.05 + .17 * c.v) };
};

// The tender and the carriers move as in the game (App/Game/GameScene.swift: updateTool, updateTow, haul, glideIn
// and the buoys' lines; change them there and here together). The tender's bow stays up. A finger that is not there
// sails it: out of the mouth, to each waiting carrier in turn, and home, where the carriers are cast off one by one
// to glide in under the stone while it goes back to its mooring. Places are in the game's metres, `u` along the
// shore from the middle of the mouth and `v` out to sea; speeds are the game's own.
const PT = 1 / METRE; // one of the game's points, in metres
const DOCK = { u: 0, v: -3 * PT }, GAP = .3, BACK = -26 * PT, TENDER_RADIUS = .07, BUOY_RADIUS = 11 * PT;
const REACH = .6 * METRE; // of the tender's lantern, in points; a buoy's is three quarters of it
const REST = 1500; // the pause in the harbour between two trips, in milliseconds
const screenOf = p => ({ x: mouth.x + p.u * METRE * S, y: mouth.y - p.v * METRE * S });
const seaOf = p => ({ u: (p.x - mouth.x) / (METRE * S), v: (mouth.y - p.y) / (METRE * S) });
const shoreAt = u => (mouth.y - shoreY(mouth.x + u * METRE * S)) / (METRE * S); // how high the shore stands
const apart = (a, b) => Math.hypot(a.u - b.u, a.v - b.v);
const radiusOf = c => CREWS[c.crew].radius * PT;
// Where a carrier is: where it has been moved to, or rocking on the field where it waits.
const where = (c, now) => {
  if (c.p) return screenOf(c.p);
  const p = spotOf(c);
  return { x: p.x + 5 * Math.sin(now / 1300 + c.phase), y: p.y + 3 * Math.sin(now / 900 + c.phase * 2) };
};
const loose = c => c.state === "waiting" || c.state === "drawn" || c.state === "held"; // there for the tender to catch

const frozen = still || new URLSearchParams(location.search).has("t"); // a picture: the sea stands at one moment
const ship = { u: DOCK.u, v: DOCK.v, du: 0, dv: 0, steered: false };
let tow = [], trip = null, buoy = null, trips = 0, ready = 0, last = null, pictured = false, watched = [];
function settle(c) { c.state = "waiting"; c.p = null; c.goingIn = false; }
function moor() {
  Object.assign(ship, { u: DOCK.u, v: DOCK.v, du: 0, dv: 0, steered: false });
  fleet.forEach(settle); tow = []; trip = buoy = null; trips = 0; ready = 0;
}

// Every other trip, the first among them, a single buoy is set out below one carrier while the tender fetches the
// other two. It draws that one in and holds it on its line, until on the next trip the tender takes it off the line
// and the buoy is lifted. Buoys are few and weaker than the tender, so one is used sparingly.
function setOut(now) {
  const order = [fleet[2], fleet[1], fleet[0]];
  trip = { since: now, phase: "out", order, over: false };
  if (trips++ % 2 === 0 && !buoy) {
    // An outer one, which the tender's way does not pass.
    const [c] = order.splice(Math.random() < .5 ? 0 : 2, 1), s = seaOf(spotOf(c)), u = s.u + (s.u > 0 ? -.12 : .12);
    buoy = { c, u, v: Math.max(.45 + shoreAt(u), s.v - .3), du: 0, dv: 0, shown: 0, since: now };
  }
}
// Where the finger is, or none when it has been lifted.
function finger() {
  if (!trip) return null;
  if (trip.phase === "out") { if (apart(ship, { u: 0, v: .35 }) > .04) return { u: 0, v: .35 }; trip.phase = "fetch"; }
  if (trip.phase === "fetch") {
    const next = tow.length < 3 && trip.order.find(c => fleet[c.third] === c && loose(c));
    if (next) return next.p || seaOf(spotOf(next));
    trip.phase = "home";
  }
  // Down the middle of the way in, until nothing is left in tow.
  if (tow.length) return { u: 0, v: ship.v > .55 || Math.abs(ship.u) > .15 ? .5 : -.06 };
  return Math.abs(ship.u) > .1 ? { u: 0, v: .5 } : null;
}
const calm = p => 1 - smooth(.35, 1, Math.hypot(p.u, p.v)); // how near the harbour a place is, as it matters to a tow
function sail(dt) {
  const goal = finger(), to = goal || DOCK, du = to.u - ship.u, dv = to.v - ship.v, far = Math.hypot(du, dv);
  let speed = (goal ? 170 : 90) * PT;
  if (tow.length) {
    speed = Math.min(speed, 170 * PT / (1 + .5 * tow.length));
    if (goal) speed = Math.min(speed, (20 + 4 * far * METRE) * PT);
    speed += (Math.min(speed, 28 * PT) - speed) * calm(ship);
  }
  const part = far > speed * dt ? speed * dt / far : 1;
  ship.du = du * part / dt; ship.dv = dv * part / dt; ship.u += du * part; ship.v += dv * part;
  ship.steered = !!goal;
}
function keepAfloat(p) { // off the shore, except at the harbour mouth
  const floor = .12 + shoreAt(p.u);
  if (Math.abs(p.u) > GAP / 2 && p.v < floor) { p.v = floor; p.dv = Math.max(0, p.dv); }
}
function haul(c, anchor, anchorRadius, home, dt) { // a carrier on a line to `anchor`, which is drawn in
  const p = c.p, near = home ? calm(p) : 0;
  c.line = Math.max(anchorRadius + radiusOf(c) + .06, c.line - lerp(.35, .15, near) * dt);
  p.du -= p.u * 1.2 * near * dt;
  const slow = Math.exp(-1.6 * (1 + 2 * near) * dt);
  p.du *= slow; p.dv *= slow; p.u += p.du * dt; p.v += p.dv * dt;
  const far = apart(p, anchor);
  if (far > c.line) {
    const u = (p.u - anchor.u) / far, v = (p.v - anchor.v) / far, parting = (p.du - anchor.du) * u + (p.dv - anchor.dv) * v;
    p.u = anchor.u + u * c.line; p.v = anchor.v + v * c.line;
    if (parting > 0) { p.du -= u * parting; p.dv -= v * parting; }
  }
  keepAfloat(p);
}
function glide(c, now, dt) { // cast off: to the middle of the way in, then straight through the mouth
  const p = c.p, u = -p.u, v = (!c.goingIn && p.v > .2 ? .05 : -.6) - p.v, far = Math.hypot(u, v), ease = Math.min(1, 2.5 * dt);
  p.du += (u / far * .16 - p.du) * ease; p.dv += (v / far * .16 - p.dv) * ease;
  p.u += p.du * dt; p.v += p.dv * dt;
  if (!c.goingIn) keepAfloat(p);
  c.goingIn ||= p.v <= 0 && Math.abs(p.u) <= GAP / 2;
  if (p.v + CREWS[c.crew].h * PT <= BACK) fleet[c.third] = arrival(c.third, now); // home; another comes in sight
}
// 0 outside the harbour's approach, up to 1 at the mouth.
const funnel = p => {
  const across = Math.abs(p.u) / (GAP / 2 + .5 * p.v);
  return p.v > 0 && p.v < 1 && across < 1 ? (1 - across * across) * (1 - p.v) ** 2 : 0;
};
const clearWay = () => !fleet.some(c => c.state === "landing" && c.p.v > .12);
function step(now, dt, active) {
  if (!trip && active > .99 && now >= ready && apart(ship, DOCK) < .001) setOut(now);
  if (trip && !trip.over && active === 0) { // day: the carriers are gone from view, and the tender goes home
    fleet.forEach(settle); tow = []; buoy = null; trip.over = true; trip.phase = "home";
  }
  sail(dt);
  // Near the mouth the first in tow is cast off, each after the one before has all but got in.
  const first = tow[0];
  if (first && clearWay() && first.p.v < .45 && funnel(first.p) > .02) {
    first.state = "landing"; tow.shift();
    if (tow[0]) tow[0].line = Math.max(tow[0].line, apart(tow[0].p, ship));
  }
  // A carrier near the tender, or near the last in tow, is caught on a line behind them.
  if (trip && !trip.over && tow.length < 3) {
    const tail = tow.length ? tow[tow.length - 1].p : ship;
    let caught = null, nearest = .11;
    for (const c of fleet.filter(loose)) {
      const p = c.p || seaOf(where(c, now)), far = Math.min(apart(p, ship), apart(p, tail)) - radiusOf(c);
      if (far < nearest) { caught = c; nearest = far; caught.at = p; }
    }
    if (caught) {
      caught.p ||= { ...caught.at, du: 0, dv: 0 };
      caught.line = apart(caught.p, tail); caught.state = "tow"; caught.since = now; tow.push(caught);
    }
  }
  tow.forEach((c, i) => haul(c, i ? tow[i - 1].p : ship, i ? radiusOf(tow[i - 1]) : TENDER_RADIUS, true, dt));
  // The buoy is set soon after the tender leaves, and lifted once the tender has taken what it held.
  if (buoy && now - buoy.since > 600) {
    const c = buoy.c, wanted = !buoy.lifted && loose(c);
    buoy.lifted ||= !wanted;
    buoy.shown = clamp(buoy.shown + (wanted ? 2.5 : -2.5) * dt);
    if (!wanted && buoy.shown === 0) buoy = null;
    else if (wanted && buoy.shown === 1) {
      if (c.state === "waiting") { c.p = { ...seaOf(where(c, now)), du: 0, dv: 0 }; c.state = "drawn"; }
      if (c.state === "drawn") {
        const far = apart(c.p, buoy), slow = Math.exp(-1.2 * dt);
        c.p.du = (c.p.du + (buoy.u - c.p.u) / far * .3 * dt) * slow; c.p.dv = (c.p.dv + (buoy.v - c.p.v) / far * .3 * dt) * slow;
        c.p.u += c.p.du * dt; c.p.v += c.p.dv * dt;
        if (far - radiusOf(c) < BUOY_RADIUS + .0675) { c.state = "held"; c.line = far; c.since = now; }
      }
      if (c.state === "held") haul(c, buoy, BUOY_RADIUS, false, dt);
    }
  }
  fleet.filter(c => c.state === "landing").forEach(c => glide(c, now, dt));
  // No carrier passes over another.
  const afloat = fleet.filter(c => (c.state === "tow" || c.state === "landing") && !c.goingIn);
  afloat.forEach((a, i) => afloat.slice(i + 1).forEach(b => {
    const far = apart(a.p, b.p), over = radiusOf(a) + radiusOf(b) - far;
    if (over <= 0 || far < 1e-6) return;
    const u = (b.p.u - a.p.u) / far * over / 2, v = (b.p.v - a.p.v) / far * over / 2;
    a.p.u -= u; a.p.v -= v; b.p.u += u; b.p.v += v;
  }));
  for (const c of fleet) if (c.p && Math.hypot(c.p.du, c.p.dv) > .02) c.way = Math.atan2(-c.p.dv, c.p.du) * 180 / Math.PI;
  if (trip && trip.phase === "home" && !tow.length && apart(ship, DOCK) < .001 && !fleet.some(c => c.state === "landing")) {
    trip = null; ready = now + REST;
  }
}

// A lantern's pull, as the game draws it: three rings running inward, lying on the sea.
function pull(now, p, reach, shown) {
  let o = "";
  for (let k = 0; k < 3; k++) {
    const f = (now / 1000 * .7 + k / 3) % 1, r = reach * (1 - f);
    o += `<ellipse cx="${p.x}" cy="${p.y}" rx="${r}" ry="${r * .55}" fill="none" stroke="#ffd98a" stroke-width="1.2" opacity="${(.45 * Math.sin(Math.PI * f) * shown).toFixed(3)}"/>`;
  }
  return o;
}
// The game's bell buoy, a round float with a cross frame and a small bell.
function bellBuoy(now, p, shown) {
  const k = size(p.y) * 1.1;
  return `<g class="buoy" opacity="${shown}">${at(p.x, p.y + 2 * Math.sin(now / 700), k * (1.5 - .5 * shown), `<circle r="14" fill="url(#glow)"/><circle r="9.5" style="fill:var(--rim);stroke:var(--rimEdge)"/><path d="M-9.5,0 H9.5 M0,-9.5 V9.5" style="stroke:var(--rimEdge);stroke-width:.8"/><circle cx="7" cy="-7" r="1.9" fill="#c9a24a"/><circle r="3.6" fill="#ffd98a"/>`)}</g>`;
}
// A tow line, dashes running from the carrier toward what holds it.
function towLine(now, from, fromRadius, to, radius, k, opacity) {
  const dx = to.x - from.x, dy = to.y - from.y, far = Math.hypot(dx, dy);
  if (opacity < .02 || far <= fromRadius + .8 * radius) return "";
  return `<path class="tow" d="M${from.x + dx / far * .9 * fromRadius},${from.y + dy / far * .9 * fromRadius} L${to.x - dx / far * .8 * radius},${to.y - dy / far * .8 * radius}" stroke="#ffd98a" stroke-width="${1.8 * k}" stroke-linecap="round" stroke-dasharray="${1.5 * k} ${5.5 * k}" stroke-dashoffset="${(now * .022 % 7) * k}" opacity="${opacity}"/>`;
}
function traffic(now) {
  const active = smooth(.7, .95, night);
  if (frozen) {
    // A picture is the sea run on from a standing start to its moment.
    if (active > .99 && !pictured) {
      moor(); pictured = true;
      const upTo = still ? 6 : now / 1000 % 30;
      for (let t = 0; t < upTo; t += 1 / 30) step(now - (upTo - t) * 1000, 1 / 30, 1);
    } else if (active <= .99 && pictured) { moor(); pictured = false; }
  } else {
    let left = last === null ? 0 : Math.min(.1, (now - last) / 1000);
    for (; left > .001; left -= 1 / 30) step(now, Math.min(left, 1 / 30), active);
    last = now;
  }
  const tender = screenOf(ship), ts = size(tender.y);
  const working = ship.steered || tow.length > 0 || apart(ship, DOCK) > 16 * PT;
  const float = buoy && screenOf(buoy);
  watched = active > 0 ? [...(working ? [tender] : []), ...(buoy?.shown > .5 ? [float] : [])] : [];
  let rings = "", lines = "", boats = "", o = "";
  // A pool of the lighthouse's light on whatever it is watching: the tender while it is out, and the buoy.
  for (const w of watched) o += `<circle cx="${w.x}" cy="${w.y}" r="${40 * S}" fill="url(#glow)" opacity="${.4 * night}"/>`;
  if (working) rings += pull(now, tender, REACH * ts, 1);
  if (buoy) rings += pull(now, float, .75 * REACH * size(float.y), buoy.shown * active);
  // The dashed ring of the tender's reach, within which a hush is warded off.
  rings += `<ellipse class="ward" cx="${tender.x}" cy="${tender.y}" rx="${REACH * ts}" ry="${REACH * ts * .55}" fill="none" style="stroke:var(--ink)" stroke-dasharray="${4 * ts} ${5 * ts}" opacity="${(.35 + .1 * Math.sin(now * .003)).toFixed(3)}"/>`;
  let link = { ...tender, r: TENDER_RADIUS * METRE * ts };
  for (const c of tow) {
    const p = where(c, now), r = radiusOf(c) * METRE * size(p.y);
    lines += towLine(now, link, link.r, p, r, size(p.y), active * clamp((now - c.since) / 200));
    link = { ...p, r };
  }
  if (buoy?.c.state === "held") { const p = where(buoy.c, now); lines += towLine(now, float, BUOY_RADIUS * METRE * size(float.y), p, radiusOf(buoy.c) * METRE * size(p.y), size(p.y), active * buoy.shown); }
  // Farther carriers first.
  for (const [c, p] of fleet.map(c => [c, where(c, now)]).sort((a, b) => a[1].y - b[1].y)) {
    const opacity = active * smooth(0, 2000, now - c.born);
    if (opacity >= .01) boats += `<g class="carrier" opacity="${opacity}" clip-path="url(#inlet)">${at(p.x, p.y, size(p.y), carrierArt(c, c.way, c.goingIn ? c.p.v * METRE : null))}</g>`;
  }
  o += `<g clip-path="url(#afloat)">${rings}</g>`;
  if (buoy) o += bellBuoy(now, float, buoy.shown * active);
  o += lines + boats;
  o += `<circle cx="${tender.x}" cy="${tender.y}" r="${60 * ts}" fill="url(#glow)" opacity="${.22 + .23 * night}"/><g id="tender">${at(tender.x, tender.y, ts, TENDER)}</g>`;
  $("#traffic").innerHTML = o;
}

// As in the game, the beam watches the tender while it is out, and a buoy that is set: it aims between them and
// widens to cover both, a little narrower on the tender alone. Otherwise it sweeps the sea slowly.
const HALF = Math.atan(.12 / 1.15); // half the width of the drawn beam, as an angle
let beam = { angle: -14, wide: 1, then: null };
function lighthouse(now) {
  const { x, y } = lamp.top;
  let angle = still ? -14 : -12 + 20 * Math.sin(now / 4200), wide = 1;
  if (watched.length) {
    const first = heading(lamp.top, watched[0]), others = watched.map(w => turnBy(first, heading(lamp.top, w)));
    const low = Math.min(...others), high = Math.max(...others), spread = Math.max(.065, (high - low) / 2 * Math.PI / 180 + .05);
    angle = first + (low + high) / 2;
    wide = Math.tan(Math.min(spread, 1.2)) / Math.tan(HALF);
  }
  const follow = frozen || beam.then === null ? 1 : clamp((now - beam.then) / 1000 * 5);
  beam = { angle: beam.angle + turnBy(beam.angle, angle) * follow, wide: lerp(beam.wide, wide, follow), then: now };
  $("#beam").setAttribute("transform", `translate(${x},${y}) rotate(${beam.angle}) scale(1,${beam.wide}) translate(${-x},${-y})`);
  $("#beam path").style.opacity = Math.min(1, 1 / Math.sqrt(beam.wide)); // a wider beam is a paler one
}


// Hours past midnight count on, as the page's clock does: the moon sets at three the next morning (27).
const SUN = { rise: 5.5, set: 19.8, height: .74 }, MOON = { rise: 15, set: 27, height: .62 };
// Across the sky from east to west. The clock beside the drawing covers the far right of a wide screen, so the sky
// ends short of it there.
const skyX = d => W * lerp(W < 760 ? .28 : .24, W > 1000 ? 1 - 290 / W : .92, d);
// Where a body of the sky is at an hour: on its arc between rising and setting, and below the horizon otherwise.
function place(body, hour, path, radius) {
  const d = (hour - path.rise) / (path.set - path.rise), up = d > 0 && d < 1;
  const x = skyX(clamp(d)), y = horizon + radius - Math.max(0, horizon * path.height) * Math.sin(Math.PI * clamp(d));
  body.setAttribute("transform", `translate(${x},${y})`);
  body.style.visibility = up ? "visible" : "hidden";
}
// Under the surface the moon is out of sight, but its light comes down from where it stands: strongest just below
// the shore, gone a few screens further down, and gone altogether once it has set.
let sea, glow;
function moonlight(hour, night) {
  const d = (hour - MOON.rise) / (MOON.set - MOON.rise), height = Math.sqrt(Math.max(0, Math.sin(Math.PI * clamp(d))));
  const box = sea.getBoundingClientRect(), deep = clamp(-box.top / Math.max(1, box.height - innerHeight));
  glow.style.opacity = (night * height * (1 - smooth(.08, .8, deep))).toFixed(3);
  glow.style.setProperty("--at", `${(100 * skyX(clamp(d)) / Math.max(1, W)).toFixed(1)}%`);
}
let lit = { hour: 6, night: 0, dawn: 1, dusk: 0, moment: false };
function light(state) {
  lit = state;
  if (!drawn) return;
  const { hour, dawn, dusk } = state; night = state.night;
  const st = $("#scene").style;
  for (const [name, [d, n]] of Object.entries(PAIRS)) {
    let c = mix(d, n, night);
    if (name === "skyLow") c = mix(mix(c, "#f0a878", dusk * .85), "#f6c3ae", dawn * .8);
    if (name === "skyTop") c = mix(mix(c, "#6d5a86", dusk * .5), "#9fb4dc", dawn * .45);
    if (name === "seaFar") c = mix(mix(c, "#a8708a", dusk * .35), "#d9b6c8", dawn * .35);
    st.setProperty("--" + name, c);
  }
  $$("#scene .night, #scene .bynight").forEach(e => e.style.opacity = night);
  $$("#scene .byday").forEach(e => e.style.opacity = 1 - night);
  // A flower gives no light: by night it is as bright as the lamps near it make it.
  $$("#scene .petal, #scene .heart").forEach(e => e.style.fill = mix(e.classList.contains("heart") ? "#e8c25a" : "#e8e0f0", mix("#29463f", "#bc98b6", +e.dataset.lit), night));
  $$("#scene .dim").forEach(e => e.style.opacity = .35 * night);
  $("#stars").style.opacity = smooth(.55, 1, night);
  // We look south: the sun and the moon come up on the left (east) and go down on the right (west), behind the
  // horizon. The moon comes up in the afternoon, while the sun is still going down.
  place($("#sun"), hour, SUN, 22 * S);
  place($("#moon"), hour, MOON, 16 * S);
  $("#moon").style.opacity = .7 + .3 * night;
  moonlight(hour, night);
  $("#cue").style.opacity = state.moment ? 1 : 0;
  surfaceLip.style.fill = mix(PAIRS.land[0], PAIRS.land[1], night);
}

function setup({ after, parts, surface, ground }) {
  sea = after;
  after.insertAdjacentHTML("afterbegin", '<div class="moonlight" aria-hidden="true"><div></div></div>');
  glow = after.querySelector(".moonlight > div");
  surface.innerHTML = `<svg viewBox="0 0 1440 90" preserveAspectRatio="none" aria-hidden="true"><path d="M0,30 C180,60 360,0 600,26 S1020,66 1440,22 L1440,0 L0,0 Z" id="lip"/><g fill="none" stroke-width="1.5" stroke-dasharray="4 10"><path d="M0,30 C180,60 360,0 600,26 S1020,66 1440,22" stroke="#7de3d6" stroke-opacity=".6"/><path d="M0,52 C240,16 420,80 720,48 S1200,20 1440,56" stroke="#a99bff" stroke-opacity=".5"/><path d="M0,72 C300,90 520,40 800,70 S1240,86 1440,68" stroke="#7de3d6" stroke-opacity=".3"/></g></svg>`;
  surfaceLip = surface.querySelector("#lip");
  // Field loops go on under the surface.
  parts.forEach((sec, k) => {
    let o = ""; const centres = k ? [[980, 330, 300], [260, 90, 150]] : [[330, 300, 320], [1200, 520, 180]];
    centres.forEach(([cx, cy, big], j) => { for (const r of [.4, .65, 1, 1.4]) for (const side of [-1, 1]) { let p = []; for (let n = 0; n <= 40; n++) { const a = Math.PI * n / 40, q = big * r * Math.sin(a) ** 2; p.push(`${(cx + side * q * Math.sin(a)).toFixed(1)},${(cy - q * Math.cos(a) * .55).toFixed(1)}`); } o += `<path d="M${p.join(" L")}" stroke="${(j + k) % 2 ? "#7de3d6" : "#a99bff"}" stroke-opacity="${(.3 - r * .13).toFixed(2)}" style="animation-direction:${side > 0 ? "normal" : "reverse"}"/>`; } });
    sec.insertAdjacentHTML("afterbegin", `<svg class="flux" viewBox="0 0 1440 700" preserveAspectRatio="xMidYMid slice" aria-hidden="true">${o}</svg>`);
  });
  // The foot of the page: contour lines as on the game's chart, rising round three places in the field. No sea bed
  // and nothing growing on it, as this sea is not water.
  let o = "";
  for (let k = 0; k < 13; k++) {
    const p = [];
    for (let x = 0; x <= 1440; x += 16) {
      const rise = [[220, 150, 130], [760, 60, 190], [1220, 170, 140]].reduce((sum, [cx, tall, wide]) => sum + tall * Math.exp(-(((x - cx) / wide) ** 2)), 0);
      p.push(`${x},${(590 - k * 15 - rise * (k / 12) + 5 * Math.sin(x / 90 + k)).toFixed(1)}`);
    }
    o += `<path d="M${p.join(" L")}" fill="none" stroke="${k % 3 === 1 ? "#a99bff" : "#7de3d6"}" stroke-opacity="${(.55 - k * .032).toFixed(2)}" stroke-width="1.4"${k % 2 ? ' stroke-dasharray="1 10" stroke-linecap="round"' : ""}/>`;
  }
  ground.innerHTML = `<svg viewBox="0 0 1440 600" preserveAspectRatio="xMidYMax slice">${o}</svg>`;
}

function tick(now) {
  if (!drawn) return;
  fieldLines(now);
  traffic(now);
  lighthouse(now);
}

window.daylongScene = {
  setup,
  // Drawn afresh for the new size, then lit as it was.
  // A window of no size (hidden, or still opening) is left alone: there is nothing to measure the drawing by.
  resize({ width, height }) { if (width < 1 || height < 1) return; draw(width, height); drawn = true; light(lit); },
  light,
  tick,
  figure: name => ART.reefkin[name] ? `<svg viewBox="-48 -48 96 96">${ART.reefkin[name]}</svg>` : "",
};
})();
