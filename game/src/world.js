// Starlight Survey — the sector and everything that moves in it. One seed builds the
// same sector every time: the star, nine planets on their orbits, three fuel depots,
// six ice asteroids and three anomalies. The ship flies with real inertia: thrust
// adds velocity, nothing slows it but the brake. Scanning a planet, harvesting ice
// and docking at the home station are the verbs; the discovery log remembers them.
import {
  ANOMALY_SCAN_SECONDS, ASTEROID_HARVEST_RADIUS, CARGO_VALUE, DEPOT_RADIUS,
  FUEL_ASTEROID_RATE, FUEL_BRAKE_BURN, FUEL_BURN, FUEL_DEPOT_RATE, FUEL_MAX,
  MISSION_SECONDS, SAFE_RETURN_BONUS, SCAN_RANGE, SCAN_SECONDS, SHIP_BRAKE,
  SHIP_RADIUS, SHIP_THRUST, SHIP_TURN, STAR, SURVEY_VALUE, WORLD_HEIGHT,
  WORLD_WIDTH,
} from './config.js';
import { createRandom } from './random.js';

export const EVENT_SURVEYED = 'surveyed';
export const EVENT_ANOMALY = 'anomaly';
export const EVENT_STRANDED = 'stranded';
export const EVENT_TIME = 'time';
export const EVENT_RETURNED = 'returned';

// The sector's bodies: name, kind, colour and what a survey finds there. Names are
// invented for this game; no planet here is a copy of a real or fictional world.
const PLANET_DEFS = [
  { name: 'Thalassa', type: 'ocean', color: '#2e7fb8', glow: '#7ec8f0', cargo: 'Water ice', cargoUnits: 6, blurb: 'an ocean world under a thin, bright sky' },
  { name: 'Pyrrhos', type: 'lava', color: '#c94b1e', glow: '#ff9a4d', cargo: 'Rare metals', cargoUnits: 5, blurb: 'a lava world, its crust split by glowing seams' },
  { name: 'Vela Prime', type: 'jungle', color: '#3f9e4d', glow: '#9be07a', cargo: 'Exotic flora', cargoUnits: 6, blurb: 'a jungle world, green to the horizon' },
  { name: 'Icemere', type: 'ice', color: '#a8c8de', glow: '#e8f4ff', cargo: 'Water ice', cargoUnits: 7, blurb: 'an ice world, white plains under a pale sun' },
  { name: 'Aurelia', type: 'gas', color: '#d8a24a', glow: '#f2d492', cargo: 'Helium-3', cargoUnits: 8, blurb: 'a banded gas giant, calm on the outside' },
  { name: 'Dunewatch', type: 'desert', color: '#c98f4e', glow: '#eec27f', cargo: 'Silicate ore', cargoUnits: 5, blurb: 'a desert world of slow dunes and old riverbeds' },
  { name: 'Nix', type: 'crystal', color: '#8f7fd8', glow: '#c9b8f5', cargo: 'Dark crystals', cargoUnits: 5, blurb: 'a crystal world that hums when you fly past' },
  { name: 'Haven', type: 'rocky', color: '#9a8a72', glow: '#d8c8a8', cargo: 'Silicate ore', cargoUnits: 4, blurb: 'a rocky world, cratered and quiet' },
  { name: 'Cinder', type: 'barren', color: '#6e6a66', glow: '#b0a89e', cargo: 'Rare metals', cargoUnits: 4, blurb: 'a barren world, scorched and still' },
];

const ANOMALY_DEFS = [
  { name: 'Derelict probe', blurb: 'a dead probe, still warm, its log intact', value: 150, cargo: 'Ancient relic', cargoUnits: 1 },
  { name: 'Ancient beacon', blurb: 'a beacon older than the sector charts', value: 180, cargo: 'Ancient relic', cargoUnits: 1 },
  { name: 'Comet fragment', blurb: 'a comet shard, rich and cold', value: 120, cargo: 'Water ice', cargoUnits: 4 },
];

const DEPOT_NAMES = ['Depot K-7', 'Depot V-3', 'Depot M-9'];
const HOME_NAME = 'Wayfarer Station';

function distance(ax, ay, bx, by) {
  return Math.hypot(ax - bx, ay - by);
}

