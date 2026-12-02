// Sprout Hollow — render.js
// One file, one job: everything the player sees, drawn on one canvas.
// Beds, crops at every stage, the gardener with her watering can, HUD,
// the season calendar, the seed and harvest inventories. No game logic.

import {
  CANVAS_W, CANVAS_H, HUD_H, SIDE_W, BOTTOM_H, GARDEN, CROPS, CROP_ORDER,
  SEASONS, SEASON_DAYS, SEASON_INFO, PALETTE,
} from "./config.js";
import {
  plotRect, plotIndexAt, currentSeason, dayInSeasonOf, starCropOf, sellPrice,
  basketValue, scoreOf,
} from "./world.js";

// Sidebar button geometry, shared with main.js hit-testing.
export const SIDE = {
  x: 16, w: SIDE_W - 32,
  seedY: 116, seedRowH: 46, seedGap: 6,
  waterY: 336, toolH: 42,
  spadeY: 386,
  basketY: 452,
  sellY: 560, sellH: 38,
  endDayY: 612, endDayH: 48,
};

export function sidebarActionAt(x, y, world) {
  if (x < SIDE.x || x > SIDE.x + SIDE.w) return null;
  // Seed rows: click the row to select, click its right half to buy one.
  for (let i = 0; i < CROP_ORDER.length; i++) {
    const ry = SIDE.seedY + i * (SIDE.seedRowH + SIDE.seedGap);
    if (y >= ry && y <= ry + SIDE.seedRowH) {
      const id = CROP_ORDER[i];
      if (x > SIDE.x + SIDE.w - 58) return { action: "buy", crop: id };
      return { action: "select", crop: id };
    }
  }
  if (y >= SIDE.waterY && y <= SIDE.waterY + SIDE.toolH) return { action: "tool", tool: "water" };
  if (y >= SIDE.spadeY && y <= SIDE.spadeY + SIDE.toolH) return { action: "tool", tool: "shovel" };
  if (y >= SIDE.sellY && y <= SIDE.sellY + SIDE.sellH) return { action: "sell" };
  if (y >= SIDE.endDayY && y <= SIDE.endDayY + SIDE.endDayH) return { action: "endday" };
  return null;
}

export function endDayRect() {
  return { x: SIDE.x, y: SIDE.endDayY, w: SIDE.w, h: SIDE.endDayH };
}

// --- tiny drawing helpers ---------------------------------------------------

function rr(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function ellipse(ctx, x, y, rx, ry) {
  ctx.beginPath();
  ctx.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2);
  ctx.fill();
}

