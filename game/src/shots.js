// Starlight Survey — staged scenes for screenshots. ?shot=start|explore|scan|complete
// (with &seed=N) poses the game instead of running it: the title screen, a ship
// mid-flight near a planet, a scan in progress, and the mission-complete screen.
// Each scene is built from the same seeded sector, so a screenshot is a real render
// of the game's own code, and the same URL always paints the same scene.
import { CARGO_VALUE } from './config.js';
import { addLog } from './world.js';

function setCargo(world, cargo) {
  world.cargo = { ...cargo };
  world.cargoValue = Object.entries(cargo).reduce((sum, [name, units]) => sum + units * (CARGO_VALUE[name] ?? 0), 0);
}

function surveyPlanet(world, index) {
  const p = world.planets[index];
  p.surveyed = true;
  world.points += p.value;
  world.surveyedCount += 1;
  setCargo(world, { ...world.cargo, [p.cargo]: (world.cargo[p.cargo] ?? 0) + p.cargoUnits });
  addLog(world, `Surveyed: ${p.name} — ${p.blurb}. +${p.value} pts, ${p.cargoUnits} ${p.cargo}`);
}

/** Pose `world` for the named shot. Returns the screen the shot shows. */
export function stageShot(name, world) {
  // Every shot starts from the same fresh sector; only the pose differs.
  if (name === 'start') {
    addLog(world, 'Kestrel away — survey of the Solara sector begins.');
    return 'title';
  }
  if (name === 'explore') {
    // Two planets surveyed, the ship burning toward a third, fuel at 62.
    world.elapsed = 96;
    world.timeLeft = 204;
    world.fuel = 62;
    surveyPlanet(world, 0); // Thalassa
    surveyPlanet(world, 3); // Icemere
    const target = world.planets[1]; // Pyrrhos, next on the route
    world.ship.x = target.x - 260;
    world.ship.y = target.y + 120;
    world.ship.vx = 90;
    world.ship.vy = -30;
    world.ship.angle = Math.atan2(target.y - world.ship.y, target.x - world.ship.x);
    world.ship.thrusting = true;
    world.target = { kind: 'planet', ref: target };
    addLog(world, 'Course set for Pyrrhos — lava world, high metal readings.');
    return 'play';
  }
  if (name === 'scan') {
    // The scan beam on the gas giant, two thirds done, the log already full.
    world.elapsed = 150;
    world.timeLeft = 150;
    world.fuel = 48;
    surveyPlanet(world, 0);
    surveyPlanet(world, 2);
    surveyPlanet(world, 5);
    const target = world.planets[4]; // Aurelia, the banded gas giant
    world.ship.x = target.x - target.radius - 150;
    world.ship.y = target.y + 90;
    world.ship.vx = 0;
    world.ship.vy = 0;
    world.ship.angle = Math.atan2(target.y - world.ship.y, target.x - world.ship.x);
    world.scanTarget = { kind: 'planet', ref: target };
    world.scanProgress = 0.65;
    world.target = { kind: 'planet', ref: target };
    addLog(world, 'Scanning Aurelia — bands resolving, Helium-3 signature strong.');
    return 'play';
  }
  if (name === 'complete') {
    // The mission clock at zero, eight bodies surveyed, the score tallied.
    world.elapsed = 300;
    world.timeLeft = 0;
    world.fuel = 24;
    for (const i of [0, 1, 2, 3, 4, 5, 6, 8]) surveyPlanet(world, i);
    const anomaly = world.anomalies[0];
    anomaly.surveyed = true;
    world.points += anomaly.value;
    world.surveyedCount += 1;
    setCargo(world, { ...world.cargo, [anomaly.cargo]: (world.cargo[anomaly.cargo] ?? 0) + anomaly.cargoUnits });
    addLog(world, `Anomaly: ${anomaly.name} — ${anomaly.blurb}. +${anomaly.value} pts`);
    addLog(world, 'Mission clock reached zero — survey window closed.');
    world.ended = true;
    world.endReason = 'time';
    world.endScore = {
      survey: world.points,
      cargo: world.cargoValue,
      fuel: Math.round(world.fuel) * 2,
      returned: 0,
      total: world.points + world.cargoValue + Math.round(world.fuel) * 2,
    };
    return 'over';
  }
  return 'play';
}
