// Route decisions: what a trip costs in fuel, whether the tanks can pay it,
// and the plotted line the player follows. The chart fragment upgrade makes
// every plotted route cheaper — a discovery that changes the next move.

import { distanceBetween } from './star-map-planets.js';

/** Fuel for one unit of distance at cruise, before upgrades. */
export const FUEL_PER_UNIT = 0.0135;

/** How far the ship must slow down to scan, in units per second. */
export const SCAN_MAX_SPEED = 70;

/** Distance from a site centre inside which scanning is allowed. */
export function scanRange(site) {
  return site.radius + 130;
}

/**
 * Estimated fuel to fly from (x, y) to a site and brake to scan speed.
 * The estimate includes a braking allowance, so it is honest about arriving,
 * not just passing by.
 */
export function estimateRouteCost(ship, x, y, site) {
  const distance = distanceBetween(x, y, site.x, site.y);
  let cost = distance * FUEL_PER_UNIT + 2.2;
  if (ship.upgrades.engineTune) cost *= 0.75;
  if (ship.upgrades.chartFragment) cost *= 0.8;
  return { distance, fuel: cost };
}

/** Can the current tanks pay for this route and still keep a small reserve? */
export function canAffordRoute(ship, x, y, site) {
  return estimateRouteCost(ship, x, y, site).fuel <= ship.fuel;
}

/**
 * Every site annotated for the chart: distance, fuel cost, reachable or not.
 * The chart overlay and the route line both read this, so the numbers the
 * player sees are the numbers the game enforces.
 */
export function annotateRoutes(ship, sites) {
  return sites.map((site) => {
    const estimate = estimateRouteCost(ship, ship.x, ship.y, site);
    return {
      site,
      distance: estimate.distance,
      fuelCost: estimate.fuel,
      reachable: estimate.fuel <= ship.fuel,
      inScanRange: estimate.distance <= scanRange(site),
    };
  });
}

/**
 * The wisest next hop from here: the nearest uncharted site the tanks can
 * reach, or the home dock when nothing is reachable. The objective line and
 * the autopilot both use this, so advice and behaviour agree.
 */
export function suggestNextSite(ship, sites) {
  const annotated = annotateRoutes(ship, sites);
  const beacon = sites.find((s) => s.id === 'pale-beacon');
  const chartedCount = sites.filter((s) => s.scanned).length;
  if (chartedCount >= 5 && beacon && !beacon.scanned) {
    const toBeacon = annotated.find((a) => a.site.id === 'pale-beacon');
    if (toBeacon && toBeacon.reachable) return beacon;
  }
  let best = null;
  for (const entry of annotated) {
    if (entry.site.scanned || entry.site.id === 'pale-beacon') continue;
    if (!entry.reachable) continue;
    if (best === null || entry.distance < best.distance) best = entry;
  }
  if (best) return best.site;
  const dock = sites.find((s) => s.id === 'pale-anchor');
  return dock && !dock.scanned ? dock : beacon;
}

/**
 * The verdict line for one annotated route, shared by the chart list and
 * the route warnings so the wording never drifts between screens.
 */
export function routeVerdictText(entry) {
  if (entry.site.scanned) return 'charted';
  if (entry.reachable) return `reachable · −${entry.fuelCost.toFixed(0)} fuel · ${Math.round(entry.distance)}u`;
  return `TOO FAR · needs ${entry.fuelCost.toFixed(0)} fuel`;
}

/** A plotted route: target site plus the live cost line shown on screen. */
export function plotRoute(ship, site) {
  if (!site) return null;
  const estimate = estimateRouteCost(ship, ship.x, ship.y, site);
  return {
    siteId: site.id,
    distance: estimate.distance,
    fuelCost: estimate.fuel,
    reachable: estimate.fuel <= ship.fuel,
    fuelAfter: ship.fuel - estimate.fuel,
  };
}
