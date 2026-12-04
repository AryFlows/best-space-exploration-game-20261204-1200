// The survey-console HUD: fuel and hull bars with big numbers, credits, the
// expedition clock, the current objective, the discovery log panel, the
// minimap, the site data card, and the full star-chart overlay. Everything
// is sized to stay readable when a screenshot is shrunk.

import { VIEW } from './render-planets-stars.js';
import { WORLD } from './star-map-planets.js';
import { routeVerdictText } from './fuel-route-decisions.js';
import { fuelFraction } from './ship-thrust-and-drift.js';
import { formatClock } from './discovery-log.js';
import { CONTROL_LINES } from './input-keyboard-mouse.js';

const PANEL = 'rgba(13,24,52,0.9)';
const PANEL_EDGE = '#57b6ff';
const INK = '#ffffff';
const SOFT = '#bcd6f5';

function panel(ctx, x, y, w, h, edge = PANEL_EDGE) {
  ctx.fillStyle = PANEL;
  ctx.fillRect(x, y, w, h);
  ctx.strokeStyle = edge;
  ctx.lineWidth = 2;
  ctx.strokeRect(x, y, w, h);
}

function bar(ctx, x, y, w, h, fraction, colour, label, valueText) {
  ctx.font = 'bold 15px system-ui, sans-serif';
  ctx.fillStyle = SOFT;
  ctx.textAlign = 'left';
  ctx.fillText(label, x, y - 5);
  ctx.fillStyle = 'rgba(255,255,255,0.14)';
  ctx.fillRect(x, y, w, h);
  ctx.fillStyle = colour;
  ctx.fillRect(x, y, Math.max(0, Math.min(1, fraction)) * w, h);
  ctx.strokeStyle = 'rgba(255,255,255,0.55)';
  ctx.lineWidth = 1.5;
  ctx.strokeRect(x, y, w, h);
  ctx.font = 'bold 19px system-ui, sans-serif';
  ctx.fillStyle = INK;
  ctx.textAlign = 'right';
  ctx.fillText(valueText, x + w, y - 5);
}

function wrapText(ctx, text, x, y, maxWidth, lineHeight, maxLines) {
  const words = text.split(' ');
  let line = '';
  let lines = 0;
  for (const word of words) {
    const trial = line ? `${line} ${word}` : word;
    if (ctx.measureText(trial).width > maxWidth && line) {
      ctx.fillText(line, x, y + lines * lineHeight);
      lines += 1;
      if (lines >= maxLines) return lines;
      line = word;
    } else {
      line = trial;
    }
  }
  if (line && lines < maxLines) {
    ctx.fillText(line, x, y + lines * lineHeight);
    lines += 1;
  }
  return lines;
}

/** Top resource bar, objective line, log panel, minimap, and prompts. */
export function drawHud(ctx, state) {
  const { ship, sites, clock, log, objective, prompt, route, popup } = state;

  panel(ctx, 10, 10, 700, 86);
  const fuel = fuelFraction(ship);
  bar(ctx, 24, 40, 300, 20, fuel, fuel < 0.25 ? '#ff7d6b' : '#ffd23f', '⛽ FUEL', `${Math.round(ship.fuel)} / ${ship.fuelMax}`);
  bar(ctx, 24, 82, 300, 16, ship.hull / ship.hullMax, ship.hull < 30 ? '#ff7d6b' : '#7dffb0', '🛡 HULL', `${Math.round(ship.hull)} / ${ship.hullMax}`);
  ctx.textAlign = 'left';
  ctx.font = 'bold 16px system-ui, sans-serif';
  ctx.fillStyle = SOFT;
  ctx.fillText('💰 CREDITS', 344, 35);
  ctx.font = 'bold 30px system-ui, sans-serif';
  ctx.fillStyle = '#ffe08a';
  ctx.fillText(String(ship.credits), 344, 66);
  ctx.font = 'bold 16px system-ui, sans-serif';
  ctx.fillStyle = SOFT;
  ctx.fillText('⏱ EXPEDITION', 470, 35);
  ctx.font = 'bold 30px system-ui, sans-serif';
  ctx.fillStyle = clock.remaining < 60 ? '#ff7d6b' : INK;
  ctx.fillText(formatClock(clock.remaining), 470, 66);
  ctx.font = 'bold 16px system-ui, sans-serif';
  ctx.fillStyle = SOFT;
  ctx.fillText('CHARTED', 596, 35);
  ctx.font = 'bold 30px system-ui, sans-serif';
  ctx.fillStyle = '#7dffb0';
  ctx.fillText(`${sites.filter((s) => s.scanned).length} / ${sites.length - 1}`, 596, 66);

  panel(ctx, 10, 104, 700, 34, '#ffd23f');
  ctx.font = 'bold 17px system-ui, sans-serif';
  ctx.fillStyle = '#ffe9a8';
  ctx.textAlign = 'left';
  ctx.fillText(`◎ ${objective}`, 22, 127);

  drawDiscoveryLogPanel(ctx, log);
  drawMinimap(ctx, state);
  drawUpgradeChips(ctx, ship);

  if (prompt) {
    ctx.font = 'bold 20px system-ui, sans-serif';
    const w = ctx.measureText(prompt).width + 32;
    panel(ctx, VIEW.width / 2 - w / 2, VIEW.height - 64, w, 42, '#7dffb0');
    ctx.fillStyle = '#d8ffe9';
    ctx.textAlign = 'center';
    ctx.fillText(prompt, VIEW.width / 2, VIEW.height - 36);
  }
  if (route && !route.reachable) {
    ctx.font = 'bold 16px system-ui, sans-serif';
    ctx.fillStyle = '#ffb0a0';
    ctx.textAlign = 'center';
    ctx.fillText('⚠ Route needs more fuel than the tanks hold — refuel or hop via a nearer site', VIEW.width / 2, VIEW.height - 78);
  }
  if (popup) drawDiscoveryPopup(ctx, popup);
}

