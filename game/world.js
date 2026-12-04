// STARLIGHT SURVEY — the world: ship, planets, fuel, scan, survey,
// discovery log and mission state. No drawing here, only rules.

import { CENTER, DEFAULT_SEED, MISSION_TARGET, PLANETS, SHIP, STATION, WORLD_H, WORLD_W } from './config.js';
import { makeRng } from './random.js';

export function planetPosition(def) {
  const a = (def.angleDeg * Math.PI) / 180;
  return { x: CENTER.x + Math.cos(a) * def.dist, y: CENTER.y + Math.sin(a) * def.dist };
}

export function createWorld(seed = DEFAULT_SEED) {
  const rng = makeRng(seed);
  const planets = PLANETS.map((def, i) => {
    const p = planetPosition(def);
    return {
      ...def,
      index: i,
      x: p.x,
      y: p.y,
      scanned: false,
      surveyed: false,
      // A few seeded surface marks, so each world looks like a place.
      craters: Array.from({ length: 5 }, () => ({
        dx: rng.range(-0.55, 0.55) * def.radius,
        dy: rng.range(-0.55, 0.55) * def.radius,
        r: rng.range(0.08, 0.2) * def.radius,
      })),
    };
  });
  // Seeded starfield and nebula blobs, fixed for the seed.
  const stars = Array.from({ length: 260 }, () => ({
    x: rng.range(0, WORLD_W),
    y: rng.range(0, WORLD_H),
    r: rng.range(0.6, 2.2),
    tw: rng.range(0, Math.PI * 2),
    warm: rng.next() < 0.25,
  }));
  const nebulae = Array.from({ length: 7 }, () => ({
    x: rng.range(0, WORLD_W),
    y: rng.range(0, WORLD_H),
    r: rng.range(260, 620),
    hue: rng.pick(['a', 'b', 'c']),
  }));
  return {
    seed,
    rng,
    stars,
    nebulae,
    planets,
    station: { ...STATION },
    ship: {
      x: STATION.x + STATION.radius + 34,
      y: STATION.y,
      vx: 0,
      vy: 0,
      angle: 0,
      fuel: SHIP.fuelMax,
      thrusting: false,
    },
    state: 'title', // title | playing | complete | stranded
    time: 0,
    samples: 0,
    credits: 0,
    discoveries: 0,
    scan: null, // { x, y, radius, t } while a scan pulse expands
    scanCooldown: 0,
    survey: null, // { planet, progress } while holding E near a planet
    refueling: false,
    mouseTarget: null,
    log: [
      'SS Meridian launched — survey all 6 worlds.',
      'Dock at Harbor Station to refuel.',
    ],
  };
}

export function distance(ax, ay, bx, by) {
  return Math.hypot(ax - bx, ay - by);
}

export function nearestPlanet(world, x, y, maxDist) {
  let best = null;
  let bestD = maxDist;
  for (const p of world.planets) {
    const d = distance(x, y, p.x, p.y);
    if (d < bestD) {
      bestD = d;
      best = p;
    }
  }
  return best;
}

export function addLog(world, line) {
  world.log.push(line);
  if (world.log.length > 5) world.log.shift();
}

export function score(world) {
  return world.samples * 10 + world.credits + Math.max(0, 600 - Math.floor(world.time));
}

export function startGame(world) {
  world.state = 'playing';
  addLog(world, 'Survey run started. Good hunting, Surveyor.');
}

export function restart(world) {
  const fresh = createWorld(world.seed);
  // Keep the same object identity for the renderer: copy fields over.
  for (const key of Object.keys(fresh)) world[key] = fresh[key];
  world.state = 'title';
}

