// The survey ship: thrust, drift, boost, and the fuel they burn. The ship
// keeps its velocity in space, so every burn is a decision — thrust to go,
// drift to save fuel, brake to arrive, boost when the storm is close.

export const SHIP = {
  turnRate: 2.9, // radians per second
  thrustAccel: 165, // units per second squared
  boostAccel: 320,
  brakeAccel: 120,
  maxSpeed: 300,
  thrustBurn: 4.2, // fuel per second
  boostBurn: 11.5,
  brakeBurn: 1.4,
  drag: 0.06, // gentle space drag so drift slowly settles
  radius: 16,
};

/** A fresh ship parked beside the home dock, tanks full. */
export function createShip(x, y) {
  return {
    x, y,
    vx: 0, vy: 0,
    angle: -Math.PI / 4,
    fuel: 100,
    fuelMax: 100,
    hull: 100,
    hullMax: 100,
    credits: 0,
    thrusting: false,
    boosting: false,
    braking: false,
    flame: 0, // 0..1 engine flame strength, for the renderer
    hurtFlash: 0,
    invulnerable: 0, // brief grace after an asteroid hit, so one rock cannot drain the hull
    upgrades: { engineTune: false, chartFragment: false, shield: false },
    trail: [],
  };
}

/** Fuel burned per second at the current throttle, after upgrades. */
export function burnRate(ship, input) {
  let rate = 0;
  if (input.boost && input.thrust) rate = SHIP.boostBurn;
  else if (input.thrust) rate = SHIP.thrustBurn;
  else if (input.brake) rate = SHIP.brakeBurn;
  if (ship.upgrades.engineTune) rate *= 0.75;
  return rate;
}

/**
 * Advance the ship one fixed step. `input` is {left, right, thrust, brake,
 * boost}. Returns events: {hitAsteroid, heatDamage} so the caller can
 * announce them. Fuel never goes below zero; an empty tank means drift only.
 */
export function stepShip(ship, input, dt, world) {
  const events = { hitAsteroid: false, heatDamage: false };
  const powered = ship.fuel > 0;

  if (input.left) ship.angle -= SHIP.turnRate * dt;
  if (input.right) ship.angle += SHIP.turnRate * dt;

  ship.thrusting = Boolean(input.thrust && powered);
  ship.boosting = Boolean(input.thrust && input.boost && powered);
  ship.braking = Boolean(input.brake && powered);

  if (ship.thrusting) {
    const accel = ship.boosting ? SHIP.boostAccel : SHIP.thrustAccel;
    ship.vx += Math.cos(ship.angle) * accel * dt;
    ship.vy += Math.sin(ship.angle) * accel * dt;
  }
  if (ship.braking) {
    const speed = Math.hypot(ship.vx, ship.vy);
    if (speed > 1) {
      const cut = Math.min(speed, SHIP.brakeAccel * dt);
      ship.vx -= (ship.vx / speed) * cut;
      ship.vy -= (ship.vy / speed) * cut;
    }
  }

  const burn = burnRate(ship, input);
  if (burn > 0 && powered) ship.fuel = Math.max(0, ship.fuel - burn * dt);

  const dragFactor = Math.max(0, 1 - SHIP.drag * dt);
  ship.vx *= dragFactor;
  ship.vy *= dragFactor;
  const speed = Math.hypot(ship.vx, ship.vy);
  if (speed > SHIP.maxSpeed) {
    ship.vx = (ship.vx / speed) * SHIP.maxSpeed;
    ship.vy = (ship.vy / speed) * SHIP.maxSpeed;
  }
  ship.x += ship.vx * dt;
  ship.y += ship.vy * dt;
  ship.x = Math.max(30, Math.min(world.width - 30, ship.x));
  ship.y = Math.max(30, Math.min(world.height - 30, ship.y));

  ship.flame += ((ship.boosting ? 1 : ship.thrusting ? 0.65 : 0) - ship.flame) * Math.min(1, dt * 10);
  if (ship.hurtFlash > 0) ship.hurtFlash = Math.max(0, ship.hurtFlash - dt * 2.2);
  if (ship.invulnerable > 0) ship.invulnerable = Math.max(0, ship.invulnerable - dt);

  // Engine trail: bright particles that make thrust and drift readable.
  if (ship.thrusting) {
    const back = ship.angle + Math.PI;
    ship.trail.push({
      x: ship.x + Math.cos(back) * 14,
      y: ship.y + Math.sin(back) * 14,
      vx: ship.vx * 0.25 + Math.cos(back) * (ship.boosting ? 90 : 55),
      vy: ship.vy * 0.25 + Math.sin(back) * (ship.boosting ? 90 : 55),
      life: ship.boosting ? 0.85 : 0.55,
      maxLife: ship.boosting ? 0.85 : 0.55,
      boost: ship.boosting,
    });
  }
  for (let i = ship.trail.length - 1; i >= 0; i -= 1) {
    const p = ship.trail[i];
    p.life -= dt;
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    if (p.life <= 0) ship.trail.splice(i, 1);
  }
  if (ship.trail.length > 260) ship.trail.splice(0, ship.trail.length - 260);

  return events;
}

/** Current speed in units per second. */
export function shipSpeed(ship) {
  return Math.hypot(ship.vx, ship.vy);
}

/** Fuel as a 0..1 fraction, for bars and low-fuel warnings. */
export function fuelFraction(ship) {
  return ship.fuelMax > 0 ? ship.fuel / ship.fuelMax : 0;
}

/** True when the tanks are empty and the drift has nearly stopped. */
export function isStranded(ship) {
  return ship.fuel <= 0 && shipSpeed(ship) < 6;
}

/** Apply hull damage, halved by the Aegis shield when fitted. */
export function damageHull(ship, amount) {
  const dealt = ship.upgrades.shield ? amount * 0.5 : amount;
  ship.hull = Math.max(0, ship.hull - dealt);
  ship.hurtFlash = 1;
  return dealt;
}
