/* ==========================================================================
   Project 3: Milky Way case study
   1. Helpers and theme
   2. Playable stage (planets, audio, loop)
   3. Feature tabs
   4. Colour swatches
   5. Planet note bars
   6. Side nav and progress bar
   ========================================================================== */

/* ---------- 1. Helpers and theme ---------- */
const $ = (s) => document.querySelector(s);
const $$ = (s) => [...document.querySelectorAll(s)];

const root = document.documentElement;
const reduce = matchMedia("(prefers-reduced-motion:reduce)").matches;

// Restore the saved theme
try {
  const saved = localStorage.getItem("anvi-theme");
  if (saved) root.dataset.theme = saved;
} catch (e) {}

// Switch between light and dark
$("#th").onclick = () => {
  const isDark = root.dataset.theme
    ? root.dataset.theme === "dark"
    : matchMedia("(prefers-color-scheme:dark)").matches;

  root.dataset.theme = isDark ? "light" : "dark";

  try {
    localStorage.setItem("anvi-theme", root.dataset.theme);
  } catch (e) {}
};

// Escape HTML so code samples show as text
const esc = (s) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");

/* ---------- 2. Playable stage ---------- */
const bodies = [
  { id: "mercury", n: "Mercury", c: "#9e9c98", note: "G3", f: 196.0, s: 0.66 },
  { id: "venus", n: "Venus", c: "#e8c27a", note: "A3", f: 220.0, s: 0.82 },
  { id: "earth", n: "Earth", c: "#328bd0", note: "C4", f: 261.63, s: 0.86 },
  { id: "mars", n: "Mars", c: "#d96548", note: "D4", f: 293.66, s: 0.72 },
  { id: "jupiter", n: "Jupiter", c: "#d9a66f", note: "E4", f: 329.63, s: 1 },
  { id: "saturn", n: "Saturn", c: "#e5cc91", note: "G4", f: 392.0, s: 0.94 },
  { id: "uranus", n: "Uranus", c: "#9de5e5", note: "A4", f: 440.0, s: 0.8 },
  { id: "neptune", n: "Neptune", c: "#4668d6", note: "C5", f: 523.25, s: 0.78 },
];

const sky = $("#sky");
const stage = $("#stage");
const loopState = $("#loopState");
const active = {};
const cells = {};
const stars = [];

// Twinkling background stars
for (let i = 0; i < 46; i++) {
  const star = document.createElement("span");
  star.className = "star";

  const size = 1 + Math.random() * 2;
  star.style.cssText = `left:${Math.random() * 100}%;top:${Math.random() * 100}%;width:${size}px;height:${size}px;--t:${3 + Math.random() * 4}s;--d:${-Math.random() * 6}s`;

  stage.appendChild(star);
  stars.push(star);
}

// Flash a few random stars in a planet's colour
function flash(colour) {
  for (let n = 0; n < 6; n++) {
    const star = stars[Math.floor(Math.random() * stars.length)];
    star.style.background = colour;
    star.style.boxShadow = `0 0 6px 1px ${colour}`;

    setTimeout(() => {
      star.style.background = "";
      star.style.boxShadow = "";
    }, 450);
  }
}

// Build one planet (or the Sun) button with its label
function makeCell(o) {
  const cell = document.createElement("div");
  cell.className = "cell" + (o.sun ? " sun-cell" : "");

  const btn = document.createElement("button");
  btn.type = "button";
  btn.className = "body-btn";
  btn.style.setProperty("--c", o.c);
  btn.style.setProperty("--s", o.s || 1);
  btn.setAttribute("aria-label", o.sun ? "Sun: start or stop the loop" : `${o.n}, plays ${o.note}`);
  if (!o.sun) btn.setAttribute("aria-pressed", "false");

  const label = document.createElement("div");
  label.className = "nm";
  label.innerHTML = `<em>${o.n}</em>${o.sun ? "Start / stop" : o.note}`;

  cell.append(btn, label);
  sky.appendChild(cell);

  return { c: cell, b: btn };
}

// Audio is created on the first tap, because browsers block autoplay
let ctx = null;

function audio() {
  if (!ctx) {
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return null;
    ctx = new AudioCtx();
  }
  if (ctx.state === "suspended") ctx.resume();
  return ctx;
}