/** Build the sector for a seed: planets, depots, asteroids, anomalies, starfield. */
export function createWorld(random) {
  const planets = PLANET_DEFS.map((def, i) => {
    const angle = random.angle();
    const orbit = 420 + i * 170 + random.range(-40, 40);
    const x = STAR.x + Math.cos(angle) * orbit * 1.25;
    const y = STAR.y + Math.sin(angle) * orbit * 0.95;
    return {
      ...def,
      x: Math.max(220, Math.min(WORLD_WIDTH - 220, x)),
      y: Math.max(220, Math.min(WORLD_HEIGHT - 220, y)),
      radius: def.type === 'gas' ? 62 : random.int(34, 48),
      orbitAngle: angle,
      orbitRadius: orbit,
      orbitSpeed: random.range(0.008, 0.02) * (random.next() < 0.5 ? 1 : -1),
      surveyed: false,
      value: SURVEY_VALUE[def.type],
    };
  });
  const depots = DEPOT_NAMES.map((name) => ({
    name,
    x: random.range(500, WORLD_WIDTH - 500),
    y: random.range(500, WORLD_HEIGHT - 500),
    radius: 26,
  }));
  const asteroids = [];
  for (let i = 0; i < 6; i += 1) {
    asteroids.push({
      x: random.range(300, WORLD_WIDTH - 300),
      y: random.range(300, WORLD_HEIGHT - 300),
      radius: random.int(16, 24),
      fuel: 40,
      spin: random.range(-0.4, 0.4),
      angle: random.angle(),
    });
  }
  const anomalies = ANOMALY_DEFS.map((def) => ({
    ...def,
    x: random.range(400, WORLD_WIDTH - 400),
    y: random.range(400, WORLD_HEIGHT - 400),
    radius: 18,
    surveyed: false,
    pulse: random.range(0, Math.PI * 2),
  }));
  const stars = [];
  for (let i = 0; i < 260; i += 1) {
    stars.push({ x: random.range(0, WORLD_WIDTH), y: random.range(0, WORLD_HEIGHT), layer: i % 3, size: random.range(0.6, 2.0), twinkle: random.range(0, Math.PI * 2) });
  }
  const nebulae = [];
  for (let i = 0; i < 7; i += 1) {
    nebulae.push({ x: random.range(300, WORLD_WIDTH - 300), y: random.range(300, WORLD_HEIGHT - 300), radius: random.range(260, 520), color: random.pick(['#1c2f66', '#3d1c4e', '#123f3a', '#4e2c1c']) });
  }
  const home = { name: HOME_NAME, x: STAR.x - 560, y: STAR.y + 420, radius: 34 };
  return {
    seed: 0,
    planets,
    depots,
    asteroids,
    anomalies,
    stars,
    nebulae,
    home,
    ship: { x: home.x + 90, y: home.y + 60, vx: 0, vy: 0, angle: -Math.PI / 4, thrusting: false, braking: false },
    fuel: FUEL_MAX,
    timeLeft: MISSION_SECONDS,
    points: 0,
    cargo: {},
    cargoValue: 0,
    surveyedCount: 0,
    scanTarget: null, // { kind: 'planet' | 'anomaly', ref } while a scan runs
    scanProgress: 0,
    target: null, // clicked body, for the info panel
    log: [],
    events: [],
    particles: [],
    ended: false,
    endReason: null, // 'time' | 'stranded' | 'returned'
    endScore: null,
    elapsed: 0,
    // Runtime-only (never serialized): the last frame's thrust for the renderer.
    thrusting: false,
  };
}

/** The mission log: newest last, kept short enough to read at a glance. */
export function addLog(world, text) {
  const stamp = missionClock(world);
  world.log.push({ time: stamp, text });
  if (world.log.length > 9) world.log.shift();
}

export function missionClock(world) {
  const used = Math.floor(world.elapsed);
  const mm = String(Math.floor(used / 60)).padStart(2, '0');
  const ss = String(used % 60).padStart(2, '0');
  return `T+${mm}:${ss}`;
}

function addCargo(world, name, units) {
  world.cargo[name] = (world.cargo[name] ?? 0) + units;
  world.cargoValue += units * (CARGO_VALUE[name] ?? 0);
}

function burst(world, x, y, color, count) {
  for (let i = 0; i < count; i += 1) {
    const a = Math.random() * Math.PI * 2;
    const speed = 30 + Math.random() * 90;
    world.particles.push({ x, y, vx: Math.cos(a) * speed, vy: Math.sin(a) * speed, life: 0.7 + Math.random() * 0.5, max: 1.2, color, size: 1.5 + Math.random() * 2 });
  }
}

function finishSurvey(world, target) {
  const body = target.ref;
  body.surveyed = true;
  world.points += body.value;
  world.surveyedCount += 1;
  addCargo(world, body.cargo, body.cargoUnits);
  const kind = target.kind === 'anomaly' ? 'Anomaly' : 'Surveyed';
  addLog(world, `${kind}: ${body.name} — ${body.blurb}. +${body.value} pts, ${body.cargoUnits} ${body.cargo}`);
  burst(world, body.x, body.y, '#ffd76a', 26);
  world.events.push({ type: target.kind === 'anomaly' ? EVENT_ANOMALY : EVENT_SURVEYED, at: world.elapsed });
  world.scanTarget = null;
  world.scanProgress = 0;
}