function leaf(ctx, x, y, len, ang, color) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(ang);
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.ellipse(len / 2, 0, len / 2, len / 5, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function droplet(ctx, x, y, s, color) {
  ctx.fillStyle = color || "#4aa8e0";
  ctx.beginPath();
  ctx.moveTo(x, y - s);
  ctx.quadraticCurveTo(x + s * 0.8, y + s * 0.2, x, y + s);
  ctx.quadraticCurveTo(x - s * 0.8, y + s * 0.2, x, y - s);
  ctx.fill();
}

// --- crop drawing: one recognisable silhouette per crop, per stage ----------

function drawCrop(ctx, cropId, stage, x, y, s) {
  const c = CROPS[cropId];
  const gy = y + s * 0.42; // ground line inside the plot
  ctx.save();
  if (stage === 0) {
    // Seeds: three little dots in a row.
    ctx.fillStyle = "#8a6b46";
    for (let i = -1; i <= 1; i++) ellipse(ctx, x + i * s * 0.16, gy, s * 0.05, s * 0.04);
    ctx.restore();
    return;
  }
  if (cropId === "radish") {
    if (stage === 1) { leaf(ctx, x, gy, s * 0.22, -1.1, c.leaf); leaf(ctx, x, gy, s * 0.22, -0.4, c.leaf); }
    if (stage === 2) { for (const a of [-1.3, -0.8, -0.3, 0.2]) leaf(ctx, x, gy, s * 0.3, a, c.leaf); }
    if (stage === 3) {
      for (const a of [-1.4, -0.9, -0.4, 0.1, 0.6]) leaf(ctx, x, gy, s * 0.32, a, c.leaf);
      ctx.fillStyle = c.fruit; ellipse(ctx, x, gy - s * 0.02, s * 0.13, s * 0.1);
    }
    if (stage === 4) {
      for (const a of [-1.5, -1.0, -0.5, 0.0, 0.5, 1.0]) leaf(ctx, x, gy - s * 0.1, s * 0.36, a, c.leaf);
      ctx.fillStyle = c.fruit; ellipse(ctx, x, gy + s * 0.04, s * 0.24, s * 0.22);
      ctx.fillStyle = "rgba(255,255,255,0.35)"; ellipse(ctx, x - s * 0.08, gy - s * 0.02, s * 0.06, s * 0.08);
    }
  } else if (cropId === "carrot") {
    if (stage === 1) { leaf(ctx, x, gy, s * 0.2, -1.2, c.leaf); leaf(ctx, x, gy, s * 0.2, -0.3, c.leaf); }
    if (stage === 2) { for (const a of [-1.4, -0.9, -0.4, 0.1]) leaf(ctx, x, gy, s * 0.3, a, c.leaf); }
    if (stage === 3) {
      for (const a of [-1.5, -1.0, -0.5, 0.0, 0.5]) leaf(ctx, x, gy, s * 0.34, a, c.leaf);
      ctx.fillStyle = c.fruit;
      ctx.beginPath(); ctx.moveTo(x - s * 0.09, gy); ctx.lineTo(x + s * 0.09, gy); ctx.lineTo(x, gy + s * 0.2); ctx.closePath(); ctx.fill();
    }
    if (stage === 4) {
      for (const a of [-1.6, -1.1, -0.6, -0.1, 0.4, 0.9]) leaf(ctx, x, gy - s * 0.06, s * 0.38, a, c.leaf);
      ctx.fillStyle = c.fruit;
      ctx.beginPath(); ctx.moveTo(x - s * 0.15, gy); ctx.lineTo(x + s * 0.15, gy); ctx.lineTo(x, gy + s * 0.34); ctx.closePath(); ctx.fill();
      ctx.strokeStyle = "#c85f10"; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.moveTo(x - s * 0.07, gy + s * 0.1); ctx.lineTo(x + s * 0.07, gy + s * 0.1); ctx.stroke();
    }
  } else if (cropId === "tomato") {
    if (stage === 1) { leaf(ctx, x, gy, s * 0.2, -1.1, c.leaf); leaf(ctx, x, gy, s * 0.2, -0.5, c.leaf); }
    if (stage === 2) {
      ctx.strokeStyle = c.leaf; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.moveTo(x, gy); ctx.lineTo(x, gy - s * 0.3); ctx.stroke();
      for (const a of [-1.2, -0.4, 0.4, 1.2]) leaf(ctx, x, gy - s * 0.22, s * 0.24, a, c.leaf);
    }
    if (stage === 3) {
      ctx.strokeStyle = c.leaf; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.moveTo(x, gy); ctx.lineTo(x, gy - s * 0.36); ctx.stroke();
      for (const a of [-1.3, -0.6, 0.1, 0.8, 1.4]) leaf(ctx, x, gy - s * 0.26, s * 0.26, a, c.leaf);
      ctx.fillStyle = "#7fae4e";
      ellipse(ctx, x - s * 0.16, gy - s * 0.14, s * 0.09, s * 0.09);
      ellipse(ctx, x + s * 0.15, gy - s * 0.2, s * 0.09, s * 0.09);
    }
    if (stage === 4) {
      ctx.strokeStyle = c.leaf; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.moveTo(x, gy); ctx.lineTo(x, gy - s * 0.4); ctx.stroke();
      for (const a of [-1.4, -0.7, 0.0, 0.7, 1.4]) leaf(ctx, x, gy - s * 0.3, s * 0.28, a, c.leaf);
      ctx.fillStyle = c.fruit;
      ellipse(ctx, x - s * 0.18, gy - s * 0.12, s * 0.13, s * 0.13);
      ellipse(ctx, x + s * 0.16, gy - s * 0.2, s * 0.13, s * 0.13);
      ellipse(ctx, x, gy - s * 0.06, s * 0.12, s * 0.12);
      ctx.fillStyle = "rgba(255,255,255,0.4)"; ellipse(ctx, x - s * 0.21, gy - s * 0.16, s * 0.04, s * 0.04);
    }
  } else if (cropId === "pumpkin") {
    if (stage === 1) { leaf(ctx, x, gy, s * 0.24, -1.0, c.leaf); leaf(ctx, x, gy, s * 0.24, -0.2, c.leaf); }
    if (stage === 2) {
      for (const a of [-1.4, -0.9, -0.4, 0.1, 0.6]) leaf(ctx, x, gy, s * 0.3, a, c.leaf);
      ctx.strokeStyle = c.leaf; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.moveTo(x, gy); ctx.quadraticCurveTo(x + s * 0.3, gy - s * 0.1, x + s * 0.34, gy + s * 0.06); ctx.stroke();
    }
    if (stage === 3) {
      for (const a of [-1.5, -1.0, -0.5, 0.0, 0.5, 1.0]) leaf(ctx, x, gy, s * 0.32, a, c.leaf);
      ctx.fillStyle = "#8fae4e"; ellipse(ctx, x + s * 0.1, gy - s * 0.02, s * 0.15, s * 0.13);
    }
    if (stage === 4) {
      for (const a of [-1.5, -1.0, -0.5, 0.0, 0.5, 1.0]) leaf(ctx, x, gy - s * 0.12, s * 0.34, a, c.leaf);
      ctx.fillStyle = c.fruit; ellipse(ctx, x, gy + s * 0.06, s * 0.3, s * 0.24);
      ctx.strokeStyle = "#d97c10"; ctx.lineWidth = 2;
      for (const off of [-0.12, 0, 0.12]) {
        ctx.beginPath(); ctx.ellipse(x + off * s, gy + s * 0.06, s * 0.05, s * 0.2, 0, 0, Math.PI * 2); ctx.stroke();
      }
      ctx.strokeStyle = "#4c9a3f"; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.moveTo(x, gy - s * 0.16); ctx.lineTo(x + s * 0.04, gy - s * 0.26); ctx.stroke();
    }
  }
  ctx.restore();
}

function drawWeed(ctx, x, y, s) {
  ctx.save();
  ctx.strokeStyle = "#2f6b2f";
  ctx.lineWidth = 3;
  ctx.lineCap = "round";
  for (const a of [-1.2, -0.6, 0, 0.6, 1.2]) {
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.quadraticCurveTo(x + Math.sin(a) * s * 0.2, y - s * 0.3, x + Math.sin(a) * s * 0.42, y - s * 0.5);
    ctx.stroke();
  }
  ctx.fillStyle = "#2f6b2f";
  ctx.font = "bold 13px sans-serif";
  ctx.textAlign = "center";
  ctx.fillText("!", x + s * 0.4, y - s * 0.42);
  ctx.restore();
}

// The watering can, drawn at (x, y), tilted when pouring.
export function drawCan(ctx, x, y, s, pouring) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(pouring ? -0.5 : -0.12);
  ctx.fillStyle = "#5b8c5a";
  rr(ctx, -s * 0.5, -s * 0.35, s, s * 0.7, s * 0.12);
  ctx.fill();
  ctx.fillStyle = "#4a7a49";
  ctx.fillRect(-s * 0.5, -s * 0.35, s, s * 0.14);
  // Spout
  ctx.strokeStyle = "#5b8c5a";
  ctx.lineWidth = s * 0.14;
  ctx.lineCap = "round";
  ctx.beginPath(); ctx.moveTo(s * 0.42, -s * 0.1); ctx.lineTo(s * 0.85, s * 0.28); ctx.stroke();
  ctx.fillStyle = "#7fb069";
  ellipse(ctx, s * 0.88, s * 0.3, s * 0.12, s * 0.1);
  // Handle
  ctx.strokeStyle = "#4a7a49";
  ctx.lineWidth = s * 0.09;
  ctx.beginPath(); ctx.arc(-s * 0.52, 0, s * 0.26, Math.PI / 2, Math.PI * 1.5); ctx.stroke();
  ctx.restore();
}

