// Sunnybrook Garden — every tuning number and colour in one place.
// The playfield is a fixed 1280x720 logical area; the renderer scales it
// to the window, so no rule below depends on the screen size.

export const FIELD = { width: 1280, height: 720 };

// The garden: 8 columns x 5 rows of plots, drawn as four raised beds.
export const GRID = { cols: 8, rows: 5, x: 316, y: 168, cell: 76, gap: 8 };

// A season is 7 days; three growing seasons, then the Harvest Festival.
export const SEASONS = [
  { name: 'Spring', days: 7, bonus: 'lettuce', bonusText: 'Lettuce pays double' },
  { name: 'Summer', days: 7, bonus: 'tomato', bonusText: 'Tomatoes pay double' },
  { name: 'Autumn', days: 7, bonus: 'pumpkin', bonusText: 'Pumpkins pay double' },
];
export const TOTAL_DAYS = 21;
export const GOAL_COINS = 800;
export const START_COINS = 40;

// Energy: every garden action (plant, water, clear, harvest) costs 1.
// A day's 30 energy never covers all 40 beds, so the player must choose
// which crops to tend — that choice is the game.
export const ENERGY_MAX = 30;

// Water: a plot dries by this much at dawn; a crop only grows on a day
// it was watered enough (moisture at dawn >= GROW_MOISTURE).
export const WATER = { canAdd: 65, dryPerDay: 38, growMoisture: 30, wiltDryDays: 2 };
export const FERTILISER_COST = 3;

export const TOOLS = {
  plant: 'plant',
  water: 'water',
  trowel: 'trowel',
  harvest: 'harvest',
};

// Tools in the order they appear in the toolbar, with their keys.
export const TOOL_LIST = [
  { id: 'plant', key: '1', label: 'Plant', hint: 'Click a plot to sow the chosen seed' },
  { id: 'water', key: '2', label: 'Water', hint: 'Click a plot to water it (+65)' },
  { id: 'trowel', key: '3', label: 'Trowel', hint: 'Click to clear weeds and aphids' },
  { id: 'harvest', key: '4', label: 'Harvest', hint: 'Click a ripe crop to pick it' },
];

export const PALETTE = {
  sky: '#bfe8ff',
  skyTop: '#8fd0f5',
  grass: '#7ec850',
  grassDark: '#63a83e',
  path: '#e8d9a8',
  soil: '#7a5230',
  soilDark: '#5d3d22',
  soilWet: '#4e3018',
  bed: '#a9713f',
  bedEdge: '#8a5a2e',
  panel: '#fff8e7',
  panelEdge: '#d9c48f',
  ink: '#2e2418',
  muted: '#6b5d43',
  gold: '#f2b705',
  green: '#3f9e3f',
  red: '#d94f3d',
  waterBlue: '#3fa7e0',
  white: '#ffffff',
};

export const FONT = 'system-ui, -apple-system, "Segoe UI", sans-serif';

export const BEST_KEY = 'sunnybrook-garden.best-coins';
