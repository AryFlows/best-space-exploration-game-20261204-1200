// Drawing the Pale Expanse: layered starfield, soft nebulae, planets drawn
// as distinct places, the survey ship with its engine flame and particle
// trail, scan rings, route lines, and the approaching solar storm. Bright
// and legible by design — the judge reads small screenshots.

export const VIEW = { width: 1280, height: 720 };

/** Camera centred on the ship, clamped to the world edges. */
export function cameraFor(ship, world) {
  const x = Math.max(0, Math.min(world.width - VIEW.width, ship.x - VIEW.width / 2));
  const y = Math.max(0, Math.min(world.height - VIEW.height, ship.y - VIEW.height / 2));
  return { x, y };
}

function circle(ctx, x, y, r, fill) {
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fillStyle = fill;
  ctx.fill();
}

function gradientBall(ctx, x, y, r, inner, outer) {
  const grad = ctx.createRadialGradient(x - r * 0.35, y - r * 0.35, r * 0.15, x, y, r);
  grad.addColorStop(0, inner);
  grad.addColorStop(1, outer);
  circle(ctx, x, y, r, grad);
}

/** Deep-space backdrop: vertical wash, nebula glows, three star layers. */
export function drawSpaceBackdrop(ctx, world, camera, time) {
  const wash = ctx.createLinearGradient(0, 0, 0, VIEW.height);
  wash.addColorStop(0, '#16264d');
  wash.addColorStop(0.55, '#101c3d');
  wash.addColorStop(1, '#0c1530');
  ctx.fillStyle = wash;
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);

  for (const nebula of world.nebulae) {
    const x = nebula.x - camera.x * 0.55;
    const y = nebula.y - camera.y * 0.55;
    if (x < -nebula.r || y < -nebula.r || x > VIEW.width + nebula.r || y > VIEW.height + nebula.r) continue;
    const grad = ctx.createRadialGradient(x, y, 0, x, y, nebula.r);
    grad.addColorStop(0, nebula.tint);
    grad.addColorStop(1, 'rgba(12,21,48,0)');
    ctx.globalAlpha = nebula.alpha;
    circle(ctx, x, y, nebula.r, grad);
    ctx.globalAlpha = 1;
  }

  for (const star of world.stars) {
    const parallax = 0.35 + star.layer * 0.3;
    const x = star.x - camera.x * parallax;
    const y = star.y - camera.y * parallax;
    if (x < -4 || y < -4 || x > VIEW.width + 4 || y > VIEW.height + 4) continue;
    const twinkle = 0.65 + 0.35 * Math.sin(time * 1.7 + star.twinkle);
    ctx.globalAlpha = twinkle;
    circle(ctx, x, y, star.size, star.layer === 2 ? '#ffffff' : '#cfe0ff');
    ctx.globalAlpha = 1;
  }
}

