// Starlight Survey — boot and the one loop: input is read every frame, the world
// advances in fixed 1/60 s steps (several in a slow frame, none in a fast one), and
// the renderer paints what is there. The game moves between four screens: title,
// play, paused and mission over.
//
// ?seed=N fixes the sector. ?shot=start|explore|scan|complete (with &seed=N) stages
// that scene instead of running the loop, paints it twice and sets
// window.__shotReady for a screenshot.
import { STEP, WORLD_HEIGHT, WORLD_WIDTH } from './config.js';
import { createRandom } from './random.js';
import { bodyAt, createWorld, stepWorld } from './world.js';
import { createInput } from './input.js';
import { createAudio } from './audio.js';
import { createRenderer, SCREEN_OVER, SCREEN_PAUSED, SCREEN_PLAY, SCREEN_TITLE } from './render.js';
import { stageShot } from './shots.js';

const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
const seedParam = Number.parseInt(params.get('seed') ?? '', 10);
const seed = Number.isInteger(seedParam) ? seedParam : Math.floor(Math.random() * 4294967296);

const canvas = document.getElementById('game');
const status = document.getElementById('status');
const renderer = createRenderer(canvas);
const audio = createAudio();

let best = 0;
try {
  best = Number.parseInt(window.localStorage.getItem('starlight-survey-best') ?? '0', 10) || 0;
} catch {
  best = 0;
}
function saveBest(value) {
  try {
    window.localStorage.setItem('starlight-survey-best', String(value));
  } catch {
    // Storage can be off (private windows): the best score lasts this visit only.
  }
}

function freshWorld() {
  const world = createWorld(createRandom(seed));
  world.seed = seed;
  return world;
}

let world = freshWorld();
let screen = SCREEN_TITLE;
let lastScanTick = 0;
let overPlayed = false;

// Read-only handle for play-testing: the live world, nothing else.
window.__world = world;

function setStatus(text) {
  status.textContent = text;
}

function announceScreen() {
  if (screen === SCREEN_TITLE) setStatus('Starlight Survey. Press Enter to launch the survey ship.');
  else if (screen === SCREEN_PLAY) setStatus('Flying. Scan planets, watch your fuel, mind the clock.');
  else if (screen === SCREEN_PAUSED) setStatus('Paused. Press P to resume.');
  else if (screen === SCREEN_OVER) setStatus(`Mission over. Score ${world.endScore?.total ?? 0}. Press R to fly again.`);
}

const input = createInput(canvas, {
  onMute: () => {
    const muted = audio.toggleMute();
    setStatus(muted ? 'Sound muted.' : 'Sound on.');
  },
  onPause: () => {
    if (screen === SCREEN_PLAY) {
      screen = SCREEN_PAUSED;
      audio.stopHum();
      announceScreen();
    } else if (screen === SCREEN_PAUSED) {
      screen = SCREEN_PLAY;
      announceScreen();
    }
  },
  onRestart: () => {
    if (screen === SCREEN_PLAY || screen === SCREEN_PAUSED || screen === SCREEN_OVER) {
      world = freshWorld();
      screen = SCREEN_PLAY;
      overPlayed = false;
      audio.click();
      announceScreen();
    }
  },
  onConfirm: () => {
    if (screen === SCREEN_TITLE) {
      audio.unlock();
      audio.click();
      screen = SCREEN_PLAY;
      announceScreen();
    } else if (screen === SCREEN_OVER) {
      world = freshWorld();
      screen = SCREEN_PLAY;
      overPlayed = false;
      announceScreen();
    }
  },
  onClick: (sx, sy) => {
    if (screen !== SCREEN_PLAY) return;
    audio.unlock();
    // Screen point to world point, through the same camera the renderer uses.
    const camX = Math.max(renderer.width / 2, Math.min(WORLD_WIDTH - renderer.width / 2, world.ship.x)) - renderer.width / 2;
    const camY = Math.max(renderer.height / 2, Math.min(WORLD_HEIGHT - renderer.height / 2, world.ship.y)) - renderer.height / 2;
    const hit = bodyAt(world, sx + camX, sy + camY);
    if (hit) {
      world.target = hit;
      audio.click();
    }
  },
});

function runShot(name) {
  const shotScreen = stageShot(name, world);
  screen = shotScreen;
  let painted = 0;
  function paint() {
    renderer.draw(world, screen, best, 1.234);
    painted += 1;
    if (painted < 2) requestAnimationFrame(paint);
    else window.__shotReady = true;
  }
  requestAnimationFrame(paint);
}

function runGame() {
  let accumulator = 0;
  let last = performance.now();
  let announcedSurveys = 0;
  function frame(now) {
    const elapsed = Math.min(0.25, (now - last) / 1000);
    last = now;
    const state = input.read();
    if (screen === SCREEN_PLAY) {
      accumulator += elapsed;
      while (accumulator >= STEP) {
        stepWorld(world, state, STEP);
        accumulator -= STEP;
      }
      if (world.ship.thrusting) audio.startHum();
      else audio.stopHum();
      if (world.scanTarget && now - lastScanTick > 450) {
        lastScanTick = now;
        audio.scanTick();
      }
      if (world.surveyedCount > announcedSurveys) {
        announcedSurveys = world.surveyedCount;
        audio.discovery();
        setStatus(`Surveyed ${world.surveyedCount} of 12 bodies. ${world.points} points.`);
      }
      if (world.ended && screen !== SCREEN_OVER) {
        screen = SCREEN_OVER;
        audio.stopHum();
        if (world.endReason === 'returned') audio.docked();
        else audio.discovery();
        if (world.endScore.total > best) {
          best = world.endScore.total;
          saveBest(best);
        }
        announceScreen();
      }
    }
    renderer.draw(world, screen, best, now / 1000);
    requestAnimationFrame(frame);
  }
  announceScreen();
  requestAnimationFrame(frame);
}

if (shot) runShot(shot);
else runGame();