function endMission(world, reason) {
  if (world.ended) return;
  world.ended = true;
  world.endReason = reason;
  const fuelBonus = Math.round(world.fuel) * 2;
  const returnedBonus = reason === 'returned' ? SAFE_RETURN_BONUS : 0;
  world.endScore = {
    survey: world.points,
    cargo: world.cargoValue,
    fuel: fuelBonus,
    returned: returnedBonus,
    total: world.points + world.cargoValue + fuelBonus + returnedBonus,
  };
  if (reason === 'time') {
    addLog(world, 'Mission clock reached zero — survey window closed.');
    world.events.push({ type: EVENT_TIME, at: world.elapsed });
  } else if (reason === 'stranded') {
    addLog(world, 'Fuel exhausted and adrift — the survey ends here.');
    world.events.push({ type: EVENT_STRANDED, at: world.elapsed });
  } else {
    addLog(world, 'Docked at Wayfarer Station — safe return, survey complete.');
    world.events.push({ type: EVENT_RETURNED, at: world.elapsed });
  }
}

/** One fixed physics step. `input` is { thrust, brake, left, right, scan, interact }. */
export function stepWorld(world, input, dt) {
  if (world.ended) return;
  world.elapsed += dt;
  world.timeLeft = Math.max(0, MISSION_SECONDS - world.elapsed);
  const ship = world.ship;

  // Steering: turn, then thrust along the nose. Nothing slows the ship but the brake.
  if (input.left) ship.angle -= SHIP_TURN * dt;
  if (input.right) ship.angle += SHIP_TURN * dt;
  ship.thrusting = Boolean(input.thrust) && world.fuel > 0;
  ship.braking = Boolean(input.brake) && world.fuel > 0;
  if (ship.thrusting) {
    ship.vx += Math.cos(ship.angle) * SHIP_THRUST * dt;
    ship.vy += Math.sin(ship.angle) * SHIP_THRUST * dt;
    world.fuel = Math.max(0, world.fuel - FUEL_BURN * dt);
    if (Math.random() < 0.6) {
      world.particles.push({
        x: ship.x - Math.cos(ship.angle) * (SHIP_RADIUS + 4),
        y: ship.y - Math.sin(ship.angle) * (SHIP_RADIUS + 4),
        vx: -Math.cos(ship.angle) * 60 + (Math.random() - 0.5) * 30,
        vy: -Math.sin(ship.angle) * 60 + (Math.random() - 0.5) * 30,
        life: 0.45, max: 0.45, color: '#ffb347', size: 2.2,
      });
    }
  }
  if (ship.braking) {
    const speed = Math.hypot(ship.vx, ship.vy);
    if (speed > 1) {
      const nx = ship.vx / speed;
      const ny = ship.vy / speed;
      const cut = Math.min(speed, SHIP_BRAKE * dt);
      ship.vx -= nx * cut;
      ship.vy -= ny * cut;
    }
    world.fuel = Math.max(0, world.fuel - FUEL_BRAKE_BURN * dt);
  }
  ship.x += ship.vx * dt;
  ship.y += ship.vy * dt;
  // The sector's edge is a soft wall: bounce gently, never leave the map.
  if (ship.x < 40) { ship.x = 40; ship.vx = Math.abs(ship.vx) * 0.4; }
  if (ship.x > WORLD_WIDTH - 40) { ship.x = WORLD_WIDTH - 40; ship.vx = -Math.abs(ship.vx) * 0.4; }
  if (ship.y < 40) { ship.y = 40; ship.vy = Math.abs(ship.vy) * 0.4; }
  if (ship.y > WORLD_HEIGHT - 40) { ship.y = WORLD_HEIGHT - 40; ship.vy = -Math.abs(ship.vy) * 0.4; }

  // Planets drift slowly on their orbits; asteroids tumble.
  for (const p of world.planets) {
    p.orbitAngle += p.orbitSpeed * dt;
    p.x = STAR.x + Math.cos(p.orbitAngle) * p.orbitRadius * 1.25;
    p.y = STAR.y + Math.sin(p.orbitAngle) * p.orbitRadius * 0.95;
    p.x = Math.max(220, Math.min(WORLD_WIDTH - 220, p.x));
    p.y = Math.max(220, Math.min(WORLD_HEIGHT - 220, p.y));
  }
  for (const a of world.asteroids) a.angle += a.spin * dt;
  for (const a of world.anomalies) a.pulse += dt * 2;

  // Fuel depots: fly inside the ring and the tanks fill. The log notes a visit once.
  for (const d of world.depots) {
    const inRing = distance(ship.x, ship.y, d.x, d.y) < DEPOT_RADIUS + SHIP_RADIUS;
    if (inRing && world.fuel < FUEL_MAX) {
      world.fuel = Math.min(FUEL_MAX, world.fuel + FUEL_DEPOT_RATE * dt);
      if (!d.logged) {
        d.logged = true;
        addLog(world, `Refuelling at ${d.name} — tanks filling.`);
      }
    } else if (!inRing) {
      d.logged = false;
    }
  }
  // Ice asteroids: fly close and the harvester drinks.
  for (const a of world.asteroids) {
    if (a.fuel > 0 && distance(ship.x, ship.y, a.x, a.y) < ASTEROID_HARVEST_RADIUS + a.radius) {
      const take = Math.min(a.fuel, FUEL_ASTEROID_RATE * dt);
      a.fuel -= take;
      world.fuel = Math.min(FUEL_MAX, world.fuel + take);
      if (a.fuel <= 0) addLog(world, 'Ice asteroid mined dry — its tanks are empty.');
    }
  }

  // Scanning: hold the scan key (or the SCAN button) inside range; a finished scan
  // surveys the body once and logs it. Leaving range or releasing cancels it.
  const nearest = nearestScannable(world);
  if (input.scan && nearest && world.fuel >= 0) {
    if (!world.scanTarget || world.scanTarget.ref !== nearest.ref) {
      world.scanTarget = nearest;
      world.scanProgress = 0;
    }
    const need = nearest.kind === 'anomaly' ? ANOMALY_SCAN_SECONDS : SCAN_SECONDS;
    world.scanProgress += dt / need;
    if (Math.random() < 0.3) {
      world.particles.push({
        x: nearest.ref.x + (Math.random() - 0.5) * nearest.ref.radius * 2,
        y: nearest.ref.y + (Math.random() - 0.5) * nearest.ref.radius * 2,
        vx: 0, vy: -20, life: 0.5, max: 0.5, color: '#7ee7ff', size: 1.8,
      });
    }
    if (world.scanProgress >= 1) finishSurvey(world, nearest);
  } else if (world.scanTarget) {
    world.scanTarget = null;
    world.scanProgress = 0;
  }

  // Docking at home: fly home with at least one survey done and the mission ends
  // early, with a safe-return bonus. A route decision: keep exploring or come home.
  if (input.interact && distance(ship.x, ship.y, world.home.x, world.home.y) < world.home.radius + 40 && world.surveyedCount > 0) {
    endMission(world, 'returned');
    return;
  }

  // Particles fade.
  for (const p of world.particles) {
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    p.life -= dt;
  }
  world.particles = world.particles.filter((p) => p.life > 0);

  // The clock ends the mission; an empty tank adrift ends it sooner.
  if (world.timeLeft <= 0) {
    endMission(world, 'time');
    return;
  }
  const speed = Math.hypot(ship.vx, ship.vy);
  const nearDepot = world.depots.some((d) => distance(ship.x, ship.y, d.x, d.y) < 500)
    || distance(ship.x, ship.y, world.home.x, world.home.y) < 500;
  if (world.fuel <= 0 && speed < 6 && !nearDepot) endMission(world, 'stranded');
}

