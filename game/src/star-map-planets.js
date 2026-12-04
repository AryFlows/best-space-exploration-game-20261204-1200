// The Pale Expanse: a hand-balanced star map of ten chartable sites. Near
// sites pay small, far sites pay big, and the Beacon waits in the far corner
// so every route across the map is a real fuel decision. A seeded jitter
// keeps each expedition slightly different without breaking the balance.

export const WORLD = { width: 4200, height: 2900 };

/** Planet and site kinds the renderer knows how to draw as distinct places. */
export const SITE_KINDS = {
  dock: 'dock',
  cratered: 'cratered',
  gasGiant: 'gasGiant',
  ringed: 'ringed',
  ice: 'ice',
  lava: 'lava',
  comet: 'comet',
  station: 'station',
  belt: 'belt',
  beacon: 'beacon',
};

/**
 * The expedition chart. `anchor` is the balanced position; the seeded jitter
 * moves a site by at most 90 units. Rewards: credits, fuel, hull, or an
 * upgrade flag that changes the next route decision.
 */
const SITE_PLAN = [
  {
    id: 'pale-anchor', name: 'Pale Anchor Dock', kind: 'dock', anchor: [420, 2380], radius: 46,
    reward: { credits: 0, fuel: 999, hull: 20, upgrade: null },
    headline: 'Home dock — free refuel',
    lore: 'The survey tender that launched you. Its cranes will top up your tanks any time you return.',
  },
  {
    id: 'cinder-moon', name: 'Cinder Moon', kind: 'cratered', anchor: [980, 2050], radius: 54,
    reward: { credits: 45, fuel: 4, hull: 0, upgrade: null },
    headline: 'Ore samples · +45 credits',
    lore: 'A pocked little moon. Old impact glass glitters in every crater — worth a tidy sum back home.',
  },
  {
    id: 'hollow-comet', name: 'Hollow Comet', kind: 'comet', anchor: [1560, 2280], radius: 40,
    reward: { credits: 30, fuel: 6, hull: 0, upgrade: 'engineTune' },
    headline: 'Engine tune · burn −25%',
    lore: 'A comet with a hollow heart. A drifting engine pod inside still holds a clean injector tune.',
  },
  {
    id: 'amber-giant', name: 'Amber Giant', kind: 'gasGiant', anchor: [1480, 1540], radius: 96,
    reward: { credits: 60, fuel: 26, hull: 0, upgrade: null },
    headline: 'Fuel cache · +26 fuel',
    lore: 'Banded storms the size of continents. A forgotten fuel cache orbits in its calm upper air.',
  },
  {
    id: 'vesper-ring', name: 'Vesper Ring', kind: 'ringed', anchor: [2280, 1760], radius: 74,
    reward: { credits: 70, fuel: 8, hull: 0, upgrade: 'chartFragment' },
    headline: 'Chart fragment · routes −20%',
    lore: 'Its ring is a library of ice shards. One shard carries a star chart etched by an older survey.',
  },
  {
    id: 'sunken-relay', name: 'Sunken Relay', kind: 'station', anchor: [2380, 820], radius: 44,
    reward: { credits: 90, fuel: 8, hull: 45, upgrade: null },
    headline: 'Repair bay · +45 hull',
    lore: 'A relay station sunk into a dust sea. Its repair arms still answer a polite docking ping.',
  },
  {
    id: 'frostmere', name: 'Frostmere', kind: 'ice', anchor: [3160, 1380], radius: 66,
    reward: { credits: 110, fuel: 10, hull: 0, upgrade: 'shield' },
    headline: 'Aegis shield · damage halved',
    lore: 'An ice world under a frozen sky. A shield projector sleeps in its glacier, cold and intact.',
  },
  {
    id: 'emberfall', name: 'Emberfall', kind: 'lava', anchor: [3260, 560], radius: 62,
    reward: { credits: 170, fuel: 12, hull: 0, upgrade: null },
    headline: 'Ember gems · +170 credits',
    lore: 'Rivers of lava braid its nightside. The gems that cool on its shores are the richest find out here.',
  },
  {
    id: 'choir-belt', name: 'Choir Belt', kind: 'belt', anchor: [3560, 2080], radius: 58,
    reward: { credits: 130, fuel: 14, hull: 0, upgrade: null },
    headline: 'Cargo cache · +130 credits',
    lore: 'Asteroids that hum in chords as they tumble. Someone cached cargo here and never came back.',
  },
  {
    id: 'pale-beacon', name: 'The Pale Beacon', kind: 'beacon', anchor: [3820, 380], radius: 50,
    reward: { credits: 250, fuel: 0, hull: 0, upgrade: null },
    headline: 'Chart the Beacon to win',
    lore: 'A signal older than the survey itself, pulsing from the far corner. Chart it and the Expanse is yours.',
  },
];

