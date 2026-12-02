// Sprout Hollow — config.js
// Every tunable number of the garden lives here: canvas, crops, seasons, prices.
// One file, one job: constants only, no logic.

export const CANVAS_W = 1280;
export const CANVAS_H = 720;

export const HUD_H = 64;          // top bar height
export const SIDE_W = 208;        // left sidebar width
export const BOTTOM_H = 56;       // bottom bar height

export const GARDEN = {
  cols: 6,
  rows: 4,
  x0: 248,                        // left edge of the first bed
  y0: 96,                         // top edge of the first bed
  plotW: 156,
  plotH: 116,
  gapX: 10,
  gapY: 12,
};

// Growth stages every crop walks through, in order.
export const STAGES = ["seed", "sprout", "young", "mature", "ripe"];

// Crop definitions. days = nights of watering needed to reach "ripe".
// sell = coins earned per harvested crop. starSeason = season where it sells x2.
export const CROPS = {
  radish:  { name: "Radish",  days: 2, seedCost: 2, sell: 6,  starSeason: "winter", leaf: "#3fae5a", fruit: "#e2453c", soilNote: "Quick cash" },
  carrot:  { name: "Carrot",  days: 3, seedCost: 3, sell: 10, starSeason: "spring", leaf: "#57b25e", fruit: "#f5821f", soilNote: "Steady earner" },
  tomato:  { name: "Tomato",  days: 4, seedCost: 5, sell: 18, starSeason: "summer", leaf: "#2f9e44", fruit: "#d92b1f", soilNote: "Summer star" },
  pumpkin: { name: "Pumpkin", days: 5, seedCost: 8, sell: 30, starSeason: "autumn", leaf: "#4c9a3f", fruit: "#f59a1b", soilNote: "Autumn prize" },
};
export const CROP_ORDER = ["radish", "carrot", "tomato", "pumpkin"];

export const SEASONS = ["spring", "summer", "autumn", "winter"];
export const SEASON_DAYS = 5;             // days in one season
export const SEASON_INFO = {
  spring: { label: "Spring", color: "#7cc46a", sky: "#bfe8c9", star: "carrot" },
  summer: { label: "Summer", color: "#f2b705", sky: "#ffe9a8", star: "tomato" },
  autumn: { label: "Autumn", color: "#e07b39", sky: "#f6d9b8", star: "pumpkin" },
  winter: { label: "Winter", color: "#7fb3d5", sky: "#dfeef7", star: "radish" },
};

export const START_COINS = 30;
export const START_SEEDS = { radish: 6, carrot: 4, tomato: 2, pumpkin: 1 };

export const RAIN_CHANCE = 0.25;          // chance a night brings rain
export const WEED_CHANCE = 0.10;          // chance per plot per night to sprout a weed
export const MAX_WEEDS_PER_NIGHT = 3;
export const WINTER_SLOW_CHANCE = 0.5;    // winter nights: growth may stall

export const STAR_MULTIPLIER = 2;

// Palette: morning light, terracotta soil, honey yellow accents.
export const PALETTE = {
  grass: "#8fce6e",
  grassDark: "#79bd5c",
  soilDry: "#a9805a",
  soilMoist: "#7d5a38",
  soilWet: "#5f4126",
  bedEdge: "#6b4a2b",
  hud: "#fff8e7",
  hudEdge: "#e8d9b0",
  ink: "#3d2b1a",
  inkSoft: "#7a6248",
  accent: "#e07b39",
  gold: "#f2b705",
  panel: "#fffdf4",
};

export const TOOLS = {
  seed: "seed",     // planting (crop chosen from the seed list)
  water: "water",   // watering can
  shovel: "shovel", // clear weeds
};

export const KEYS = {
  seed1: "1", seed2: "2", seed3: "3", seed4: "4",
  water: "w", shovel: "x", sell: "s", endDay: " ", restart: "r", mute: "m",
};