/** The closest unsurveyed planet or anomaly inside scan range, or null. */
export function nearestScannable(world) {
  const ship = world.ship;
  let best = null;
  let bestD = SCAN_RANGE;
  for (const p of world.planets) {
    if (p.surveyed) continue;
    const d = distance(ship.x, ship.y, p.x, p.y) - p.radius;
    if (d < bestD) { bestD = d; best = { kind: 'planet', ref: p }; }
  }
  for (const a of world.anomalies) {
    if (a.surveyed) continue;
    const d = distance(ship.x, ship.y, a.x, a.y) - a.radius;
    if (d < bestD) { bestD = d; best = { kind: 'anomaly', ref: a }; }
  }
  return best;
}

/** The body under a world point (for mouse clicks), or null. */
export function bodyAt(world, x, y) {
  for (const p of world.planets) {
    if (distance(x, y, p.x, p.y) < p.radius + 14) return { kind: 'planet', ref: p };
  }
  for (const a of world.anomalies) {
    if (distance(x, y, a.x, a.y) < a.radius + 14) return { kind: 'anomaly', ref: a };
  }
  for (const d of world.depots) {
    if (distance(x, y, d.x, d.y) < d.radius + 14) return { kind: 'depot', ref: d };
  }
  if (distance(x, y, world.home.x, world.home.y) < world.home.radius + 14) return { kind: 'home', ref: world.home };
  return null;
}

export { createRandom };