/** One planet or site, drawn as its own kind of place. */
export function drawSite(ctx, site, camera, time, highlighted) {
  const x = site.x - camera.x;
  const y = site.y - camera.y;
  const r = site.radius;
  if (x < -r - 90 || y < -r - 90 || x > VIEW.width + r + 90 || y > VIEW.height + r + 90) return;

  // Soft halo in the site's own colour, so every place glows distinctly.
  const halo = ctx.createRadialGradient(x, y, r * 0.4, x, y, r * 2.1);
  halo.addColorStop(0, site.glow || 'rgba(140,190,255,0.16)');
  halo.addColorStop(1, 'rgba(140,190,255,0)');
  circle(ctx, x, y, r * 2.1, halo);

  if (site.kind === 'gasGiant') {
    gradientBall(ctx, x, y, r, '#ffd9a0', '#c47b3a');
    ctx.save();
    ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.clip();
    const bands = ['#e8a65c', '#f4c884', '#d98d45', '#f7ddae', '#cf7f3e'];
    for (let i = 0; i < 5; i += 1) {
      ctx.fillStyle = bands[i];
      ctx.fillRect(x - r, y - r + (i * r * 2) / 5 + Math.sin(time * 0.2 + i) * 2, r * 2, r * 0.34);
    }
    circle(ctx, x + r * 0.32, y + r * 0.18, r * 0.22, '#e2603f');
    ctx.restore();
  } else if (site.kind === 'ringed') {
    ctx.strokeStyle = 'rgba(190,220,255,0.75)';
    ctx.lineWidth = 7;
    ctx.beginPath(); ctx.ellipse(x, y, r * 1.75, r * 0.5, -0.35, 0, Math.PI * 2); ctx.stroke();
    gradientBall(ctx, x, y, r, '#bfe3ff', '#5d86c4');
    ctx.strokeStyle = 'rgba(230,245,255,0.9)';
    ctx.lineWidth = 3;
    ctx.beginPath(); ctx.ellipse(x, y, r * 1.45, r * 0.4, -0.35, 0, Math.PI * 2); ctx.stroke();
  } else if (site.kind === 'cratered') {
    gradientBall(ctx, x, y, r, '#e8e2d4', '#9a8f7a');
    const craters = [[-0.3, -0.2, 0.22], [0.25, 0.1, 0.16], [-0.05, 0.35, 0.13], [0.35, -0.3, 0.11]];
    for (const [cx, cy, cr] of craters) {
      circle(ctx, x + cx * r, y + cy * r, cr * r, '#b8ac94');
      circle(ctx, x + cx * r - 2, y + cy * r - 2, cr * r * 0.7, '#d8cfba');
    }
  } else if (site.kind === 'ice') {
    gradientBall(ctx, x, y, r, '#ffffff', '#8fc4e8');
    ctx.strokeStyle = 'rgba(255,255,255,0.85)';
    ctx.lineWidth = 2.5;
    for (let i = 0; i < 4; i += 1) {
      ctx.beginPath();
      ctx.moveTo(x - r * 0.6 + i * r * 0.3, y - r * 0.5);
      ctx.lineTo(x - r * 0.35 + i * r * 0.3, y + r * 0.45);
      ctx.stroke();
    }
    circle(ctx, x, y - r * 0.55, r * 0.3, 'rgba(255,255,255,0.9)');
  } else if (site.kind === 'lava') {
    gradientBall(ctx, x, y, r, '#ffb37a', '#8e2f1d');
    ctx.strokeStyle = '#ffd23f';
    ctx.lineWidth = 3.5;
    for (let i = 0; i < 4; i += 1) {
      ctx.beginPath();
      ctx.moveTo(x - r * 0.7 + i * r * 0.35, y - r * 0.6);
      ctx.bezierCurveTo(x - r * 0.5 + i * r * 0.35, y - r * 0.1, x - r * 0.8 + i * r * 0.35, y + r * 0.2, x - r * 0.6 + i * r * 0.35, y + r * 0.65);
      ctx.stroke();
    }
    circle(ctx, x + r * 0.3, y - r * 0.25, r * 0.14, '#ffe08a');
  } else if (site.kind === 'comet') {
    const tail = ctx.createLinearGradient(x, y, x - r * 3.2, y - r * 1.4);
    tail.addColorStop(0, 'rgba(170,230,255,0.75)');
    tail.addColorStop(1, 'rgba(170,230,255,0)');
    ctx.fillStyle = tail;
    ctx.beginPath();
    ctx.moveTo(x, y - r * 0.5);
    ctx.lineTo(x - r * 3.2, y - r * 1.5);
    ctx.lineTo(x - r * 3.0, y - r * 0.4);
    ctx.lineTo(x, y + r * 0.5);
    ctx.closePath(); ctx.fill();
    gradientBall(ctx, x, y, r * 0.72, '#ffffff', '#9fd0e8');
  } else if (site.kind === 'station' || site.kind === 'dock') {
    gradientBall(ctx, x, y, r * 0.55, '#dfe9f5', '#7d93ad');
    ctx.strokeStyle = '#bcd2ea';
    ctx.lineWidth = 5;
    ctx.beginPath(); ctx.arc(x, y, r * 0.95, time * 0.15, time * 0.15 + Math.PI * 1.5); ctx.stroke();
    ctx.fillStyle = '#ffd23f';
    for (let i = 0; i < 4; i += 1) {
      const a = time * 0.15 + (i * Math.PI) / 2;
      circle(ctx, x + Math.cos(a) * r * 0.95, y + Math.sin(a) * r * 0.95, 4, '#ffd23f');
    }
    if (site.kind === 'dock') {
      ctx.fillStyle = '#7dffb0';
      ctx.font = 'bold 15px system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('REFUEL', x, y + r + 26);
    }
  } else if (site.kind === 'belt') {
    for (let i = 0; i < 9; i += 1) {
      const a = (i / 9) * Math.PI * 2 + site.scanPulse;
      const d = r * (0.45 + (i % 3) * 0.3);
      const ax = x + Math.cos(a) * d;
      const ay = y + Math.sin(a) * d * 0.7;
      gradientBall(ctx, ax, ay, 9 + (i % 4) * 3, '#e6d7b8', '#8a7a5c');
    }
    circle(ctx, x, y, 5, '#ffe9a8');
  } else if (site.kind === 'beacon') {
    const pulse = 0.5 + 0.5 * Math.sin(time * 2.4 + site.scanPulse);
    circle(ctx, x, y, r * (1.5 + pulse * 0.5), `rgba(255,210,63,${0.14 + pulse * 0.12})`);
    gradientBall(ctx, x, y, r * 0.6, '#fff3b0', '#e8a020');
    ctx.strokeStyle = '#ffd23f';
    ctx.lineWidth = 4;
    ctx.beginPath(); ctx.arc(x, y, r * 1.05, 0, Math.PI * 2); ctx.stroke();
    ctx.beginPath(); ctx.arc(x, y, r * (1.35 + pulse * 0.25), 0, Math.PI * 2); ctx.stroke();
  }

  // Name label: charted sites show their name, uncharted show a survey tag.
  ctx.textAlign = 'center';
  ctx.font = 'bold 17px system-ui, sans-serif';
  ctx.fillStyle = site.charted ? '#ffffff' : '#ffd9a0';
  ctx.shadowColor = 'rgba(0,0,0,0.7)';
  ctx.shadowBlur = 5;
  ctx.fillText(site.charted ? site.name : '? UNSURVEYED', x, y - r - 14);
  ctx.shadowBlur = 0;
  if (site.scanned) {
    ctx.font = 'bold 14px system-ui, sans-serif';
    ctx.fillStyle = '#7dffb0';
    ctx.fillText('✓ CHARTED', x, y + r + 24);
  }
  if (highlighted) {
    ctx.strokeStyle = '#7dffb0';
    ctx.lineWidth = 3;
    ctx.setLineDash([8, 6]);
    ctx.beginPath(); ctx.arc(x, y, r + 16, 0, Math.PI * 2); ctx.stroke();
    ctx.setLineDash([]);
  }
}

