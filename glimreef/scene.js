// glimreef's drawing for the daylong theme: the shore through a day, the sea that is a field and not water, the
// tender bringing carriers home by night, the far islands, and the contour lines at the foot of the page. The layout of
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
  footing: ["#ddd6c8", "#303c4c"], shade: ["#6f969c", "#03080f"],
};

let W = 0, H = 0, S = 1, lamp, mouth, horizon, base, charges = [], night = 0, drawn = false;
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
  const hx = lx + 40 * S, house = { x: hx, y: shoreY(hx) + 32 * S };
  mouth = { x: W * (W < 700 ? 0.68 : 0.62), half: 22 * S }; mouth.y = shoreY(mouth.x);
  const top = { x: lamp.x, y: lamp.y - 108 * S }; lamp.top = top;
  const sea = mouth.y - horizon;
  if (trip) trip.way = null; // the way of a trip under way is laid again for the new size
  // The unseen charges that bend the field.
  charges = [[W * .22, horizon + sea * .30, 1, 1], [W * .50, horizon + sea * .55, -1, 1.3], [W * .79, horizon + sea * .22, 1, .9], [W * .94, horizon + sea * .72, -1, .8], [W * .06, horizon + sea * .08, -1, .7]];
  let o = `<defs>
    <linearGradient id="sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="var(--skyTop)" style="stop-color:var(--skyTop)"/><stop offset="1" style="stop-color:var(--skyLow)"/></linearGradient>
    <linearGradient id="field" gradientUnits="userSpaceOnUse" x1="0" y1="${horizon}" x2="0" y2="${base}"><stop offset="0" style="stop-color:var(--seaFar)"/><stop offset=".45" style="stop-color:var(--seaMid)"/><stop offset="1" style="stop-color:var(--sea)"/></linearGradient>
    <linearGradient id="flux" gradientUnits="userSpaceOnUse" x1="0" y1="0" x2="${W}" y2="0"><stop offset="0" style="stop-color:var(--fluxA)"/><stop offset=".3" style="stop-color:var(--fluxB)"/><stop offset=".6" style="stop-color:var(--fluxA)"/><stop offset="1" style="stop-color:var(--fluxB)"/></linearGradient>
    <radialGradient id="glow"><stop offset="0" stop-color="#ffd98a" stop-opacity=".8"/><stop offset=".45" stop-color="#ffd98a" stop-opacity=".22"/><stop offset="1" stop-color="#ffd98a" stop-opacity="0"/></radialGradient>
    <linearGradient id="ray" gradientUnits="userSpaceOnUse" x1="${top.x}" y1="0" x2="${top.x + W * 1.1}" y2="0"><stop offset="0" stop-color="#fff1c2" stop-opacity=".75"/><stop offset=".35" stop-color="#ffd98a" stop-opacity=".32"/><stop offset="1" stop-color="#ffd98a" stop-opacity="0"/></linearGradient>
    <clipPath id="offing"><rect y="${horizon}" width="${W}" height="${H}"/></clipPath>
    <clipPath id="inlet"><rect width="${W}" height="${mouth.y + 26 * S}"/></clipPath>
  </defs>
  <rect width="${W}" height="${horizon + 2}" fill="url(#sky)"/><g id="stars"></g>
  <g id="sun"><circle r="${70 * S}" fill="url(#glow)"/><circle r="${22 * S}" fill="#ffe29a"/></g>
  <g id="moon"><mask id="bite"><circle r="${17 * S}" fill="#fff"/><circle cx="${-8 * S}" cy="${-5 * S}" r="${15 * S}" fill="#000"/></mask><circle r="${16 * S}" style="fill:var(--moonlight)" mask="url(#bite)"/></g>`;
  o += islands();
  o += `<rect y="${horizon}" width="${W}" height="${H - horizon}" fill="url(#field)"/><g id="field-lines" clip-path="url(#offing)"></g>`;
  // The shore, drawn in the same bands as the game's.
  o += `<path d="${ribbon(line(-36, 3, .07, 0), line(0, 0, 0, 0))}" ${fill("shallow")} opacity=".85"/><path d="M${line(-18, 2, .09, 1).join(" L")}" style="fill:none;stroke:var(--depthLine);stroke-width:1"/>`;
  o += `<path d="M0,${H} L${line(2, 0, 0, 0).join(" L")} L${W},${H} Z" ${fill("land")}/>`;
  o += `<path d="${ribbon(line(70, 8, .05, 1), [`0,${H}`, `${W},${H}`])}" ${fill("inland")}/>`;
  [32, 56, 86].forEach((d, k) => o += `<path d="M${line(d, 2 + k * 2, .06, k * 1.7).join(" L")}" style="fill:none;stroke:var(--contour);stroke-width:.9" opacity="${.55 - .1 * k}"/>`);
  o += `<path d="${ribbon(line(-3, 3, .25, 0), line(4, 0, 0, 0))}" ${fill("wet")}/><path d="${ribbon(line(0, 3.5, .45, 1), line(14, 3, .4, 0))}" ${fill("rock")}/><path d="${ribbon(line(4, 2.5, .31, 2), line(11, 2, .27, 0))}" ${fill("boulder")}/>`;
  for (let x = 6 * S; x < W; x += 13 * S) { const r = rnd(2.2, 4.2) * S; o += `<ellipse cx="${x}" cy="${shoreY(x) + 3 * S}" rx="${r * 1.2}" ry="${r}" ${fill("boulder")}/>`; }
  for (let n = 0; n < 130; n++) { const x = rnd(6, W - 6), y = rnd(shoreY(x) + 32 * S, H - 4); if (x < 150 * S && y < shoreY(x) + 130 * S) continue; o += `<path d="M${x},${y} l${-2 * S},${-5 * S} M${x},${y} v${-6 * S} M${x},${y} l${2 * S},${-5 * S}" style="stroke:var(--tuft);stroke-width:${S * .8};stroke-linecap:round"/>`; }
  // The harbour mouth: a stone footing round three sides of its water, which is shaded under the back wall where there
  // is a way on, a quay arm on either side and a lamp on each tip.
  o += `<rect x="${mouth.x - mouth.half - 17 * S}" y="${mouth.y - 19 * S}" width="${(mouth.half + 17 * S) * 2}" height="${54 * S}" rx="${11 * S}" style="fill:var(--footing);stroke:var(--rimEdge);stroke-width:${S * .8}"/>`;
  o += `<rect x="${mouth.x - mouth.half}" y="${mouth.y - 19.4 * S}" width="${mouth.half * 2}" height="${45.4 * S}" ${fill("sea")}/>`;
  for (const deep of [7, 5.5, 4, 2.8, 1.6]) o += `<rect x="${mouth.x - mouth.half}" y="${mouth.y + (26 - deep) * S}" width="${mouth.half * 2}" height="${deep * S}" ${fill("shade")} opacity=".13"/>`;
  o += `<ellipse class="night" cx="${mouth.x}" cy="${mouth.y - 4 * S}" rx="${mouth.half * 2.4}" ry="${mouth.half * 1.3}" fill="url(#glow)" opacity=".7"/>`;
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

