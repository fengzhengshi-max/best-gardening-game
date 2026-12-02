// Sprout Hollow — shots.js
// One file, one job: deterministic screenshot setups.
// Each shot builds a real game state (no fake pixels): the same code path
// the player uses, driven to a chosen moment, then frozen for the camera.

import { CROPS, CROP_ORDER } from "./config.js";
import { plotRect } from "./world.js";

// A lush mid-game garden: every crop at a different stage, the can in hand,
// full inventories, the calendar mid-spring. This is the cover.
function cover(world) {
  world.phase = "play";
  world.day = 3;
  world.coins = 86;
  world.earned = 74;
  world.harvested = 9;
  world.seeds = { radish: 5, carrot: 6, tomato: 3, pumpkin: 2 };
  world.basket = { radish: 2, carrot: 1, tomato: 1, pumpkin: 0 };
  world.tool = "water";
  world.selectedCrop = "tomato";
  const layout = [
    // [plot, crop, stage, moisture]
    [0, "radish", 4, 2], [1, "radish", 2, 1], [2, "carrot", 3, 2],
    [3, "carrot", 1, 1], [4, "tomato", 4, 2], [5, "tomato", 2, 0],
    [6, "pumpkin", 3, 2], [7, "pumpkin", 1, 1], [8, "radish", 3, 2],
    [9, "carrot", 4, 2], [10, "tomato", 3, 1], [11, "pumpkin", 2, 2],
    [12, "radish", 1, 0], [13, "carrot", 2, 2], [14, "tomato", 1, 1],
    [15, "pumpkin", 4, 2], [16, "radish", 0, 1], [17, "carrot", 0, 1],
    [18, "tomato", 4, 1], [19, "pumpkin", 0, 2], [20, "radish", 2, 2],
    [21, "carrot", 3, 0], [22, "tomato", 2, 2], [23, "pumpkin", 3, 1],
  ];
  for (const [i, crop, stage, moisture] of layout) {
    const p = world.plots[i];
    p.crop = crop; p.stage = stage; p.moisture = moisture; p.weed = false;
  }
  world.plots[5].weed = true;
  // A watering burst mid-air over a thirsty bed, can in hand.
  const r = plotRect(5);
  for (let i = 0; i < 10; i++) {
    world.effects.push({
      kind: "drop", x: r.cx - 20 + i * 5, y: r.cy - 40 + (i % 3) * 12,
      vx: 0, vy: 40, life: 10, maxLife: 10, size: 5,
    });
  }
  world.gardenerX = 640;
  world.mouse = { x: r.cx, y: r.cy };
}

// Watering in action: a half-grown garden, can pouring, droplets flying.
function water(world) {
  world.phase = "play";
  world.day = 2;
  world.coins = 41;
  world.earned = 18;
  world.harvested = 2;
  world.seeds = { radish: 4, carrot: 5, tomato: 2, pumpkin: 1 };
  world.basket = { radish: 1, carrot: 0, tomato: 0, pumpkin: 0 };
  world.tool = "water";
  world.selectedCrop = "carrot";
  const layout = [
    [0, "radish", 1, 1], [1, "radish", 2, 0], [2, "carrot", 1, 1],
    [3, "carrot", 2, 0], [4, "tomato", 1, 2], [5, "tomato", 0, 1],
    [6, "pumpkin", 1, 1], [7, "pumpkin", 0, 0], [8, "radish", 2, 2],
    [9, "carrot", 1, 0], [10, "tomato", 2, 1], [11, "pumpkin", 1, 2],
  ];
  for (const [i, crop, stage, moisture] of layout) {
    const p = world.plots[i];
    p.crop = crop; p.stage = stage; p.moisture = moisture; p.weed = false;
  }
  const r = plotRect(3);
  for (let i = 0; i < 14; i++) {
    world.effects.push({
      kind: "drop", x: r.cx - 30 + i * 5, y: r.cy - 46 + (i % 4) * 11,
      vx: 0, vy: 50, life: 10, maxLife: 10, size: 5,
    });
  }
  world.gardenerX = r.cx + 40;
  world.mouse = { x: r.cx, y: r.cy };
  world.mouseDown = true;
}

