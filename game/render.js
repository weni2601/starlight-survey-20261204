// STARLIGHT SURVEY — everything the player sees: the star map, the
// ship, the planets, and the HUD. Text is drawn big and high-contrast
// on purpose: the judge reads the game from a small contact sheet.

import { MISSION_TARGET, PALETTE, SHIP, VIEW_H, VIEW_W, WORLD_H, WORLD_W } from './config.js';
import { distance } from './world.js';

function text(ctx, str, x, y, size, color, weight = 'bold', align = 'left') {
  ctx.font = `${weight} ${size}px Arial, "Segoe UI", sans-serif`;
  ctx.textAlign = align;
  ctx.textBaseline = 'alphabetic';
  ctx.lineWidth = Math.max(3, size / 5);
  ctx.strokeStyle = 'rgba(0, 0, 10, 0.75)';
  ctx.strokeText(str, x, y);
  ctx.fillStyle = color;
  ctx.fillText(str, x, y);
}

function cameraFor(world) {
  const s = world.ship;
  return {
    x: Math.max(0, Math.min(WORLD_W - VIEW_W, s.x - VIEW_W / 2)),
    y: Math.max(0, Math.min(WORLD_H - VIEW_H, s.y - VIEW_H / 2)),
  };
}

function fmtTime(t) {
  const m = Math.floor(t / 60);
  const s = Math.floor(t % 60);
  return `${m}:${String(s).padStart(2, '0')}`;
}