// Carriers wait out at sea, somewhere new on every visit: one in each third of the water, in a shape picked afresh.
// Each number is the length of its drawing; the two longest are left out, as there is no room to bring them round.
const LONG = { 0: 28, 1: 54, 2: 100, 5: 50, 6: 40 };
const arrival = (third, born) => {
  const free = Object.keys(LONG).map(Number).filter(k => !(innerWidth < 760 && LONG[k] > 60) && !fleet.some(c => c && c.third !== third && c.kind === k));
  return { third, born, u: Math.random(), v: Math.random(), kind: free[Math.floor(Math.random() * free.length)], phase: Math.random() * 6,
    face: (Math.random() < .5 ? 180 : 0) + 40 * Math.random() - 20 };
};
const fleet = [];
for (let third = 0; third < 3; third++) fleet[third] = arrival(third, -1e9);

const size = y => S * (.24 + .34 * clamp((y - horizon) / (mouth.y - horizon)));
const mooring = () => ({ x: mouth.x, y: mouth.y + 3 * S });
const bezier = (a, b, c, u) => ({ x: (1 - u) ** 2 * a.x + 2 * (1 - u) * u * b.x + u * u * c.x, y: (1 - u) ** 2 * a.y + 2 * (1 - u) * u * b.y + u * u * c.y });
const heading = (a, b) => Math.atan2(b.y - a.y, b.x - a.x) * 180 / Math.PI;
const turnBy = (a, b) => ((b - a) % 360 + 540) % 360 - 180; // the shorter way round from one angle to another
// Back to the mooring from anywhere off the middle: across to a place above the mouth, turning bow up on the way,
// and only then straight down, as the hull only just fits between the quay arms.
function homeward(from, turn, u) {
  const home = mooring(), above = { x: home.x, y: Math.abs(from.x - home.x) < 2 ? from.y : Math.min(from.y, mouth.y - 64 * S) };
  const across = smooth(0, .55, u), down = smooth(.55, 1, u);
  return { x: lerp(from.x, above.x, across), y: lerp(lerp(from.y, above.y, across), home.y, down), turn: turn + turnBy(turn, 0) * across };
}
const spotOf = c => {
  const left = Math.max(W * .16, lamp.x + 56 * S), right = W > 1000 ? W - 260 : W * (W < 760 ? .92 : .88);
  return { x: lerp(left, right, (c.third + .25 + .5 * c.u) / 3), y: horizon + (mouth.y - horizon) * (.05 + .17 * c.v) };
};