// The gardener: straw hat, overalls, holding the can in both hands.
function drawGardener(ctx, x, y, s, pouring) {
  ctx.save();
  ctx.translate(x, y);
  // Legs / overalls
  ctx.fillStyle = "#4a6fa5";
  ctx.fillRect(-s * 0.16, -s * 0.55, s * 0.13, s * 0.55);
  ctx.fillRect(s * 0.03, -s * 0.55, s * 0.13, s * 0.55);
  ctx.fillStyle = "#e8b04b";
  ctx.fillRect(-s * 0.2, -s * 0.95, s * 0.4, s * 0.42); // shirt
  ctx.fillStyle = "#4a6fa5";
  ctx.fillRect(-s * 0.2, -s * 0.72, s * 0.4, s * 0.2);  // overalls bib
  // Arms reaching to the can
  ctx.strokeStyle = "#e8b04b";
  ctx.lineWidth = s * 0.09;
  ctx.lineCap = "round";
  ctx.beginPath(); ctx.moveTo(-s * 0.14, -s * 0.85); ctx.lineTo(s * 0.42, -s * 0.62); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(s * 0.14, -s * 0.85); ctx.lineTo(s * 0.46, -s * 0.72); ctx.stroke();
  // Head + straw hat
  ctx.fillStyle = "#f2c89b";
  ellipse(ctx, 0, -s * 1.08, s * 0.17, s * 0.17);
  ctx.fillStyle = "#e8c96a";
  ellipse(ctx, 0, -s * 1.2, s * 0.42, s * 0.09);
  ctx.fillStyle = "#d9b45a";
  ctx.beginPath(); ctx.arc(0, -s * 1.22, s * 0.18, Math.PI, 0); ctx.fill();
  ctx.fillStyle = "#c96f4a";
  ctx.fillRect(-s * 0.18, -s * 1.24, s * 0.36, s * 0.05);
  // The can, held out front
  drawCan(ctx, s * 0.62, -s * 0.62, s * 0.62, pouring);
  ctx.restore();
}

