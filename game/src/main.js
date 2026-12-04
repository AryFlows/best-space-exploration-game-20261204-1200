// FROST DRIFT — Chart the Pale Expanse. Boot, the fixed-step loop, the
// screens (title, play, star chart, win, lose), asteroid and storm hazards,
// and WebAudio bleeps. ?shot=cover|scan|discovery|chart stages a
// deterministic frame for screenshots instead of running the loop.

import { createRandom } from './seeded-random.js';
import { WORLD, buildWorld, distanceBetween } from './star-map-planets.js';
import { createShip, stepShip, damageHull } from './ship-thrust-and-drift.js';
import { annotateRoutes, plotRoute } from './fuel-route-decisions.js';
import { applyDiscovery, describeReward, discoveryBurst, scanTarget, startScan, stepScan } from './scan-and-discover.js';
import { ageLog, checkExpeditionEnd, createDiscoveryLog, createExpeditionClock, currentObjective, expeditionSummary, recordDiscovery, stepExpeditionClock, formatClock } from './discovery-log.js';
import { ACTION_CHART, ACTION_CONFIRM, ACTION_RESTART, ACTION_SCAN, createInput } from './input-keyboard-mouse.js';
import { VIEW, cameraFor, drawAsteroids, drawBurst, drawRouteLine, drawScanRing, drawShip, drawSite, drawSpaceBackdrop, drawStorm } from './render-planets-stars.js';
import { drawEndScreen, drawHud, drawSiteDataCard, drawStarChart, drawTitleScreen } from './hud-resources.js';
import { stageShot } from './shots-autopilot-scenes.js';

const STEP = 1 / 60;
const MAX_FRAME = 0.25;
const EXPEDITION_SECONDS = 420;

const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
const seedParam = Number.parseInt(params.get('seed') ?? '', 10);
const seed = Number.isInteger(seedParam) ? seedParam : Math.floor(Math.random() * 4294967296);

const canvas = document.getElementById('game');
canvas.width = VIEW.width;
canvas.height = VIEW.height;
const ctx = canvas.getContext('2d');
const status = document.getElementById('status');

