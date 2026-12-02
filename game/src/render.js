// Sunnybrook Garden — everything the player sees, drawn on one canvas.
// The beds are the hero: the panels stay tidy and out of their way.
// Layout (1280x720 logical): top HUD, left seed shop + tools, centre beds,
// right season calendar + journal, bottom message bar + End Day button.

import { FIELD, GRID, SEASONS, TOTAL_DAYS, GOAL_COINS, PALETTE, FONT, TOOL_LIST } from './config.js';
import { CROPS, growthStage } from './crops.js';
import { gardenStats, plotRect, seasonForDay } from './garden.js';

export const SCREEN_TITLE = 0;
export const SCREEN_PLAY = 1;
export const SCREEN_OVER = 2;

const LEFT = { x: 12, w: 288 };
const RIGHT = { x: 1000, w: 268 };
const SHOP_Y = 196;
const TOOL_Y = 108;

export function createRenderer(canvas) {
  const ctx = canvas.getContext('2d');
  function fit() {
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    canvas.width = FIELD.width * dpr;
    canvas.height = FIELD.height * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }
  fit();
  window.addEventListener('resize', fit);
  return {
    draw(state, screen, best, hover, time) {
      drawScene(ctx, state, screen, best, hover, time);
    },
  };
}

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function text(ctx, str, x, y, size, colour, align = 'left', weight = '600') {
  ctx.fillStyle = colour;
  ctx.font = `${weight} ${size}px ${FONT}`;
  ctx.textAlign = align;
  ctx.textBaseline = 'middle';
  ctx.fillText(str, x, y);
}

