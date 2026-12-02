// Sunnybrook Garden — boot and the one loop.
// The garden is turn-based (days advance on End Day), so the loop only
// animates: bees, swaying plants, particles and the day banner.
// ?seed=N fixes the garden. ?shot=start|play|harvest|end (with &seed=N)
// stages that scene instead of running the loop, paints it twice and
// sets window.__shotReady for a screenshot.

import { BEST_KEY } from './config.js';
import { CROPS, cropById } from './crops.js';
import { createRandom } from './random.js';
import {
  createGarden, useTool, buySeed, buyFertiliser, endDay, resetGarden,
  plotAtPoint, plotRect, EVENT_HARVESTED, EVENT_OVER, EVENT_PLANTED, EVENT_WATERED, EVENT_CLEARED,
} from './garden.js';
import { ACTION_CONFIRM, ACTION_END_DAY, ACTION_MUTE, ACTION_RESTART, createInput } from './input.js';
import { createRenderer, SCREEN_OVER, SCREEN_PLAY, SCREEN_TITLE } from './render.js';
import { createParticles, burst, stepParticles, drawParticles } from './particles.js';
import { createAudio, playSound, toggleMute } from './audio.js';
import { stageShot, createShotGarden } from './shots.js';

const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
const seedParam = Number.parseInt(params.get('seed') ?? '', 10);
const seed = Number.isInteger(seedParam) ? seedParam : Math.floor(Math.random() * 4294967296);

const canvas = document.getElementById('game');
const status = document.getElementById('status');
const garden = createGarden(createRandom(seed));
const renderer = createRenderer(canvas);
const particles = createParticles();
const audio = createAudio();

// Exposed for play-testing: the world, the screen and the garden state.
window.__game = { garden, screen: SCREEN_TITLE, particles, audio };

function readBest() {
  try {
    return Number.parseInt(window.localStorage.getItem(BEST_KEY) ?? '0', 10) || 0;
  } catch {
    return 0;
  }
}

function saveBest(value) {
  try {
    window.localStorage.setItem(BEST_KEY, String(value));
  } catch {
    // Storage can be off (private windows): the best then lasts this visit only.
  }
}

function runShot(name) {
  const shotGarden = createShotGarden(seed);
  const scene = stageShot(name, shotGarden);
  garden.state = shotGarden.state;
  window.__game.garden = garden;
  window.__game.screen = scene.screen;
  // A watering can in hand over the beds, as a player holding it would see.
  const shotHover = scene.screen === SCREEN_PLAY && garden.state.tool === 'water'
    ? { x: 430, y: 240 } : null;
  let painted = 0;
  function paint() {
    renderer.draw(garden.state, scene.screen, scene.best, shotHover, 1.2);
    painted += 1;
    if (painted < 2) requestAnimationFrame(paint);
    else window.__shotReady = true;
  }
  requestAnimationFrame(paint);
}

