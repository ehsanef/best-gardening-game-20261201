// Sunnybrook Garden — the garden itself: plots, days, seasons, coins,
// weeds and aphids. This file holds every rule; the renderer only draws
// what it finds here, and the input only calls these actions.
//
// A plot is { crop, progress, moisture, weed, aphid, dryDays, fertilised }.
// `crop` is a crop id or null. `progress` counts watered days towards
// ripeness. Water carries between days as moisture, so watering the
// evening before still helps at dawn.

import { CROPS, cropById, growthStage, salePrice } from './crops.js';
import { GRID, SEASONS, TOTAL_DAYS, GOAL_COINS, START_COINS, WATER, FERTILISER_COST, ENERGY_MAX } from './config.js';

export const EVENT_NONE = 0;
export const EVENT_PLANTED = 1;
export const EVENT_WATERED = 2;
export const EVENT_HARVESTED = 4;
export const EVENT_CLEARED = 8;
export const EVENT_DAY = 16;
export const EVENT_OVER = 32;
export const EVENT_WILTED = 64;

export function seasonForDay(day) {
  const index = Math.min(SEASONS.length - 1, Math.floor((day - 1) / SEASONS[0].days));
  return { ...SEASONS[index], index, dayInSeason: day - index * SEASONS[0].days };
}

export function createGarden(random) {
  const plots = [];
  for (let row = 0; row < GRID.rows; row += 1) {
    for (let col = 0; col < GRID.cols; col += 1) {
      plots.push({
        row, col, crop: null, progress: 0, moisture: 0,
        weed: false, aphid: false, dryDays: 0, fertilised: false,
      });
    }
  }

  const state = {
    day: 1,
    energy: ENERGY_MAX,
    coins: START_COINS,
    earned: 0,
    harvested: 0,
    planted: 0,
    watered: 0,
    weedsCleared: 0,
    seeds: { lettuce: 4, carrot: 2, tomato: 2, strawberry: 0, sunflower: 0, pumpkin: 0 },
    harvestCount: { lettuce: 0, carrot: 0, tomato: 0, strawberry: 0, sunflower: 0, pumpkin: 0 },
    plots,
    selectedCrop: 'lettuce',
    tool: 'plant',
    message: 'Welcome to Sunnybrook! Plant a seed, water it, harvest it.',
    messageAge: 0,
    over: false,
    won: false,
    daySummary: '',
    bees: [],
  };
  for (let i = 0; i < 5; i += 1) {
    state.bees.push({ x: random() * 1280, y: 90 + random() * 60, t: random() * 10, speed: 12 + random() * 14 });
  }
  return { state, random };
}

function plotAt(state, col, row) {
  if (col < 0 || col >= GRID.cols || row < 0 || row >= GRID.rows) return null;
  return state.plots[row * GRID.cols + col];
}

export function plotRect(col, row) {
  return {
    x: GRID.x + col * (GRID.cell + GRID.gap),
    y: GRID.y + row * (GRID.cell + GRID.gap),
    w: GRID.cell,
    h: GRID.cell,
  };
}

/** The plot under a canvas point, or null. */
export function plotAtPoint(state, x, y) {
  for (const plot of state.plots) {
    const r = plotRect(plot.col, plot.row);
    if (x >= r.x && x <= r.x + r.w && y >= r.y && y <= r.y + r.h) return plot;
  }
  return null;
}

function setMessage(state, text) {
  state.message = text;
  state.messageAge = 0;
}

export function buySeed(garden, cropId) {
  const { state } = garden;
  if (state.over) return EVENT_NONE;
  const crop = cropById(cropId);
  if (!crop) return EVENT_NONE;
  if (state.coins < crop.seedCost) {
    setMessage(state, `Not enough coins for ${crop.name} seeds (${crop.seedCost}c). Harvest something first!`);
    return EVENT_NONE;
  }
  state.coins -= crop.seedCost;
  state.seeds[cropId] += 1;
  state.selectedCrop = cropId;
  setMessage(state, `Bought 1 ${crop.name} seed for ${crop.seedCost}c.`);
  return EVENT_PLANTED;
}

