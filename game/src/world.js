// Sprout Hollow — world.js
// One file, one job: the garden's state and rules. No drawing here.
// Plots, growth, water, seasons, weather, weeds, seeds, sales, score.

import {
  GARDEN, CROPS, CROP_ORDER, SEASONS, SEASON_DAYS, SEASON_INFO,
  START_COINS, START_SEEDS, RAIN_CHANCE, WEED_CHANCE, MAX_WEEDS_PER_NIGHT,
  WINTER_SLOW_CHANCE, STAR_MULTIPLIER,
} from "./config.js";
import { mulberry32, chance, randInt } from "./random.js";

export function plotRect(index) {
  const col = index % GARDEN.cols;
  const row = Math.floor(index / GARDEN.cols);
  return {
    x: GARDEN.x0 + col * (GARDEN.plotW + GARDEN.gapX),
    y: GARDEN.y0 + row * (GARDEN.plotH + GARDEN.gapY),
    w: GARDEN.plotW,
    h: GARDEN.plotH,
    cx: GARDEN.x0 + col * (GARDEN.plotW + GARDEN.gapX) + GARDEN.plotW / 2,
    cy: GARDEN.y0 + row * (GARDEN.plotH + GARDEN.gapY) + GARDEN.plotH / 2,
  };
}

export function seasonOf(day) {
  const idx = Math.floor((day - 1) / SEASON_DAYS) % SEASONS.length;
  return SEASONS[idx];
}

export function dayInSeasonOf(day) {
  return ((day - 1) % SEASON_DAYS) + 1;
}

export function createWorld(seed) {
  const rng = mulberry32(seed);
  const plots = [];
  for (let i = 0; i < GARDEN.cols * GARDEN.rows; i++) {
    plots.push({ crop: null, stage: 0, moisture: 0, weed: false, justGrew: 0 });
  }
  return {
    seed,
    rng,
    phase: "title",            // title | play | night
    nightT: 0,                 // countdown while the night overlay shows
    day: 1,
    coins: START_COINS,
    earned: 0,                 // coins ever earned (score input)
    harvested: 0,              // crops ever harvested (score input)
    seeds: { ...START_SEEDS },
    basket: { radish: 0, carrot: 0, tomato: 0, pumpkin: 0 },
    plots,
    tool: "seed",
    selectedCrop: "radish",
    weather: "sunny",          // weather of the current day
    rainedLastNight: false,
    effects: [],               // particles + floating texts
    toasts: [],                // { text, life }
    nightReport: null,         // { grew, rained, weeds, stalled } shown at dawn
    muted: false,
  };
}

// --- derived values -------------------------------------------------------

export function currentSeason(world) {
  return seasonOf(world.day);
}

export function starCropOf(world) {
  return SEASON_INFO[currentSeason(world)].star;
}

export function sellPrice(world, cropId) {
  const base = CROPS[cropId].sell;
  return cropId === starCropOf(world) ? base * STAR_MULTIPLIER : base;
}

export function basketValue(world) {
  let v = 0;
  for (const id of CROP_ORDER) v += world.basket[id] * sellPrice(world, id);
  return v;
}

export function scoreOf(world) {
  return world.earned + world.harvested * 5;
}

// --- small helpers ----------------------------------------------------------

function toast(world, text) {
  world.toasts.push({ text, life: 2.6 });
  if (world.toasts.length > 3) world.toasts.shift();
}

function burst(world, x, y, kind, n) {
  for (let i = 0; i < (n || 10); i++) {
    const a = world.rng() * Math.PI * 2;
    const sp = 30 + world.rng() * 70;
    world.effects.push({
      kind, x, y,
      vx: Math.cos(a) * sp, vy: Math.sin(a) * sp - 40,
      life: 0.6 + world.rng() * 0.5, maxLife: 1,
      size: 3 + world.rng() * 4,
    });
  }
}

function floatText(world, x, y, text, color) {
  world.effects.push({ kind: "text", x, y, vx: 0, vy: -34, life: 1.1, maxLife: 1.1, text, color: color || "#2e7d32", size: 18 });
}

// --- player actions ---------------------------------------------------------

export function plotIndexAt(world, x, y) {
  for (let i = 0; i < world.plots.length; i++) {
    const r = plotRect(i);
    if (x >= r.x && x <= r.x + r.w && y >= r.y && y <= r.y + r.h) return i;
  }
  return -1;
}

export function plantAt(world, index) {
  const p = world.plots[index];
  if (!p || p.crop || p.weed) return "blocked";
  const id = world.selectedCrop;
  if (world.seeds[id] <= 0) return "noseed";
  if (world.coins < 0) return "blocked";
  world.seeds[id] -= 1;
  p.crop = id;
  p.stage = 0;
  p.moisture = Math.max(p.moisture, 1); // freshly sown soil is damp
  const r = plotRect(index);
  burst(world, r.cx, r.cy + 18, "leaf", 8);
  floatText(world, r.cx, r.cy - 20, CROPS[id].name + " sown", "#2e7d32");
  return "planted";
}