// One fixed step of the simulation. input: { up, down, left, right,
// scanPressed, surveyHeld, mouseTarget } — all from input.js.
export function update(world, input, dt) {
  if (world.state !== 'playing') return;
  dt = Math.min(dt, 0.05);
  world.time += dt;
  const ship = world.ship;

  // --- steering: keyboard thrust, or autopilot toward a mouse click ---
  let ax = 0;
  let ay = 0;
  if (input.up) ay -= 1;
  if (input.down) ay += 1;
  if (input.left) ax -= 1;
  if (input.right) ax += 1;
  if (ax === 0 && ay === 0 && input.mouseTarget) {
    const dx = input.mouseTarget.x - ship.x;
    const dy = input.mouseTarget.y - ship.y;
    const d = Math.hypot(dx, dy);
    if (d < 36) {
      world.mouseTarget = null;
      input.mouseTarget = null;
    } else {
      ax = dx / d;
      ay = dy / d;
    }
  }
  const mag = Math.hypot(ax, ay);
  ship.thrusting = mag > 0 && ship.fuel > 0;
  if (ship.thrusting) {
    ax /= mag;
    ay /= mag;
    ship.vx += ax * SHIP.thrustAccel * dt;
    ship.vy += ay * SHIP.thrustAccel * dt;
    ship.angle = Math.atan2(ay, ax);
    ship.fuel = Math.max(0, ship.fuel - SHIP.fuelBurnThrust * dt);
  }
  // Drift: gentle exponential drag, speed capped.
  const drag = Math.exp(-SHIP.drag * dt);
  ship.vx *= drag;
  ship.vy *= drag;
  const speed = Math.hypot(ship.vx, ship.vy);
  if (speed > SHIP.maxSpeed) {
    ship.vx = (ship.vx / speed) * SHIP.maxSpeed;
    ship.vy = (ship.vy / speed) * SHIP.maxSpeed;
  }
  ship.x = Math.max(SHIP.radius, Math.min(WORLD_W - SHIP.radius, ship.x + ship.vx * dt));
  ship.y = Math.max(SHIP.radius, Math.min(WORLD_H - SHIP.radius, ship.y + ship.vy * dt));

  // --- scan pulse (Space): reveals unscanned worlds in range ---
  world.scanCooldown = Math.max(0, world.scanCooldown - dt);
  if (input.scanPressed && world.scanCooldown <= 0 && ship.fuel >= SHIP.scanCost) {
    ship.fuel -= SHIP.scanCost;
    world.scanCooldown = SHIP.scanCooldown;
    world.scan = { x: ship.x, y: ship.y, radius: 0, t: 0 };
    let found = 0;
    for (const p of world.planets) {
      if (!p.scanned && distance(ship.x, ship.y, p.x, p.y) <= SHIP.scanRadius + p.radius) {
        p.scanned = true;
        found++;
      }
    }
    if (found > 0) addLog(world, `Scan complete — ${found} world${found > 1 ? 's' : ''} charted.`);
    else addLog(world, 'Scan complete — nothing new in range.');
  }
  if (world.scan) {
    world.scan.t += dt;
    world.scan.radius = Math.min(SHIP.scanRadius, world.scan.t * 620);
    if (world.scan.t > 1.1) world.scan = null;
  }

  // --- survey (hold E near a scanned world) and refuel (hold E docked) ---
  const nearStation = distance(ship.x, ship.y, world.station.x, world.station.y) <= SHIP.refuelRange;
  const near = nearestPlanet(world, ship.x, ship.y, SHIP.surveyRange + 40);
  world.refueling = false;
  if (input.surveyHeld && nearStation) {
    ship.fuel = Math.min(SHIP.fuelMax, ship.fuel + SHIP.refuelRate * dt);
    world.refueling = true;
    world.survey = null;
  } else if (input.surveyHeld && near && near.scanned && !near.surveyed) {
    if (!world.survey || world.survey.planet !== near) world.survey = { planet: near, progress: 0 };
    world.survey.progress += dt / SHIP.surveyTime;
    if (world.survey.progress >= 1) {
      near.surveyed = true;
      world.survey = null;
      world.discoveries++;
      world.samples += near.samples;
      world.credits += near.credits;
      ship.fuel = Math.max(0, ship.fuel - SHIP.surveyCost);
      addLog(world, `SURVEYED ${near.name} — +${near.samples} samples, +${near.credits} cr.`);
      addLog(world, near.discovery);
      if (world.discoveries >= MISSION_TARGET) {
        world.state = 'complete';
        addLog(world, `MISSION COMPLETE — all ${MISSION_TARGET} worlds surveyed.`);
      }
    }
  } else {
    world.survey = null;
  }

  // --- stranded: out of fuel, away from the station ---
  if (ship.fuel <= 0 && !nearStation) {
    world.state = 'stranded';
    addLog(world, 'OUT OF FUEL — the Meridian drifts dark. Mission failed.');
  }
}