// --- main render --------------------------------------------------------------

export function render(ctx, world, input, now) {
  const season = currentSeason(world);
  const info = SEASON_INFO[season];

  // Sky / grass background, tinted by season.
  ctx.fillStyle = info.sky;
  ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);
  ctx.fillStyle = season === "winter" ? "#cfe3c0" : PALETTE.grass;
  ctx.fillRect(0, HUD_H, CANVAS_W, CANVAS_H - HUD_H);
  // Grass tufts
  ctx.fillStyle = season === "winter" ? "#b8d0a8" : PALETTE.grassDark;
  for (let i = 0; i < 90; i++) {
    const gx = ((i * 137) % CANVAS_W) + 8;
    const gy = HUD_H + 8 + ((i * 89) % (CANVAS_H - HUD_H - 16));
    if (gx > GARDEN.x0 - 12 && gx < GARDEN.x0 + 6 * (GARDEN.plotW + GARDEN.gapX) && gy > GARDEN.y0 - 8 && gy < GARDEN.y0 + 4 * (GARDEN.plotH + GARDEN.gapY)) continue;
    ctx.fillRect(gx, gy, 5, 3);
  }

  drawHUD(ctx, world, season, info, now);
  drawSidebar(ctx, world);
  drawGarden(ctx, world, input, now);
  drawGardenerStrip(ctx, world, input, now);
  drawEffects(ctx, world);
  drawToasts(ctx, world);
  drawBottomBar(ctx, world);

  if (world.phase === "title") drawTitle(ctx, world, now);
  if (world.phase === "night") drawNight(ctx, world, now);
}