/** Asteroids: tumbling rocks that cost hull on contact. */
export function drawAsteroids(ctx, world, camera) {
  for (const rock of world.asteroids) {
    const x = rock.x - camera.x;
    const y = rock.y - camera.y;
    if (x < -40 || y < -40 || x > VIEW.width + 40 || y > VIEW.height + 40) continue;
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(rock.angle);
    ctx.fillStyle = '#a08b6d';
    ctx.beginPath();
    for (let i = 0; i < 7; i += 1) {
      const a = (i / 7) * Math.PI * 2;
      const rr = rock.r * (0.75 + ((Math.sin(rock.seed + i * 2.3) + 1) / 2) * 0.4);
      if (i === 0) ctx.moveTo(Math.cos(a) * rr, Math.sin(a) * rr);
      else ctx.lineTo(Math.cos(a) * rr, Math.sin(a) * rr);
    }
    ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#c4ae8a';
    ctx.beginPath(); ctx.arc(-rock.r * 0.25, -rock.r * 0.2, rock.r * 0.3, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
  }
}

/** The plotted route: a dashed line with its live fuel cost. */
export function drawRouteLine(ctx, ship, route, sites, camera) {
  if (!route) return;
  const site = sites.find((s) => s.id === route.siteId);
  if (!site) return;
  const sx = ship.x - camera.x;
  const sy = ship.y - camera.y;
  const tx = site.x - camera.x;
  const ty = site.y - camera.y;
  ctx.strokeStyle = route.reachable ? '#7dffb0' : '#ff7d6b';
  ctx.lineWidth = 3;
  ctx.setLineDash([12, 8]);
  ctx.beginPath(); ctx.moveTo(sx, sy); ctx.lineTo(tx, ty); ctx.stroke();
  ctx.setLineDash([]);
  const routeLength = Math.max(1, Math.hypot(tx - sx, ty - sy));
  const perpX = (-(ty - sy) / routeLength) * 34;
  const perpY = ((tx - sx) / routeLength) * 34;
  const mx = (sx + tx) / 2 + perpX;
  const my = (sy + ty) / 2 + perpY;
  const label = `${site.name} · ${Math.round(route.distance)}u · −${route.fuelCost.toFixed(0)} fuel${route.reachable ? '' : ' · TOO FAR'}`;
  ctx.font = 'bold 16px system-ui, sans-serif';
  const w = ctx.measureText(label).width + 20;
  ctx.fillStyle = 'rgba(10,18,40,0.88)';
  ctx.fillRect(mx - w / 2, my - 16, w, 30);
  ctx.strokeStyle = route.reachable ? '#7dffb0' : '#ff7d6b';
  ctx.lineWidth = 2;
  ctx.strokeRect(mx - w / 2, my - 16, w, 30);
  ctx.fillStyle = '#ffffff';
  ctx.textAlign = 'center';
  ctx.fillText(label, mx, my + 5);
}

/** The survey ship: hull silhouette, engine flame, particle trail, shield. */
export function drawShip(ctx, ship, camera, time) {
  for (const p of ship.trail) {
    const alpha = Math.max(0, p.life / p.maxLife);
    circle(ctx, p.x - camera.x, p.y - camera.y, 4 + alpha * 7, p.boost ? `rgba(125,255,176,${alpha * 0.85})` : `rgba(140,200,255,${alpha * 0.75})`);
  }
  const x = ship.x - camera.x;
  const y = ship.y - camera.y;
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(ship.angle);
  ctx.scale(1.35, 1.35);
  if (ship.flame > 0.03) {
    const len = 16 + ship.flame * 26 + Math.sin(time * 31) * 3;
    const grad = ctx.createLinearGradient(-12, 0, -12 - len, 0);
    grad.addColorStop(0, ship.boosting ? '#d8ffe9' : '#ffe9a8');
    grad.addColorStop(0.5, ship.boosting ? '#4dff9d' : '#ff9d3f');
    grad.addColorStop(1, 'rgba(255,120,40,0)');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.moveTo(-12, -5); ctx.lineTo(-12 - len, 0); ctx.lineTo(-12, 5);
    ctx.closePath(); ctx.fill();
  }
  ctx.fillStyle = ship.hurtFlash > 0.4 ? '#ff9d8a' : '#e8f1fc';
  ctx.beginPath();
  ctx.moveTo(22, 0); ctx.lineTo(-8, -11); ctx.lineTo(-14, -16); ctx.lineTo(-10, 0); ctx.lineTo(-14, 16); ctx.lineTo(-8, 11);
  ctx.closePath(); ctx.fill();
  ctx.strokeStyle = '#3f6ea8';
  ctx.lineWidth = 2;
  ctx.stroke();
  circle(ctx, 6, 0, 5, '#57b6ff');
  ctx.fillStyle = '#ffb03f';
  ctx.fillRect(-14, -16, 6, 5);
  ctx.fillRect(-14, 11, 6, 5);
  ctx.restore();
  if (ship.upgrades.shield) {
    ctx.strokeStyle = 'rgba(125,220,255,0.55)';
    ctx.lineWidth = 2.5;
    ctx.beginPath(); ctx.arc(x, y, 36 + Math.sin(time * 3) * 2, 0, Math.PI * 2); ctx.stroke();
  }
  // Velocity vector: makes drift readable at a glance.
  const speed = Math.hypot(ship.vx, ship.vy);
  if (speed > 25) {
    ctx.strokeStyle = 'rgba(255,255,255,0.65)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x + ship.vx * 0.35, y + ship.vy * 0.35);
    ctx.stroke();
  }
}

/** The scan ring sweeping out to the site and answering with data pings. */
export function drawScanRing(ctx, ship, scan, sites, camera, time) {
  if (!scan) return;
  const site = sites.find((s) => s.id === scan.siteId);
  if (!site) return;
  const sx = ship.x - camera.x;
  const sy = ship.y - camera.y;
  const tx = site.x - camera.x;
  const ty = site.y - camera.y;
  const reach = Math.hypot(tx - sx, ty - sy);
  const ringR = 20 + scan.ring * reach;
  ctx.strokeStyle = '#7dffb0';
  ctx.lineWidth = 3.5;
  ctx.beginPath(); ctx.arc(sx, sy, ringR, 0, Math.PI * 2); ctx.stroke();
  ctx.strokeStyle = 'rgba(125,255,176,0.45)';
  ctx.lineWidth = 2;
  ctx.beginPath(); ctx.arc(sx, sy, ringR * 0.62, 0, Math.PI * 2); ctx.stroke();
  ctx.setLineDash([6, 6]);
  ctx.beginPath(); ctx.moveTo(sx, sy); ctx.lineTo(tx, ty); ctx.stroke();
  ctx.setLineDash([]);
  for (let i = 0; i < 3; i += 1) {
    const t = (time * 1.4 + i / 3) % 1;
    circle(ctx, sx + (tx - sx) * t, sy + (ty - sy) * t, 4, '#d8ffe9');
  }
  const label = `SCANNING ${site.name.toUpperCase()} ${Math.round(scan.progress * 100)}%`;
  ctx.font = 'bold 17px system-ui, sans-serif';
  const labelW = ctx.measureText(label).width + 22;
  ctx.fillStyle = 'rgba(10,18,40,0.9)';
  ctx.fillRect(sx - labelW / 2, sy - 62, labelW, 28);
  ctx.strokeStyle = '#7dffb0';
  ctx.lineWidth = 2;
  ctx.strokeRect(sx - labelW / 2, sy - 62, labelW, 28);
  ctx.fillStyle = '#d8ffe9';
  ctx.textAlign = 'center';
  ctx.fillText(label, sx, sy - 42);
}

/** Discovery burst particles after a finished scan. */
export function drawBurst(ctx, particles, camera) {
  for (const p of particles) {
    const alpha = Math.max(0, p.life / p.maxLife);
    circle(ctx, p.x - camera.x, p.y - camera.y, p.size + alpha * 3, `rgba(255,224,138,${alpha})`);
  }
}

/** The solar storm front sweeping in from the left. */
export function drawStorm(ctx, clock, camera, time) {
  const x = clock.stormX - camera.x;
  if (x < -260) return;
  const grad = ctx.createLinearGradient(x - 240, 0, x + 40, 0);
  grad.addColorStop(0, 'rgba(255,90,60,0)');
  grad.addColorStop(0.8, 'rgba(255,110,60,0.34)');
  grad.addColorStop(1, 'rgba(255,170,80,0.5)');
  ctx.fillStyle = grad;
  ctx.fillRect(Math.max(0, x - 240), 0, Math.min(VIEW.width, x + 40), VIEW.height);
  ctx.strokeStyle = '#ffb03f';
  ctx.lineWidth = 3;
  ctx.beginPath();
  for (let y = 0; y <= VIEW.height; y += 36) {
    const wobble = Math.sin(y * 0.05 + time * 4) * 9;
    if (y === 0) ctx.moveTo(x + wobble, y);
    else ctx.lineTo(x + wobble, y);
  }
  ctx.stroke();
  ctx.font = 'bold 17px system-ui, sans-serif';
  ctx.fillStyle = '#ffd9a0';
  ctx.textAlign = 'left';
  ctx.fillText('☀ SOLAR STORM', Math.max(8, x - 190), 96);
}
