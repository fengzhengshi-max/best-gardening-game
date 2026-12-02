// Sprout Hollow — main.js
// One file, one job: boot the game, run the loop, wire input to the world.
// State machine: title -> play <-> night. Shot mode (?shot=name) freezes
// a deterministic frame for screenshots.

import { CANVAS_W, CANVAS_H, KEYS } from "./config.js";
import { createInput } from "./input.js";
import { createAudio } from "./audio.js";
import {
  createWorld, updateWorld, plotIndexAt, plantAt, waterAt, harvestAt,
  clearAt, buySeed, sellHarvest, endDay, toast,
} from "./world.js";
import { render, sidebarActionAt } from "./render.js";
import { applyShot } from "./shots.js";

const canvas = document.getElementById("game");
canvas.width = CANVAS_W;
canvas.height = CANVAS_H;
const ctx = canvas.getContext("2d");

const params = new URLSearchParams(location.search);
const seed = parseInt(params.get("seed") || "7", 10) || 7;
const shotName = params.get("shot");

const world = createWorld(seed);
const input = createInput(canvas);
const audio = createAudio();

let shotMode = false;
if (shotName) {
  shotMode = applyShot(world, shotName);
  if (shotMode) {
    // Freeze the frame: point the input at the staged cursor, hold still.
    input.mouseX = world.mouse ? world.mouse.x : 640;
    input.mouseY = world.mouse ? world.mouse.y : 300;
    input.mouseDown = !!world.mouseDown;
    render(ctx, world, input, 1200);
    document.title = "Sprout Hollow — shot " + shotName;
  }
}

if (!shotMode) {
  // ---- click handling ------------------------------------------------------
  function handleClick(x, y) {
    audio.unlock();
    if (world.phase === "title") {
      world.phase = "play";
      audio.day();
      return;
    }
    if (world.phase !== "play") return;
    const side = sidebarActionAt(x, y, world);
    if (side) {
      if (side.action === "select") {
        world.selectedCrop = side.crop;
        world.tool = "seed";
        audio.click();
      } else if (side.action === "buy") {
        const r = buySeed(world, side.crop);
        if (r === "bought") { audio.coin(); toast(world, "Bought 1 " + side.crop + " seed."); }
        else { audio.error(); toast(world, "Not enough coins for that seed."); }
      } else if (side.action === "tool") {
        world.tool = side.tool;
        audio.click();
      } else if (side.action === "sell") {
        const v = sellHarvest(world);
        if (v > 0) { audio.coin(); toast(world, "Sold the harvest for " + v + " coins!"); }
        else { audio.error(); toast(world, "Basket is empty — harvest something first."); }
      } else if (side.action === "endday") {
        endDay(world);
        audio.day();
      }
      return;
    }
    const idx = plotIndexAt(world, x, y);
    if (idx < 0) return;
    const p = world.plots[idx];
    if (world.tool === "water") {
      const r = waterAt(world, idx);
      if (r === "watered") audio.water();
      else if (r === "wet") toast(world, "That bed is already soaked.");
      else audio.error();
    } else if (world.tool === "shovel") {
      const r = clearAt(world, idx);
      if (r === "cleared") { audio.weed(); toast(world, "Weed cleared — the bed can grow again."); }
      else { audio.error(); toast(world, "Nothing to dig up here."); }
    } else {
      // Seed tool: ripe crop? harvest it. Empty bed? plant. Else complain.
      if (p.crop && p.stage >= 4) {
        const r = harvestAt(world, idx);
        if (r === "harvested") audio.harvest();
      } else if (p.crop) {
        toast(world, "Still growing — water it and wait for night.");
      } else if (p.weed) {
        toast(world, "A weed is in the way — clear it with the spade (X).");
      } else {
        const r = plantAt(world, idx);
        if (r === "planted") audio.plant();
        else if (r === "noseed") { audio.error(); toast(world, "Out of seeds — buy more in the pouch."); }
        else audio.error();
      }
    }
  }

  // ---- keyboard ------------------------------------------------------------
  function handleKey(k) {
    audio.unlock();
    if (k === KEYS.mute) { world.muted = audio.toggleMute(); return; }
    if (world.phase === "title") {
      if (k === "enter" || k === " ") { world.phase = "play"; audio.day(); }
      return;
    }
    if (world.phase !== "play") return;
    const cropKeys = { [KEYS.seed1]: "radish", [KEYS.seed2]: "carrot", [KEYS.seed3]: "tomato", [KEYS.seed4]: "pumpkin" };
    if (cropKeys[k]) { world.selectedCrop = cropKeys[k]; world.tool = "seed"; audio.click(); return; }
    if (k === KEYS.water) { world.tool = "water"; audio.click(); return; }
    if (k === KEYS.shovel) { world.tool = "shovel"; audio.click(); return; }
    if (k === KEYS.sell) {
      const v = sellHarvest(world);
      if (v > 0) { audio.coin(); toast(world, "Sold the harvest for " + v + " coins!"); }
      else { audio.error(); toast(world, "Basket is empty — harvest something first."); }
      return;
    }
    if (k === KEYS.endDay) { endDay(world); audio.day(); return; }
    if (k === KEYS.restart) {
      const fresh = createWorld(seed);
      Object.assign(world, fresh);
      world.phase = "play";
      toast(world, "A fresh garden — same seed, new luck.");
    }
  }

  // ---- main loop -----------------------------------------------------------
  let last = performance.now();
  function frame(now) {
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    for (const c of input.clicks) handleClick(c.x, c.y);
    for (const k of input.pressed) handleKey(k);
    input.endFrame();
    updateWorld(world, dt);
    render(ctx, world, input, now);
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
}

// Expose the world for play-testing from the console.
window.__world = world;
window.__input = input;
