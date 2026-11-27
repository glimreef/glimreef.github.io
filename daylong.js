// daylong: one day runs down the page. This script works out the hour from how far the reader has scrolled,
// keeps the clock and the marks beside it, puts the badge in the bar once the first one has gone, and hands the
// hour to the site's own drawing, `window.daylongScene`, if there is one.
//
// A scene is an object with any of:
//   setup({ scene, parts, surface, ground })  once; `scene` is the <svg> that stays in place
//   resize({ width, height })                 the drawing's size, at first and whenever it changes
//   light({ hour, night, dawn, dusk, moment }) after each scroll: `night` runs 0 (day) to 1 (night)
//   tick(milliseconds)                        about thirty times a second while the drawing is in view
//   figure(name)                              the markup of a figure, an <svg>, for [data-figures]
(() => {
  const $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)];
  const body = document.body, root = document.documentElement, scene = window.daylongScene ?? {};
  const still = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const frozen = new URLSearchParams(location.search).get("t"); // holds the movement at one moment, for pictures
  const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
  const smooth = (a, b, v) => { const t = clamp((v - a) / (b - a)); return t * t * (3 - 2 * t); };
  const pair = name => body.dataset[name].split(",").map(Number);
  const start = +body.dataset.start, end = +body.dataset.end, dawn = pair("dawn"), dusk = pair("dusk");
  const two = n => String(n).padStart(2, "0");
  const marks = $$(".rail li");
  marks.forEach(li => li.querySelector("time").textContent = `${two(Math.floor(+li.dataset.at) % 24)}:00`);

  function hourAt(y) {
    const first = $(".step").offsetTop;
    const points = $$("[data-hour]").map(e => [e.classList.contains("step") ? e.offsetTop - first : e.getBoundingClientRect().top + scrollY, +e.dataset.hour]);
    points.push([root.scrollHeight - innerHeight, end]);
    let hour = start;
    for (let i = 1; i < points.length; i++) { const [a, ha] = points[i - 1], [b, hb] = points[i]; if (y >= a) hour = ha + (hb - ha) * clamp((y - a) / Math.max(1, b - a)); }
    return hour;
  }

  function update() {
    const hour = hourAt(scrollY) + 1e-6;
    const night = hour < 12 ? 1 - smooth(dawn[0], dawn[1], hour) : smooth(dusk[0], dusk[1], hour);
    $("#clock").textContent = `${two(Math.floor(hour) % 24)}:${two(Math.floor((hour % 1) * 6) * 10)}`;
    let moment = false;
    marks.forEach(li => {
      const at = +li.dataset.at, now = hour >= at - .05 && hour < at + .95;
      moment ||= now; li.className = now ? "now" : hour >= at + .95 ? "done" : "";
    });
    root.classList.toggle("dark", night > .45);
    // One badge in view at a time: the bar's appears only once the first has left the screen.
    $("#bar").classList.toggle("solid", $("#get").getBoundingClientRect().bottom < 0);
    scene.light?.({ hour, night, dawn: Math.exp(-(((hour - (dawn[0] + dawn[1]) / 2 - .3) / 1.1) ** 2)),
      dusk: Math.exp(-(((hour - (dusk[0] + dusk[1]) / 2) / 1.5) ** 2)), moment });
    if (still || frozen !== null) scene.tick?.(clock());
  }

  const clock = () => frozen !== null ? +frozen : still ? 5400 : performance.now();
  function resize() {
    const box = $(".scene").getBoundingClientRect();
    scene.resize?.({ width: box.width, height: box.height });
    // A new width moves the words, so room is found again; a phone's address bar only changes the height.
    if (innerWidth && innerWidth !== scatteredAt) { scatteredAt = innerWidth; scatter(); }
    update(); scene.tick?.(clock());
  }

  // With `data-scatter`, the figures and the veil drift somewhere new on every visit, clear of the words and, where
  // there is room, of one another. Each part keeps its own numbers for the visit, so a new width does not reshuffle.
  const seeds = $$(".depth, .floor").map(() => 1 + Math.floor(Math.random() * 2147483646));
  let scatteredAt = 0;
  function scatter() {
    if (!("scatter" in body.dataset)) return;
    $$(".depth, .floor").forEach((part, n) => {
      let seed = seeds[n];
      const random = () => (seed = seed * 48271 % 2147483647) / 2147483647;
      const box = part.getBoundingClientRect(), rail = $(".rail");
      const veil = part.querySelector(".veil");
      if (veil) { veil.style.left = `${random() * 40}%`; veil.style.top = `${random() * 44}%`; }
      const words = [...part.querySelectorAll(".card, h2, .sub, .links, .legal")].map(e => e.getBoundingClientRect())
        .map(r => ({ left: r.left - box.left, right: r.right - box.left, top: r.top - box.top, bottom: r.bottom - box.top }));
      // The page comes to rest on its last part, where whatever is fixed to the screen's foot would hide a figure.
      if (part.classList.contains("floor")) for (const fixed of [rail, $(".compass")]) {
        const r = fixed?.getBoundingClientRect();
        if (r && r.bottom > innerHeight * .75) words.push({ left: r.left - box.left, right: r.right - box.left, top: box.height - (innerHeight - r.top), bottom: box.height });
      }
      // A clock standing at the side keeps its strip of the screen.
      const side = rail && rail.offsetWidth < innerWidth / 2 ? innerWidth - rail.getBoundingClientRect().left : 0;
      const placed = [];
      part.querySelectorAll(".figure").forEach(figure => {
        const half = figure.offsetWidth / 2, edge = half + 12; // 12 for the drifting
        let best, bestScore = -Infinity;
        for (let tries = 0; tries < 80; tries++) {
          const x = edge + random() * Math.max(0, box.width - side - 2 * edge), y = edge + random() * Math.max(0, box.height - 2 * edge);
          const hidden = words.reduce((sum, r) => sum + Math.max(0, Math.min(x + edge, r.right) - Math.max(x - edge, r.left)) * Math.max(0, Math.min(y + edge, r.bottom) - Math.max(y - edge, r.top)), 0);
          const room = Math.min(2.4 * half, ...placed.map(p => Math.hypot(x - p.x, y - p.y)));
          const score = room - hidden; // any cover of the words weighs far more than closeness
          if (score > bestScore) { best = { x, y }; bestScore = score; }
          if (!hidden && room >= 2.4 * half) break;
        }
        placed.push(best);
        figure.style.left = `${best.x}px`; figure.style.top = `${best.y}px`;
      });
    });
  }

  // The compass: the direction we look toward at the top, so north points behind us when we look south.
  const compass = $(".compass");
  if (compass) {
    const heading = +compass.dataset.heading;
    compass.querySelector(".rose").setAttribute("transform", `rotate(${-heading})`);
    compass.querySelectorAll("[data-at]").forEach(letter => {
      const angle = (+letter.dataset.at - heading) * Math.PI / 180;
      letter.setAttribute("x", (27 * Math.sin(angle)).toFixed(1)); letter.setAttribute("y", (-27 * Math.cos(angle)).toFixed(1));
      letter.classList.toggle("ahead", (+letter.dataset.at - heading) % 360 === 0);
    });
  }

  scene.setup?.({ scene: $("#scene"), after: $("#after"), parts: $$(".depth"), surface: $("#surface"), ground: $("#ground") });
  $$("[data-figures]").forEach(part => part.dataset.figures.split(" ").filter(Boolean).forEach((spec, n) => {
    const [name, x = 50, y = 50] = spec.split(","), figure = document.createElement("div");
    figure.className = "figure"; figure.style.cssText = `left:${x}%;top:${y}%;animation-delay:${-n * 1.7}s`;
    figure.innerHTML = scene.figure?.(name) ?? ""; part.prepend(figure);
  }));
  resize();
  addEventListener("resize", resize); addEventListener("scroll", update, { passive: true });
  if (!still) {
    let last = 0;
    requestAnimationFrame(function frame(now) {
      if (now - last > 32 && scrollY < $("#after").offsetTop) { last = now; scene.tick?.(clock()); }
      requestAnimationFrame(frame);
    });
  }
})();
