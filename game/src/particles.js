// Short-lived sparkles: water droplets, harvest stars, planting puffs.
// Purely visual — nothing here touches the garden rules.

export function createParticles() {
  return { list: [] };
}

export function burst(particles, x, y, kind, count = 12) {
  const colours = {
    water: ['#3fa7e0', '#7ec8f0', '#bfe8ff'],
    harvest: ['#f2b705', '#ffd60a', '#fff3b0'],
    plant: ['#7ec850', '#a8e063', '#5d8a3a'],
    clear: ['#d9c48f', '#b8a06a', '#fff8e7'],
  }[kind] ?? ['#ffffff'];
  for (let i = 0; i < count; i += 1) {
    const angle = Math.random() * Math.PI * 2;
    const speed = 40 + Math.random() * 90;
    particles.list.push({
      x, y,
      vx: Math.cos(angle) * speed,
      vy: Math.sin(angle) * speed - 30,
      life: 0.5 + Math.random() * 0.4,
      age: 0,
      size: 2 + Math.random() * 4,
      colour: colours[i % colours.length],
    });
  }
}

export function stepParticles(particles, dt) {
  for (const p of particles.list) {
    p.age += dt;
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    p.vy += 160 * dt;
  }
  particles.list = particles.list.filter((p) => p.age < p.life);
}

export function drawParticles(ctx, particles) {
  for (const p of particles.list) {
    const alpha = 1 - p.age / p.life;
    ctx.globalAlpha = alpha;
    ctx.fillStyle = p.colour;
    ctx.beginPath();
    ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
}