function drawSky(ctx, time) {
  const grad = ctx.createLinearGradient(0, 0, 0, 720);
  grad.addColorStop(0, PALETTE.skyTop);
  grad.addColorStop(0.55, PALETTE.sky);
  grad.addColorStop(0.56, PALETTE.grass);
  grad.addColorStop(1, PALETTE.grassDark);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 1280, 720);
  // Sun
  ctx.fillStyle = '#ffd93b';
  ctx.beginPath(); ctx.arc(1180, 62, 34, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#fff3b0';
  ctx.beginPath(); ctx.arc(1180, 62, 24, 0, Math.PI * 2); ctx.fill();
  // Drifting clouds
  ctx.fillStyle = 'rgba(255,255,255,0.9)';
  for (let i = 0; i < 3; i += 1) {
    const cx = ((time * 6 + i * 430) % 1400) - 60;
    const cy = 42 + i * 26;
    ctx.beginPath();
    ctx.ellipse(cx, cy, 52, 16, 0, 0, Math.PI * 2);
    ctx.ellipse(cx + 34, cy + 6, 38, 13, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  // Rolling hills
  ctx.fillStyle = '#8fd45e';
  ctx.beginPath(); ctx.ellipse(220, 150, 420, 46, 0, Math.PI, 0); ctx.fill();
  ctx.fillStyle = '#7ec850';
  ctx.beginPath(); ctx.ellipse(1020, 152, 460, 40, 0, Math.PI, 0); ctx.fill();
}

function drawWateringCan(ctx, x, y, scale = 1, tilt = -0.25) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(tilt);
  ctx.scale(scale, scale);
  ctx.fillStyle = '#3fa7e0';
  roundRect(ctx, -26, -16, 52, 34, 8); ctx.fill();
  ctx.fillStyle = '#2b7fb8';
  ctx.fillRect(-26, -16, 52, 8);
  // Spout
  ctx.strokeStyle = '#2b7fb8';
  ctx.lineWidth = 9;
  ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(24, -4); ctx.lineTo(46, 6); ctx.stroke();
  ctx.fillStyle = '#2b7fb8';
  ctx.beginPath(); ctx.arc(48, 8, 7, 0, Math.PI * 2); ctx.fill();
  // Handle
  ctx.strokeStyle = '#2b7fb8';
  ctx.lineWidth = 6;
  ctx.beginPath(); ctx.arc(-28, 2, 12, Math.PI * 0.5, Math.PI * 1.5); ctx.stroke();
  // Droplets
  ctx.fillStyle = '#7ec8f0';
  for (let i = 0; i < 3; i += 1) {
    ctx.beginPath(); ctx.arc(52 + i * 7, 18 + (i % 2) * 8, 3, 0, Math.PI * 2); ctx.fill();
  }
  ctx.restore();
}

function drawPlant(ctx, cropId, stage, cx, baseY, size, time) {
  const sway = Math.sin(time * 1.6 + cx * 0.05) * 2;
  const scale = size || 1;
  ctx.save();
  ctx.translate(cx + sway, baseY);
  ctx.scale(scale, scale);
  if (cropId === 'lettuce') {
    ctx.fillStyle = stage === 0 ? '#8fd45e' : '#5cb531';
    const r = 8 + stage * 7;
    for (let i = -1; i <= 1; i += 1) {
      ctx.beginPath(); ctx.ellipse(i * r * 0.55, -r * 0.6, r * 0.62, r * 0.75, i * 0.3, 0, Math.PI * 2); ctx.fill();
    }
    if (stage >= 3) { ctx.fillStyle = '#a8e063'; ctx.beginPath(); ctx.arc(0, -r * 0.5, r * 0.45, 0, Math.PI * 2); ctx.fill(); }
  } else if (cropId === 'carrot') {
    ctx.strokeStyle = '#3f9e3f'; ctx.lineWidth = 3;
    for (let i = -1; i <= 1; i += 1) {
      ctx.beginPath(); ctx.moveTo(0, -6); ctx.quadraticCurveTo(i * 8, -22 - stage * 5, i * 12, -30 - stage * 4); ctx.stroke();
    }
    if (stage >= 2) {
      ctx.fillStyle = '#ff8c42';
      ctx.beginPath(); ctx.moveTo(-7, -4); ctx.lineTo(7, -4); ctx.lineTo(0, 14); ctx.closePath(); ctx.fill();
    }
  } else if (cropId === 'strawberry') {
    ctx.fillStyle = '#3f9e3f';
    ctx.beginPath(); ctx.ellipse(0, -12 - stage * 4, 16 + stage * 4, 9 + stage * 3, 0, 0, Math.PI * 2); ctx.fill();
    if (stage >= 1) {
      ctx.fillStyle = '#e63956';
      const n = stage + 1;
      for (let i = 0; i < n; i += 1) {
        const bx = (i - (n - 1) / 2) * 13;
        ctx.beginPath(); ctx.arc(bx, -2 + (i % 2) * 6, 6, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = '#ffd93b';
        ctx.fillRect(bx - 1, -3 + (i % 2) * 6, 2, 2);
        ctx.fillStyle = '#e63956';
      }
    }
  } else if (cropId === 'tomato') {
    ctx.strokeStyle = '#3f7d2e'; ctx.lineWidth = 4;
    ctx.beginPath(); ctx.moveTo(0, 0); ctx.quadraticCurveTo(4, -20, 0, -26 - stage * 7); ctx.stroke();
    ctx.fillStyle = '#4c9a3f';
    ctx.beginPath(); ctx.ellipse(-10, -16 - stage * 3, 12, 6, -0.4, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.ellipse(10, -20 - stage * 3, 12, 6, 0.4, 0, Math.PI * 2); ctx.fill();
    if (stage >= 1) {
      const n = stage === 3 ? 3 : stage;
      ctx.fillStyle = stage >= 3 ? '#d62828' : '#8a9a3a';
      for (let i = 0; i < n; i += 1) {
        ctx.beginPath(); ctx.arc(-10 + i * 11, -6 - stage * 3 + (i % 2) * 5, 6 + stage, 0, Math.PI * 2); ctx.fill();
      }
    }
  } else if (cropId === 'sunflower') {
    const h = 14 + stage * 13;
    ctx.strokeStyle = '#3f7d2e'; ctx.lineWidth = 4;
    ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(0, -h); ctx.stroke();
    ctx.fillStyle = '#4c9a3f';
    ctx.beginPath(); ctx.ellipse(-9, -h * 0.5, 10, 5, -0.5, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#ffd60a';
    for (let i = 0; i < 8; i += 1) {
      const a = (i / 8) * Math.PI * 2;
      ctx.beginPath(); ctx.ellipse(Math.cos(a) * 11, -h + Math.sin(a) * 11, 7, 4, a, 0, Math.PI * 2); ctx.fill();
    }
    ctx.fillStyle = '#7a4a21';
    ctx.beginPath(); ctx.arc(0, -h, 9 + stage, 0, Math.PI * 2); ctx.fill();
  } else if (cropId === 'pumpkin') {
    ctx.strokeStyle = '#3f7d2e'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(0, 0); ctx.quadraticCurveTo(14, -8, 22, -2); ctx.stroke();
    ctx.fillStyle = '#4c9a3f';
    ctx.beginPath(); ctx.ellipse(0, -8 - stage * 2, 14 + stage * 3, 7, 0, 0, Math.PI * 2); ctx.fill();
    if (stage >= 1) {
      ctx.fillStyle = '#f48c06';
      ctx.beginPath(); ctx.ellipse(0, -2, 10 + stage * 6, 8 + stage * 5, 0, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = '#d97b04'; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.ellipse(0, -2, 5 + stage * 3, 8 + stage * 5, 0, 0, Math.PI * 2); ctx.stroke();
    }
  }
  if (stage === 0) {
    ctx.strokeStyle = '#7ed957'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(0, -10); ctx.stroke();
    ctx.fillStyle = '#7ed957';
    ctx.beginPath(); ctx.ellipse(-5, -10, 6, 3, -0.5, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.ellipse(5, -10, 6, 3, 0.5, 0, Math.PI * 2); ctx.fill();
  }
  ctx.restore();
}

function drawPlot(ctx, state, plot, hoverPlot, time) {
  const r = plotRect(plot.col, plot.row);
  const wet = plot.moisture >= 30;
  ctx.fillStyle = PALETTE.bed;
  roundRect(ctx, r.x - 3, r.y - 3, r.w + 6, r.h + 6, 10); ctx.fill();
  ctx.fillStyle = wet ? PALETTE.soilWet : PALETTE.soil;
  roundRect(ctx, r.x, r.y, r.w, r.h, 8); ctx.fill();
  // Soil furrows
  ctx.strokeStyle = 'rgba(0,0,0,0.18)';
  ctx.lineWidth = 2;
  for (let i = 1; i <= 2; i += 1) {
    ctx.beginPath(); ctx.moveTo(r.x + 6, r.y + i * (r.h / 3)); ctx.lineTo(r.x + r.w - 6, r.y + i * (r.h / 3)); ctx.stroke();
  }
  const cx = r.x + r.w / 2;
  const baseY = r.y + r.h - 12;
  if (plot.crop) {
    const crop = CROPS.find((c) => c.id === plot.crop);
    const stage = growthStage(crop, plot.progress);
    if (stage === 3) {
      ctx.strokeStyle = '#ffd93b'; ctx.lineWidth = 3;
      ctx.setLineDash([5, 4]);
      roundRect(ctx, r.x + 2, r.y + 2, r.w - 4, r.h - 4, 8); ctx.stroke();
      ctx.setLineDash([]);
    }
    drawPlant(ctx, plot.crop, stage, cx, baseY, 1, time);
    if (plot.fertilised) {
      text(ctx, '✦', r.x + r.w - 10, r.y + 12, 14, '#ffd93b', 'center');
    }
  }
  if (plot.weed) {
    ctx.strokeStyle = '#2e5d23'; ctx.lineWidth = 3;
    for (let i = -1; i <= 1; i += 1) {
      ctx.beginPath(); ctx.moveTo(cx + i * 12, baseY); ctx.quadraticCurveTo(cx + i * 14, baseY - 26, cx + i * 18, baseY - 34); ctx.stroke();
    }
    text(ctx, 'weed!', cx, r.y + 12, 11, '#e8f5d0', 'center');
  }
  if (plot.aphid) {
    ctx.fillStyle = '#222';
    for (let i = 0; i < 4; i += 1) { ctx.beginPath(); ctx.arc(cx - 12 + i * 8, r.y + 14, 2.5, 0, Math.PI * 2); ctx.fill(); }
    text(ctx, 'aphids!', cx, r.y + 26, 11, '#ffe08a', 'center');
  }
  // Moisture bar
  ctx.fillStyle = 'rgba(0,0,0,0.25)';
  ctx.fillRect(r.x + 6, r.y + r.h - 8, r.w - 12, 4);
  ctx.fillStyle = PALETTE.waterBlue;
  ctx.fillRect(r.x + 6, r.y + r.h - 8, (r.w - 12) * (plot.moisture / 100), 4);
  if (hoverPlot === plot) {
    ctx.strokeStyle = '#fff'; ctx.lineWidth = 3;
    roundRect(ctx, r.x - 2, r.y - 2, r.w + 4, r.h + 4, 10); ctx.stroke();
  }
}

function panel(ctx, x, y, w, h) {
  ctx.fillStyle = PALETTE.panel;
  roundRect(ctx, x, y, w, h, 12); ctx.fill();
  ctx.strokeStyle = PALETTE.panelEdge;
  ctx.lineWidth = 2;
  roundRect(ctx, x, y, w, h, 12); ctx.stroke();
}

function drawTopBar(ctx, state) {
  ctx.fillStyle = 'rgba(46,36,24,0.82)';
  ctx.fillRect(0, 0, 1280, 58);
  text(ctx, '🌻 Sunnybrook Garden', 16, 30, 24, '#fff8e7', 'left', '800');
  const stats = gardenStats(state);
  text(ctx, `🪙 ${state.coins} coins`, 330, 30, 20, '#ffd93b', 'left', '800');
  // Goal progress
  const gx = 520, gw = 220;
  ctx.fillStyle = 'rgba(255,255,255,0.25)';
  roundRect(ctx, gx, 18, gw, 20, 10); ctx.fill();
  ctx.fillStyle = PALETTE.gold;
  roundRect(ctx, gx, 18, gw * Math.min(1, state.earned / GOAL_COINS), 20, 10); ctx.fill();
  text(ctx, `Goal ${state.earned}/${GOAL_COINS}c`, gx + gw / 2, 29, 13, '#2e2418', 'center', '800');
  const season = stats.season;
  text(ctx, `Day ${state.day} / ${TOTAL_DAYS}  •  ${season.name} ${season.dayInSeason}/7`, 790, 22, 17, '#fff8e7', 'left', '700');
  text(ctx, season.bonusText, 790, 42, 13, '#ffd93b', 'left', '600');
    text(ctx, `⚡ ${state.energy}`, 1050, 30, 16, '#8fd45e', 'left', '800');
  text(ctx, `🌱 ${stats.growing} growing   🌾 ${stats.ripe} ripe`, 1100, 30, 13, '#fff8e7', 'left', '600');
}

function drawCalendar(ctx, state) {
  const x = RIGHT.x, y = 66, w = RIGHT.w;
  panel(ctx, x, y, w, 92);
  text(ctx, 'Season calendar', x + 12, y + 16, 15, PALETTE.ink, 'left', '800');
  for (let d = 1; d <= TOTAL_DAYS; d += 1) {
    const s = seasonForDay(d);
    const cx = x + 12 + (d - 1) * 11.4;
    ctx.fillStyle = s.index === 0 ? '#a8e063' : s.index === 1 ? '#ffd60a' : '#fb8500';
    if (d === state.day) {
      ctx.strokeStyle = '#2e2418'; ctx.lineWidth = 2.5;
      roundRect(ctx, cx, y + 30, 10, 22, 3); ctx.fill(); ctx.stroke();
    } else {
      roundRect(ctx, cx, y + 30, 10, 22, 3); ctx.fill();
    }
    if (d < state.day) { ctx.fillStyle = '#2e2418'; ctx.font = '700 10px ' + FONT; ctx.textAlign = 'center'; ctx.fillText('✓', cx + 5, y + 42); }
  }
  text(ctx, 'Spring', x + 12, y + 68, 11, '#5cb531', 'left', '700');
  text(ctx, 'Summer', x + 92, y + 68, 11, '#b8860b', 'left', '700');
  text(ctx, 'Autumn', x + 172, y + 68, 11, '#c25e00', 'left', '700');
  text(ctx, 'Day 22: Harvest Festival 🎉', x + 12, y + 84, 11, PALETTE.muted, 'left', '600');
}

function drawTools(ctx, state) {
  panel(ctx, LEFT.x, TOOL_Y, LEFT.w, 76);
  text(ctx, 'Tools  (keys 1–4)', LEFT.x + 12, TOOL_Y + 14, 13, PALETTE.muted, 'left', '700');
  TOOL_LIST.forEach((tool, i) => {
    const bx = LEFT.x + 10 + i * 68;
    const by = TOOL_Y + 28;
    const active = state.tool === tool.id;
    ctx.fillStyle = active ? '#3f9e3f' : '#e8dcc0';
    roundRect(ctx, bx, by, 62, 38, 9); ctx.fill();
    if (active) { ctx.strokeStyle = '#fff'; ctx.lineWidth = 2; roundRect(ctx, bx, by, 62, 38, 9); ctx.stroke(); }
    if (tool.id === 'water') drawWateringCan(ctx, bx + 31, by + 19, 0.55, 0);
    else if (tool.id === 'plant') text(ctx, '🌱', bx + 31, by + 20, 20, '#fff', 'center');
    else if (tool.id === 'trowel') text(ctx, '⛏️', bx + 31, by + 20, 18, '#fff', 'center');
    else text(ctx, '🧺', bx + 31, by + 20, 20, '#fff', 'center');
    // label under icon, drawn small below the button area
    ctx.fillStyle = active ? '#2e7d32' : PALETTE.ink;
    ctx.font = `700 11px ${FONT}`;
    ctx.textAlign = 'center';
    ctx.fillText(tool.label, bx + 31, by + 52);
    ctx.fillStyle = PALETTE.muted;
    ctx.font = `600 9px ${FONT}`;
    ctx.fillText(`[${tool.key}]`, bx + 31, by + 34);
  });
}

function drawShop(ctx, state) {
  const y = SHOP_Y;
  panel(ctx, LEFT.x, y, LEFT.w, 330);
  text(ctx, '🌱 Seed shop — click to select / buy', LEFT.x + 12, y + 16, 14, PALETTE.ink, 'left', '800');
  text(ctx, 'Seeds you own', LEFT.x + 200, y + 16, 11, PALETTE.muted, 'left', '600');
  CROPS.forEach((crop, i) => {
    const rowY = y + 34 + i * 46;
    const selected = state.selectedCrop === crop.id;
    ctx.fillStyle = selected ? '#e6f4d7' : '#fff';
    roundRect(ctx, LEFT.x + 8, rowY, LEFT.w - 16, 40, 8); ctx.fill();
    if (selected) { ctx.strokeStyle = '#3f9e3f'; ctx.lineWidth = 2; roundRect(ctx, LEFT.x + 8, rowY, LEFT.w - 16, 40, 8); ctx.stroke(); }
    drawPlant(ctx, crop.id, 3, LEFT.x + 28, rowY + 32, 0.6, 0);
    text(ctx, crop.name, LEFT.x + 52, rowY + 13, 14, PALETTE.ink, 'left', '700');
    text(ctx, `${crop.daysToGrow}d  •  sells ${crop.sell}c${crop.season === seasonForDay(state.day).name ? '  ★x2' : ''}`, LEFT.x + 52, rowY + 29, 11, PALETTE.muted, 'left', '600');
    text(ctx, `×${state.seeds[crop.id]}`, LEFT.x + 208, rowY + 20, 15, PALETTE.ink, 'left', '800');
    ctx.fillStyle = '#8a6d3b';
    roundRect(ctx, LEFT.x + 238, rowY + 8, 36, 24, 6); ctx.fill();
    text(ctx, `${crop.seedCost}c`, LEFT.x + 256, rowY + 20, 11, '#fff', 'center', '700');
  });
  text(ctx, 'Click a seed to buy one (if you can afford it).', LEFT.x + 12, y + 316, 11, PALETTE.muted, 'left', '600');
}

function drawJournal(ctx, state) {
  const y = 168;
  panel(ctx, RIGHT.x, y, RIGHT.w, 220);
  text(ctx, '🧺 Harvest inventory', RIGHT.x + 12, y + 16, 15, PALETTE.ink, 'left', '800');
  let rowY = y + 38;
  for (const crop of CROPS) {
    text(ctx, crop.name, RIGHT.x + 14, rowY, 13, PALETTE.ink, 'left', '600');
    text(ctx, `×${state.harvestCount[crop.id]}`, RIGHT.x + RIGHT.w - 14, rowY, 13, PALETTE.ink, 'right', '800');
    rowY += 22;
  }
  text(ctx, `Total harvested: ${state.harvested}   •   Planted: ${state.planted}`, RIGHT.x + 12, rowY + 8, 12, PALETTE.muted, 'left', '600');
  text(ctx, `Watered: ${state.watered}   •   Weeds cleared: ${state.weedsCleared}`, RIGHT.x + 12, rowY + 26, 12, PALETTE.muted, 'left', '600');
  // Goal card
  panel(ctx, RIGHT.x, 400, RIGHT.w, 118);
  text(ctx, '🎯 Harvest Festival goal', RIGHT.x + 12, 418, 15, PALETTE.ink, 'left', '800');
  text(ctx, `Earn ${GOAL_COINS}c by the end of Day ${TOTAL_DAYS}.`, RIGHT.x + 12, 440, 12, PALETTE.ink, 'left', '600');
  text(ctx, `You have earned ${state.earned}c so far.`, RIGHT.x + 12, 460, 12, PALETTE.ink, 'left', '600');
  const season = seasonForDay(state.day);
  text(ctx, `This season: ${season.bonusText}.`, RIGHT.x + 12, 484, 12, '#b8860b', 'left', '700');
  text(ctx, 'Tip: pumpkins take 6 days — plant early!', RIGHT.x + 12, 502, 11, PALETTE.muted, 'left', '600');
}

function drawBottomBar(ctx, state, screen) {
  panel(ctx, GRID.x, 596, 664, 108);
  text(ctx, state.message, GRID.x + 14, 618, 14, PALETTE.ink, 'left', '600');
  const tool = TOOL_LIST.find((t) => t.id === state.tool);
  text(ctx, `Tool: ${tool.label} — ${tool.hint}`, GRID.x + 14, 642, 12, PALETTE.muted, 'left', '600');
  text(ctx, 'Click a plot to use it (1⚡)  •  E: end the day  •  M: sound  •  R: restart', GRID.x + 14, 664, 11, PALETTE.muted, 'left', '600');
  text(ctx, state.daySummary, GRID.x + 14, 686, 11, '#3f7d2e', 'left', '600');
  // End Day button
  ctx.fillStyle = '#e67e22';
  roundRect(ctx, 1000, 596, 268, 52, 12); ctx.fill();
  text(ctx, '🌙  End Day  (E)', 1134, 622, 20, '#fff', 'center', '800');
  ctx.fillStyle = '#c25e00';
  roundRect(ctx, 1000, 652, 268, 52, 12); ctx.fill();
  text(ctx, '✦  Fertilise a crop  (3c)', 1134, 678, 15, '#fff', 'center', '700');
  // Fertilise hint is a button: clicking it then a plot fertilises it.
}

function drawTitle(ctx, best) {
  ctx.fillStyle = 'rgba(30,50,20,0.55)';
  ctx.fillRect(0, 0, 1280, 720);
  panel(ctx, 340, 90, 600, 540);
  text(ctx, '🌻 Sunnybrook Garden', 640, 150, 42, PALETTE.ink, 'center', '800');
  text(ctx, 'A gentle gardening game in three seasons', 640, 192, 18, PALETTE.muted, 'center', '600');
  // Mini garden illustration
  for (let i = 0; i < 6; i += 1) {
    const crop = CROPS[i];
    drawPlant(ctx, crop.id, 3, 420 + i * 88, 300, 1, 0);
    text(ctx, crop.name, 420 + i * 88, 322, 12, PALETTE.ink, 'center', '700');
  }
  const lines = [
    'Plant seeds in the beds, water them every day,',
    'pull weeds, chase off aphids — and harvest',
    'before the Harvest Festival on Day 22.',
    '',
    'Earn 800 coins to win. Each season pays double',
    'for one crop: Lettuce in Spring, Tomatoes in',
    'Summer, Pumpkins in Autumn. Choose wisely!',
    '',
    'Click a seed, click a plot to plant. Water with',
    'the can, clear weeds with the trowel, harvest',
    'ripe crops with the basket.',
  ];
  lines.forEach((line, i) => text(ctx, line, 640, 360 + i * 22, 15, PALETTE.ink, 'center', '600'));
  ctx.fillStyle = '#3f9e3f';
  roundRect(ctx, 490, 560, 300, 52, 12); ctx.fill();
  text(ctx, '▶  Start gardening', 640, 586, 20, '#fff', 'center', '800');
  if (best > 0) text(ctx, `Best harvest so far: ${best} coins`, 640, 632, 13, PALETTE.muted, 'center', '600');
  text(ctx, 'Space / click to start  •  E ends the day', 640, 656, 12, PALETTE.muted, 'center', '600');
}

function drawOver(ctx, state, best) {
  ctx.fillStyle = 'rgba(30,50,20,0.6)';
  ctx.fillRect(0, 0, 1280, 720);
  panel(ctx, 340, 110, 600, 500);
  text(ctx, state.won ? '🎉 Harvest Festival!' : '🌧️ The Festival has passed', 640, 170, 36, PALETTE.ink, 'center', '800');
  text(ctx, state.won
    ? `You earned ${state.earned} coins — the garden wins!`
    : `You earned ${state.earned} of ${GOAL_COINS} coins — so close!`, 640, 214, 18, PALETTE.muted, 'center', '600');
  const rows = [
    [`Crops harvested`, `${state.harvested}`],
    [`Seeds planted`, `${state.planted}`],
    [`Times watered`, `${state.watered}`],
    [`Weeds & aphids cleared`, `${state.weedsCleared}`],
    [`Best harvest`, `${Math.max(best, state.earned)} coins`],
  ];
  rows.forEach(([label, value], i) => {
    text(ctx, label, 420, 270 + i * 34, 16, PALETTE.ink, 'left', '600');
    text(ctx, value, 860, 270 + i * 34, 16, PALETTE.ink, 'right', '800');
  });
  text(ctx, state.won ? 'The village feasts on your harvest all winter.' : 'Next season, plant the slow crops early and water every day.', 640, 470, 14, PALETTE.muted, 'center', '600');
  ctx.fillStyle = '#3f9e3f';
  roundRect(ctx, 490, 510, 300, 52, 12); ctx.fill();
  text(ctx, '↻  Play again  (R)', 640, 536, 20, '#fff', 'center', '800');
}

function drawScene(ctx, state, screen, best, hover, time) {
  drawSky(ctx, time);
  // Bees
  ctx.fillStyle = '#3a2e1a';
  for (const bee of state.bees) {
    const bx = ((bee.x + time * bee.speed) % 1300) - 10;
    const by = bee.y + Math.sin(time * 2 + bee.t) * 8;
    ctx.beginPath(); ctx.arc(bx, by, 3, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#ffd93b';
    ctx.fillRect(bx - 2, by - 3, 4, 2);
    ctx.fillStyle = '#3a2e1a';
  }
  drawTopBar(ctx, state);
  drawCalendar(ctx, state);
  drawTools(ctx, state);
  drawShop(ctx, state);
  drawJournal(ctx, state);
  // Beds
  let hoverPlot = null;
  if (hover && screen === SCREEN_PLAY) {
    for (const plot of state.plots) {
      const r = plotRect(plot.col, plot.row);
      if (hover.x >= r.x && hover.x <= r.x + r.w && hover.y >= r.y && hover.y <= r.y + r.h) hoverPlot = plot;
    }
  }
  for (const plot of state.plots) drawPlot(ctx, state, plot, hoverPlot, time);
  drawBottomBar(ctx, state, screen);
  // Watering can in hand: follows the cursor over the beds when watering.
  if (screen === SCREEN_PLAY && state.tool === 'water' && hover && hover.x > GRID.x - 20 && hover.x < GRID.x + 700 && hover.y > GRID.y - 20 && hover.y < GRID.y + 430) {
    drawWateringCan(ctx, hover.x + 18, hover.y - 22, 0.8);
  }
  if (screen === SCREEN_TITLE) drawTitle(ctx, best);
  if (screen === SCREEN_OVER) drawOver(ctx, state, best);
}

export { drawWateringCan };