function drawHUD(ctx, world, season, info, now) {
  ctx.fillStyle = PALETTE.hud;
  ctx.fillRect(0, 0, CANVAS_W, HUD_H);
  ctx.fillStyle = PALETTE.hudEdge;
  ctx.fillRect(0, HUD_H - 3, CANVAS_W, 3);

  ctx.textAlign = "left";
  ctx.textBaseline = "alphabetic";
  ctx.fillStyle = PALETTE.ink;
  ctx.font = "bold 26px Georgia, serif";
  ctx.fillText("Sprout Hollow", 18, 34);
  ctx.font = "12px sans-serif";
  ctx.fillStyle = PALETTE.inkSoft;
  ctx.fillText("a little garden game", 18, 52);

  // Coins + score
  ctx.font = "bold 20px sans-serif";
  ctx.fillStyle = PALETTE.ink;
  ctx.fillText("Coins " + world.coins, 268, 30);
  ctx.fillStyle = "#b26a00";
  ctx.beginPath(); ctx.arc(258, 23, 7, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = "#ffe08a";
  ctx.font = "bold 11px sans-serif";
  ctx.textAlign = "center";
  ctx.fillText("¢", 258, 27);
  ctx.textAlign = "left";
  ctx.fillStyle = PALETTE.inkSoft;
  ctx.font = "15px sans-serif";
  ctx.fillText("Score " + scoreOf(world), 268, 52);

  // Season calendar: four seasons x five day dots, current day lit.
  const calX = 470;
  const calW = 470;
  ctx.font = "bold 13px sans-serif";
  ctx.fillStyle = PALETTE.ink;
  ctx.fillText("Day " + world.day + "  ·  " + info.label, calX, 22);
  const star = starCropOf(world);
  ctx.fillStyle = "#b26a00";
  ctx.fillText("Star crop: " + CROPS[star].name + " sells ×2", calX + 170, 22);
  for (let s = 0; s < SEASONS.length; s++) {
    const sx = calX + s * 118;
    const sinfo = SEASON_INFO[SEASONS[s]];
    const isCurrent = SEASONS[s] === season;
    ctx.fillStyle = isCurrent ? sinfo.color : "#e5dcc4";
    rr(ctx, sx, 30, 108, 24, 6);
    ctx.fill();
    ctx.fillStyle = isCurrent ? "#fff" : "#8a7a5c";
    ctx.font = "bold 11px sans-serif";
    ctx.fillText(sinfo.label.slice(0, 3), sx + 6, 46);
    for (let d = 0; d < SEASON_DAYS; d++) {
      const dx = sx + 38 + d * 13;
      const done = s < SEASONS.indexOf(season) || (isCurrent && d < dayInSeasonOf(world.day) - 1);
      const isToday = isCurrent && d === dayInSeasonOf(world.day) - 1;
      ctx.fillStyle = isToday ? "#fff" : done ? "#fff8e7" : "rgba(255,255,255,0.45)";
      ctx.beginPath(); ctx.arc(dx, 42, isToday ? 5.5 : 4, 0, Math.PI * 2); ctx.fill();
      if (isToday) {
        ctx.strokeStyle = "#fff";
        ctx.lineWidth = 1.5;
        ctx.beginPath(); ctx.arc(dx, 42, 7.5, 0, Math.PI * 2); ctx.stroke();
      }
    }
  }

  // Weather + mute, right side.
  ctx.textAlign = "right";
  ctx.fillStyle = PALETTE.ink;
  ctx.font = "bold 15px sans-serif";
  ctx.fillText(world.weather === "rainy" ? "Rainy day" : "Sunny day", CANVAS_W - 66, 28);
  ctx.fillStyle = PALETTE.inkSoft;
  ctx.font = "12px sans-serif";
  ctx.fillText(world.muted ? "Muted (M)" : "Sound on (M)", CANVAS_W - 66, 48);
  ctx.textAlign = "left";
}

function drawSidebar(ctx, world) {
  const x = SIDE.x;
  const w = SIDE.w;
  ctx.fillStyle = PALETTE.panel;
  rr(ctx, x - 6, HUD_H + 10, w + 12, CANVAS_H - HUD_H - BOTTOM_H - 16, 12);
  ctx.fill();
  ctx.strokeStyle = PALETTE.hudEdge;
  ctx.lineWidth = 1.5;
  ctx.stroke();

  ctx.fillStyle = PALETTE.ink;
  ctx.font = "bold 14px sans-serif";
  ctx.fillText("SEED POUCH", x, SIDE.seedY - 12);

  for (let i = 0; i < CROP_ORDER.length; i++) {
    const id = CROP_ORDER[i];
    const c = CROPS[id];
    const ry = SIDE.seedY + i * (SIDE.seedRowH + SIDE.seedGap);
    const selected = world.selectedCrop === id && world.tool === "seed";
    ctx.fillStyle = selected ? "#ffe9b8" : "#f7efdc";
    rr(ctx, x, ry, w, SIDE.seedRowH, 8);
    ctx.fill();
    if (selected) {
      ctx.strokeStyle = PALETTE.accent;
      ctx.lineWidth = 2;
      ctx.stroke();
    }
    drawCrop(ctx, id, 4, x + 26, ry + 12, 30);
    ctx.fillStyle = PALETTE.ink;
    ctx.font = "bold 14px sans-serif";
    ctx.fillText(c.name, x + 48, ry + 20);
    ctx.font = "11px sans-serif";
    ctx.fillStyle = PALETTE.inkSoft;
    const star = id === starCropOf(world) ? " ★" : "";
    ctx.fillText(c.days + " nights · " + sellPrice(world, id) + "¢" + star, x + 48, ry + 36);
    ctx.textAlign = "right";
    ctx.fillStyle = world.seeds[id] > 0 ? PALETTE.ink : "#c0392b";
    ctx.font = "bold 15px sans-serif";
    ctx.fillText("×" + world.seeds[id], x + w - 34, ry + 22);
    ctx.fillStyle = "#2e7d32";
    ctx.font = "11px sans-serif";
    ctx.fillText("buy " + c.seedCost + "¢", x + w - 4, ry + 38);
    ctx.textAlign = "left";
  }

  // Tool buttons
  function toolButton(y, label, active, sub) {
    ctx.fillStyle = active ? "#ffe9b8" : "#f7efdc";
    rr(ctx, x, y, w, SIDE.toolH, 8);
    ctx.fill();
    if (active) {
      ctx.strokeStyle = PALETTE.accent;
      ctx.lineWidth = 2;
      ctx.stroke();
    }
    ctx.fillStyle = PALETTE.ink;
    ctx.font = "bold 14px sans-serif";
    ctx.fillText(label, x + 44, y + 19);
    ctx.font = "11px sans-serif";
    ctx.fillStyle = PALETTE.inkSoft;
    ctx.fillText(sub, x + 44, y + 34);
  }
  drawCan(ctx, x + 22, SIDE.waterY + 22, 26, world.tool === "water");
  toolButton(SIDE.waterY, "Watering can", world.tool === "water", "W · click a bed to water");
  ctx.fillStyle = "#8a6b46";
  ctx.fillRect(x + 14, SIDE.spadeY + 12, 5, 22);
  ctx.beginPath();
  ctx.moveTo(x + 16, SIDE.spadeY + 34);
  ctx.lineTo(x + 8, SIDE.spadeY + 22);
  ctx.lineTo(x + 24, SIDE.spadeY + 22);
  ctx.closePath();
  ctx.fill();
  toolButton(SIDE.spadeY, "Spade", world.tool === "shovel", "X · clear weeds");

  // Harvest basket
  ctx.fillStyle = PALETTE.ink;
  ctx.font = "bold 14px sans-serif";
  ctx.fillText("HARVEST BASKET", x, SIDE.basketY - 8);
  let by = SIDE.basketY + 12;
  for (const id of CROP_ORDER) {
    drawCrop(ctx, id, 4, x + 14, by - 4, 22);
    ctx.fillStyle = PALETTE.ink;
    ctx.font = "13px sans-serif";
    ctx.fillText(CROPS[id].name + " ×" + world.basket[id], x + 32, by + 8);
    ctx.textAlign = "right";
    ctx.fillText(world.basket[id] * sellPrice(world, id) + "¢", x + w, by + 8);
    ctx.textAlign = "left";
    by += 22;
  }
  const value = basketValue(world);
  ctx.fillStyle = value > 0 ? "#2e7d32" : PALETTE.inkSoft;
  ctx.font = "bold 15px sans-serif";
  const sellY = SIDE.sellY;
  ctx.fillStyle = value > 0 ? "#2e7d32" : "#b8ab8d";
  rr(ctx, x, sellY, w, SIDE.sellH, 8);
  ctx.fill();
  ctx.fillStyle = "#fff";
  ctx.textAlign = "center";
  ctx.fillText(value > 0 ? "Sell harvest  +" + value + "¢  (S)" : "Basket empty — harvest first", x + w / 2, sellY + 24);
  ctx.textAlign = "left";

  // End day
  ctx.fillStyle = "#c96f4a";
  rr(ctx, x, SIDE.endDayY, w, SIDE.endDayH, 10);
  ctx.fill();
  ctx.fillStyle = "#fff";
  ctx.font = "bold 17px sans-serif";
  ctx.textAlign = "center";
  ctx.fillText("End Day  (Space)", x + w / 2, SIDE.endDayY + 30);
  ctx.textAlign = "left";
}

function drawGarden(ctx, world, input, now) {
  const hover = plotIndexAt(world, input.mouseX, input.mouseY);
  for (let i = 0; i < world.plots.length; i++) {
    const p = world.plots[i];
    const r = plotRect(i);
    // Bed: soil colour shows moisture.
    const soil = p.moisture >= 2 ? PALETTE.soilWet : p.moisture === 1 ? PALETTE.soilMoist : PALETTE.soilDry;
    ctx.fillStyle = PALETTE.bedEdge;
    rr(ctx, r.x - 3, r.y - 3, r.w + 6, r.h + 6, 12);
    ctx.fill();
    ctx.fillStyle = soil;
    rr(ctx, r.x, r.y, r.w, r.h, 9);
    ctx.fill();
    // Furrows
    ctx.strokeStyle = "rgba(0,0,0,0.12)";
    ctx.lineWidth = 2;
    for (let f = 1; f <= 2; f++) {
      ctx.beginPath();
      ctx.moveTo(r.x + 8, r.y + (r.h / 3) * f);
      ctx.lineTo(r.x + r.w - 8, r.y + (r.h / 3) * f);
      ctx.stroke();
    }
    // Moisture dots
    for (let m = 0; m < p.moisture; m++) droplet(ctx, r.x + 14 + m * 13, r.y + r.h - 12, 5);
    // Crop or weed
    if (p.weed) drawWeed(ctx, r.cx - 10, r.cy + 16, 34);
    if (p.crop) {
      const pulse = p.stage === 4 ? 1 + Math.sin(now / 260) * 0.04 : 1;
      ctx.save();
      ctx.translate(r.cx, r.cy + 6);
      ctx.scale(pulse, pulse);
      ctx.translate(-r.cx, -(r.cy + 6));
      drawCrop(ctx, p.crop, p.stage, r.cx, r.cy - 10, 76);
      ctx.restore();
      if (p.stage === 4) {
        ctx.fillStyle = "#f2b705";
        ctx.font = "bold 12px sans-serif";
        ctx.textAlign = "center";
        ctx.fillText("READY", r.cx, r.y + 16);
        ctx.textAlign = "left";
      } else if (p.stage > 0) {
        ctx.fillStyle = "rgba(255,255,255,0.75)";
        ctx.font = "11px sans-serif";
        ctx.textAlign = "center";
        ctx.fillText(CROPS[p.crop].name + " · " + p.stage + "/4", r.cx, r.y + 16);
        ctx.textAlign = "left";
      }
    }
    // Hover highlight
    if (i === hover && world.phase === "play") {
      ctx.strokeStyle = world.tool === "water" ? "#4aa8e0" : PALETTE.gold;
      ctx.lineWidth = 3;
      rr(ctx, r.x - 1, r.y - 1, r.w + 2, r.h + 2, 10);
      ctx.stroke();
    }
  }
}

function drawGardenerStrip(ctx, world, input, now) {
  // The gardener stands on the grass below the beds, can in hand,
  // drifting toward the mouse so the can is always in the picture.
  const gy = CANVAS_H - BOTTOM_H - 2;
  const targetX = Math.max(300, Math.min(1200, input.mouseX || 700));
  const gx = world.gardenerX === undefined ? 700 : world.gardenerX;
  const nx = gx + (targetX - gx) * 0.08;
  world.gardenerX = nx;
  const pouring = world.tool === "water" && input.mouseDown;
  drawGardener(ctx, nx, gy, 44, pouring);
  if (pouring) {
    for (let i = 0; i < 5; i++) {
      const dx = nx + 34 + i * 7 - 10;
      const dy = gy - 8 + ((now / 14 + i * 23) % 26);
      droplet(ctx, dx, dy, 4);
    }
  }
  // Cursor can while watering: offset up-right so it never hides the plant.
  if (world.tool === "water" && world.phase === "play") {
    drawCan(ctx, input.mouseX + 34, input.mouseY - 30, 30, input.mouseDown);
  }
}

function drawEffects(ctx, world) {
  for (const e of world.effects) {
    const a = Math.max(0, e.life / e.maxLife);
    if (e.kind === "text") {
      ctx.globalAlpha = a;
      ctx.fillStyle = e.color;
      ctx.font = "bold " + e.size + "px sans-serif";
      ctx.textAlign = "center";
      ctx.fillText(e.text, e.x, e.y);
      ctx.textAlign = "left";
      ctx.globalAlpha = 1;
    } else if (e.kind === "drop") {
      ctx.globalAlpha = a;
      droplet(ctx, e.x, e.y, e.size * 0.7);
      ctx.globalAlpha = 1;
    } else if (e.kind === "leaf") {
      ctx.globalAlpha = a;
      ctx.fillStyle = "#57b25e";
      ellipse(ctx, e.x, e.y, e.size * 0.7, e.size * 0.4);
      ctx.globalAlpha = 1;
    } else if (e.kind === "star") {
      ctx.globalAlpha = a;
      ctx.fillStyle = "#f2b705";
      ctx.font = "bold " + Math.round(e.size * 2.4) + "px sans-serif";
      ctx.textAlign = "center";
      ctx.fillText("★", e.x, e.y);
      ctx.textAlign = "left";
      ctx.globalAlpha = 1;
    }
  }
}

function drawToasts(ctx, world) {
  let ty = HUD_H + 4;
  for (const t of world.toasts) {
    ctx.globalAlpha = Math.min(1, t.life);
    ctx.fillStyle = "rgba(61,43,26,0.88)";
    const w = ctx.measureText(t.text).width + 28;
    rr(ctx, CANVAS_W / 2 - w / 2, ty, w, 26, 13);
    ctx.fill();
    ctx.fillStyle = "#fff8e7";
    ctx.font = "13px sans-serif";
    ctx.textAlign = "center";
    ctx.fillText(t.text, CANVAS_W / 2, ty + 18);
    ctx.textAlign = "left";
    ctx.globalAlpha = 1;
    ty += 34;
  }
}

function drawBottomBar(ctx, world) {
  ctx.fillStyle = PALETTE.hud;
  ctx.fillRect(0, CANVAS_H - BOTTOM_H, CANVAS_W, BOTTOM_H);
  ctx.fillStyle = PALETTE.hudEdge;
  ctx.fillRect(0, CANVAS_H - BOTTOM_H, CANVAS_W, 2);
  ctx.fillStyle = PALETTE.inkSoft;
  ctx.font = "13px sans-serif";
  const hint = world.tool === "water"
    ? "Watering can: click a bed to water it. Dry soil stalls growth — water before dusk."
    : world.tool === "shovel"
      ? "Spade: click a weed to clear it. Weeds stop that bed growing."
      : "Planting " + CROPS[world.selectedCrop].name + ": click an empty bed. Keys 1–4 pick a seed, W waters, X digs, S sells, Space ends the day.";
  ctx.fillText(hint, 248, CANVAS_H - 16);
  ctx.fillStyle = PALETTE.ink;
  ctx.font = "bold 13px sans-serif";
  ctx.fillText("Harvested " + world.harvested + "  ·  Earned " + world.earned + "¢", 248, CANVAS_H - 38);
}

function drawTitle(ctx, world, now) {
  ctx.fillStyle = "rgba(38, 60, 32, 0.45)";
  ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);
  const cx = CANVAS_W / 2;
  ctx.fillStyle = PALETTE.panel;
  rr(ctx, cx - 330, 150, 660, 400, 18);
  ctx.fill();
  ctx.strokeStyle = PALETTE.accent;
  ctx.lineWidth = 3;
  ctx.stroke();
  ctx.textAlign = "center";
  ctx.fillStyle = PALETTE.ink;
  ctx.font = "bold 52px Georgia, serif";
  ctx.fillText("Sprout Hollow", cx, 230);
  ctx.font = "17px sans-serif";
  ctx.fillStyle = PALETTE.inkSoft;
  ctx.fillText("Plant it. Water it. Watch it grow. Sell the harvest.", cx, 264);
  ctx.fillStyle = PALETTE.ink;
  ctx.font = "15px sans-serif";
  const lines = [
    "1–4  pick a seed — click an empty bed to plant it",
    "W  watering can — thirsty soil stalls growth overnight",
    "Click a READY crop to harvest it into your basket",
    "S  sell the basket · Space  end the day · rain waters free",
    "Each season crowns a star crop that sells for double",
  ];
  lines.forEach((l, i) => ctx.fillText(l, cx, 306 + i * 26));
  const pulse = 0.75 + Math.sin(now / 300) * 0.25;
  ctx.globalAlpha = pulse;
  ctx.fillStyle = "#c96f4a";
  ctx.font = "bold 22px sans-serif";
  ctx.fillText("Click anywhere to start digging", cx, 480);
  ctx.globalAlpha = 1;
  ctx.textAlign = "left";
}

