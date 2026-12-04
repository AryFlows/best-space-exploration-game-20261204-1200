// Deterministic screenshot staging. Each scene flies the real rules forward
// with a simple autopilot — steer toward the target site, thrust when lined
// up, brake on approach, scan on arrival — so every frame is what a real
// expedition looks like, and the same seed always gives the same frame.

import { SCAN_MAX_SPEED, scanRange, suggestNextSite } from './fuel-route-decisions.js';
import { shipSpeed } from './ship-thrust-and-drift.js';
import { distanceBetween } from './star-map-planets.js';

const STEP = 1 / 60;
const MAX_STEPS = 60 * 300;

function angleDifference(a, b) {
  let d = b - a;
  while (d > Math.PI) d -= Math.PI * 2;
  while (d < -Math.PI) d += Math.PI * 2;
  return d;
}

/** Autopilot input for one step: chase `target`, brake inside scan range. */
export function autopilotInput(state, target) {
  const ship = state.ship;
  const input = { left: false, right: false, thrust: false, brake: false, boost: false };
  if (!target) return input;
  const distance = distanceBetween(ship.x, ship.y, target.x, target.y);
  let wanted = Math.atan2(target.y - ship.y, target.x - ship.x);
  // Steer around the nearest asteroid when one looms close ahead.
  if (state.world) {
    for (const rock of state.world.asteroids) {
      const rockDistance = distanceBetween(ship.x, ship.y, rock.x, rock.y);
      if (rockDistance < rock.r + 85) {
        const away = Math.atan2(ship.y - rock.y, ship.x - rock.x);
        wanted = away + angleDifference(away, wanted) * 0.35;
        break;
      }
    }
  }
  const diff = angleDifference(ship.angle, wanted);
  if (diff < -0.06) input.left = true;
  if (diff > 0.06) input.right = true;
  const speed = shipSpeed(ship);
  const brakingDistance = (speed * speed) / (2 * 110) + 60;
  if (distance <= scanRange(target) * 0.75) {
    input.brake = speed > 12;
  } else if (distance < brakingDistance && speed > SCAN_MAX_SPEED * 0.7) {
    input.brake = true;
  } else if (Math.abs(diff) < 0.45) {
    input.thrust = true;
    input.boost = distance > 1400 && speed < 210;
  }
  return input;
}

/** Fly to a site and scan it, using the real step function throughout. */
function flyAndScan(game, site) {
  game.plotTo(site);
  for (let i = 0; i < MAX_STEPS; i += 1) {
    const distance = distanceBetween(game.ship.x, game.ship.y, site.x, site.y);
    if (distance <= scanRange(site) * 0.8 && shipSpeed(game.ship) <= SCAN_MAX_SPEED) {
      game.beginScan();
      for (let s = 0; s < 60 * 4; s += 1) {
        game.step(STEP, { left: false, right: false, thrust: false, brake: true, boost: false });
        if (!game.scan) break;
      }
      return true;
    }
    game.step(STEP, autopilotInput(game, site));
    if (game.ended) return false;
  }
  return false;
}

/**
 * Fly to a world point and settle there, for well-composed scan frames.
 * A PD controller: aim thrust along the velocity error, so the ship glides
 * in and stops on the point instead of orbiting it.
 */
function flyToPoint(game, px, py) {
  const ship = game.ship;
  for (let i = 0; i < 60 * 90; i += 1) {
    const dx = px - ship.x;
    const dy = py - ship.y;
    const distance = Math.hypot(dx, dy);
    const speed = shipSpeed(ship);
    if (distance < 22 && speed < 30) break;
    const desiredSpeed = Math.min(175, distance * 0.85 + 8);
    const desiredVx = distance > 1 ? (dx / distance) * desiredSpeed : 0;
    const desiredVy = distance > 1 ? (dy / distance) * desiredSpeed : 0;
    const errorX = desiredVx - ship.vx;
    const errorY = desiredVy - ship.vy;
    const error = Math.hypot(errorX, errorY);
    const input = { left: false, right: false, thrust: false, brake: false, boost: false };
    if (error > 6) {
      const wanted = Math.atan2(errorY, errorX);
      const diff = angleDifference(ship.angle, wanted);
      if (diff < -0.05) input.left = true;
      if (diff > 0.05) input.right = true;
      if (Math.abs(diff) < 0.55) input.thrust = true;
    }
    if (distance < 70 && speed > desiredSpeed + 25) input.brake = true;
    game.step(STEP, input);
    if (game.ended) return false;
  }
  for (let i = 0; i < 60 * 4 && shipSpeed(game.ship) > 12; i += 1) {
    game.step(STEP, { left: false, right: false, thrust: false, brake: true, boost: false });
  }
  return true;
}