export function buyFertiliser(garden, plot) {
  const { state } = garden;
  if (state.over || !plot || !plot.crop || plot.fertilised) return EVENT_NONE;
  if (state.energy <= 0) {
    setMessage(state, 'You are out of energy — end the day to rest and refill it.');
    return EVENT_NONE;
  }
  if (state.coins < FERTILISER_COST) {
    setMessage(state, `Fertiliser costs ${FERTILISER_COST}c — not enough coins.`);
    return EVENT_NONE;
  }
  state.coins -= FERTILISER_COST;
  state.energy -= 1;
  plot.fertilised = true;
  setMessage(state, 'Fertiliser sprinkled — this crop grows twice as fast today.');
  return EVENT_PLANTED;
}

/** Apply the currently selected tool to a plot. Returns an event mask.
 * Every successful action costs 1 energy; an exhausted gardener must
 * end the day to rest. Failed actions (empty plot, unripe crop) are free. */
export function useTool(garden, plot) {
  const { state } = garden;
  if (state.over || !plot) return EVENT_NONE;
  if (state.energy <= 0) {
    setMessage(state, 'You are out of energy — end the day to rest and refill it.');
    return EVENT_NONE;
  }
  let events = EVENT_NONE;
  if (state.tool === 'plant') events = plantSeed(garden, plot);
  else if (state.tool === 'water') events = waterPlot(garden, plot);
  else if (state.tool === 'trowel') events = clearPlot(garden, plot);
  else if (state.tool === 'harvest') events = harvestPlot(garden, plot);
  if (events !== EVENT_NONE) state.energy -= 1;
  return events;
}

export function plantSeed(garden, plot) {
  const { state } = garden;
  if (plot.crop) { setMessage(state, 'Something already grows here.'); return EVENT_NONE; }
  if (plot.weed) { setMessage(state, 'A weed is in the way — clear it with the trowel first.'); return EVENT_NONE; }
  const crop = cropById(state.selectedCrop);
  if (state.seeds[crop.id] <= 0) {
    setMessage(state, `No ${crop.name} seeds left — buy more in the seed shop below.`);
    return EVENT_NONE;
  }
  state.seeds[crop.id] -= 1;
  plot.crop = crop.id;
  plot.progress = 0;
  plot.moisture = Math.max(plot.moisture, 20);
  plot.dryDays = 0;
  state.planted += 1;
  setMessage(state, `Planted ${crop.name}. Water it every day and it will be ripe in ${crop.daysToGrow} watered days.`);
  return EVENT_PLANTED;
}

export function waterPlot(garden, plot) {
  const { state } = garden;
  plot.moisture = Math.min(100, plot.moisture + WATER.canAdd);
  state.watered += 1;
  if (plot.crop) {
    const crop = cropById(plot.crop);
    setMessage(state, `Watered the ${crop.name}. Moisture ${Math.round(plot.moisture)}%.`);
  } else {
    setMessage(state, `Watered bare soil (${Math.round(plot.moisture)}%). Plant a seed here!`);
  }
  return EVENT_WATERED;
}

export function clearPlot(garden, plot) {
  const { state } = garden;
  if (plot.weed) {
    plot.weed = false;
    state.weedsCleared += 1;
    setMessage(state, 'Weed pulled out. The bed breathes again.');
    return EVENT_CLEARED;
  }
  if (plot.aphid) {
    plot.aphid = false;
    state.weedsCleared += 1;
    setMessage(state, 'Aphids brushed off — the crop is safe.');
    return EVENT_CLEARED;
  }
  setMessage(state, 'Nothing to clear here.');
  return EVENT_NONE;
}

export function harvestPlot(garden, plot) {
  const { state } = garden;
  if (!plot.crop) { setMessage(state, 'Nothing to harvest here.'); return EVENT_NONE; }
  const crop = cropById(plot.crop);
  if (growthStage(crop, plot.progress) < 3) {
    setMessage(state, `${crop.name} is not ripe yet — keep watering it.`);
    return EVENT_NONE;
  }
  const season = seasonForDay(state.day);
  const price = salePrice(crop, season.name);
  state.coins += price;
  state.earned += price;
  state.harvested += 1;
  state.harvestCount[crop.id] += 1;
  plot.crop = null;
  plot.progress = 0;
  plot.fertilised = false;
  plot.aphid = false;
  setMessage(state, `Harvested ${crop.name} for ${price}c${crop.season === season.name ? ' — season bonus!' : ''}.`);
  return EVENT_HARVESTED;
}