/** The right-hand discovery log: the latest finds, newest glowing. */
export function drawDiscoveryLogPanel(ctx, log) {
  const x = VIEW.width - 356;
  const y = 10;
  const w = 346;
  panel(ctx, x, y, w, 326);
  ctx.font = 'bold 19px system-ui, sans-serif';
  ctx.fillStyle = '#ffe08a';
  ctx.textAlign = 'left';
  ctx.fillText('📖 DISCOVERY LOG', x + 14, y + 28);
  const shown = log.entries.slice(-4).reverse();
  let cursor = y + 54;
  for (const entry of shown) {
    if (entry.fresh > 0.05) {
      ctx.fillStyle = `rgba(125,255,176,${0.1 + entry.fresh * 0.14})`;
      ctx.fillRect(x + 8, cursor - 17, w - 16, 64);
    }
    ctx.font = 'bold 16px system-ui, sans-serif';
    ctx.fillStyle = INK;
    ctx.fillText(entry.title, x + 14, cursor);
    ctx.font = '14px system-ui, sans-serif';
    ctx.fillStyle = SOFT;
    wrapText(ctx, entry.body, x + 14, cursor + 18, w - 28, 15, 2);
    ctx.font = 'bold 14px system-ui, sans-serif';
    ctx.fillStyle = '#7dffb0';
    ctx.fillText(entry.rewardLine, x + 14, cursor + 49);
    cursor += 67;
  }
}