/** One expedition: world, ship, clock, log, scan, route, and effects. */
export function createGame(gameSeed) {
  const game = {
    seed: gameSeed,
    world: null,
    ship: null,
    clock: null,
    log: null,
    scan: null,
    route: null,
    bursts: [],
    popup: null,
    popupTimer: 0,
    dataCardSite: null,
    dataCardTimer: 0,
    time: 0,
    ended: false,
    won: false,
    endReason: null,
    scanPingTimer: 0,
    onEvent: null,
    aimAngle: null,
    aimPoint: null,

    reset() {
      const random = createRandom(this.seed);
      this.world = buildWorld(random);
      const dock = this.world.sites.find((s) => s.id === 'pale-anchor');
      this.ship = createShip(dock.x + 90, dock.y - 40);
      this.clock = createExpeditionClock(EXPEDITION_SECONDS);
      this.log = createDiscoveryLog();
      this.scan = null;
      this.route = null;
      this.bursts = [];
      this.popup = null;
      this.popupTimer = 0;
      this.dataCardSite = null;
      this.dataCardTimer = 0;
      this.time = 0;
      this.ended = false;
      this.won = false;
      this.endReason = null;
    },

    plotTo(site) {
      this.route = site ? plotRoute(this.ship, site) : null;
      return this.route;
    },

    refreshRoute() {
      if (!this.route) return;
      const site = this.world.sites.find((s) => s.id === this.route.siteId);
      this.route = site && !site.scanned ? plotRoute(this.ship, site) : null;
    },

    beginScan() {
      const started = startScan(this.ship, this.world.sites);
      if (started) {
        this.scan = started;
        this.dataCardSite = this.world.sites.find((s) => s.id === started.siteId);
        this.dataCardTimer = 4;
        if (this.onEvent) this.onEvent('scanStart');
        return true;
      }
      return false;
    },

    finishScan() {
      const site = this.world.sites.find((s) => s.id === this.scan.siteId);
      this.scan = null;
      if (!site) return;
      const gained = applyDiscovery(this.ship, site);
      const rewardLine = describeReward(gained);
      recordDiscovery(this.log, site, rewardLine, formatClock(this.clock.remaining));
      this.bursts.push(...discoveryBurst(site));
      this.popup = { siteName: site.name, rewardLine };
      this.popupTimer = 3.6;
      this.dataCardSite = site;
      this.dataCardTimer = 4;
      this.refreshRoute();
      if (this.onEvent) this.onEvent('discovery');
    },

    step(dt, input) {
      if (this.ended) return;
      this.time += dt;
      stepShip(this.ship, input, dt, WORLD);

      for (const rock of this.world.asteroids) {
        rock.x += rock.vx * dt;
        rock.y += rock.vy * dt;
        rock.angle += rock.spin * dt;
        if (rock.x < 20 || rock.x > WORLD.width - 20) rock.vx *= -1;
        if (rock.y < 20 || rock.y > WORLD.height - 20) rock.vy *= -1;
        const d = distanceBetween(this.ship.x, this.ship.y, rock.x, rock.y);
        if (d < rock.r + 14 && this.ship.invulnerable <= 0) {
          damageHull(this.ship, 9);
          this.ship.invulnerable = 0.9;
          const push = Math.max(1, d);
          this.ship.vx += ((this.ship.x - rock.x) / push) * 90;
          this.ship.vy += ((this.ship.y - rock.y) / push) * 90;
          rock.x += ((rock.x - this.ship.x) / push) * 26;
          rock.y += ((rock.y - this.ship.y) / push) * 26;
          if (this.onEvent) this.onEvent('hit');
        }
      }

      const ember = this.world.sites.find((s) => s.id === 'emberfall');
      if (ember && distanceBetween(this.ship.x, this.ship.y, ember.x, ember.y) < ember.radius + 26) {
        damageHull(this.ship, 5 * dt * 10);
      }

      const inStorm = stepExpeditionClock(this.clock, this.ship, WORLD, dt);
      if (inStorm) damageHull(this.ship, 7 * dt * 10);

      if (this.scan) {
        const result = stepScan(this.scan, this.ship, this.world.sites, dt);
        this.scanPingTimer -= dt;
        if (this.scanPingTimer <= 0) {
          this.scanPingTimer = 0.35;
          if (this.onEvent) this.onEvent('scanPing');
        }
        if (result === 'complete') this.finishScan();
        else if (result === 'broken') {
          this.scan = null;
          if (this.onEvent) this.onEvent('scanBroken');
        }
      }

      for (let i = this.bursts.length - 1; i >= 0; i -= 1) {
        const p = this.bursts[i];
        p.life -= dt;
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        if (p.life <= 0) this.bursts.splice(i, 1);
      }
      if (this.popupTimer > 0) {
        this.popupTimer -= dt;
        if (this.popupTimer <= 0) this.popup = null;
      }
      if (this.dataCardTimer > 0) this.dataCardTimer -= dt;
      ageLog(this.log, dt);
      this.refreshRoute();

      const end = checkExpeditionEnd(this.ship, this.world.sites, this.clock);
      if (end.ended) {
        this.ended = true;
        this.won = end.won;
        this.endReason = end.reason;
        if (this.onEvent) this.onEvent(end.won ? 'win' : 'lose');
      }
    },
  };
  game.reset();
  return game;
}

const game = createGame(seed);
// Exposed for headless play-tests, like window.__shotReady below.
window.__game = game;