function runGame() {
  const input = createInput(canvas);
  let screen = SCREEN_TITLE;
  let best = readBest();
  let fertiliseMode = false;
  let time = 0;
  let last = performance.now();

  window.__game.screen = screen;

  function announce(message) {
    status.textContent = message;
  }

  function startGame() {
    resetGarden(garden);
    window.__game.garden = garden;
    fertiliseMode = false;
    screen = SCREEN_PLAY;
    window.__game.screen = screen;
    announce('Playing Sunnybrook Garden. Plant a seed, water it, harvest it.');
  }

  function endGame() {
    screen = SCREEN_OVER;
    window.__game.screen = screen;
    if (garden.state.earned > best) {
      best = garden.state.earned;
      saveBest(best);
    }
    playSound(audio, garden.state.won ? 'win' : 'day');
    announce(garden.state.won
      ? `Harvest Festival! You earned ${garden.state.earned} coins.`
      : `The festival has passed. You earned ${garden.state.earned} coins.`);
  }

  function soundFor(events) {
    if (events & EVENT_HARVESTED) playSound(audio, 'harvest');
    else if (events & EVENT_WATERED) playSound(audio, 'water');
    else if (events & EVENT_PLANTED) playSound(audio, 'plant');
    else if (events & EVENT_CLEARED) playSound(audio, 'clear');
    else if (events & EVENT_OVER) playSound(audio, 'day');
  }

  function clickPlot(plot, x, y) {
    if (fertiliseMode) {
      const events = buyFertiliser(garden, plot);
      fertiliseMode = false;
      if (events) { playSound(audio, 'plant'); burst(particles, x, y, 'plant'); }
      else playSound(audio, 'error');
      return;
    }
    const events = useTool(garden, plot);
    soundFor(events);
    if (events & EVENT_PLANTED) burst(particles, x, y, 'plant');
    if (events & EVENT_WATERED) burst(particles, x, y, 'water', 16);
    if (events & EVENT_HARVESTED) { burst(particles, x, y, 'harvest', 18); playSound(audio, 'coin'); }
    if (events & EVENT_CLEARED) burst(particles, x, y, 'clear');
    if (!events) playSound(audio, 'error');
  }

  function handleClick(point) {
    if (!point) return;
    if (screen === SCREEN_TITLE) {
      if (point.x >= 490 && point.x <= 790 && point.y >= 560 && point.y <= 612) startGame();
      return;
    }
    if (screen === SCREEN_OVER) {
      if (point.x >= 490 && point.x <= 790 && point.y >= 510 && point.y <= 562) startGame();
      return;
    }
    const { x, y } = point;
    // End Day button (right, 1000..1268 x 596..648)
    if (x >= 1000 && x <= 1268 && y >= 596 && y <= 648) {
      const events = endDay(garden);
      playSound(audio, 'day');
      if (events & EVENT_OVER) endGame();
      return;
    }
    // Fertilise button (1000..1268 x 652..704)
    if (x >= 1000 && x <= 1268 && y >= 652 && y <= 704) {
      fertiliseMode = true;
      garden.state.message = 'Fertilise mode: click a growing crop (3c) — it grows twice as fast today.';
      return;
    }
    // Tool buttons (left panel, 4 x 68px)
    if (x >= 22 && x <= 290 && y >= 136 && y <= 174) {
      const index = Math.floor((x - 22) / 68);
      const tools = ['plant', 'water', 'trowel', 'harvest'];
      if (tools[index]) {
        garden.state.tool = tools[index];
        fertiliseMode = false;
        garden.state.message = `Tool: ${tools[index]} selected.`;
      }
      return;
    }
    // Seed shop rows (left panel)
    if (x >= 20 && x <= 292 && y >= 230 && y <= 506) {
      const index = Math.floor((y - 230) / 46);
      if (index >= 0 && index < CROPS.length) {
        const crop = CROPS[index];
        garden.state.selectedCrop = crop.id;
        garden.state.tool = 'plant';
        if (garden.state.seeds[crop.id] <= 0) buySeed(garden, crop.id);
        else garden.state.message = `${crop.name} selected — click a plot to plant it.`;
      }
      return;
    }
    // Garden plots
    const plot = plotAtPoint(garden.state, x, y);
    if (plot) clickPlot(plot, x, y);
  }

  function handleActions() {
    const actions = input.takeActions();
    if (actions & ACTION_MUTE) {
      const muted = toggleMute(audio);
      garden.state.message = muted ? 'Sound off (M to turn back on).' : 'Sound on.';
    }
    if (actions & ACTION_RESTART && screen !== SCREEN_TITLE) startGame();
    if (actions & 16) { garden.state.selectedCrop = 'lettuce'; garden.state.tool = 'plant'; }
    if (actions & 32) { garden.state.tool = 'water'; }
    if (actions & 64) { garden.state.tool = 'trowel'; }
    if (actions & 128) { garden.state.tool = 'harvest'; }
    if (actions & ACTION_CONFIRM && (screen === SCREEN_TITLE || screen === SCREEN_OVER)) startGame();
    else if (actions & ACTION_END_DAY && screen === SCREEN_PLAY) {
      const events = endDay(garden);
      playSound(audio, 'day');
      if (events & EVENT_OVER) endGame();
    }
  }

  function frame(now) {
    requestAnimationFrame(frame);
    const dt = Math.min(0.1, (now - last) / 1000);
    last = now;
    time += dt;
    // Clicks first, then keys: a click and a key pressed together land
    // in the order the player meant them (water, then end the day).
    const click = input.takeClick();
    if (click) handleClick(click);
    handleActions();
    stepParticles(particles, dt);
    // Draw the garden, then the particles over it.
    renderer.draw(garden.state, screen, best, input.hover(), time);
    const ctx = canvas.getContext('2d');
    // Particles are drawn in logical coordinates after the renderer fit.
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    ctx.save();
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    drawParticles(ctx, particles);
    if (fertiliseMode && screen === SCREEN_PLAY) {
      ctx.fillStyle = '#2e2418';
      ctx.font = '700 14px system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('✦ Fertilise mode: click a growing crop', 640, 700);
    }
    ctx.restore();
  }

  document.addEventListener('visibilitychange', () => {
    // A turn-based garden needs no pause: days only move on End Day.
  });

  announce('Sunnybrook Garden. Press Space or click to start.');
  requestAnimationFrame(frame);
}

if (shot) runShot(shot);
else runGame();
