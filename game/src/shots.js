// The screenshot scenes behind ?shot=start|play|harvest|end.
// Each one plays the real garden rules forward from a fresh garden
// with a fixed scripted gardener, so every frame is what a real game
// looks like and the same seed always gives the same frame.

import { createRandom } from './random.js';
import { createGarden, useTool, endDay, buySeed } from './garden.js';
import { SCREEN_OVER, SCREEN_PLAY, SCREEN_TITLE } from './render.js';

/** Staged scenes are not a day's work: give the scripted gardener
 * unlimited energy, so a full garden can be planted in one scene. */
function refill(garden) {
  garden.state.energy = 999;
}

/** Plant a crop at (col,row), watering it, using the garden's own actions. */
function plantAt(garden, col, row, cropId) {
  refill(garden);
  const plot = garden.state.plots[row * 8 + col];
  if (garden.state.seeds[cropId] <= 0) buySeed(garden, cropId);
  garden.state.selectedCrop = cropId;
  garden.state.tool = 'plant';
  useTool(garden, plot);
  garden.state.tool = 'water';
  useTool(garden, plot);
  garden.state.tool = 'plant';
}

function waterAll(garden) {
  refill(garden);
  garden.state.tool = 'water';
  for (const plot of garden.state.plots) {
    if (plot.crop) useTool(garden, plot);
  }
  garden.state.tool = 'plant';
}

/** A mixed garden: every crop at a different stage, on day 1. */
function stageStart(garden) {
  const layout = [
    ['lettuce', 'lettuce', 'carrot', 'carrot', 'strawberry', 'strawberry', 'tomato', 'tomato'],
    ['lettuce', 'carrot', 'strawberry', 'tomato', 'sunflower', 'sunflower', 'pumpkin', 'pumpkin'],
    ['carrot', 'carrot', 'lettuce', 'tomato', 'tomato', 'sunflower', 'pumpkin', 'pumpkin'],
    ['strawberry', 'strawberry', 'carrot', 'lettuce', 'sunflower', 'tomato', 'pumpkin', 'lettuce'],
    ['lettuce', 'carrot', 'tomato', 'sunflower', 'pumpkin', 'strawberry', 'lettuce', 'carrot'],
  ];
  // Give the gardener plenty of seeds, then plant the whole layout.
  for (const crop of ['lettuce', 'carrot', 'strawberry', 'tomato', 'sunflower', 'pumpkin']) {
    garden.state.seeds[crop] = 12;
  }
  for (let row = 0; row < 5; row += 1) {
    for (let col = 0; col < 8; col += 1) {
      plantAt(garden, col, row, layout[row][col]);
    }
  }
  // Advance two watered days so stages spread out: some sprouts,
  // some growing, a few nearly ripe.
  waterAll(garden);
  endDay(garden); refill(garden);
  waterAll(garden);
  endDay(garden); refill(garden);
  waterAll(garden);
  garden.state.tool = 'water';
  garden.state.message = 'Day 3 of Spring — water the beds, then end the day.';
  return { screen: SCREEN_PLAY, best: 0 };
}

function stagePlay(garden) {
  const scene = stageStart(garden);
  // A few more days into Summer, with a ripe row to harvest.
  for (let i = 0; i < 6; i += 1) {
    waterAll(garden);
    endDay(garden); refill(garden);
  }
  waterAll(garden);
  garden.state.tool = 'water';
  garden.state.message = 'Day 9 of Summer — tomatoes pay double today. Water, then harvest the ripe ones!';
  return { screen: SCREEN_PLAY, best: 86 };
}

function stageHarvest(garden) {
  stagePlay(garden);
  for (let i = 0; i < 7; i += 1) {
    waterAll(garden);
    endDay(garden); refill(garden);
  }
  // Harvest half the ripe beds for a full basket, and replant the
  // emptied ones, so the frame still shows a living garden: ripe
  // crops, new sprouts and a basket that is already filling.
  garden.state.tool = 'harvest';
  for (const plot of [...garden.state.plots]) {
    if ((plot.col + plot.row) % 2 === 0) useTool(garden, plot);
  }
  refill(garden);
  const replant = ['lettuce', 'strawberry', 'tomato', 'carrot'];
  let k = 0;
  for (const plot of garden.state.plots) {
    if (!plot.crop && !plot.weed) {
      garden.state.seeds[replant[k % replant.length]] = 4;
      plantAt(garden, plot.col, plot.row, replant[k % replant.length]);
      k += 1;
    }
  }
  garden.state.tool = 'harvest';
  garden.state.message = 'Day 16 of Autumn — pumpkins pay double! A full basket.';
  return { screen: SCREEN_PLAY, best: 491 };
}

function stageEnd(garden) {
  stageHarvest(garden);
  // Finish the season: keep watering and harvesting until the festival
  // (day 22), so the frame is the end screen, not another play day.
  let guard = 0;
  while (!garden.state.over && guard < 10) {
    guard += 1;
    refill(garden);
    waterAll(garden);
    garden.state.tool = 'harvest';
    for (const plot of [...garden.state.plots]) useTool(garden, plot);
    garden.state.tool = 'plant';
    if (!garden.state.over) endDay(garden);
  }
  return { screen: garden.state.over ? SCREEN_OVER : SCREEN_PLAY, best: garden.state.earned };
}

/**
 * Set `garden` to the named scene (start, play, harvest or end;
 * any other name is the title) and return the screen to draw.
 */
export function stageShot(name, garden) {
  let scene;
  if (name === 'start') scene = stageStart(garden);
  else if (name === 'play') scene = stagePlay(garden);
  else if (name === 'harvest') scene = stageHarvest(garden);
  else if (name === 'end') scene = stageEnd(garden);
  else return { screen: SCREEN_TITLE, best: 0 };
  // The staged gardener's unlimited energy was a staging aid only:
  // the frame should show a normal day's energy.
  garden.state.energy = 30;
  return scene;
}

export function createShotGarden(seed) {
  return createGarden(createRandom(seed));
}
