// The discovery log, the expedition objective, and the win/lose rules.
// Every finished scan writes a dated entry here; the log panel on the HUD
// reads it back, so progress is always visible at a glance.

import { suggestNextSite } from './fuel-route-decisions.js';
import { isStranded } from './ship-thrust-and-drift.js';

/** Sites that must be charted before the Beacon will answer a scan. */
export const BEACON_UNLOCK_CHARTED = 5;

/** A fresh log with the launch entry already written. */
export function createDiscoveryLog() {
  return {
    entries: [
      {
        title: 'Expedition launched',
        body: 'Survey ship away from Pale Anchor Dock. Chart 5 sites, then reach the Pale Beacon.',
        rewardLine: 'Tanks full · hull sound',
        fresh: 0,
      },
    ],
    chartedCount: 0,
  };
}

/** Record a finished scan. The newest entry glows briefly on the HUD. */
export function recordDiscovery(log, site, rewardLine, clockText) {
  log.entries.push({
    title: `${site.name} charted`,
    body: site.lore,
    rewardLine,
    clockText,
    fresh: 1,
  });
  log.chartedCount = log.entries.length - 1;
  return log.entries[log.entries.length - 1];
}

/** Fade the "fresh" glow on log entries. */
export function ageLog(log, dt) {
  for (const entry of log.entries) {
    if (entry.fresh > 0) entry.fresh = Math.max(0, entry.fresh - dt * 0.25);
  }
}

/** The one-line objective shown under the top HUD bar. */
export function currentObjective(ship, sites, scan) {
  const beacon = sites.find((s) => s.id === 'pale-beacon');
  const charted = sites.filter((s) => s.scanned).length;
  if (scan) {
    const site = sites.find((s) => s.id === scan.siteId);
    return `Scanning ${site ? site.name : 'site'}… hold position`;
  }
  if (beacon && beacon.scanned) return 'The Pale Beacon is charted — expedition complete!';
  if (charted >= BEACON_UNLOCK_CHARTED) {
    return 'Chart complete — fly to the Pale Beacon and scan it to finish the expedition';
  }
  const next = suggestNextSite(ship, sites);
  if (next && next.id === 'pale-anchor' && ship.fuel < 30) {
    return 'Tanks low — return to Pale Anchor Dock to refuel';
  }
  if (next) return `Chart ${BEACON_UNLOCK_CHARTED - charted} more site(s) — nearest reachable: ${next.name}`;
  return 'Explore the Pale Expanse';
}

/**
 * Win and lose checks, run every step. Win: the Beacon is scanned. Lose:
 * hull gone, the solar storm catches the ship as the clock runs out, or the
 * ship drifts powerless with empty tanks.
 */
export function checkExpeditionEnd(ship, sites, clock) {
  const beacon = sites.find((s) => s.id === 'pale-beacon');
  if (beacon && beacon.scanned) return { ended: true, won: true, reason: 'beacon' };
  if (ship.hull <= 0) return { ended: true, won: false, reason: 'hull' };
  if (clock.remaining <= 0) return { ended: true, won: false, reason: 'storm' };
  if (isStranded(ship)) return { ended: true, won: false, reason: 'stranded' };
  return { ended: false, won: false, reason: null };
}

/** The expedition clock and the solar storm that ends it. */
export function createExpeditionClock(totalSeconds) {
  return { total: totalSeconds, remaining: totalSeconds, stormX: -600 };
}

/**
 * Advance the clock. The storm front starts moving once a third of the
 * expedition has passed and sweeps the map left to right; flying inside it
 * burns hull every second.
 */
export function stepExpeditionClock(clock, ship, world, dt) {
  clock.remaining = Math.max(0, clock.remaining - dt);
  const elapsed = clock.total - clock.remaining;
  const stormStart = clock.total * 0.34;
  if (elapsed > stormStart) {
    const sweepSeconds = clock.total - stormStart;
    const progress = Math.min(1, (elapsed - stormStart) / sweepSeconds);
    clock.stormX = -600 + progress * (world.width + 1200);
  }
  return ship.x < clock.stormX;
}

/** "04:37" style clock text for the HUD and log timestamps. */
export function formatClock(seconds) {
  const total = Math.max(0, Math.ceil(seconds));
  const minutes = Math.floor(total / 60);
  const rest = total % 60;
  return `${String(minutes).padStart(2, '0')}:${String(rest).padStart(2, '0')}`;
}

/** End-of-expedition summary lines for the win/lose screen. */
export function expeditionSummary(ship, sites, clock, won) {
  const charted = sites.filter((s) => s.scanned).length;
  const chartBonus = charted * 60;
  const beaconBonus = won ? 300 : 0;
  const timeBonus = Math.round(clock.remaining);
  const score = ship.credits + chartBonus + beaconBonus + timeBonus;
  return {
    charted,
    credits: ship.credits,
    timeLeft: formatClock(clock.remaining),
    score,
    breakdown: [
      `Credits ${ship.credits}`,
      `Charting bonus ${chartBonus}`,
      won ? `Beacon bonus ${beaconBonus}` : 'Beacon bonus 0',
      `Time bonus ${timeBonus}`,
    ],
  };
}