/** Bottom-right minimap: ship, charted sites, uncharted hints, storm edge. */
export function drawMinimap(ctx, state) {
  const { ship, world, clock, route } = state;
  const w = 250;
  const h = 174;
  const x = VIEW.width - w - 10;
  const y = VIEW.height - h - 10;
  panel(ctx, x, y, w, h);
  ctx.font = 'bold 14px system-ui, sans-serif';
  ctx.fillStyle = SOFT;
  ctx.textAlign = 'left';
  ctx.fillText('STAR CHART — M to open', x + 10, y + 20);
  const sx = (wx) => x + 8 + (wx / WORLD.width) * (w - 16);
  const sy = (wy) => y + 28 + (wy / WORLD.height) * (h - 38);
  if (clock.stormX > -600) {
    ctx.fillStyle = 'rgba(255,110,60,0.4)';
    ctx.fillRect(x + 8, y + 28, Math.max(0, sx(clock.stormX) - (x + 8)), h - 38);
  }
  for (const site of world.sites) {
    ctx.beginPath();
    ctx.arc(sx(site.x), sy(site.y), site.id === 'pale-beacon' ? 5 : 4, 0, Math.PI * 2);
    ctx.fillStyle = site.scanned ? '#7dffb0' : site.id === 'pale-beacon' ? '#ffd23f' : '#ffb03f';
    ctx.fill();
  }
  if (route) {
    const target = world.sites.find((s) => s.id === route.siteId);
    if (target) {
      ctx.strokeStyle = route.reachable ? '#7dffb0' : '#ff7d6b';
      ctx.setLineDash([4, 3]);
      ctx.beginPath();
      ctx.moveTo(sx(ship.x), sy(ship.y));
      ctx.lineTo(sx(target.x), sy(target.y));
      ctx.stroke();
      ctx.setLineDash([]);
    }
  }
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.arc(sx(ship.x), sy(ship.y), 4.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#57b6ff';
  ctx.lineWidth = 2;
  ctx.stroke();
}

/** Small chips naming the upgrades the ship carries. */
export function drawUpgradeChips(ctx, ship) {
  const chips = [];
  if (ship.upgrades.engineTune) chips.push('⚙ Engine tune −25% burn');
  if (ship.upgrades.chartFragment) chips.push('🗺 Chart fragment −20% routes');
  if (ship.upgrades.shield) chips.push('🛡 Aegis shield');
  ctx.font = 'bold 14px system-ui, sans-serif';
  let y = 150;
  for (const chip of chips) {
    const w = ctx.measureText(chip).width + 20;
    panel(ctx, 10, y, w, 26, '#7dffb0');
    ctx.fillStyle = '#d8ffe9';
    ctx.textAlign = 'left';
    ctx.fillText(chip, 20, y + 18);
    y += 32;
  }
}

/** The site data card that answers while scanning and after a discovery. */
export function drawSiteDataCard(ctx, site, scanProgress, packets = 0) {
  const w = 430;
  const x = VIEW.width / 2 - w / 2;
  const y = 150;
  panel(ctx, x, y, w, 150, '#7dffb0');
  ctx.textAlign = 'left';
  ctx.font = 'bold 22px system-ui, sans-serif';
  ctx.fillStyle = INK;
  ctx.fillText(site.name, x + 18, y + 34);
  ctx.font = 'bold 16px system-ui, sans-serif';
  ctx.fillStyle = '#ffe08a';
  ctx.fillText(site.headline, x + 18, y + 58);
  ctx.font = '15px system-ui, sans-serif';
  ctx.fillStyle = SOFT;
  wrapText(ctx, site.lore, x + 18, y + 82, w - 36, 19, 3);
  if (scanProgress !== null) {
    ctx.fillStyle = 'rgba(255,255,255,0.15)';
    ctx.fillRect(x + 18, y + 124, w - 36, 12);
    ctx.fillStyle = '#7dffb0';
    ctx.fillRect(x + 18, y + 124, (w - 36) * Math.min(1, scanProgress), 12);
    ctx.font = 'bold 13px system-ui, sans-serif';
    ctx.fillStyle = '#d8ffe9';
    ctx.textAlign = 'right';
    ctx.fillText(`data packets ${packets} / 24`, x + w - 18, y + 118);
  }
}

/** Lower-centre popup celebrating a discovery and its reward figure. */
export function drawDiscoveryPopup(ctx, popup) {
  const w = 540;
  const x = VIEW.width / 2 - w / 2;
  const y = 536;
  panel(ctx, x, y, w, 104, '#ffd23f');
  ctx.textAlign = 'center';
  ctx.font = 'bold 25px system-ui, sans-serif';
  ctx.fillStyle = '#ffe08a';
  ctx.fillText(`✦ DISCOVERY — ${popup.siteName}`, VIEW.width / 2, y + 36);
  ctx.font = 'bold 21px system-ui, sans-serif';
  ctx.fillStyle = '#7dffb0';
  ctx.fillText(popup.rewardLine, VIEW.width / 2, y + 66);
  ctx.font = '15px system-ui, sans-serif';
  ctx.fillStyle = SOFT;
  ctx.fillText('Logged in the discovery log — onward, surveyor', VIEW.width / 2, y + 90);
}

/** The full star-chart overlay: every site, its cost, and the Beacon. */
export function drawStarChart(ctx, state) {
  const { ship, world, annotated, route, clock } = state;
  ctx.fillStyle = '#0a1226';
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  ctx.font = 'bold 30px system-ui, sans-serif';
  ctx.fillStyle = '#ffe08a';
  ctx.textAlign = 'left';
  ctx.fillText('🗺 STAR CHART — THE PALE EXPANSE', 30, 46);
  ctx.font = 'bold 17px system-ui, sans-serif';
  ctx.fillStyle = SOFT;
  ctx.fillText(`Fuel ${Math.round(ship.fuel)} · click a site to plot its route · M to close`, 30, 72);

  const mapX = 30;
  const mapY = 92;
  const mapW = 800;
  const mapH = 540;
  panel(ctx, mapX, mapY, mapW, mapH);
  const sx = (wx) => mapX + 14 + (wx / WORLD.width) * (mapW - 28);
  const sy = (wy) => mapY + 14 + (wy / WORLD.height) * (mapH - 28);
  if (clock.stormX > -600) {
    ctx.fillStyle = 'rgba(255,110,60,0.35)';
    ctx.fillRect(mapX + 14, mapY + 14, Math.max(0, sx(clock.stormX) - mapX - 14), mapH - 28);
    ctx.font = 'bold 15px system-ui, sans-serif';
    ctx.fillStyle = '#ffd9a0';
    ctx.fillText('SOLAR STORM →', mapX + 20, mapY + 36);
  }
  for (const entry of annotated) {
    const site = entry.site;
    ctx.strokeStyle = entry.reachable ? 'rgba(125,255,176,0.35)' : 'rgba(255,125,107,0.3)';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(sx(ship.x), sy(ship.y));
    ctx.lineTo(sx(site.x), sy(site.y));
    ctx.stroke();
  }
  if (route) {
    const target = world.sites.find((s) => s.id === route.siteId);
    if (target) {
      ctx.strokeStyle = route.reachable ? '#7dffb0' : '#ff7d6b';
      ctx.lineWidth = 3.5;
      ctx.setLineDash([10, 6]);
      ctx.beginPath();
      ctx.moveTo(sx(ship.x), sy(ship.y));
      ctx.lineTo(sx(target.x), sy(target.y));
      ctx.stroke();
      ctx.setLineDash([]);
    }
  }
  for (const entry of annotated) {
    const site = entry.site;
    const px = sx(site.x);
    const py = sy(site.y);
    ctx.beginPath();
    ctx.arc(px, py, site.id === 'pale-beacon' ? 11 : 8, 0, Math.PI * 2);
    ctx.fillStyle = site.scanned ? '#7dffb0' : site.id === 'pale-beacon' ? '#ffd23f' : '#ffb03f';
    ctx.fill();
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.font = 'bold 14px system-ui, sans-serif';
    ctx.fillStyle = INK;
    ctx.textAlign = 'center';
    ctx.fillText(site.charted ? site.name : '?', px, py - 16);
    ctx.font = '13px system-ui, sans-serif';
    ctx.fillStyle = entry.reachable ? '#7dffb0' : '#ff9d8a';
    ctx.fillText(site.scanned ? '✓ charted' : `−${entry.fuelCost.toFixed(0)} fuel`, px, py + 26);
  }
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.arc(sx(ship.x), sy(ship.y), 7, 0, Math.PI * 2);
  ctx.fill();
  ctx.font = 'bold 14px system-ui, sans-serif';
  ctx.fillText('YOU', sx(ship.x), sy(ship.y) - 14);

  const listX = 856;
  panel(ctx, listX, mapY, 394, mapH, '#ffd23f');
  ctx.font = 'bold 19px system-ui, sans-serif';
  ctx.fillStyle = '#ffe08a';
  ctx.textAlign = 'left';
  ctx.fillText('ROUTE DECISIONS', listX + 16, mapY + 30);
  let cursor = mapY + 58;
  const sorted = annotated.slice().sort((a, b) => a.distance - b.distance);
  for (const entry of sorted) {
    const site = entry.site;
    ctx.font = 'bold 15px system-ui, sans-serif';
    ctx.fillStyle = site.scanned ? '#7dffb0' : INK;
    ctx.fillText(`${site.scanned ? '✓' : '○'} ${site.charted ? site.name : 'Unsurveyed site'}`, listX + 16, cursor);
    ctx.font = '14px system-ui, sans-serif';
    ctx.fillStyle = entry.reachable ? '#7dffb0' : '#ff9d8a';
    ctx.fillText(routeVerdictText(entry), listX + 34, cursor + 19);
    ctx.fillStyle = SOFT;
    ctx.font = '13px system-ui, sans-serif';
    ctx.fillText(site.headline, listX + 34, cursor + 36);
    cursor += 47;
  }
  ctx.font = '14px system-ui, sans-serif';
  ctx.fillStyle = SOFT;
  ctx.fillText(CONTROL_LINES[2], 30, VIEW.height - 20);
}

/** Title screen with the expedition brief and controls. */
export function drawTitleScreen(ctx, state) {
  const { ship, world } = state;
  ctx.fillStyle = 'rgba(8,14,34,0.55)';
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  ctx.textAlign = 'center';
  ctx.font = 'bold 64px system-ui, sans-serif';
  ctx.fillStyle = '#ffe08a';
  ctx.fillText('FROST DRIFT', VIEW.width / 2, 150);
  ctx.font = 'bold 24px system-ui, sans-serif';
  ctx.fillStyle = '#bfe3ff';
  ctx.fillText('Chart the Pale Expanse', VIEW.width / 2, 190);
  ctx.font = '18px system-ui, sans-serif';
  ctx.fillStyle = INK;
  ctx.fillText('Pilot a survey ship across ten sites. Thrust costs fuel, scans pay discoveries,', VIEW.width / 2, 228);
  ctx.fillText('and the solar storm is coming. Chart 5 sites, then reach the Pale Beacon.', VIEW.width / 2, 254);

  const bw = 620;
  const bx = VIEW.width / 2 - bw / 2;
  panel(ctx, bx, 286, bw, 128, '#ffd23f');
  ctx.font = 'bold 19px system-ui, sans-serif';
  ctx.fillStyle = '#ffe08a';
  ctx.fillText('EXPEDITION BRIEF', VIEW.width / 2, 316);
  ctx.font = '17px system-ui, sans-serif';
  ctx.fillStyle = INK;
  ctx.fillText('10 chartable sites · fuel-route decisions on every hop', VIEW.width / 2, 346);
  ctx.fillText('scan & log every find · upgrades extend your range', VIEW.width / 2, 372);
  ctx.fillText('reach the Beacon before the storm closes the Expanse', VIEW.width / 2, 398);

  panel(ctx, bx, 432, bw, 128);
  ctx.font = 'bold 19px system-ui, sans-serif';
  ctx.fillStyle = '#ffe08a';
  ctx.fillText('CONTROLS', VIEW.width / 2, 462);
  ctx.font = '16px system-ui, sans-serif';
  ctx.fillStyle = INK;
  CONTROL_LINES.forEach((line, i) => ctx.fillText(line, VIEW.width / 2, 490 + i * 22));

  ctx.font = 'bold 24px system-ui, sans-serif';
  ctx.fillStyle = '#7dffb0';
  ctx.fillText('Press ENTER or click to launch', VIEW.width / 2, 616);
  void ship;
  void world;
}

/** Win/lose screen with the expedition summary. */
export function drawEndScreen(ctx, state, summary, won, reason) {
  ctx.fillStyle = 'rgba(8,14,34,0.72)';
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  ctx.textAlign = 'center';
  ctx.font = 'bold 52px system-ui, sans-serif';
  ctx.fillStyle = won ? '#7dffb0' : '#ff9d8a';
  ctx.fillText(won ? '✦ EXPANSE CHARTED ✦' : 'EXPEDITION LOST', VIEW.width / 2, 180);
  ctx.font = '20px system-ui, sans-serif';
  ctx.fillStyle = INK;
  const reasonText = {
    beacon: 'The Pale Beacon answers your scan. The Expanse is charted, surveyor.',
    hull: 'The hull gave out among the asteroids.',
    storm: 'The solar storm swept the Expanse before you reached the Beacon.',
    stranded: 'Tanks empty, drifting silent. The Expanse keeps its secrets.',
  }[reason] || '';
  ctx.fillText(reasonText, VIEW.width / 2, 224);

  const bw = 480;
  const bx = VIEW.width / 2 - bw / 2;
  panel(ctx, bx, 262, bw, 228, '#ffd23f');
  ctx.font = 'bold 21px system-ui, sans-serif';
  ctx.fillStyle = '#ffe08a';
  ctx.fillText('EXPEDITION SUMMARY', VIEW.width / 2, 300);
  ctx.font = '20px system-ui, sans-serif';
  ctx.fillStyle = INK;
  ctx.fillText(`Sites charted: ${summary.charted} / 9`, VIEW.width / 2, 342);
  ctx.fillText(`Credits earned: ${summary.credits}`, VIEW.width / 2, 378);
  ctx.fillText(`Time to spare: ${summary.timeLeft}`, VIEW.width / 2, 414);
  ctx.font = '16px system-ui, sans-serif';
  ctx.fillStyle = SOFT;
  ctx.fillText(summary.breakdown.join('  ·  '), VIEW.width / 2, 442);
  ctx.font = 'bold 28px system-ui, sans-serif';
  ctx.fillStyle = '#7dffb0';
  ctx.fillText(`SCORE ${summary.score}`, VIEW.width / 2, 472);
  ctx.font = 'bold 22px system-ui, sans-serif';
  ctx.fillStyle = '#7dffb0';
  ctx.fillText('Press R or ENTER to fly again', VIEW.width / 2, 540);
  void state;
}