function tone(freq, duration) {
  const a = audio();
  if (!a) return;

  const t = a.currentTime;
  const osc = a.createOscillator();
  const gain = a.createGain();

  osc.type = "triangle";
  osc.frequency.value = freq;

  gain.gain.setValueAtTime(0.0001, t);
  gain.gain.exponentialRampToValueAtTime(0.28, t + 0.02);
  gain.gain.exponentialRampToValueAtTime(0.0001, t + duration);

  osc.connect(gain);
  gain.connect(a.destination);
  osc.start(t);
  osc.stop(t + duration + 0.05);
}

// Three rings spreading out from a planet
function ripple(body) {
  const { c, b: btn } = cells[body.id];

  for (let k = 0; k < 3; k++) {
    const ring = document.createElement("span");
    ring.className = "ring";
    ring.style.setProperty("--c", body.c);
    ring.style.animationDelay = k * 0.25 + "s";
    ring.style.width = btn.offsetWidth + "px";
    ring.style.top = btn.offsetTop + "px";

    c.appendChild(ring);
    ring.addEventListener("animationend", () => ring.remove());
  }

  flash(body.c);
}

function play(body) {
  tone(body.f, 0.45);
  ripple(body);
}

// Create the Sun first, then the planets
const sun = makeCell({ sun: true, n: "Sun", c: "#ffd83d" });

bodies.forEach((body) => {
  cells[body.id] = makeCell(body);

  cells[body.id].b.addEventListener("click", () => {
    const on = !active[body.id];
    active[body.id] = on;
    cells[body.id].b.classList.toggle("on", on);
    cells[body.id].b.setAttribute("aria-pressed", String(on));
    if (on) play(body);
  });
});

// The Sun starts and stops the loop
let timer = null;
let step = 0;

sun.b.addEventListener("click", () => {
  audio();

  if (timer) {
    clearInterval(timer);
    timer = null;
    sun.c.classList.remove("playing");
    loopState.textContent = "Loop stopped";
    return;
  }

  const anyOn = bodies.some((body) => active[body.id]);
  step = 0;

  timer = setInterval(() => {
    const body = bodies[step % bodies.length];
    if (active[body.id]) play(body);
    step++;
  }, 250);

  sun.c.classList.add("playing");
  loopState.textContent = anyOn ? "Looping" : "Looping, switch a planet on";
});

/* ---------- 3. Feature tabs ---------- */
const FEATURES = [
  {
    t: "Tap a planet",
    h: "Note, ripples and on/off",
    what: "A tap plays the planet's note, draws ripples and switches the planet on or off for the loop. Planets that are on keep a glow, so a child can see which ones will play.",
    how: "Each planet is an SVG circle with a click listener. It plays the note, draws the ripples, and adds or removes the planet from a Set of active planets.",
    code: `// browsers need a tap before audio can start
planet.addEventListener("click", async (event) => {
  await Tone.start();
  synth.triggerAttackRelease(noteFor(id), "8n");
  ripplePlanet(planet);
  // add or remove the planet from activePlanets
});`,
  },
  {
    t: "Pitch from your tap",
    h: "Where you tap sets the height",
    what: "Tap the top of a planet for a higher note and the bottom for a lower one. Each planet remembers its own offset, and the loop uses it too.",
    how: "The tap position is converted into SVG coordinates and then into a number from 0 (top) to 1 (bottom). That becomes an offset of -2 to +2 notes along the scale.",
    code: `const svgPoint = point.matrixTransform(sky.getScreenCTM().inverse());
const fraction = (svgPoint.y - (cy - r)) / (2 * r);  // 0 = top, 1 = bottom
planetOffset[id] = Math.round((0.5 - height) * 4);   // -2 ... +2`,
  },
  {
    t: "Pitch panel",
    h: "Lower, Higher and five dots",
    what: "The panel along the bottom moves every planet up or down together, then plays a short preview note so the change can be heard straight away.",
    how: "The state is one number, pitchStep, from -2 to +2. Each step moves a note three places along the pentatonic scale, which keeps everything in key. Lower, Higher and each dot call the same function.",
    code: `function noteFor(id) {
  let index = planetBase[id] + planetOffset[id] + pitchStep * 3;
  index = Math.max(0, Math.min(scale.length - 1, index));
  return scale[index];
}`,
  },
  {
    t: "Ripples",
    h: "Rings in each planet's colour",
    what: "Three rings spread out from the planet and fade, in that planet's colour.",
    how: "ripplePlanet() creates three SVG circles, each starting 0.25 seconds after the last. A CSS animation scales and fades them, and each ring removes itself when it ends. The colour is read from a CSS custom property, --glow-halo, set once on each planet.",
    code: "",
  },
  {
    t: "Twinkling stars",
    h: "A background that listens",
    what: "Whenever a planet plays, a handful of stars flash in that planet's colour. The glow stays small and tight so the background stays calm. Try it in the sky above.",
    how: "Seventy small stars are created in JavaScript with random positions, sizes and twinkle speeds.",
    code: "",
  },
  {
    t: "Intro and audio",
    h: "A sound warning, then a tap to start",
    what: "A pop-up opens on load to warn the grown-up that the instrument makes noise.",
    how: "A native dialog element holds the warning. Browsers block audio until the user does something, so every tap calls Tone.start() before playing.",
    code: "",
  },
];

