// Scan and discover: fly close, slow down, and let the scanner ring answer
// with the site's data. A finished scan pays the site's discovery — credits,
// fuel, repairs, or an upgrade — and writes it into the discovery log.

import { SCAN_MAX_SPEED, scanRange } from './fuel-route-decisions.js';
import { shipSpeed } from './ship-thrust-and-drift.js';
import { distanceBetween } from './star-map-planets.js';

export const SCAN_SECONDS = 1.7;

/** The site the scanner can work on right now, or null with a reason. */
export function scanTarget(ship, sites) {
  let best = null;
  let bestDistance = Infinity;
  for (const site of sites) {
    const d = distanceBetween(ship.x, ship.y, site.x, site.y);
    if (d < bestDistance) {
      bestDistance = d;
      best = site;
    }
  }
  if (!best) return { site: null, ready: false, reason: 'No site in range' };
  if (best.scanned && best.id !== 'pale-anchor') {
    return { site: best, ready: false, reason: `${best.name} already charted` };
  }
  if (best.id === 'pale-beacon') {
    const charted = sites.filter((s) => s.scanned).length;
    if (charted < 5) {
      return { site: best, ready: false, reason: `The Beacon is dormant — chart ${5 - charted} more site(s) to wake it` };
    }
  }
  if (bestDistance > scanRange(best)) {
    return { site: best, ready: false, reason: `Fly closer to ${best.name} to scan` };
  }
  if (shipSpeed(ship) > SCAN_MAX_SPEED) {
    return { site: best, ready: false, reason: 'Slow down to scan (S = brake)' };
  }
  return { site: best, ready: true, reason: `Press E to scan ${best.name}` };
}

/** Begin a scan. Returns the scan state, or null when scanning is not ready. */
export function startScan(ship, sites) {
  const target = scanTarget(ship, sites);
  if (!target.ready) return null;
  return { siteId: target.site.id, progress: 0, ring: 0, packets: 0 };
}

/**
 * Advance a running scan. The ring grows toward the site and answers with
 * data pings; drifting out of range or speeding up breaks the lock.
 * Returns 'scanning', 'broken', or 'complete'.
 */
export function stepScan(scan, ship, sites, dt) {
  const site = sites.find((s) => s.id === scan.siteId);
  if (!site) return 'broken';
  const distance = distanceBetween(ship.x, ship.y, site.x, site.y);
  if (distance > scanRange(site) + 40 || shipSpeed(ship) > SCAN_MAX_SPEED + 55) return 'broken';
  scan.progress += dt / SCAN_SECONDS;
  scan.ring = Math.min(1, scan.progress);
  scan.packets = Math.min(24, Math.floor(scan.progress * 24));
  return scan.progress >= 1 ? 'complete' : 'scanning';
}

/**
 * Pay a finished scan's discovery into the ship and describe it for the log
 * and the reward popup. The dock refuels fully and can be reused; every
 * other site pays once.
 */
export function applyDiscovery(ship, site) {
  const reward = site.reward;
  const gained = { credits: 0, fuel: 0, hull: 0, upgrade: null };
  if (site.id === 'pale-anchor') {
    gained.fuel = ship.fuelMax - ship.fuel;
    ship.fuel = ship.fuelMax;
    gained.hull = Math.min(reward.hull, ship.hullMax - ship.hull);
    ship.hull += gained.hull;
    return gained;
  }
  site.scanned = true;
  site.charted = true;
  gained.credits = reward.credits;
  ship.credits += reward.credits;
  gained.fuel = Math.min(reward.fuel, ship.fuelMax - ship.fuel);
  ship.fuel += gained.fuel;
  gained.hull = Math.min(reward.hull, ship.hullMax - ship.hull);
  ship.hull += gained.hull;
  if (reward.upgrade && !ship.upgrades[reward.upgrade]) {
    ship.upgrades[reward.upgrade] = true;
    gained.upgrade = reward.upgrade;
  }
  return gained;
}

/** A short human line for a reward, used by the popup and the log. */
export function describeReward(gained) {
  const parts = [];
  if (gained.credits) parts.push(`+${gained.credits} credits`);
  if (gained.fuel) parts.push(`+${Math.round(gained.fuel)} fuel`);
  if (gained.hull) parts.push(`+${Math.round(gained.hull)} hull`);
  if (gained.upgrade === 'engineTune') parts.push('Engine tune: burn −25%');
  if (gained.upgrade === 'chartFragment') parts.push('Chart fragment: routes −20%');
  if (gained.upgrade === 'shield') parts.push('Aegis shield: damage halved');
  return parts.length ? parts.join(' · ') : 'Tanks topped up';
}

/** Burst particles for the discovery moment, seeded by the site position. */
export function discoveryBurst(site) {
  const particles = [];
  for (let i = 0; i < 46; i += 1) {
    const angle = (i / 46) * Math.PI * 2 + (site.x % 7) * 0.13;
    const speed = 60 + ((i * 37) % 130);
    particles.push({
      x: site.x, y: site.y,
      vx: Math.cos(angle) * speed,
      vy: Math.sin(angle) * speed,
      life: 1.1, maxLife: 1.1,
      size: 2 + (i % 3),
    });
  }
  return particles;
}
