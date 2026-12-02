// The crops: what each one costs, how long it takes, what it sells for,
// and which season rewards it. Growth is in whole days: a crop planted
// on day D with `daysToGrow` G is ripe at dawn on day D+G if it was
// watered on enough of those days. Stages are 0 sprout, 1 growing,
// 2 nearly ripe, 3 ripe — every crop is recognisable at every stage.

export const CROPS = [
  {
    id: 'lettuce', name: 'Lettuce', seedCost: 3, daysToGrow: 2, sell: 4,
    colour: '#7ed957', fruitColour: '#a8e063', season: 'Spring',
    blurb: 'Quick and cheap — Spring pays double.',
  },
  {
    id: 'carrot', name: 'Carrot', seedCost: 4, daysToGrow: 3, sell: 6,
    colour: '#ff8c42', fruitColour: '#ff7b1c', season: 'Spring',
    blurb: 'Steady 3-day crop, hides under the soil.',
  },
  {
    id: 'strawberry', name: 'Strawberry', seedCost: 6, daysToGrow: 3, sell: 10,
    colour: '#ff5d8f', fruitColour: '#e63956', season: 'Spring',
    blurb: 'Dear seed, sweet payoff in 3 days.',
  },
  {
    id: 'tomato', name: 'Tomato', seedCost: 5, daysToGrow: 4, sell: 10,
    colour: '#e63946', fruitColour: '#d62828', season: 'Summer',
    blurb: 'Summer pays double for tomatoes.',
  },
  {
    id: 'sunflower', name: 'Sunflower', seedCost: 6, daysToGrow: 5, sell: 13,
    colour: '#ffd60a', fruitColour: '#ffb703', season: 'Summer',
    blurb: 'Tall, slow, and worth the wait.',
  },
  {
    id: 'pumpkin', name: 'Pumpkin', seedCost: 8, daysToGrow: 6, sell: 18,
    colour: '#fb8500', fruitColour: '#f48c06', season: 'Autumn',
    blurb: 'The Autumn prize — plant early.',
  },
];

export function cropById(id) {
  return CROPS.find((c) => c.id === id) ?? null;
}

/** Growth stage 0..3 for a crop with `progress` watered-days out of `daysToGrow`. */
export function growthStage(crop, progress) {
  if (progress >= crop.daysToGrow) return 3;
  const frac = progress / crop.daysToGrow;
  if (frac < 0.34) return 0;
  if (frac < 0.67) return 1;
  return 2;
}

/** Sale price for one crop, doubled when it is the current season's bonus. */
export function salePrice(crop, seasonName) {
  return crop.season === seasonName ? crop.sell * 2 : crop.sell;
}