/** Halo tint per site kind, so each place glows in its own colour. */
export const SITE_GLOW = {
  dock: 'rgba(125,255,176,0.16)',
  cratered: 'rgba(230,220,190,0.16)',
  gasGiant: 'rgba(255,180,90,0.2)',
  ringed: 'rgba(150,200,255,0.18)',
  ice: 'rgba(190,235,255,0.2)',
  lava: 'rgba(255,120,70,0.2)',
  comet: 'rgba(170,230,255,0.18)',
  station: 'rgba(190,210,240,0.16)',
  belt: 'rgba(255,224,150,0.16)',
  beacon: 'rgba(255,210,63,0.22)',
};

/** Build the world for one expedition: sites, asteroids, nebulae, starfield. */
export function buildWorld(random) {
  const sites = SITE_PLAN.map((plan) => ({
    id: plan.id,
    name: plan.name,
    kind: plan.kind,
    x: plan.anchor[0] + random.range(-80, 80),
    y: plan.anchor[1] + random.range(-80, 80),
    radius: plan.radius,
    reward: plan.reward,
    headline: plan.headline,
    lore: plan.lore,
    charted: plan.id === 'pale-anchor',
    scanned: false,
    glow: SITE_GLOW[plan.kind] || 'rgba(140,190,255,0.16)',
    scanPulse: random.angle(),
  }));

  const asteroids = [];
  for (let i = 0; i < 90; i += 1) {
    const big = random.chance(0.12);
    asteroids.push({
      x: random.range(80, WORLD.width - 80),
      y: random.range(80, WORLD.height - 80),
      r: big ? random.range(30, 44) : random.range(10, 26),
      vx: random.range(-9, 9),
      vy: random.range(-9, 9),
      spin: random.range(-0.6, 0.6),
      angle: random.angle(),
      seed: random.range(0, 100),
    });
  }

  const nebulae = [];
  const tints = ['#2b4a8f', '#5b3a8e', '#1f6f7a', '#8f4a6b', '#3a5f9e'];
  for (let i = 0; i < 9; i += 1) {
    nebulae.push({
      x: random.range(0, WORLD.width),
      y: random.range(0, WORLD.height),
      r: random.range(420, 900),
      tint: tints[i % tints.length],
      alpha: random.range(0.1, 0.2),
    });
  }

  const stars = [];
  for (let layer = 0; layer < 3; layer += 1) {
    const count = 260 - layer * 60;
    for (let i = 0; i < count; i += 1) {
      stars.push({
        x: random.range(0, WORLD.width),
        y: random.range(0, WORLD.height),
        layer,
        size: 0.8 + layer * 0.9 + random.range(0, 0.7),
        twinkle: random.range(0, Math.PI * 2),
      });
    }
  }

  return { sites, asteroids, nebulae, stars };
}

/** Straight-line distance between two points. */
export function distanceBetween(ax, ay, bx, by) {
  const dx = bx - ax;
  const dy = by - ay;
  return Math.sqrt(dx * dx + dy * dy);
}

/** The nearest site to a point, or null when the map is empty. */
export function nearestSite(sites, x, y) {
  let best = null;
  let bestDistance = Infinity;
  for (const site of sites) {
    const d = distanceBetween(x, y, site.x, site.y);
    if (d < bestDistance) {
      bestDistance = d;
      best = site;
    }
  }
  return best;
}