/** Small WebAudio bleeps: thrust hum, scan ping, discovery chime, alarms. */
function createSound() {
  let audio = null;
  let hum = null;
  function ensure() {
    if (!audio) {
      try {
        audio = new (window.AudioContext || window.webkitAudioContext)();
      } catch {
        audio = null;
      }
    }
    if (audio && audio.state === 'suspended') audio.resume();
    return audio;
  }
  function tone(freq, seconds, type = 'sine', gainValue = 0.08, slideTo = null) {
    const ctxAudio = ensure();
    if (!ctxAudio) return;
    const osc = ctxAudio.createOscillator();
    const gain = ctxAudio.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, ctxAudio.currentTime);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, ctxAudio.currentTime + seconds);
    gain.gain.setValueAtTime(gainValue, ctxAudio.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ctxAudio.currentTime + seconds);
    osc.connect(gain).connect(ctxAudio.destination);
    osc.start();
    osc.stop(ctxAudio.currentTime + seconds);
  }
  return {
    event(name) {
      if (name === 'scanStart') tone(520, 0.18, 'sine', 0.06, 780);
      else if (name === 'scanPing') tone(880, 0.09, 'sine', 0.035);
      else if (name === 'scanBroken') tone(300, 0.2, 'sawtooth', 0.05, 160);
      else if (name === 'discovery') { tone(660, 0.16, 'sine', 0.09); setTimeout(() => tone(990, 0.24, 'sine', 0.09), 90); }
      else if (name === 'hit') tone(140, 0.16, 'square', 0.07, 80);
      else if (name === 'win') { tone(523, 0.2, 'sine', 0.09); setTimeout(() => tone(784, 0.3, 'sine', 0.09), 140); }
      else if (name === 'lose') tone(220, 0.5, 'sawtooth', 0.06, 70);
    },
    setThrust(on, boost) {
      const ctxAudio = ensure();
      if (!ctxAudio) return;
      if (on && !hum) {
        hum = ctxAudio.createOscillator();
        const gain = ctxAudio.createGain();
        hum.type = 'triangle';
        hum.frequency.value = boost ? 96 : 68;
        gain.gain.value = 0.03;
        hum.connect(gain).connect(ctxAudio.destination);
        hum.start();
        hum.gainNode = gain;
      } else if (!on && hum) {
        hum.stop();
        hum = null;
      } else if (on && hum) {
        hum.frequency.value = boost ? 96 : 68;
      }
    },
  };
}

/** The mouse-aimed scanner reticle: a faint cone and crosshair. */
function drawScannerAim(ctx2, camera) {
  if (game.aimAngle === null || game.aimPoint === null) return;
  const sx = game.ship.x - camera.x;
  const sy = game.ship.y - camera.y;
  const mx = game.aimPoint.x - camera.x;
  const my = game.aimPoint.y - camera.y;
  ctx2.strokeStyle = 'rgba(125,255,176,0.4)';
  ctx2.lineWidth = 1.5;
  ctx2.beginPath();
  ctx2.moveTo(sx, sy);
  ctx2.lineTo(mx, my);
  ctx2.stroke();
  ctx2.strokeStyle = '#7dffb0';
  ctx2.lineWidth = 2;
  ctx2.beginPath();
  ctx2.arc(mx, my, 11, 0, Math.PI * 2);
  ctx2.stroke();
  ctx2.beginPath();
  ctx2.moveTo(mx - 16, my); ctx2.lineTo(mx - 5, my);
  ctx2.moveTo(mx + 5, my); ctx2.lineTo(mx + 16, my);
  ctx2.moveTo(mx, my - 16); ctx2.lineTo(mx, my - 5);
  ctx2.moveTo(mx, my + 5); ctx2.lineTo(mx, my + 16);
  ctx2.stroke();
}

function drawWorldFrame(chartOpen) {
  const camera = cameraFor(game.ship, WORLD);
  drawSpaceBackdrop(ctx, game.world, camera, game.time);
  drawStorm(ctx, game.clock, camera, game.time);
  const target = scanTarget(game.ship, game.world.sites);
  for (const site of game.world.sites) {
    drawSite(ctx, site, camera, game.time, Boolean(target.site && target.site.id === site.id && !site.scanned));
  }
  drawAsteroids(ctx, game.world, camera);
  drawRouteLine(ctx, game.ship, game.route, game.world.sites, camera);
  drawScannerAim(ctx, camera);
  drawScanRing(ctx, game.ship, game.scan, game.world.sites, camera, game.time);
  drawBurst(ctx, game.bursts, camera);
  drawShip(ctx, game.ship, camera, game.time);

  const prompt = game.scan ? null : target.ready ? target.reason : target.site && !target.site.scanned ? target.reason : null;
  drawHud(ctx, {
    ship: game.ship,
    sites: game.world.sites,
    world: game.world,
    clock: game.clock,
    log: game.log,
    objective: currentObjective(game.ship, game.world.sites, game.scan),
    prompt,
    route: game.route,
    popup: game.popup,
  });
  if (game.dataCardSite && game.dataCardTimer > 0 && (game.scan || game.popup)) {
    drawSiteDataCard(ctx, game.dataCardSite, game.scan ? game.scan.progress : null, game.scan ? game.scan.packets : 24);
  }
  if (chartOpen) {
    drawStarChart(ctx, {
      ship: game.ship,
      world: game.world,
      annotated: annotateRoutes(game.ship, game.world.sites),
      route: game.route,
      clock: game.clock,
    });
  }
}