/** End the day: crops grow on watered plots, soil dries, weeds and
 * aphids appear, and the season turns. Returns an event mask. */
export function endDay(garden) {
  const { state, random } = garden;
  if (state.over) return EVENT_NONE;
  let grew = 0;
  let wilted = 0;
  let events = EVENT_DAY;
  for (const plot of state.plots) {
    if (!plot.crop) continue;
    const crop = cropById(plot.crop);
    if (plot.weed || plot.aphid) {
      // A choked crop does not grow today.
      plot.moisture = Math.max(0, plot.moisture - WATER.dryPerDay);
      continue;
    }
    if (plot.moisture >= WATER.growMoisture) {
      plot.progress += plot.fertilised ? 2 : 1;
      plot.fertilised = false;
      plot.dryDays = 0;
      grew += 1;
    } else {
      plot.dryDays += 1;
      if (plot.dryDays >= WATER.wiltDryDays) {
        plot.crop = null;
        plot.progress = 0;
        plot.dryDays = 0;
        wilted += 1;
        events |= EVENT_WILTED;
      }
    }
    plot.moisture = Math.max(0, plot.moisture - WATER.dryPerDay);
  }

  // Overnight trouble: weeds on empty plots, aphids on growing ones.
  const weedSpots = state.plots.filter((p) => !p.crop && !p.weed);
  const weedCount = 1 + Math.floor(random() * 2);
  for (let i = 0; i < weedCount && weedSpots.length > 0; i += 1) {
    const spot = weedSpots.splice(Math.floor(random() * weedSpots.length), 1)[0];
    spot.weed = true;
  }
  // Aphids are a mid-game pressure: they only arrive from Summer
  // (day 8), so the opening days teach planting and watering first.
  const growing = state.plots.filter((p) => p.crop && !p.aphid && growthStage(cropById(p.crop), p.progress) < 3);
  if (state.day >= 8 && growing.length > 0 && random() < 0.35) {
    growing[Math.floor(random() * growing.length)].aphid = true;
  }

  const season = seasonForDay(state.day);
  const nextDay = state.day + 1;
  const summaryParts = [`Day ${state.day} ends: ${grew} crop${grew === 1 ? '' : 's'} grew`];
  if (wilted > 0) summaryParts.push(`${wilted} wilted from thirst`);
  summaryParts.push(`${weedCount} new weed${weedCount === 1 ? '' : 's'} sprouted`);
  state.daySummary = summaryParts.join(' · ') + '.';

  if (nextDay > TOTAL_DAYS) {
    state.over = true;
    state.won = state.earned >= GOAL_COINS;
    setMessage(state, state.won
      ? `Harvest Festival! You earned ${state.earned}c — the garden wins!`
      : `Harvest Festival. You earned ${state.earned}c of the ${GOAL_COINS}c goal — so close!`);
    return events | EVENT_OVER;
  }
  state.day = nextDay;
  state.energy = ENERGY_MAX;
  const nextSeason = seasonForDay(nextDay);
  setMessage(state, nextSeason.index !== season.index
    ? `${state.daySummary} Welcome to ${nextSeason.name}! ${nextSeason.bonusText}.`
    : state.daySummary);
  return events;
}

export function resetGarden(garden) {
  const fresh = createGarden(garden.random);
  garden.state = fresh.state;
}

/** Counts used by the HUD and the end screen. */
export function gardenStats(state) {
  let planted = 0;
  let ripe = 0;
  let growing = 0;
  for (const plot of state.plots) {
    if (!plot.crop) continue;
    planted += 1;
    const crop = cropById(plot.crop);
    if (growthStage(crop, plot.progress) >= 3) ripe += 1;
    else growing += 1;
  }
  return { planted, ripe, growing, season: seasonForDay(state.day) };
}

export { CROPS };