function showFeature(i) {
  const f = FEATURES[i];

  $("#sol").innerHTML = `
    <h4>${f.h}</h4>
    <h5>What it does</h5>
    <p>${f.what}</p>
    <h5>How it works</h5>
    <p>${f.how}</p>
    ${f.code ? `<pre>${esc(f.code)}</pre>` : ""}`;

  $$("#tabs button").forEach((b, j) => {
    b.classList.toggle("on", j === i);
    b.setAttribute("aria-pressed", String(j === i));
  });
}

$("#tabs").innerHTML = FEATURES.map(
  (f, i) => `<button type="button" data-i="${i}">${i + 1}. ${f.t}</button>`
).join("");

$("#tabs").addEventListener("click", (e) => {
  const b = e.target.closest("button");
  if (b) showFeature(+b.dataset.i);
});

showFeature(0);

/* ---------- 4. Colour swatches ---------- */
// [name, colour, used for, text colour]
const SWATCHES = [
  ["Space", "#171419", "Page background", "#f0f6f0"],
  ["Light", "#f0f6f0", "Main text", "#171419"],
  ["Purple", "#d372f6", "Buttons and links", "#171419"],
  ["Yellow", "#ffd83d", "Number badges and headings", "#171419"],
  ["Pitch blue", "#9fb2ff", "Pitch dots and line", "#171419"],
];

$("#sw").innerHTML = SWATCHES.map(
  (s) => `<button type="button" style="--c:${s[1]};--k:${s[3]}" data-c="${s[1]}">${s[0]}<small>${s[1]}</small><small>${s[2]}</small></button>`
).join("");

// Click a swatch to copy its hex code
$("#sw").addEventListener("click", (e) => {
  const b = e.target.closest("button");
  if (!b) return;

  const colour = b.dataset.c;

  try {
    navigator.clipboard.writeText(colour).then(
      () => {
        $("#copied").textContent = "Copied " + colour;
      },
      () => {
        $("#copied").textContent = colour;
      }
    );
  } catch (err) {
    $("#copied").textContent = colour;
  }
});

/* ---------- 5. Planet note bars ---------- */
const maxFreq = 523.25;

$("#bars").innerHTML =
  '<p class="eb">Note frequency by planet</p>' +
  bodies
    .map(
      (b) => `
    <div class="br">
      <span>${b.n}</span>
      <div class="bt"><i style="--c:${b.c};--w:${(b.f / maxFreq) * 100}%"></i></div>
      <b>${b.note} · ${b.f.toFixed(2)} Hz</b>
    </div>`
    )
    .join("");

/* ---------- 6. Side nav and progress bar ---------- */
// Build the side nav from each section's data-t
$("#side").innerHTML = $$(".sx")
  .map((s, i) => {
    s.id = "s" + i;
    return `<button class="${i ? "" : "on"}" data-s="${i}">${s.dataset.t}</button>`;
  })
  .join("");

$("#side").addEventListener("click", (e) => {
  const b = e.target.closest("[data-s]");
  if (b) $("#s" + b.dataset.s).scrollIntoView({ behavior: reduce ? "auto" : "smooth" });
});

// Highlight the section currently in view
const spy = new IntersectionObserver(
  (entries) =>
    entries.forEach((entry) => {
      if (entry.isIntersecting) {
        $$("#side button").forEach((b) => b.classList.toggle("on", "s" + b.dataset.s === entry.target.id));
      }
    }),
  { rootMargin: "-35% 0px -60% 0px" }
);

$$(".sx").forEach((s) => spy.observe(s));

// Reading progress bar
addEventListener(
  "scroll",
  () => {
    const max = Math.max(1, document.documentElement.scrollHeight - innerHeight);
    $("#pg").style.width = (scrollY / max) * 100 + "%";
  },
  { passive: true }
);