// The way of one trip, as a line that the tender follows and its tow after it: straight up the middle of the harbour
// mouth, clear of both quay arms; out to the right; back along under the waiting carriers; and from the left down into
// the mouth again. A place on it is told by its distance from the mooring.
function lay(chosen) {
  const sea = mouth.y - horizon, home = mooring(), straight = Math.max(.34 * sea, 62 * S), top = { x: home.x, y: home.y - straight };
  const under = [2, 1, 0].map(i => { const p = spotOf(fleet[i]); return { x: p.x, y: p.y + 30 * S, third: i }; });
  const inside = x => clamp(x, lamp.x + 36 * S, W > 1000 ? W - 230 : W - 23 * S), level = f => horizon + sea * f;
  const first = under[0], last = under[2];
  const marks = [top];
  if (first.x - top.x > 80 * S) marks.push({ x: lerp(top.x, first.x, .55), y: level(.56) });
  marks.push({ x: inside(first.x + 30 * S), y: level(.34) }, ...under, { x: inside(last.x - 30 * S), y: level(.38) });
  if (top.x - last.x > 80 * S) marks.push({ x: lerp(last.x, top.x, .45), y: level(.61) });
  marks.push(top);
  // A smooth curve through the marks, leaving the top of the straight upward and coming back to it downward.
  const toward = i => {
    if (i === 0) return { x: 0, y: -1 };
    if (i === marks.length - 1) return { x: 0, y: 1 };
    const dx = marks[i + 1].x - marks[i - 1].x, dy = marks[i + 1].y - marks[i - 1].y, n = Math.hypot(dx, dy) || 1;
    return { x: dx / n, y: dy / n };
  };
  const points = [home], far = [0], reached = {};
  const to = q => { const from = points[points.length - 1]; far.push(far[far.length - 1] + Math.hypot(q.x - from.x, q.y - from.y)); points.push(q); };
  to(top);
  for (let i = 0; i + 1 < marks.length; i++) {
    const a = marks[i], b = marks[i + 1], reach = Math.hypot(b.x - a.x, b.y - a.y) / 3, u0 = toward(i), u1 = toward(i + 1);
    const c1 = { x: a.x + u0.x * reach, y: a.y + u0.y * reach }, c2 = { x: b.x - u1.x * reach, y: b.y - u1.y * reach };
    for (let n = 1; n <= 20; n++) {
      const u = n / 20, v = 1 - u;
      to({ x: v ** 3 * a.x + 3 * v * v * u * c1.x + 3 * v * u * u * c2.x + u ** 3 * b.x, y: v ** 3 * a.y + 3 * v * v * u * c1.y + 3 * v * u * u * c2.y + u ** 3 * b.y });
    }
    if (b.third !== undefined) reached[b.third] = far[far.length - 1];
  }
  to(home);
  const berth = far[far.length - 1];
  to({ x: home.x, y: home.y + 80 * S }); // on into the harbour, out of sight
  const at = d => {
    let i = 1; while (i < far.length - 1 && far[i] < d) i++;
    const u = clamp((d - far[i - 1]) / Math.max(.001, far[i] - far[i - 1]));
    return { x: lerp(points[i - 1].x, points[i].x, u), y: lerp(points[i - 1].y, points[i].y, u) };
  };
  const along = d => heading(at(d - 4), at(d + 4)); // the way of travel at a place, as an angle
  // The tow, in the order the tender passes them: how far behind the tender each rides, with open water between.
  const k = size(top.y);
  let behind = 0, ahead = 44 * k + 20 * S;
  const tow = under.filter(m => chosen.includes(m.third)).map(m => {
    const half = LONG[fleet[m.third].kind] / 2 * k;
    behind += ahead + half; ahead = half + 20 * S;
    return { third: m.third, behind, from: reached[m.third] };
  });
  const letGo = berth - clamp(.8 * straight, 55 * S, straight), end = berth + behind + 22 * S;
  return { at, along, tow, berth, letGo, end };
}

