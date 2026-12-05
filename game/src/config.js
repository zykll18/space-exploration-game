// Starlight Survey — tuning numbers. One place for every figure the game balances on:
// the sector, the ship, fuel, the mission clock and the scoring.
export const WORLD_WIDTH = 4800;
export const WORLD_HEIGHT = 3600;
export const STAR = { x: 2400, y: 1800, radius: 190 };

// The ship: how fast it turns, how hard it thrusts, how much fuel a burn costs.
export const SHIP_THRUST = 150; // px per second squared
export const SHIP_TURN = 3.4; // radians per second
export const SHIP_BRAKE = 110; // retro thrust, px per second squared
export const SHIP_RADIUS = 11;
export const FUEL_MAX = 100;
export const FUEL_BURN = 5.5; // per second at full thrust
export const FUEL_BRAKE_BURN = 3.0; // per second while braking
export const FUEL_DEPOT_RATE = 34; // per second inside a depot's ring
export const FUEL_ASTEROID_RATE = 14; // per second while harvesting ice
export const DEPOT_RADIUS = 95; // refuel ring around a depot
export const ASTEROID_HARVEST_RADIUS = 80;

// Scanning: how close you must be, how long a scan takes.
export const SCAN_RANGE = 230;
export const SCAN_SECONDS = 2.6;
export const ANOMALY_SCAN_SECONDS = 1.8;

// The mission: a five-minute survey. Survey points, cargo credits and the safe return.
export const MISSION_SECONDS = 300;
export const SAFE_RETURN_BONUS = 200;
export const FUEL_BONUS_PER_UNIT = 2; // leftover fuel is worth this many points each
export const STEP = 1 / 60; // fixed physics step, seconds

// Planet survey values by type: what a finished scan is worth.
export const SURVEY_VALUE = {
  ocean: 260,
  jungle: 240,
  crystal: 280,
  gas: 200,
  desert: 160,
  ice: 180,
  rocky: 140,
  lava: 220,
  barren: 120,
};

// Cargo: what a surveyed planet yields, in units, and what a unit is worth.
export const CARGO_VALUE = {
  'Helium-3': 18,
  'Water ice': 12,
  'Rare metals': 22,
  'Exotic flora': 26,
  'Silicate ore': 10,
  'Dark crystals': 30,
  'Ancient relic': 40,
};

// Keys. WASD or arrows fly; Space scans; E docks/harvests near a station or asteroid;
// P pauses; R restarts; M mutes; Enter starts.
export const KEY_THRUST = ['KeyW', 'ArrowUp'];
export const KEY_BRAKE = ['KeyS', 'ArrowDown'];
export const KEY_LEFT = ['KeyA', 'ArrowLeft'];
export const KEY_RIGHT = ['KeyD', 'ArrowRight'];
export const KEY_SCAN = ['Space'];
export const KEY_INTERACT = ['KeyE'];
export const KEY_PAUSE = ['KeyP'];
export const KEY_RESTART = ['KeyR'];
export const KEY_MUTE = ['KeyM'];
export const KEY_CONFIRM = ['Enter'];
