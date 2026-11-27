// Glimreef's drawing for the daylong theme: the shore through a day, the sea that is a field and not water, the
// tender bringing carriers home by night, the far islands, and the reef at the foot of the page. The layout of
// the shore follows the game's own (App/Game/GameScene.swift, buildCoast).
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
  fluxA: ["#4f9ea6", "#5fe6d4"], fluxB: ["#7d6fc4", "#a48cff"], shallow: ["#c3d6e4", "#1a2a50"], depthLine: ["#8f9fd0", "#4a58a0"],
  land: ["#9bb87a", "#1e3a34"], inland: ["#8aa86a", "#244640"], contour: ["#6f8f55", "#3c5e54"], wet: ["#7c8a82", "#2a3a4c"],
  rock: ["#8d8577", "#3a3e4a"], boulder: ["#a69e90", "#4a4f5c"], tuft: ["#5e7e42", "#2f5a48"], rim: ["#f4efe6", "#3b4a5c"],
  rimEdge: ["#8a9a9a", "#8fa3b8"], panel: ["#2f6f86", "#1b2a38"], panelLine: ["#bfe3ee", "#34546a"], roofLit: ["#dc8a66", "#5a4450"],
  roofShade: ["#b9573b", "#3f303a"], wall: ["#e8dfcb", "#4a4652"], window: ["#8a9a9a", "#ffd98a"], tower: ["#f4efe6", "#9aaab8"],
  towerShade: ["#cfc6b4", "#66788a"], band: ["#b9573b", "#7a4438"], lampGlass: ["#3d4a52", "#fff1c2"], isle: ["#8fb0bb", "#0d1c33"], isleFar: ["#aecad0", "#152844"], moonlight: ["#ffffff", "#fff1c2"],
};

let W = 0, H = 0, S = 1, lamp, mouth, horizon, base, spots = [], charges = [], night = 0;
const rise = x => 0.30 * smooth(0, 1, (-0.15 - x) / 0.75) + 0.05 * smooth(0, 1, (x - 0.6) / 0.4); // the game's coast curve
const shoreY = px => base - rise(px / W * 2 - 1) * Math.min(W / 2, H * 0.34);
const at = (x, y, s, body, rot = 0, c = [0, 0]) => `<g transform="translate(${x},${y}) rotate(${rot}) scale(${s}) translate(${-c[0]},${-c[1]})">${body}</g>`;
const fill = n => `style="fill:var(--${n})"`;
const line = (off, amp, freq, phase) => { let p = []; for (let i = 0; i <= 90; i++) { const x = W * i / 90; p.push(`${x.toFixed(1)},${(shoreY(x) + off * S + amp * S * Math.sin(x / S * freq + phase)).toFixed(1)}`); } return p; };
const ribbon = (a, b) => `M${a.join(" L")} L${[...b].reverse().join(" L")} Z`;
let seed = 7; const rnd = (a, b) => { seed = (seed * 16807) % 2147483647; return a + (b - a) * seed / 2147483647; };

// The far islands, each with a shape of its own, in a box 1 wide and 1 high standing on the horizon.
const ISLES = {
  crag: { d: "M0,0 L.12,-.34 L.2,-.27 L.33,-.9 L.4,-.68 L.5,-1 L.6,-.56 L.69,-.64 L.86,-.2 L1,0 Z", towers: [[.5, -1]] },
  arch: { d: "M0,0 C.04,-.5 .14,-.82 .34,-.86 C.56,-.92 .74,-.7 .84,-.42 L1,0 L.74,0 C.72,-.58 .4,-.62 .38,0 Z", towers: [] },
  stacks: { d: "M.02,0 L.08,-.62 L.17,-.72 L.24,-.58 L.28,0 Z M.42,0 L.45,-.96 L.5,-1 L.55,-.9 L.6,0 Z M.72,0 L.75,-.4 L.82,-.36 L.84,-.48 L.92,-.42 L.97,0 Z", towers: [[.5, -1]] },
  mesa: { d: "M0,0 L.07,-.46 L.15,-.52 L.19,-.8 L.6,-.82 L.64,-.6 L.8,-.57 L.9,-.2 L1,0 Z", towers: [[.3, -.81], [.52, -.815]] },
  steps: { d: "M0,0 L.13,-.22 L.26,-.23 L.34,-.5 L.45,-.52 L.5,-.88 L.58,-.9 L.64,-.52 L.77,-.49 L.85,-.2 L1,0 Z", towers: [[.54, -.89]] },
};
function islands() {
  const wide = [["steps", .17, .12, .75, 0], ["crag", .33, .11, 1, 1], ["arch", .47, .10, .5, 0], ["stacks", .61, .08, .85, 1], ["mesa", .72, .13, .62, 0], ["crag", .9, .08, .55, 1]];
  const narrow = [["steps", -.04, .30, .72, 1], ["arch", .30, .20, .46, 0], ["stacks", .53, .18, .9, 0], ["mesa", .73, .30, .6, 1]];
  const tall = Math.min(70 * S, horizon * .17);
  return (W < 760 ? narrow : wide).map(([kind, fx, fw, fh, near]) => {
    const x = W * fx, w = W * fw, h = tall * fh, i = ISLES[kind];
    let o = `<path transform="translate(${x},${horizon + 1}) scale(${w},${h})" d="${i.d}" style="fill:var(--${near ? "isle" : "isleFar"})"/>`;
    for (const [tx, ty] of i.towers) { const px = x + tx * w, py = horizon + ty * h + 1; o += `<path d="M${px - 2.4},${py + 2} L${px - 1.4},${py - 12} H${px + 1.4} L${px + 2.4},${py + 2} Z" style="fill:var(--${near ? "isle" : "isleFar"})"/><circle cx="${px}" cy="${py - 13}" r="2.2" fill="#ffd98a" class="dim"/>`; }
    return o;
  }).join("");
}