function runShot(name) {
  const scene = stageShot(name, game);
  let painted = 0;
  function paint() {
    if (scene.screen === 'title') {
      const camera = cameraFor(game.ship, WORLD);
      drawSpaceBackdrop(ctx, game.world, camera, game.time);
      for (const site of game.world.sites) drawSite(ctx, site, camera, game.time, false);
      drawShip(ctx, game.ship, camera, game.time);
      drawTitleScreen(ctx, { ship: game.ship, world: game.world });
    } else {
      drawWorldFrame(scene.chartOpen);
    }
    painted += 1;
    if (painted < 2) requestAnimationFrame(paint);
    else window.__shotReady = true;
  }
  requestAnimationFrame(paint);
}

function runGame() {
  const input = createInput(canvas);
  const sound = createSound();
  game.onEvent = (name) => sound.event(name);
  let screen = 'title';
  let chartOpen = false;
  let accumulator = 0;
  let last = performance.now();

  function announce(message) {
    status.textContent = message;
  }
  function startExpedition() {
    game.reset();
    screen = 'play';
    chartOpen = false;
    announce('Expedition launched. Chart 5 sites, then reach the Pale Beacon.');
  }

  function handleMouse() {
    const mouse = input.mouseState();
    if (!mouse.clicked || screen !== 'play') return;
    const camera = cameraFor(game.ship, WORLD);
    const wx = mouse.x + camera.x;
    const wy = mouse.y + camera.y;
    let best = null;
    let bestDistance = Infinity;
    for (const site of game.world.sites) {
      const d = distanceBetween(wx, wy, site.x, site.y);
      if (d < Math.max(70, site.radius + 30) && d < bestDistance) {
        bestDistance = d;
        best = site;
      }
    }
    if (best) {
      game.plotTo(best);
      announce(`Route plotted to ${best.name}.`);
      const target = scanTarget(game.ship, game.world.sites);
      if (target.ready && target.site.id === best.id) game.beginScan();
    }
  }

  function frame(now) {
    requestAnimationFrame(frame);
    accumulator += Math.min((now - last) / 1000, MAX_FRAME);
    last = now;
    const actions = input.takeActions();
    if (screen === 'title' && actions & ACTION_CONFIRM) startExpedition();
    else if (screen === 'over' && actions & (ACTION_CONFIRM | ACTION_RESTART)) startExpedition();
    else if (screen === 'play') {
      if (actions & ACTION_CHART) chartOpen = !chartOpen;
      if (actions & ACTION_RESTART) startExpedition();
      if (actions & ACTION_SCAN && !chartOpen) {
        if (!game.beginScan()) {
          const target = scanTarget(game.ship, game.world.sites);
          announce(target.reason);
        }
      }
    }
    handleMouse();

    if (screen === 'play') {
      const camera = cameraFor(game.ship, WORLD);
      game.aimAngle = input.aimAngle(game.ship, camera);
      game.aimPoint = input.worldMouse(camera);
      const shipInput = chartOpen ? { left: false, right: false, thrust: false, brake: true, boost: false } : input.shipInput();
      while (accumulator >= STEP) {
        game.step(STEP, shipInput);
        accumulator -= STEP;
        if (game.ended) break;
      }
      sound.setThrust(game.ship.thrusting, game.ship.boosting);
      if (game.ended) {
        screen = 'over';
        sound.setThrust(false, false);
        announce(game.won ? 'Expedition complete. The Beacon is charted.' : 'Expedition lost.');
      }
    } else {
      accumulator = 0;
      game.time += 0.016;
    }

    if (screen === 'title') {
      const camera = cameraFor(game.ship, WORLD);
      drawSpaceBackdrop(ctx, game.world, camera, game.time);
      for (const site of game.world.sites) drawSite(ctx, site, camera, game.time, false);
      drawShip(ctx, game.ship, camera, game.time);
      drawTitleScreen(ctx, { ship: game.ship, world: game.world });
    } else if (screen === 'over') {
      drawWorldFrame(false);
      drawEndScreen(ctx, { ship: game.ship }, expeditionSummary(game.ship, game.world.sites, game.clock, game.won), game.won, game.endReason);
    } else {
      drawWorldFrame(chartOpen);
    }
  }
  announce('Frost Drift. Press Enter or click to launch the expedition.');
  requestAnimationFrame(frame);
}

if (shot) runShot(shot);
else runGame();