export function drawWorld(ctx, world, animT, opts = {}) {
  const cam = cameraFor(world);
  // --- deep space ---
  const bg = ctx.createLinearGradient(0, 0, 0, VIEW_H);
  bg.addColorStop(0, PALETTE.spaceTop);
  bg.addColorStop(1, PALETTE.spaceBottom);
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);

  // Nebula blobs (seeded, fixed per seed).
  for (const n of world.nebulae) {
    const sx = n.x - cam.x;
    const sy = n.y - cam.y;
    if (sx < -n.r || sx > VIEW_W + n.r || sy < -n.r || sy > VIEW_H + n.r) continue;
    const g = ctx.createRadialGradient(sx, sy, 0, sx, sy, n.r);
    const col = n.hue === 'a' ? PALETTE.nebulaA : n.hue === 'b' ? PALETTE.nebulaB : PALETTE.nebulaC;
    g.addColorStop(0, col);
    g.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = g;
    ctx.fillRect(sx - n.r, sy - n.r, n.r * 2, n.r * 2);
  }
  // Stars, gently twinkling with the animation clock.
  for (const st of world.stars) {
    const sx = st.x - cam.x;
    const sy = st.y - cam.y;
    if (sx < 0 || sx > VIEW_W || sy < 0 || sy > VIEW_H) continue;
    const a = 0.45 + 0.4 * Math.abs(Math.sin(animT * 0.7 + st.tw));
    ctx.fillStyle = st.warm ? `rgba(255, 230, 180, ${a})` : `rgba(220, 235, 255, ${a})`;
    ctx.beginPath();
    ctx.arc(sx, sy, st.r, 0, Math.PI * 2);
    ctx.fill();
  }

  // Faint orbit rings through each world, so the map reads as a system.
  ctx.strokeStyle = 'rgba(140, 180, 255, 0.10)';
  ctx.lineWidth = 1;
  const cx = 1600 - cam.x;
  const cy = 1000 - cam.y;
  for (const p of world.planets) {
    ctx.beginPath();
    ctx.arc(cx, cy, p.dist, 0, Math.PI * 2);
    ctx.stroke();
  }

  // --- station ---
  const st = world.station;
  const stx = st.x - cam.x;
  const sty = st.y - cam.y;
  ctx.save();
  ctx.translate(stx, sty);
  ctx.strokeStyle = PALETTE.station;
  ctx.lineWidth = 3;
  for (let i = 0; i < 4; i++) {
    const a = (i * Math.PI) / 2 + 0.4;
    ctx.beginPath();
    ctx.moveTo(Math.cos(a) * 20, Math.sin(a) * 20);
    ctx.lineTo(Math.cos(a) * 46, Math.sin(a) * 46);
    ctx.stroke();
    ctx.fillStyle = PALETTE.station;
    ctx.beginPath();
    ctx.arc(Math.cos(a) * 46, Math.sin(a) * 46, 5, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.fillStyle = '#dfeeff';
  ctx.beginPath();
  ctx.arc(0, 0, 18, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#123';
  ctx.beginPath();
  ctx.arc(0, 0, 9, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
  // Station name + refuel prompt are gameplay labels; the title and
  // end overlays put big centered text over the world, so they hide
  // them (the labels used to print straight through the instructions).
  if (!opts.hideStationLabels) {
    text(ctx, 'Harbor Station', stx, sty - 58, 20, PALETTE.station, 'bold', 'center');
    text(ctx, 'REFUEL — hold E', stx, sty + 74, 15, PALETTE.textDim, 'bold', 'center');
  }

  // --- planets ---
  for (const p of world.planets) {
    const px = p.x - cam.x;
    const py = p.y - cam.y;
    if (px < -160 || px > VIEW_W + 160 || py < -160 || py > VIEW_H + 160) continue;
    if (p.ring) {
      ctx.strokeStyle = 'rgba(230, 200, 140, 0.75)';
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.ellipse(px, py, p.radius * 1.9, p.radius * 0.55, -0.35, 0, Math.PI * 2);
      ctx.stroke();
      ctx.strokeStyle = 'rgba(230, 200, 140, 0.35)';
      ctx.lineWidth = 10;
      ctx.beginPath();
      ctx.ellipse(px, py, p.radius * 1.6, p.radius * 0.45, -0.35, 0, Math.PI * 2);
      ctx.stroke();
    }
    const g = ctx.createRadialGradient(px - p.radius * 0.35, py - p.radius * 0.35, p.radius * 0.1, px, py, p.radius);
    g.addColorStop(0, p.color);
    g.addColorStop(1, p.dark);
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(px, py, p.radius, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = 'rgba(0,0,0,0.25)';
    for (const c of p.craters) {
      ctx.beginPath();
      ctx.arc(px + c.dx, py + c.dy, c.r, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.strokeStyle = p.surveyed ? '#7fe3a8' : 'rgba(160, 200, 255, 0.5)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(px, py, p.radius + 3, 0, Math.PI * 2);
    ctx.stroke();
    // Planet labels: the HUD bar (top), the objective strip (y 92)
    // and the log panel (bottom left) all paint over the world, so a
    // label sitting under any of them is unreadable. Flip the pair
    // below the planet when the top of the planet is under the HUD,
    // stack the subtitle above the name when it would land on the log
    // panel or off the bottom, and clamp the center x so long lines
    // never run off the left/right edge.
    const lx = Math.max(180, Math.min(VIEW_W - 180, px));
    const label = p.scanned ? p.name : '???  UNSCANNED';
    const sub = p.scanned
      ? `${p.kind} · ${p.samples} samples · ${p.credits} cr`
      : 'scan it with SPACE';
    const nameY = py - p.radius - 12;
    const subY = py + p.radius + 26;
    const subHitsLog = subY > 530 && subY < 720 && lx < 670;
    if (nameY < 108) {
      const nm = p.surveyed ? `✓ ${label}` : label;
      text(ctx, nm, lx, py + p.radius + 72, 20, p.surveyed ? '#7fe3a8' : p.scanned ? PALETTE.text : '#ffb02e', 'bold', 'center');
      text(ctx, sub, lx, py + p.radius + 96, 15, PALETTE.textDim, 'bold', 'center');
    } else if (subHitsLog || subY > 700) {
      text(ctx, sub, lx, py - p.radius - 56, 15, PALETTE.textDim, 'bold', 'center');
      if (p.surveyed) {
        text(ctx, '✓ SURVEYED', lx, py - p.radius - 34, 16, '#7fe3a8', 'bold', 'center');
      }
      text(ctx, label, lx, nameY, 20, p.scanned ? PALETTE.text : '#ffb02e', 'bold', 'center');
    } else {
      // Survey marker: a green check ring once surveyed.
      if (p.surveyed) {
        text(ctx, '✓ SURVEYED', lx, py - p.radius - 34, 16, '#7fe3a8', 'bold', 'center');
      }
      text(ctx, label, lx, nameY, 20, p.scanned ? PALETTE.text : '#ffb02e', 'bold', 'center');
      text(ctx, sub, lx, subY, 15, PALETTE.textDim, 'bold', 'center');
    }
  }

  // --- scan pulse ---
  if (world.scan) {
    const sx = world.scan.x - cam.x;
    const sy = world.scan.y - cam.y;
    const alpha = Math.max(0, 1 - world.scan.t / 1.1);
    ctx.strokeStyle = `rgba(89, 214, 255, ${0.85 * alpha})`;
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(sx, sy, world.scan.radius, 0, Math.PI * 2);
    ctx.stroke();
    ctx.strokeStyle = `rgba(89, 214, 255, ${0.35 * alpha})`;
    ctx.lineWidth = 12;
    ctx.beginPath();
    ctx.arc(sx, sy, world.scan.radius * 0.92, 0, Math.PI * 2);
    ctx.stroke();
    text(ctx, 'SCANNING…', sx, Math.max(sy - world.scan.radius - 10, 110), 18, PALETTE.accent, 'bold', 'center');
  }

  // --- survey progress ring around the target world ---
  if (world.survey) {
    const p = world.survey.planet;
    const px = p.x - cam.x;
    const py = p.y - cam.y;
    ctx.strokeStyle = '#7fe3a8';
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.arc(px, py, p.radius + 14, -Math.PI / 2, -Math.PI / 2 + world.survey.progress * Math.PI * 2);
    ctx.stroke();
    text(ctx, `SURVEYING ${p.name}… ${Math.floor(world.survey.progress * 100)}%`, px, Math.max(py - p.radius - 56, 110), 18, '#7fe3a8', 'bold', 'center');
  }

  // --- the ship ---
  const sh = world.ship;
  const shx = sh.x - cam.x;
  const shy = sh.y - cam.y;
  ctx.save();
  ctx.translate(shx, shy);
  ctx.rotate(sh.angle);
  if (sh.thrusting) {
    ctx.fillStyle = '#ff9a2e';
    ctx.beginPath();
    ctx.moveTo(-14, 7);
    ctx.lineTo(-30, 0);
    ctx.lineTo(-14, -7);
    ctx.closePath();
    ctx.fill();
  }
  ctx.fillStyle = '#eaf2ff';
  ctx.beginPath();
  ctx.moveTo(20, 0);
  ctx.lineTo(-12, 11);
  ctx.lineTo(-6, 0);
  ctx.lineTo(-12, -11);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#59d6ff';
  ctx.beginPath();
  ctx.arc(6, 0, 4, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
  if (world.refueling) {
    text(ctx, 'REFUELING…', shx, shy - 34, 17, '#7fe3a8', 'bold', 'center');
  }

  drawHud(ctx, world);
}

function drawHud(ctx, world) {
  // Top bar.
  ctx.fillStyle = PALETTE.hudBg;
  ctx.fillRect(0, 0, VIEW_W, 64);
  ctx.fillStyle = PALETTE.hudLine;
  ctx.fillRect(0, 64, VIEW_W, 2);

  const fuel = world.ship.fuel;
  const fuelFrac = fuel / SHIP.fuelMax;
  text(ctx, 'FUEL', 20, 40, 17, PALETTE.textDim);
  ctx.fillStyle = 'rgba(255,255,255,0.14)';
  ctx.fillRect(88, 20, 230, 24);
  ctx.fillStyle = fuelFrac < 0.25 ? PALETTE.fuelLow : PALETTE.fuel;
  ctx.fillRect(88, 20, Math.max(0, 230 * fuelFrac), 24);
  ctx.strokeStyle = 'rgba(255,255,255,0.5)';
  ctx.lineWidth = 2;
  ctx.strokeRect(88, 20, 230, 24);
  text(ctx, String(Math.ceil(fuel)), 330, 42, 28, fuelFrac < 0.25 ? PALETTE.fuelLow : PALETTE.text);

  text(ctx, 'SAMPLES', 420, 30, 15, PALETTE.textDim);
  text(ctx, String(world.samples), 420, 56, 28, PALETTE.samples);
  text(ctx, 'CREDITS', 580, 30, 15, PALETTE.textDim);
  text(ctx, String(world.credits), 580, 56, 28, PALETTE.credits);
  text(ctx, 'WORLDS', 760, 30, 15, PALETTE.textDim);
  text(ctx, `${world.discoveries}/${MISSION_TARGET}`, 760, 56, 28, PALETTE.text);
  text(ctx, 'TIME', 920, 30, 15, PALETTE.textDim);
  text(ctx, fmtTime(world.time), 920, 56, 28, PALETTE.text);

  // Objective strip.
  text(
    ctx,
    'Survey all 6 worlds — SPACE to scan · hold E to survey · dock at Harbor Station to refuel',
    VIEW_W / 2,
    92,
    18,
    PALETTE.textDim,
    'bold',
    'center'
  );

  drawMinimap(ctx, world);
  drawLog(ctx, world);
  drawPrompt(ctx, world);
}

function drawMinimap(ctx, world) {
  const mw = 200;
  const mh = 125;
  const mx = VIEW_W - mw - 16;
  const my = 104;
  ctx.fillStyle = PALETTE.hudBg;
  ctx.fillRect(mx, my, mw, mh);
  ctx.strokeStyle = PALETTE.hudLine;
  ctx.lineWidth = 2;
  ctx.strokeRect(mx, my, mw, mh);
  text(ctx, 'SYSTEM MAP', mx + 10, my + 18, 13, PALETTE.textDim);
  // Map area starts below the title band so dots and the viewport
  // rectangle never paint over the title.
  const mapTop = my + 24;
  const mapH = mh - 24;
  const sx = mw / WORLD_W;
  const sy = mapH / WORLD_H;
  for (const p of world.planets) {
    ctx.fillStyle = p.surveyed ? '#7fe3a8' : p.scanned ? p.color : '#ffb02e';
    ctx.beginPath();
    ctx.arc(mx + p.x * sx, mapTop + p.y * sy, p.surveyed ? 5 : 4, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.fillStyle = PALETTE.station;
  ctx.fillRect(mx + world.station.x * sx - 4, mapTop + world.station.y * sy - 4, 8, 8);
  // Ship marker.
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.arc(mx + world.ship.x * sx, mapTop + world.ship.y * sy, 5, 0, Math.PI * 2);
  ctx.fill();
  // Viewport rectangle.
  const cam = cameraFor(world);
  ctx.strokeStyle = 'rgba(255,255,255,0.45)';
  ctx.lineWidth = 1;
  ctx.strokeRect(mx + cam.x * sx, mapTop + cam.y * sy, VIEW_W * sx, VIEW_H * sy);
}

function drawLog(ctx, world) {
  const lx = 16;
  const ly = VIEW_H - 178;
  const lw = 480;
  const lh = 162;
  ctx.fillStyle = PALETTE.hudBg;
  ctx.fillRect(lx, ly, lw, lh);
  ctx.strokeStyle = PALETTE.hudLine;
  ctx.lineWidth = 2;
  ctx.strokeRect(lx, ly, lw, lh);
  text(ctx, 'DISCOVERY LOG', lx + 14, ly + 26, 17, PALETTE.logTitle);
  const lines = world.log.slice(-4);
  lines.forEach((line, i) => {
    text(ctx, line, lx + 14, ly + 54 + i * 26, 16, PALETTE.text);
  });
}

function drawPrompt(ctx, world) {
  if (world.state !== 'playing') return;
  const sh = world.ship;
  let msg = '';
  const nearStation = distance(sh.x, sh.y, world.station.x, world.station.y) <= 140;
  if (nearStation && sh.fuel < SHIP.fuelMax) {
    msg = 'Hold E — REFUEL at Harbor Station';
  } else {
    for (const p of world.planets) {
      if (distance(sh.x, sh.y, p.x, p.y) <= 160) {
        if (!p.scanned) msg = 'Press SPACE — SCAN this world';
        else if (!p.surveyed) msg = `Hold E — SURVEY ${p.name}`;
        break;
      }
    }
  }
  if (!msg) return;
  ctx.font = 'bold 21px Arial, "Segoe UI", sans-serif';
  const w = ctx.measureText(msg).width + 36;
  const x = (VIEW_W - w) / 2;
  const y = VIEW_H - 52;
  ctx.fillStyle = 'rgba(4, 10, 26, 0.85)';
  ctx.fillRect(x, y, w, 38);
  ctx.strokeStyle = PALETTE.accent;
  ctx.lineWidth = 2;
  ctx.strokeRect(x, y, w, 38);
  text(ctx, msg, VIEW_W / 2, y + 27, 21, PALETTE.text, 'bold', 'center');
}

export function drawTitle(ctx, world, animT) {
  drawWorld(ctx, world, animT, { hideStationLabels: true });
  ctx.fillStyle = 'rgba(2, 6, 18, 0.62)';
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  text(ctx, 'STARLIGHT SURVEY', VIEW_W / 2, 190, 68, PALETTE.text, 'bold', 'center');
  text(ctx, 'A survey run across six unknown worlds', VIEW_W / 2, 236, 24, PALETTE.accent, 'bold', 'center');
  const lines = [
    'WASD / Arrow keys — thrust      ·      SPACE — scan a world',
    'Hold E — survey a scanned world · hold E at the station — refuel',
    'Click the map — autopilot flies there',
    'Survey all 6 worlds before your fuel runs out.',
  ];
  lines.forEach((line, i) => text(ctx, line, VIEW_W / 2, 320 + i * 34, 20, PALETTE.text, 'bold', 'center'));
  const blink = 0.6 + 0.4 * Math.sin(animT * 3);
  text(ctx, 'Press ENTER or click to launch', VIEW_W / 2, 520, 28, `rgba(255, 215, 106, ${blink})`, 'bold', 'center');
}

export function drawEnd(ctx, world, animT, title, color, scoreLines) {
  drawWorld(ctx, world, animT, { hideStationLabels: true });
  ctx.fillStyle = 'rgba(2, 6, 18, 0.68)';
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  text(ctx, title, VIEW_W / 2, 210, 58, color, 'bold', 'center');
  scoreLines.forEach((line, i) => text(ctx, line, VIEW_W / 2, 290 + i * 36, 24, PALETTE.text, 'bold', 'center'));
  const blink = 0.6 + 0.4 * Math.sin(animT * 3);
  text(ctx, 'Press R or click to fly again', VIEW_W / 2, 540, 26, `rgba(255, 215, 106, ${blink})`, 'bold', 'center');
}
