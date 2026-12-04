// STARLIGHT SURVEY — deterministic screenshot scenes and the
// autopilot used for play-testing. Every scene is built from the
// seed alone: same seed, same picture, every run.

import { SHIP } from './config.js';
import { addLog, distance, nearestPlanet, planetPosition } from './world.js';

function placeShipNear(world, planet, dist, angleDeg) {
  const a = (angleDeg * Math.PI) / 180;
  world.ship.x = planet.x + Math.cos(a) * dist;
  world.ship.y = planet.y + Math.sin(a) * dist;
  world.ship.vx = 0;
  world.ship.vy = 0;
  world.ship.angle = Math.atan2(planet.y - world.ship.y, planet.x - world.ship.x);
}

function surveyPlanet(world, planet) {
  planet.scanned = true;
  planet.surveyed = true;
  world.discoveries++;
  world.samples += planet.samples;
  world.credits += planet.credits;
  addLog(world, `SURVEYED ${planet.name} — +${planet.samples} samples, +${planet.credits} cr.`);
  addLog(world, planet.discovery);
}

// Build one of the four named scenes on a fresh world.
export function applyShot(world, name) {
  const byName = {};
  for (const p of world.planets) byName[p.name] = p;
  if (name === 'start') {
    world.state = 'title';
    world.ship.x = world.station.x + world.station.radius + 34;
    world.ship.y = world.station.y;
    world.ship.angle = 0;
    return world;
  }
  if (name === 'play') {
    world.state = 'playing';
    world.time = 84;
    world.ship.fuel = 62;
    surveyPlanet(world, byName['Veyra']);
    surveyPlanet(world, byName['Talos Minor']);
    byName['Ilya-3'].scanned = true;
    addLog(world, 'Scan complete — 1 world charted.');
    placeShipNear(world, byName['Ilya-3'], 210, 160);
    world.ship.thrusting = true;
    world.scan = { x: world.ship.x, y: world.ship.y, radius: 310, t: 0.5 };
    return world;
  }
  if (name === 'far') {
    world.state = 'playing';
    world.time = 312;
    world.ship.fuel = 18;
    surveyPlanet(world, byName['Veyra']);
    surveyPlanet(world, byName['Talos Minor']);
    surveyPlanet(world, byName['Ilya-3']);
    surveyPlanet(world, byName["Ostara's Veil"]);
    byName['Kethra Prime'].scanned = true;
    addLog(world, 'Scan complete — 1 world charted.');
    placeShipNear(world, byName['Kethra Prime'], 230, 200);
    world.ship.thrusting = true;
    return world;
  }
  if (name === 'end') {
    world.state = 'complete';
    world.time = 486;
    for (const p of world.planets) {
      if (!p.surveyed) surveyPlanet(world, p);
    }
    placeShipNear(world, byName["Ostara's Veil"], 260, 140);
    return world;
  }
  return world;
}

// --- autopilot: plays the real game through the real input path,
// so the play-test exercises thrust, scan, survey and refuel. ---
// Steering is velocity-aware: thrust only along the gap between the
// desired velocity (toward the target, easing off as it nears) and the
// current velocity, so the ship coasts instead of fighting its drift.
// It also plans fuel: never start a leg it cannot finish and still
// get home — the first version beelined for a far world and stranded.
export function autopilot(world) {
  const out = { up: false, down: false, left: false, right: false, scanPressed: false, surveyHeld: false, mouseTarget: null };
  if (world.state !== 'playing') return out;
  const ship = world.ship;
  const nearStation = distance(ship.x, ship.y, world.station.x, world.station.y) <= SHIP.refuelRange;

  // Fuel planning: a leg costs roughly 0.012 fuel per px flown
  // (accel/decel plus cruise against drag), plus the survey cost.
  const FUEL_PER_PX = 0.012;
  let tx;
  let ty;
  if (ship.fuel < 40 && !nearStation) {
    tx = world.station.x;
    ty = world.station.y;
  } else if (nearStation && ship.fuel < SHIP.fuelMax - 1) {
    out.surveyHeld = true; // holding E docked refuels
    return out;
  } else {
    // Nearest world we have not surveyed yet.
    let target = null;
    let best = Infinity;
    for (const p of world.planets) {
      if (p.surveyed) continue;
      const d = distance(ship.x, ship.y, p.x, p.y);
      if (d < best) {
        best = d;
        target = p;
      }
    }
    if (!target) return out;
    const legHome = distance(target.x, target.y, world.station.x, world.station.y);
    const need = (best + legHome) * FUEL_PER_PX + SHIP.surveyCost + 6;
    if (ship.fuel < need && !nearStation) {
      tx = world.station.x;
      ty = world.station.y;
    } else {
      if (!target.scanned && best <= SHIP.scanRadius && world.scanCooldown <= 0 && ship.fuel >= SHIP.scanCost) {
        out.scanPressed = true;
        return out;
      }
      if (target.scanned && best <= SHIP.surveyRange) {
        out.surveyHeld = true;
        return out;
      }
      tx = target.x;
      ty = target.y;
    }
  }
  // Velocity-aware steering toward (tx, ty): desired velocity points
  // at the target and eases off as we close in; thrust along the
  // gap between desired and current velocity, with a dead zone so the
  // ship coasts instead of burning fuel on jitter.
  const dx = tx - ship.x;
  const dy = ty - ship.y;
  const d = Math.hypot(dx, dy);
  if (d < 30) return out; // arrived: coast, do not burn fuel
  const cruise = Math.min(360, d * 1.1);
  const dvx = (dx / d) * cruise - ship.vx;
  const dvy = (dy / d) * cruise - ship.vy;
  if (dvx > 40) out.right = true;
  if (dvx < -40) out.left = true;
  if (dvy > 40) out.down = true;
  if (dvy < -40) out.up = true;
  return out;
}

export function shotList() {
  return [
    { name: 'play', file: '1-play.jpg', note: 'COVER — mid-game, scanning Ilya-3, log full, fuel 62' },
    { name: 'start', file: '2-start.jpg', note: 'Title over the system map, ship at Harbor Station' },
    { name: 'far', file: '3-far.jpg', note: 'Far out at Kethra Prime, fuel 18, rare find in the log' },
    { name: 'end', file: '4-end.jpg', note: 'Mission complete — all 6 worlds, final score' },
  ];
}