export function waterAt(world, index) {
  const p = world.plots[index];
  if (!p) return "blocked";
  if (p.moisture >= 2) return "wet";
  p.moisture += 1;
  const r = plotRect(index);
  burst(world, r.cx, r.cy, "drop", 12);
  return "watered";
}

export function harvestAt(world, index) {
  const p = world.plots[index];
  if (!p || !p.crop || p.stage < 4) return "blocked";
  const id = p.crop;
  world.basket[id] += 1;
  world.harvested += 1;
  p.crop = null;
  p.stage = 0;
  const r = plotRect(index);
  burst(world, r.cx, r.cy, "star", 12);
  floatText(world, r.cx, r.cy - 20, "+1 " + CROPS[id].name, "#b26a00");
  return "harvested";
}

export function clearAt(world, index) {
  const p = world.plots[index];
  if (!p || !p.weed) return "blocked";
  p.weed = false;
  const r = plotRect(index);
  burst(world, r.cx, r.cy, "leaf", 8);
  return "cleared";
}

export function buySeed(world, cropId) {
  const cost = CROPS[cropId].seedCost;
  if (world.coins < cost) return "poor";
  world.coins -= cost;
  world.seeds[cropId] += 1;
  return "bought";
}

export function sellHarvest(world) {
  const value = basketValue(world);
  if (value <= 0) return 0;
  world.coins += value;
  world.earned += value;
  for (const id of CROP_ORDER) world.basket[id] = 0;
  return value;
}

// --- the night: growth, weather, weeds -------------------------------------

export function endDay(world) {
  if (world.phase !== "play") return null;
  const season = currentSeason(world);
  const rained = chance(world.rng, RAIN_CHANCE);
  let grew = 0;
  let stalled = 0;
  for (const p of world.plots) {
    if (p.weed) continue;
    if (rained) p.moisture = 2;
    if (!p.crop) { if (p.moisture > 0) p.moisture -= 1; continue; }
    if (p.stage >= 4) { if (p.moisture > 0) p.moisture -= 1; continue; }
    if (p.moisture <= 0) { stalled += 1; continue; }
    if (season === "winter" && chance(world.rng, WINTER_SLOW_CHANCE)) {
      stalled += 1;
      p.moisture -= 1;
      continue;
    }
    p.stage += 1;
    p.moisture -= 1;
    p.justGrew = 1;
    grew += 1;
  }
  // Weeds creep in overnight.
  let weeds = 0;
  for (let tries = 0; tries < 24 && weeds < MAX_WEEDS_PER_NIGHT; tries++) {
    const i = randInt(world.rng, 0, world.plots.length - 1);
    const p = world.plots[i];
    if (!p.weed && chance(world.rng, WEED_CHANCE)) { p.weed = true; weeds += 1; }
  }
  world.day += 1;
  world.weather = rained ? "rainy" : "sunny";
  world.rainedLastNight = rained;
  world.nightReport = { grew, stalled, rained, weeds, season: currentSeason(world) };
  world.phase = "night";
  world.nightT = 1.6;
  return world.nightReport;
}

// --- per-frame update (particles, toasts, night timer) ----------------------

export function updateWorld(world, dt) {
  for (const e of world.effects) {
    e.life -= dt;
    e.x += e.vx * dt;
    e.y += e.vy * dt;
    if (e.kind === "drop") e.vy += 260 * dt;
    if (e.kind === "leaf" || e.kind === "star") e.vy += 60 * dt;
  }
  world.effects = world.effects.filter((e) => e.life > 0);
  for (const t of world.toasts) t.life -= dt;
  world.toasts = world.toasts.filter((t) => t.life > 0);
  for (const p of world.plots) p.justGrew = 0;
  if (world.phase === "night") {
    world.nightT -= dt;
    if (world.nightT <= 0) {
      world.phase = "play";
      const r = world.nightReport;
      if (r) {
        if (r.rained) toast(world, "Rain fell overnight — every bed is soaked.");
        else if (r.grew > 0) toast(world, r.grew + (r.grew === 1 ? " crop grew" : " crops grew") + " overnight.");
        if (r.weeds > 0) toast(world, r.weeds + (r.weeds === 1 ? " weed sprouted" : " weeds sprouted") + " — clear them with the spade.");
        if (r.grew === 0 && r.stalled > 0) toast(world, "Thirsty crops stalled — water them before dusk.");
      }
    }
  }
}

export { toast };