// The tender is moored in the harbour mouth. By night it goes out, takes two or three carriers in tow one behind
// another, and near the harbour steps aside so that they slip in through the middle of the mouth in turn; then it
// returns to its mooring. The lighthouse keeps its beam on it all the while.
const REST = 900, HOMING = 1500, MOVING = .9; // the last tenth of a trip is the tender's return to its mooring
const frozen = still || new URLSearchParams(location.search).has("t"); // a picture: the trip stands at one moment
let trip = null, homing = null, ready = 0, watched = [], moored = { x: 0, y: 0, turn: 0 }, trips = 0;
// Every other trip, the first among them, the tender takes two and a single buoy is set to draw the third in: it
// bends that carrier's way toward the harbour side of its water, where it waits for the next trip. On the others the
// tender takes all three. Buoys are few and weaker than the tender, so one is used sparingly.
const planned = (since, sparing) => {
  const chosen = [0, 1, 2];
  if (!sparing) return { since, chosen, buoy: null, way: null, length: 0 };
  const [left] = chosen.splice(Math.floor(Math.random() * 3), 1), c = fleet[left];
  const from = { third: left, u: c.u, v: Math.min(c.v, .35), face: c.face };
  c.u = from.u < .5 ? .9 + .1 * Math.random() : .1 * Math.random(); c.v = 1; // where it will be, so the way passes below
  return { since, chosen, buoy: { third: left, from, side: c.u > from.u ? 1 : -1 }, way: null, length: 0 };
};
// Where the buoy rides: a little beyond the place it draws its carrier to.
const buoyAt = b => { const to = spotOf(fleet[b.third]); return { x: to.x + b.side * 30 * S, y: to.y + 2 * S }; };
// The game's bell buoy, a round float with a cross frame and a small bell, with its rings running inward as they do
// when it draws. `shown` runs from 0 to 1 as it is set and taken up again.
function bellBuoy(now, p, shown) {
  const k = size(p.y) * 2.4;
  let rings = "";
  for (let n = 0; n < 3; n++) { const f = 1 - (now / 1400 + n / 3) % 1; rings += `<circle r="${30 * f}" fill="none" stroke="#ffd98a" stroke-width="${1 / Math.max(.4, shown)}" opacity="${(.25 + .4 * Math.sin(Math.PI * f))}"/>`; }
  return `<g class="buoy" opacity="${shown}">${at(p.x, p.y + 2 * Math.sin(now / 700), k * (1.5 - .5 * shown), `${rings}<circle r="14" fill="url(#glow)"/><circle r="9.5" style="fill:var(--rim);stroke:var(--rimEdge)"/><path d="M-9.5,0 H9.5 M0,-9.5 V9.5" style="stroke:var(--rimEdge);stroke-width:.8"/><circle cx="7" cy="-7" r="1.9" fill="#c9a24a"/><circle r="3.6" fill="#ffd98a"/>`)}</g>`;
}
// Gathers speed, holds it, and slows to a stop.
const steady = u => { const e = .08, v = 1 / (1 - e); return u < e ? v * u * u / (2 * e) : u > 1 - e ? 1 - v * (1 - u) ** 2 / (2 * e) : v * (u - e / 2); };
function voyage(q) {
  const way = trip.way ||= lay(trip.chosen), { at, along, berth, letGo, end } = way;
  trip.length ||= clamp(end / (38 * S) / MOVING * 1000, 16000, 30000);
  const lead = end * steady(clamp(q / MOVING)), release = at(letGo), aside = { x: mouth.x + 52 * S, y: release.y - 10 * S };
  const gone = clamp((lead - letGo) / (end - letGo)); // how far through letting the tow go, 0 to 1
  let tender;
  if (q >= MOVING) tender = homeward(aside, 180, (q - MOVING) / (1 - MOVING));
  else if (lead > letGo) tender = { ...bezier(release, { x: aside.x, y: release.y }, aside, smooth(0, .4, gone)), turn: 180 };
  else tender = { ...at(lead), turn: along(lead) + 90 };
  return { way, lead, tender, holding: 1 - smooth(0, .12, gone) };
}
function traffic(now) {
  const active = smooth(.7, .95, night);
  let run = null, q = 0;
  if (frozen) {
    if (active > .99) {
      trip ||= planned(0, true);
      trip.way ||= lay(trip.chosen); trip.length ||= 20000;
      q = still ? .6 : (now % trip.length) / trip.length;
      run = voyage(q);
    }
  } else {
    // A trip starts once night has fallen. Day cuts it short only when its carriers have faded from view.
    // The carriers brought in are followed by new ones out at sea; the one a buoy drew stays where it was drawn.
    const finish = () => { trip.chosen.forEach(i => fleet[i] = arrival(i, now)); trip = null; };
    if (trip && active === 0) { homing = { from: moored, since: now }; finish(); }
    if (trip && trip.length && now - trip.since >= trip.length) { finish(); ready = now + REST; }
    if (!trip && !homing && active > .99 && now >= ready) trip = planned(now, trips++ % 2 === 0);
    if (trip) { q = trip.length ? (now - trip.since) / trip.length : 0; run = voyage(q); }
  }
  let tender = run ? run.tender : { ...mooring(), turn: 0 };
  if (homing) {
    const u = (now - homing.since) / HOMING;
    if (u >= 1) homing = null;
    else tender = homeward(homing.from, homing.from.turn, u);
  }
  moored = tender;
  // The buoy is set soon after the tender leaves and taken up before it is home.
  const buoy = run && trip.buoy, set = buoy ? smooth(.06, .1, q) * (1 - smooth(.8, .86, q)) : 0, float = buoy && buoyAt(buoy);
  watched = active > 0 && (run || homing) ? [tender, ...(set > .5 ? [float] : [])] : [];
  let o = "";
  const carrier = (c, p, angle, opacity) => { const [xml, ax, ay] = ART.carriers[c.kind], k = size(p.y); if (opacity < .01) return ""; return `<g opacity="${opacity}" clip-path="url(#inlet)"><circle cx="${p.x}" cy="${p.y}" r="${46 * k}" fill="url(#glow)"/>${at(p.x, p.y, k, xml, angle, [ax, ay])}</g>`; };
  const bob = (c, p, much) => ({ x: p.x + 5 * much * Math.sin(now / 1300 + c.phase), y: p.y + 3 * much * Math.sin(now / 900 + c.phase * 2) });
  const ts = size(tender.y) * 1.25;
  let lines = "", boats = "";
  // The tow: each carrier waits where it is until the tender is far enough past, then falls in behind the one ahead.
  const R = 45 * S;
  let link = run && { x: tender.x, y: tender.y, clear: 30 * ts, strength: run.holding };
  fleet.forEach((c, i) => {
    const place = run?.way.tow.find(t => t.third === i);
    if (place) return;
    let p = spotOf(c), angle = c.face;
    if (buoy && buoy.third === i) {
      // Drawn by the buoy: it turns toward it and drifts over, gathering way and losing it again.
      const drawn = smooth(.12, .62, q), from = spotOf(buoy.from);
      p = { x: lerp(from.x, p.x, drawn), y: lerp(from.y, p.y, drawn) };
      angle = buoy.from.face + turnBy(buoy.from.face, heading(from, float)) * smooth(.08, .2, q);
      if (drawn > .99) c.face = angle;
    }
    boats += carrier(c, bob(c, p, 1), angle, active * smooth(0, 2000, now - c.born));
  });
  for (const place of run ? run.way.tow : []) {
    const c = fleet[place.third], { at, along, berth } = run.way, d = run.lead - place.behind;
    const joined = smooth(0, 1, clamp((d - place.from + R) / (2 * R))), shown = 1 - smooth(berth - 12 * S, berth + 20 * S, d);
    const waiting = bob(c, spotOf(c), 1 - joined), following = at(d);
    const p = { x: lerp(waiting.x, following.x, joined), y: lerp(waiting.y, following.y, joined) };
    const angle = c.face + turnBy(c.face, along(d)) * joined, half = LONG[c.kind] / 2 * size(p.y);
    const dir = { x: Math.cos(angle * Math.PI / 180), y: Math.sin(angle * Math.PI / 180) };
    const nose = { x: p.x + dir.x * half, y: p.y + dir.y * half }, strength = link.strength * smooth(.6, 1, joined) * shown * active;
    if (strength > .02) {
      const dx = nose.x - link.x, dy = nose.y - link.y, clear = Math.min(.5, link.clear / Math.max(1, Math.hypot(dx, dy)));
      lines += `<path class="tow" d="M${link.x + dx * clear},${link.y + dy * clear} L${nose.x},${nose.y}" stroke="#ffe29a" stroke-width="${1.6 * S}" stroke-linecap="round" stroke-dasharray="1 ${6 * S}" stroke-dashoffset="${-now / 40}" opacity="${strength}"/>`;
    }
    boats += carrier(c, p, angle, active * shown);
    link = { x: p.x - dir.x * half, y: p.y - dir.y * half, clear: 0, strength: shown };
  }
  // A pool of the lighthouse's light on whatever it is watching: the tender while it is out, and the buoy.
  for (const w of watched) o += `<circle cx="${w.x}" cy="${w.y}" r="${40 * S}" fill="url(#glow)" opacity="${.4 * night}"/>`;
  if (set > 0) o += bellBuoy(now, float, set * active);
  o += lines + boats;
  for (let k = 0; k < 3; k++) { const f = (now / 1600 + k / 3) % 1; o += `<ellipse cx="${tender.x}" cy="${tender.y}" rx="${(14 + 46 * f) * ts}" ry="${(14 + 46 * f) * ts * .55}" fill="none" stroke="#ffe29a" stroke-width="1.2" opacity="${(1 - f) * .6 * active}"/>`; }
  o += `<circle cx="${tender.x}" cy="${tender.y}" r="${40 * ts}" fill="url(#glow)" opacity="${night}"/><g id="tender">${at(tender.x, tender.y, ts, ART.tender, tender.turn, ART.tenderAt)}</g>`;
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