function drawNight(ctx, world, now) {
  ctx.fillStyle = "rgba(16, 24, 64, 0.55)";
  ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);
  ctx.fillStyle = "#ffe9a8";
  ctx.beginPath(); ctx.arc(CANVAS_W - 120, 110, 34, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = "#f2d06b";
  ctx.beginPath(); ctx.arc(CANVAS_W - 132, 102, 8, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.arc(CANVAS_W - 108, 120, 6, 0, Math.PI * 2); ctx.fill();
  const cx = CANVAS_W / 2;
  ctx.textAlign = "center";
  ctx.fillStyle = "#fff8e7";
  ctx.font = "bold 34px Georgia, serif";
  ctx.fillText("Night falls on Sprout Hollow…", cx, 300);
  const r = world.nightReport;
  ctx.font = "18px sans-serif";
  if (r) {
    ctx.fillText(
      (r.rained ? "Rain soaked every bed.  " : "") +
      r.grew + (r.grew === 1 ? " crop grew" : " crops grew") +
      (r.weeds > 0 ? "  ·  " + r.weeds + (r.weeds === 1 ? " weed sprouted" : " weeds sprouted") : ""),
      cx, 344,
    );
    ctx.fillStyle = "#ffe9a8";
    ctx.font = "bold 20px sans-serif";
    ctx.fillText("Day " + world.day + " — " + SEASON_INFO[r.season].label, cx, 384);
  }
  ctx.textAlign = "left";
}