function draw(width, height) {
  W = width; H = height;
  S = clamp(Math.min(W / 300, H / 540), 1.1, 2.1);
  base = H * (W < 760 ? 0.76 : 0.81); horizon = H * (W < 760 ? 0.465 : 0.47); seed = 7;
  // The game's layout: the lighthouse by the shore on the left, the cottage beside it and a little inland,
  // the collectors on the land below the cottage, and the harbour mouth in the shore to the right.
  const lx = 46 * S; lamp = { x: lx, y: shoreY(lx) + 19 * S };
  const hx = lx + 40 * S, house = { x: hx, y: shoreY(hx) + 28 * S };
  mouth = { x: W * (W < 700 ? 0.68 : 0.62), half: 22 * S }; mouth.y = shoreY(mouth.x);
  const top = { x: lamp.x, y: lamp.y - 108 * S }; lamp.top = top;
  const sea = mouth.y - horizon;
  // Where carriers wait out at sea, and the unseen charges that bend the field.
  spots = [[W * .30, horizon + sea * .46, 2], [W * .55, horizon + sea * .17, 3], [W * .90, horizon + sea * .34, 0]];
  charges = [[W * .22, horizon + sea * .30, 1, 1], [W * .50, horizon + sea * .55, -1, 1.3], [W * .79, horizon + sea * .22, 1, .9], [W * .94, horizon + sea * .72, -1, .8], [W * .06, horizon + sea * .08, -1, .7]];
  let o = `<defs>
    <linearGradient id="sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="var(--skyTop)" style="stop-color:var(--skyTop)"/><stop offset="1" style="stop-color:var(--skyLow)"/></linearGradient>
    <linearGradient id="field" gradientUnits="userSpaceOnUse" x1="0" y1="${horizon}" x2="0" y2="${base}"><stop offset="0" style="stop-color:var(--seaFar)"/><stop offset=".45" style="stop-color:var(--seaMid)"/><stop offset="1" style="stop-color:var(--sea)"/></linearGradient>
    <linearGradient id="flux" gradientUnits="userSpaceOnUse" x1="0" y1="0" x2="${W}" y2="0"><stop offset="0" style="stop-color:var(--fluxA)"/><stop offset=".3" style="stop-color:var(--fluxB)"/><stop offset=".6" style="stop-color:var(--fluxA)"/><stop offset="1" style="stop-color:var(--fluxB)"/></linearGradient>
    <radialGradient id="glow"><stop offset="0" stop-color="#ffd98a" stop-opacity=".8"/><stop offset=".45" stop-color="#ffd98a" stop-opacity=".22"/><stop offset="1" stop-color="#ffd98a" stop-opacity="0"/></radialGradient>
    <linearGradient id="ray" gradientUnits="userSpaceOnUse" x1="${top.x}" y1="0" x2="${top.x + W * 1.1}" y2="0"><stop offset="0" stop-color="#fff1c2" stop-opacity=".75"/><stop offset=".35" stop-color="#ffd98a" stop-opacity=".32"/><stop offset="1" stop-color="#ffd98a" stop-opacity="0"/></linearGradient>
    <clipPath id="offing"><rect y="${horizon}" width="${W}" height="${H}"/></clipPath>
  </defs>
  <rect width="${W}" height="${horizon + 2}" fill="url(#sky)"/><g id="stars"></g>
  <g id="sun"><circle r="${70 * S}" fill="url(#glow)"/><circle r="${22 * S}" fill="#ffe29a"/></g>
  <g id="moon"><mask id="bite"><circle r="${17 * S}" fill="#fff"/><circle cx="${-8 * S}" cy="${-5 * S}" r="${15 * S}" fill="#000"/></mask><circle r="${16 * S}" style="fill:var(--moonlight)" mask="url(#bite)"/></g>`;
  o += islands();
  o += `<rect y="${horizon}" width="${W}" height="${H - horizon}" fill="url(#field)"/><g id="field-lines" clip-path="url(#offing)"></g>`;
  // The beam leaves the lamp room at the top of the tower.
  o += `<g id="beam" class="night"><path d="M${top.x},${top.y} L${top.x + W * 1.15},${top.y - W * .12} L${top.x + W * 1.15},${top.y + W * .12} Z" fill="url(#ray)" style="filter:blur(${3 * S}px)"/></g>`;
  // The shore, drawn in the same bands as the game's.
  o += `<path d="${ribbon(line(-36, 3, .07, 0), line(0, 0, 0, 0))}" ${fill("shallow")} opacity=".85"/><path d="M${line(-18, 2, .09, 1).join(" L")}" style="fill:none;stroke:var(--depthLine);stroke-width:1"/>`;
  o += `<path d="M0,${H} L${line(2, 0, 0, 0).join(" L")} L${W},${H} Z" ${fill("land")}/>`;
  o += `<path d="${ribbon(line(70, 8, .05, 1), [`0,${H}`, `${W},${H}`])}" ${fill("inland")}/>`;
  [32, 56, 86].forEach((d, k) => o += `<path d="M${line(d, 2 + k * 2, .06, k * 1.7).join(" L")}" style="fill:none;stroke:var(--contour);stroke-width:.9" opacity="${.55 - .1 * k}"/>`);
  o += `<path d="${ribbon(line(-3, 3, .25, 0), line(4, 0, 0, 0))}" ${fill("wet")}/><path d="${ribbon(line(0, 3.5, .45, 1), line(14, 3, .4, 0))}" ${fill("rock")}/><path d="${ribbon(line(4, 2.5, .31, 2), line(11, 2, .27, 0))}" ${fill("boulder")}/>`;
  for (let x = 6 * S; x < W; x += 13 * S) { const r = rnd(2.2, 4.2) * S; o += `<ellipse cx="${x}" cy="${shoreY(x) + 3 * S}" rx="${r * 1.2}" ry="${r}" ${fill("boulder")}/>`; }
  for (let n = 0; n < 130; n++) { const x = rnd(6, W - 6), y = rnd(shoreY(x) + 32 * S, H - 4); if (x < 150 * S && y < shoreY(x) + 130 * S) continue; o += `<path d="M${x},${y} l${-2 * S},${-5 * S} M${x},${y} v${-6 * S} M${x},${y} l${2 * S},${-5 * S}" style="stroke:var(--tuft);stroke-width:${S * .8};stroke-linecap:round"/>`; }
  // The harbour mouth: a channel through the shore, a quay arm on either side and a lamp on each tip.
  o += `<rect x="${mouth.x - mouth.half}" y="${mouth.y - 8 * S}" width="${mouth.half * 2}" height="${34 * S}" ${fill("sea")}/>`;
  o += `<ellipse class="night" cx="${mouth.x}" cy="${mouth.y - 4 * S}" rx="${mouth.half * 2.4}" ry="${mouth.half * 1.3}" fill="url(#glow)" opacity=".7"/>`;
  for (const side of [-1, 1]) { const x = mouth.x + side * (mouth.half + 3 * S); o += `<rect x="${x - 4 * S}" y="${mouth.y - 18 * S}" width="${8 * S}" height="${42 * S}" rx="${4 * S}" style="fill:var(--rim);stroke:var(--rimEdge);stroke-width:${S * .8}"/><circle class="night" cx="${x}" cy="${mouth.y - 15 * S}" r="${15 * S}" fill="url(#glow)"/><circle cx="${x}" cy="${mouth.y - 15 * S}" r="${3 * S}" style="fill:var(--lampGlass)"/>`; }
  // The tender and the carriers, over the shore so that they can come into the harbour.
  o += `<g id="traffic"></g>`;
  // Fifteen collectors in three rows of five, on the land below the cottage.
  let panels = `<rect width="77" height="44" rx="8" style="fill:var(--rim);stroke:var(--rimEdge);stroke-width:.8"/>`;
  for (let n = 0; n < 15; n++) { const x = 7 + (n % 5) * 12.5, y = 5 + Math.floor(n / 5) * 12; panels += `<path d="M${x + 2.5},${y} h9.5 l-2.5,8 h-9.5 Z" style="fill:var(--panel);stroke:var(--panelLine);stroke-width:.5"/>`; }
  o += at(28 * S, house.y + 16 * S, S, panels);
  // The cottage, with the game's sign of a mealtime: steam and a slow ring.
  o += at(house.x, house.y, S, `<g id="cue"><circle r="30" cy="-12" fill="none" stroke="#ffb35c" stroke-width="1.4" stroke-dasharray="3 4"><animate attributeName="r" values="28;33;28" dur="2.8s" repeatCount="indefinite"/></circle><path d="M12,-38 q-6,-7 0,-13 q6,-7 0,-14" fill="none" stroke="#ffffff" stroke-width="2.6" stroke-linecap="round" opacity=".65"/></g>
    <rect x="-18" y="-18" width="36" height="22" ${fill("wall")}/><path d="M-22,-17 L-14,-31 H14 L22,-17 Z" ${fill("roofLit")}/><path d="M-22,-17 H22 L20,-14 H-20 Z" ${fill("roofShade")}/><rect x="9" y="-38" width="6" height="10" ${fill("roofShade")}/>
    <circle class="night" cx="-8" cy="-6" r="15" fill="url(#glow)"/><rect x="-12" y="-10" width="8" height="7" rx="1" ${fill("window")}/><rect x="4" y="-10" width="7" height="14" rx="1.5" ${fill("roofShade")}/>`);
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

// The tender is moored in the harbour mouth. By night it goes out to a waiting carrier, leads it home with
// its lantern and sees it in; then it goes out for the next.
const CYCLE = 9000;
function traffic(now) {
  const t = now;
  const q = (t % CYCLE) / CYCLE, which = Math.floor(t / CYCLE) % spots.length, active = smooth(.7, .95, night);
  const home = { x: mouth.x, y: mouth.y + 3 * S }, dock = { x: mouth.x, y: mouth.y + 22 * S };
  const sea = mouth.y - horizon;
  const way = (i, u) => { const [px, py] = spots[i], c = { x: lerp(home.x, px, .22), y: home.y - sea * .5 }; return { x: (1 - u) ** 2 * home.x + 2 * (1 - u) * u * c.x + u * u * px, y: (1 - u) ** 2 * home.y + 2 * (1 - u) * u * c.y + u * u * py }; };
  const size = y => S * (.24 + .34 * clamp((y - horizon) / sea));
  const turn = (a, b) => Math.atan2(b.y - a.y, b.x - a.x) * 180 / Math.PI;
  let tu, cu, leading = 0, entering = 0;
  const reach = .8, gap = .2;
  if (q < .34) { tu = reach * smooth(0, 1, q / .34); cu = 1; }
  else if (q < .86) { const r = smooth(0, 1, (q - .34) / .52); tu = reach * (1 - r); cu = Math.min(1, tu + gap); leading = Math.min(1, r * 6); }
  else { const r = (q - .86) / .14; tu = 0; cu = gap * (1 - smooth(0, .7, r)); entering = smooth(.55, 1, r); leading = 1 - smooth(.6, 1, r); }
  tu *= active; cu = lerp(1, cu, active); leading *= active; entering *= active;
  let o = "";
  const carrier = (i, p, angle, opacity, scale = 1) => { const [xml, ax, ay] = ART.carriers[spots[i][2]], k = size(p.y) * scale; if (opacity < .01) return ""; return `<g opacity="${opacity}"><circle cx="${p.x}" cy="${p.y}" r="${46 * k}" fill="url(#glow)"/>${at(p.x, p.y, k, xml, angle, [ax, ay])}</g>`; };
  spots.forEach(([px, py], i) => {
    if (i === which) return;
    const p = { x: px + 5 * Math.sin(t / 1300 + i * 2), y: py + 3 * Math.sin(t / 900 + i) };
    const back = i === (which + spots.length - 1) % spots.length ? smooth(.1, .7, q) : 1; // the one just seen in is replaced
    o += carrier(i, p, clamp(turn(p, home), -30, 210) > 90 ? turn(p, home) - 180 : turn(p, home), active * back);
  });
  const from = way(which, Math.min(1, cu + .02)), c = way(which, cu);
  const cp = { x: lerp(c.x, dock.x, entering), y: lerp(c.y, dock.y, entering) };
  let angle = turn(from, c); if (cu > .99 || Math.abs(from.x - c.x) + Math.abs(from.y - c.y) < .5) angle = turn(c, home) - (c.x > home.x ? 180 : 0);
  // The tender: bow first along its way, and bow out to sea again once moored.
  const tp = way(which, tu), ahead = way(which, clamp(tu + (q < .34 ? .02 : -.02)));
  let heading = turn(tp, ahead) + 90;
  if (tu < .002) heading = q >= .86 ? lerp(180, 360, smooth(.9, 1, q)) : 0;
  if (active < .5) heading = 0;
  if (leading > .02) {
    o += `<path d="M${tp.x},${tp.y} L${cp.x},${cp.y}" stroke="#ffe29a" stroke-width="${1.6 * S}" stroke-linecap="round" stroke-dasharray="1 ${6 * S}" stroke-dashoffset="${-t / 40}" opacity="${leading}"/>`;
  }
  o += carrier(which, cp, angle, active * (1 - entering), 1 - .25 * entering);
  const ts = size(tp.y) * 1.25;
  for (let k = 0; k < 3; k++) { const f = (t / 1600 + k / 3) % 1; o += `<ellipse cx="${tp.x}" cy="${tp.y}" rx="${(14 + 46 * f) * ts}" ry="${(14 + 46 * f) * ts * .55}" fill="none" stroke="#ffe29a" stroke-width="1.2" opacity="${(1 - f) * .6 * active}"/>`; }
  o += `<circle cx="${tp.x}" cy="${tp.y}" r="${40 * ts}" fill="url(#glow)" opacity="${night}"/><g id="tender">${at(tp.x, tp.y, ts, ART.tender, heading, ART.tenderAt)}</g>`;
  $("#traffic").innerHTML = o;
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
  const { hour, dawn, dusk } = state; night = state.night;
  const st = $("#scene").style;
  for (const [name, [d, n]] of Object.entries(PAIRS)) {
    let c = mix(d, n, night);
    if (name === "skyLow") c = mix(mix(c, "#f0a878", dusk * .85), "#f6c3ae", dawn * .8);
    if (name === "skyTop") c = mix(mix(c, "#6d5a86", dusk * .5), "#9fb4dc", dawn * .45);
    if (name === "seaFar") c = mix(mix(c, "#a8708a", dusk * .35), "#d9b6c8", dawn * .35);
    st.setProperty("--" + name, c);
  }
  $$("#scene .night").forEach(e => e.style.opacity = night);
  $$("#scene .dim").forEach(e => e.style.opacity = .35 * night);
  $("#stars").style.opacity = smooth(.55, 1, night);
  // We look south: the sun and the moon come up on the left (east) and go down on the right (west), behind the
  // horizon. The moon comes up in the afternoon, while the sun is still going down.
  place($("#sun"), hour, SUN, 22 * S);
  place($("#moon"), hour, MOON, 16 * S);
  $("#moon").style.opacity = .7 + .3 * night;
  moonlight(hour, night);
  $("#cue").style.opacity = state.moment ? 1 : 0;
  surfaceLip.style.fill = mix(PAIRS.inland[0], PAIRS.inland[1], night);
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
  seed = 11; let o = "";
  for (const [colour, y0, tall] of [["#0d2436", 430, 190], ["#09192a", 500, 140], ["#050c16", 560, 100]]) {
    for (let i = 0; i < 28; i++) { const x = rnd(-40, 1480), h = rnd(tall * .4, tall), w = rnd(9, 22); o += `<path d="M${x},${y0 + 60} C${x - w},${y0 - h * .3} ${x + w * 2},${y0 - h * .6} ${x + rnd(-30, 30)},${y0 - h}" fill="none" stroke="${colour}" stroke-width="${w}" stroke-linecap="round"/>`; }
    o += `<path d="M0,${y0 + 30} Q360,${y0 - 6} 720,${y0 + 24} T1440,${y0 + 10} V600 H0 Z" fill="${colour}"/>`;
  }
  ground.innerHTML = `<svg viewBox="0 0 1440 600" preserveAspectRatio="xMidYMax slice">${o}</svg>`;
}

function tick(now) {
  fieldLines(now);
  $("#beam").setAttribute("transform", `rotate(${still ? -14 : -12 + 20 * Math.sin(now / 4200)},${lamp.top.x},${lamp.top.y})`);
  traffic(now);
}

window.daylongScene = {
  setup,
  // Drawn afresh for the new size, then lit as it was.
  resize({ width, height }) { draw(width, height); light(lit); },
  light,
  tick,
  figure: name => ART.reefkin[name] ? `<svg viewBox="-48 -48 96 96">${ART.reefkin[name]}</svg>` : "",
};
})();