/** Fly partway toward a site and stop mid-thrust for the cover frame. */
function flyPartway(game, site, stopDistance) {
  game.plotTo(site);
  for (let i = 0; i < MAX_STEPS; i += 1) {
    const distance = distanceBetween(game.ship.x, game.ship.y, site.x, site.y);
    if (distance <= stopDistance) {
      // A few thrusting steps so flame and trail are alive in the frame.
      for (let s = 0; s < 26; s += 1) {
        game.step(STEP, autopilotInput(game, site));
      }
      return true;
    }
    game.step(STEP, autopilotInput(game, site));
    if (game.ended) return false;
  }
  return false;
}

/**
 * Stage a named scene on a fresh game and return the screen to draw.
 * cover: mid-expedition, three discoveries logged, thrusting on a plotted
 * route. scan: ring mid-sweep with the data card answering. discovery: the
 * burst and popup the moment a scan pays out. chart: the star-chart overlay.
 */
export function stageShot(name, game) {
  game.reset();
  const byId = (id) => game.world.sites.find((s) => s.id === id);

  if (name === 'scan') {
    flyAndScan(game, byId('cinder-moon'));
    const target = byId('amber-giant');
    game.plotTo(target);
    // Hold station north-west of the giant so the planet, the ring, and
    // the data card all share the frame without hiding each other.
    flyToPoint(game, target.x - 145, target.y - 145);
    if (!game.beginScan()) {
      for (let i = 0; i < 60 * 3 && shipSpeed(game.ship) > 12; i += 1) {
        game.step(STEP, { left: false, right: false, thrust: false, brake: true, boost: false });
      }
      game.beginScan();
    }
    for (let i = 0; i < 56; i += 1) {
      game.step(STEP, { left: false, right: false, thrust: false, brake: true, boost: false });
    }
    return { screen: 'play', chartOpen: false };
  }

  if (name === 'discovery') {
    flyAndScan(game, byId('cinder-moon'));
    flyAndScan(game, byId('hollow-comet'));
    const target = byId('amber-giant');
    game.plotTo(target);
    flyToPoint(game, target.x - 145, target.y - 145);
    game.beginScan();
    for (let s = 0; s < 60 * 4; s += 1) {
      game.step(STEP, { left: false, right: false, thrust: false, brake: true, boost: false });
      if (!game.scan) break;
    }
    for (let i = 0; i < 20; i += 1) {
      game.step(STEP, { left: false, right: false, thrust: false, brake: true, boost: false });
    }
    return { screen: 'play', chartOpen: false };
  }

  if (name === 'chart') {
    flyAndScan(game, byId('cinder-moon'));
    flyAndScan(game, byId('hollow-comet'));
    flyAndScan(game, byId('amber-giant'));
    flyAndScan(game, byId('vesper-ring'));
    game.plotTo(byId('pale-beacon'));
    return { screen: 'play', chartOpen: true };
  }

  // cover (default): three discoveries, a quiet drift while the reward
  // popup clears, then thrust toward the fourth site with the route line
  // live and two planets framing the ship.
  flyAndScan(game, byId('cinder-moon'));
  flyAndScan(game, byId('hollow-comet'));
  flyAndScan(game, byId('amber-giant'));
  for (let i = 0; i < 60 * 5; i += 1) {
    game.step(STEP, { left: false, right: false, thrust: false, brake: true, boost: false });
  }
  const next = suggestNextSite(game.ship, game.world.sites) || byId('vesper-ring');
  flyPartway(game, next, 380);
  game.aimAngle = Math.atan2(next.y - game.ship.y, next.x - game.ship.x);
  game.aimPoint = { x: next.x, y: next.y };
  return { screen: 'play', chartOpen: false };
}