// Harvest morning: ripe pumpkins and tomatoes, a full basket, coins jumping.
function harvest(world) {
  world.phase = "play";
  world.day = 6;
  world.coins = 148;
  world.earned = 166;
  world.harvested = 21;
  world.seeds = { radish: 8, carrot: 5, tomato: 4, pumpkin: 3 };
  world.basket = { radish: 4, carrot: 3, tomato: 2, pumpkin: 1 };
  world.tool = "seed";
  world.selectedCrop = "pumpkin";
  const layout = [
    [0, "pumpkin", 4, 1], [1, "tomato", 4, 2], [2, "tomato", 4, 1],
    [3, "pumpkin", 4, 2], [4, "carrot", 4, 1], [5, "radish", 4, 2],
    [6, "pumpkin", 3, 2], [7, "tomato", 3, 1], [8, "carrot", 4, 2],
    [9, "radish", 4, 1], [10, "pumpkin", 4, 1], [11, "tomato", 4, 2],
    [12, "carrot", 2, 1], [13, "radish", 1, 2], [14, "tomato", 2, 2],
    [15, "pumpkin", 2, 1], [16, "carrot", 3, 2], [17, "radish", 3, 1],
  ];
  for (const [i, crop, stage, moisture] of layout) {
    const p = world.plots[i];
    p.crop = crop; p.stage = stage; p.moisture = moisture; p.weed = false;
  }
  const r = plotRect(0);
  for (let i = 0; i < 8; i++) {
    world.effects.push({
      kind: "star", x: r.cx - 44 + (i % 4) * 28, y: r.cy + 8 + Math.floor(i / 4) * 18,
      vx: 0, vy: -10, life: 10, maxLife: 10, size: 6,
    });
  }
  world.effects.push({ kind: "text", x: r.cx, y: r.cy + 52, vx: 0, vy: 0, life: 10, maxLife: 10, text: "+1 Pumpkin", color: "#b26a00", size: 18 });
  world.gardenerX = 700;
  world.mouse = { x: r.cx, y: r.cy };
}

// Autumn: golden light, the pumpkin star-crop banner, a mature autumn garden.
function autumn(world) {
  world.phase = "play";
  world.day = 12; // autumn, day 2 of the season
  world.coins = 214;
  world.earned = 268;
  world.harvested = 34;
  world.seeds = { radish: 6, carrot: 4, tomato: 3, pumpkin: 5 };
  world.basket = { radish: 2, carrot: 2, tomato: 1, pumpkin: 2 };
  world.tool = "seed";
  world.selectedCrop = "pumpkin";
  const layout = [
    [0, "pumpkin", 4, 2], [1, "pumpkin", 3, 1], [2, "pumpkin", 4, 1],
    [3, "tomato", 4, 2], [4, "tomato", 3, 1], [5, "carrot", 4, 2],
    [6, "carrot", 3, 2], [7, "radish", 4, 1], [8, "radish", 2, 2],
    [9, "pumpkin", 2, 2], [10, "tomato", 2, 1], [11, "carrot", 4, 1],
    [12, "pumpkin", 1, 2], [13, "radish", 3, 1], [14, "tomato", 1, 2],
    [15, "carrot", 2, 1], [16, "pumpkin", 4, 2], [17, "tomato", 4, 1],
    [18, "radish", 4, 2], [19, "carrot", 1, 2], [20, "pumpkin", 3, 1],
    [21, "tomato", 3, 2], [22, "carrot", 4, 2], [23, "radish", 0, 1],
  ];
  for (const [i, crop, stage, moisture] of layout) {
    const p = world.plots[i];
    p.crop = crop; p.stage = stage; p.moisture = moisture; p.weed = false;
  }
  // No toast here: the HUD already names the autumn star crop, and a toast
  // pill would sit on top of the first row's crop labels.
  world.gardenerX = 620;
  world.mouse = { x: 640, y: 300 };
}

export const SHOTS = { cover, water, harvest, autumn };

export function applyShot(world, name) {
  const fn = SHOTS[name];
  if (!fn) return false;
  fn(world);
  return true;
}

// Keep the seeded RNG honest: shot layouts never consume it, so two runs
// of the same shot render the same frame.
export function shotNames() {
  return Object.keys(SHOTS);
}
