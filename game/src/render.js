// Starlight Survey — everything the eye sees, drawn on one canvas: the sector
// (parallax starfield, nebulae, the sun, planets with their own look), the ship
// with its thrust flame, the scan beam, and the HUD — fuel, cargo, survey points,
// the mission clock, the minimap, the discovery log and the planet panel.
// Screens: title, play, paused and mission over.
import { FUEL_MAX, MISSION_SECONDS, SHIP_RADIUS, STAR, WORLD_HEIGHT, WORLD_WIDTH } from './config.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_PAUSED = 'paused';
export const SCREEN_OVER = 'over';

const INK = '#dfe9f5';
const DIM = '#9db4cc';
const ACCENT = '#ffd76a';
const CYAN = '#7ee7ff';
const GREEN = '#9be07a';
const RED = '#ff6b5e';
const PANEL = 'rgba(6, 12, 28, 0.78)';
const PANEL_BORDER = 'rgba(126, 200, 240, 0.35)';

function hashString(s) {
  let h = 2166136261;
  for (let i = 0; i < s.length; i += 1) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

function mulberry(seed) {
  let a = seed >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function createRenderer(canvas) {
  const ctx = canvas.getContext('2d');
  let width = 0;
  let height = 0;
  let dpr = 1;

  function resize() {
    dpr = Math.min(2, window.devicePixelRatio || 1);
    width = canvas.clientWidth || window.innerWidth;
    height = canvas.clientHeight || window.innerHeight;
    canvas.width = Math.round(width * dpr);
    canvas.height = Math.round(height * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }
  resize();
  window.addEventListener('resize', resize);

  function cameraFor(world) {
    const cx = Math.max(width / 2, Math.min(WORLD_WIDTH - width / 2, world.ship.x));
    const cy = Math.max(height / 2, Math.min(WORLD_HEIGHT - height / 2, world.ship.y));
    return { x: cx - width / 2, y: cy - height / 2 };
  }

  function panel(x, y, w, h) {
    ctx.fillStyle = PANEL;
    ctx.strokeStyle = PANEL_BORDER;
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.roundRect(x, y, w, h, 8);
    ctx.fill();
    ctx.stroke();
  }

  function drawBackground(world, cam, time) {
    const bg = ctx.createLinearGradient(0, 0, 0, height);
    bg.addColorStop(0, '#04060f');
    bg.addColorStop(0.6, '#070d1f');
    bg.addColorStop(1, '#0a1226');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, width, height);
    // Nebulae drift slower than the camera: a little depth for free.
    for (const n of world.nebulae) {
      const sx = n.x - cam.x * 0.5;
      const sy = n.y - cam.y * 0.5;
      if (sx < -n.radius || sx > width + n.radius || sy < -n.radius || sy > height + n.radius) continue;
      const g = ctx.createRadialGradient(sx, sy, 0, sx, sy, n.radius);
      g.addColorStop(0, n.color + '55');
      g.addColorStop(1, n.color + '00');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(sx, sy, n.radius, 0, Math.PI * 2);
      ctx.fill();
    }
    // Starfield: three depths, each with its own parallax, twinkling gently.
    for (const s of world.stars) {
      const p = 0.15 + s.layer * 0.22;
      let sx = (s.x - cam.x * p) % WORLD_WIDTH;
      let sy = (s.y - cam.y * p) % WORLD_HEIGHT;
      if (sx < 0) sx += WORLD_WIDTH;
      if (sy < 0) sy += WORLD_HEIGHT;
      if (sx > width || sy > height) continue;
      const tw = 0.55 + 0.45 * Math.sin(time * 1.4 + s.twinkle);
      ctx.globalAlpha = tw * (0.5 + s.layer * 0.25);
      ctx.fillStyle = s.layer === 2 ? '#cfe4ff' : '#8fa8c8';
      ctx.fillRect(sx, sy, s.size, s.size);
    }
    ctx.globalAlpha = 1;
  }

  function drawStar(cam) {
    const sx = STAR.x - cam.x;
    const sy = STAR.y - cam.y;
    if (sx < -400 || sx > width + 400 || sy < -400 || sy > height + 400) return;
    const glow = ctx.createRadialGradient(sx, sy, STAR.radius * 0.4, sx, sy, STAR.radius * 2.6);
    glow.addColorStop(0, 'rgba(255, 190, 90, 0.5)');
    glow.addColorStop(0.4, 'rgba(255, 140, 60, 0.16)');
    glow.addColorStop(1, 'rgba(255, 140, 60, 0)');
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(sx, sy, STAR.radius * 2.6, 0, Math.PI * 2);
    ctx.fill();
    const body = ctx.createRadialGradient(sx - 40, sy - 40, 10, sx, sy, STAR.radius);
    body.addColorStop(0, '#fff3c4');
    body.addColorStop(0.55, '#ffb347');
    body.addColorStop(1, '#e86a1e');
    ctx.fillStyle = body;
    ctx.beginPath();
    ctx.arc(sx, sy, STAR.radius, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#fff8e0';
    ctx.font = '600 13px ui-monospace, Menlo, Consolas, monospace';
    ctx.textAlign = 'center';
    ctx.fillText('SOLARA', sx, sy + STAR.radius + 22);
  }

  function drawPlanet(p, cam, time) {
    const sx = p.x - cam.x;
    const sy = p.y - cam.y;
    if (sx < -p.radius - 60 || sx > width + p.radius + 60 || sy < -p.radius - 60 || sy > height + p.radius + 60) return;
    // Atmosphere glow.
    const glow = ctx.createRadialGradient(sx, sy, p.radius * 0.8, sx, sy, p.radius * 1.7);
    glow.addColorStop(0, p.glow + '44');
    glow.addColorStop(1, p.glow + '00');
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(sx, sy, p.radius * 1.7, 0, Math.PI * 2);
    ctx.fill();
    // Body: light falls from the sun's side.
    const lx = sx + Math.cos(Math.atan2(STAR.y - p.y, STAR.x - p.x)) * p.radius * 0.4;
    const ly = sy + Math.sin(Math.atan2(STAR.y - p.y, STAR.x - p.x)) * p.radius * 0.4;
    const body = ctx.createRadialGradient(lx, ly, p.radius * 0.1, sx, sy, p.radius);
    body.addColorStop(0, p.color);
    body.addColorStop(1, '#0a0f1e');
    ctx.fillStyle = body;
    ctx.beginPath();
    ctx.arc(sx, sy, p.radius, 0, Math.PI * 2);
    ctx.fill();
    // Surface detail, fixed per planet: craters for rock, bands for gas.
    ctx.save();
    ctx.beginPath();
    ctx.arc(sx, sy, p.radius, 0, Math.PI * 2);
    ctx.clip();
    const rnd = mulberry(hashString(p.name));
    if (p.type === 'gas') {
      for (let i = 0; i < 7; i += 1) {
        ctx.fillStyle = i % 2 === 0 ? 'rgba(255,255,255,0.10)' : 'rgba(0,0,0,0.14)';
        const by = sy - p.radius + ((i + 0.5) / 7) * p.radius * 2;
        ctx.fillRect(sx - p.radius, by - 3, p.radius * 2, 6 + rnd() * 5);
      }
      // The ring of the banded giant.
      ctx.strokeStyle = 'rgba(242, 212, 146, 0.55)';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.ellipse(sx, sy, p.radius * 1.55, p.radius * 0.34, -0.28, 0, Math.PI * 2);
      ctx.stroke();
    } else {
      for (let i = 0; i < 9; i += 1) {
        const cx = sx + (rnd() - 0.5) * p.radius * 1.5;
        const cy = sy + (rnd() - 0.5) * p.radius * 1.5;
        ctx.fillStyle = 'rgba(0,0,0,0.16)';
        ctx.beginPath();
        ctx.arc(cx, cy, 2 + rnd() * p.radius * 0.12, 0, Math.PI * 2);
        ctx.fill();
      }
      if (p.type === 'ocean') {
        ctx.fillStyle = 'rgba(126, 200, 240, 0.25)';
        ctx.beginPath();
        ctx.ellipse(sx - p.radius * 0.25, sy - p.radius * 0.2, p.radius * 0.5, p.radius * 0.28, 0.5, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    ctx.restore();
    // Surveyed planets wear a green ring; unsurveyed ones wait, amber.
    ctx.strokeStyle = p.surveyed ? GREEN : 'rgba(255, 215, 106, 0.85)';
    ctx.lineWidth = p.surveyed ? 2.5 : 1.5;
    ctx.setLineDash(p.surveyed ? [] : [6, 5]);
    ctx.beginPath();
    ctx.arc(sx, sy, p.radius + 7, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.fillStyle = INK;
    ctx.font = '600 12px ui-monospace, Menlo, Consolas, monospace';
    ctx.textAlign = 'center';
    ctx.fillText(p.surveyed ? `✓ ${p.name}` : p.name, sx, sy + p.radius + 20);
  }

  function drawStation(x, y, r, label, color, cam) {
    const sx = x - cam.x;
    const sy = y - cam.y;
    if (sx < -80 || sx > width + 80 || sy < -80 || sy > height + 80) return;
    ctx.strokeStyle = color;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(sx, sy, r, 0, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(sx - r - 12, sy);
    ctx.lineTo(sx + r + 12, sy);
    ctx.moveTo(sx, sy - r - 12);
    ctx.lineTo(sx, sy + r + 12);
    ctx.stroke();
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.arc(sx, sy, 4, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = INK;
    ctx.font = '600 12px ui-monospace, Menlo, Consolas, monospace';
    ctx.textAlign = 'center';
    ctx.fillText(label, sx, sy + r + 20);
  }

  function drawShip(world, cam, time) {
    const ship = world.ship;
    const sx = ship.x - cam.x;
    const sy = ship.y - cam.y;
    // Exhaust particles.
    for (const p of world.particles) {
      ctx.globalAlpha = Math.max(0, p.life / p.max);
      ctx.fillStyle = p.color;
      ctx.beginPath();
      ctx.arc(p.x - cam.x, p.y - cam.y, p.size, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
    ctx.save();
    ctx.translate(sx, sy);
    ctx.rotate(ship.angle);
    if (ship.thrusting) {
      const flick = 14 + Math.sin(time * 42) * 5 + Math.random() * 4;
      const flame = ctx.createLinearGradient(-SHIP_RADIUS, 0, -SHIP_RADIUS - flick, 0);
      flame.addColorStop(0, '#fff3c4');
      flame.addColorStop(0.5, '#ffb347');
      flame.addColorStop(1, 'rgba(255, 90, 40, 0)');
      ctx.fillStyle = flame;
      ctx.beginPath();
      ctx.moveTo(-SHIP_RADIUS + 2, -5);
      ctx.lineTo(-SHIP_RADIUS - flick, 0);
      ctx.lineTo(-SHIP_RADIUS + 2, 5);
      ctx.closePath();
      ctx.fill();
    }
    ctx.fillStyle = '#e8f0fa';
    ctx.strokeStyle = '#ffd76a';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(SHIP_RADIUS + 4, 0);
    ctx.lineTo(-SHIP_RADIUS, -8);
    ctx.lineTo(-SHIP_RADIUS + 4, 0);
    ctx.lineTo(-SHIP_RADIUS, 8);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#7ee7ff';
    ctx.beginPath();
    ctx.arc(2, 0, 3, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  function drawScanBeam(world, cam, time) {
    const target = world.scanTarget;
    if (!target) return;
    const ship = world.ship;
    const tx = target.ref.x - cam.x;
    const ty = target.ref.y - cam.y;
    const sx = ship.x - cam.x;
    const sy = ship.y - cam.y;
    const pulse = 0.55 + 0.35 * Math.sin(time * 6);
    ctx.strokeStyle = `rgba(126, 231, 255, ${pulse})`;
    ctx.lineWidth = 2;
    ctx.setLineDash([8, 6]);
    ctx.beginPath();
    ctx.moveTo(sx, sy);
    ctx.lineTo(tx, ty);
    ctx.stroke();
    ctx.setLineDash([]);
    const ring = target.ref.radius + 12 + Math.sin(time * 4) * 3;
    ctx.strokeStyle = CYAN;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(tx, ty, ring, 0, Math.PI * 2 * Math.min(1, world.scanProgress));
    ctx.stroke();
    ctx.fillStyle = CYAN;
    ctx.font = '600 13px ui-monospace, Menlo, Consolas, monospace';
    ctx.textAlign = 'center';
    ctx.fillText(`SCANNING ${Math.floor(world.scanProgress * 100)}%`, tx, ty - target.ref.radius - 16);
  }

  function drawHud(world, screen, best) {
    // Top bar: fuel, cargo, survey points, mission clock.
    panel(10, 10, width - 20, 46);
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = INK;
    ctx.font = '700 14px ui-monospace, Menlo, Consolas, monospace';
    ctx.fillText('STARLIGHT SURVEY', 22, 33);
    const fuelW = 170;
    const fuelX = 210;
    ctx.fillStyle = '#1a2438';
    ctx.fillRect(fuelX, 23, fuelW, 14);
    const fuelFrac = Math.max(0, world.fuel / FUEL_MAX);
    ctx.fillStyle = fuelFrac > 0.3 ? '#ffb347' : RED;
    ctx.fillRect(fuelX, 23, fuelW * fuelFrac, 14);
    ctx.strokeStyle = PANEL_BORDER;
    ctx.strokeRect(fuelX, 23, fuelW, 14);
    ctx.fillStyle = INK;
    ctx.font = '600 12px ui-monospace, Menlo, Consolas, monospace';
    ctx.fillText(`FUEL ${Math.round(world.fuel)}`, fuelX + fuelW + 10, 33);
    const cargoText = `CARGO ${Object.values(world.cargo).reduce((a, b) => a + b, 0)}u · ${world.cargoValue}cr`;
    ctx.fillText(cargoText, 500, 33);
    ctx.fillText(`SURVEY ${world.points} pts · ${world.surveyedCount}/12`, 690, 33);
    const mm = String(Math.floor(world.timeLeft / 60)).padStart(2, '0');
    const ss = String(Math.floor(world.timeLeft % 60)).padStart(2, '0');
    ctx.fillStyle = world.timeLeft < 60 ? RED : INK;
    ctx.font = '700 15px ui-monospace, Menlo, Consolas, monospace';
    ctx.textAlign = 'right';
    ctx.fillText(`T-${mm}:${ss}`, width - 24, 33);
    ctx.textAlign = 'left';

    drawMinimap(world);
    drawLog(world);
    drawTargetPanel(world);
    // Controls hint, bottom right.
    ctx.fillStyle = DIM;
    ctx.font = '11px ui-monospace, Menlo, Consolas, monospace';
    ctx.textAlign = 'right';
    ctx.fillText('WASD / arrows fly · SPACE scan · E dock / harvest · P pause · R restart · M mute', width - 14, height - 12);
    ctx.textAlign = 'left';
    if (screen === SCREEN_PAUSED) {
      ctx.fillStyle = 'rgba(4, 6, 15, 0.6)';
      ctx.fillRect(0, 0, width, height);
      ctx.fillStyle = INK;
      ctx.font = '700 34px ui-monospace, Menlo, Consolas, monospace';
      ctx.textAlign = 'center';
      ctx.fillText('PAUSED', width / 2, height / 2 - 8);
      ctx.fillStyle = DIM;
      ctx.font = '14px ui-monospace, Menlo, Consolas, monospace';
      ctx.fillText('Press P to resume · R to restart', width / 2, height / 2 + 26);
      ctx.textAlign = 'left';
    }
  }

  function drawMinimap(world) {
    const mw = 172;
    const mh = 128;
    const mx = width - mw - 12;
    const my = 64;
    panel(mx, my, mw, mh);
    const sx = mw / WORLD_WIDTH;
    const sy = mh / WORLD_HEIGHT;
    const dot = (x, y, color, r = 2.5) => {
      ctx.fillStyle = color;
      ctx.beginPath();
      ctx.arc(mx + x * sx, my + y * sy, r, 0, Math.PI * 2);
      ctx.fill();
    };
    dot(STAR.x, STAR.y, '#ffb347', 4);
    for (const p of world.planets) dot(p.x, p.y, p.surveyed ? GREEN : ACCENT, 2.5);
    for (const d of world.depots) dot(d.x, d.y, CYAN, 2);
    for (const a of world.anomalies) dot(a.x, a.y, '#c9b8f5', 2);
    dot(world.home.x, world.home.y, '#ffffff', 3);
    dot(world.ship.x, world.ship.y, '#ffffff', 3);
    ctx.strokeStyle = 'rgba(255,255,255,0.5)';
    ctx.lineWidth = 1;
    ctx.strokeRect(mx + (world.ship.x - width / 2) * sx, my + (world.ship.y - height / 2) * sy, width * sx, height * sy);
    ctx.fillStyle = DIM;
    ctx.font = '10px ui-monospace, Menlo, Consolas, monospace';
    ctx.fillText('SECTOR MAP', mx + 6, my + 12);
  }

  function drawLog(world) {
    const w = Math.min(440, width * 0.36);
    const h = 24 + world.log.length * 17;
    const y = height - h - 26;
    panel(10, y, w, h);
    ctx.save();
    ctx.beginPath();
    ctx.rect(10, y, w, h);
    ctx.clip();
    ctx.fillStyle = ACCENT;
    ctx.font = '700 11px ui-monospace, Menlo, Consolas, monospace';
    ctx.fillText('DISCOVERY LOG', 22, y + 15);
    ctx.font = '11px ui-monospace, Menlo, Consolas, monospace';
    const maxLogW = w - 34;
    world.log.forEach((entry, i) => {
      ctx.fillStyle = i === world.log.length - 1 ? INK : DIM;
      let line = `${entry.time}  ${entry.text}`;
      while (line.length > 4 && ctx.measureText(line).width > maxLogW) line = line.slice(0, -4) + '…';
      ctx.fillText(line, 22, y + 15 + (i + 1) * 17);
    });
    if (world.log.length === 0) {
      ctx.fillStyle = DIM;
      ctx.fillText('No discoveries yet — fly to a planet and scan it.', 22, y + 32);
    }
    ctx.restore();
  }

  function drawTargetPanel(world) {
    const near = world.scanTarget?.ref ?? world.target?.ref ?? null;
    if (!near) return;
    const w = 340;
    const h = near.surveyed === undefined ? 96 : 118;
    const x = width / 2 - w / 2;
    const y = height - h - 26;
    panel(x, y, w, h);
    ctx.save();
    ctx.beginPath();
    ctx.rect(x, y, w, h);
    ctx.clip();
    // Shorten a line with an ellipsis when the fallback monospace runs wider
    // than the panel: the text must read whole, never cut mid-word at the edge.
    const fitText = (text, maxW) => {
      let line = text;
      while (line.length > 4 && ctx.measureText(line).width > maxW) line = line.slice(0, -4) + '…';
      return line;
    };
    ctx.fillStyle = INK;
    ctx.font = '700 13px ui-monospace, Menlo, Consolas, monospace';
    ctx.fillText(near.name, x + 14, y + 20);
    ctx.fillStyle = DIM;
    ctx.font = '11px ui-monospace, Menlo, Consolas, monospace';
    if (near.type) {
      ctx.fillText(fitText(`${near.type} world · ${near.blurb}`, w - 28), x + 14, y + 38);
      const dist = Math.round(Math.hypot(world.ship.x - near.x, world.ship.y - near.y));
      if (near.surveyed) {
        ctx.fillStyle = GREEN;
        ctx.fillText(`✓ Surveyed · +${near.value} pts · ${near.cargoUnits} ${near.cargo}`, x + 14, y + 56);
      } else {
        ctx.fillText(fitText(`Distance ${dist} · survey value ${near.value} pts`, w - 28), x + 14, y + 56);
        if (world.scanTarget?.ref === near) {
          ctx.fillStyle = CYAN;
          ctx.fillText(`SCANNING… ${Math.floor(world.scanProgress * 100)}% — keep holding SPACE`, x + 14, y + 74);
          ctx.fillStyle = '#1a2438';
          ctx.fillRect(x + 14, y + 84, w - 28, 8);
          ctx.fillStyle = CYAN;
          ctx.fillRect(x + 14, y + 84, (w - 28) * world.scanProgress, 8);
        } else if (dist < 320) {
          ctx.fillStyle = ACCENT;
          ctx.fillText('Hold SPACE (or mouse) to scan', x + 14, y + 74);
        } else {
          ctx.fillText('Fly closer to scan', x + 14, y + 74);
        }
      }
    } else if (near.cargo) {
      ctx.fillText(`${near.blurb} · ${near.cargoUnits} ${near.cargo}`, x + 14, y + 38);
      ctx.fillText(near.surveyed ? '✓ Surveyed' : 'Hold SPACE to scan', x + 14, y + 56);
    } else {
      ctx.fillText(near.name === 'Wayfarer Station' ? 'Home base — press E here to dock and end the mission' : 'Fuel depot — fly inside the ring to refuel', x + 14, y + 38);
    }
    ctx.restore();
  }

  function drawTitle(world, best) {
    ctx.fillStyle = 'rgba(4, 6, 15, 0.55)';
    ctx.fillRect(0, 0, width, height);
    ctx.textAlign = 'center';
    ctx.fillStyle = ACCENT;
    ctx.font = '700 52px ui-monospace, Menlo, Consolas, monospace';
    ctx.fillText('STARLIGHT SURVEY', width / 2, height * 0.3);
    ctx.fillStyle = INK;
    ctx.font = '16px ui-monospace, Menlo, Consolas, monospace';
    ctx.fillText('Pilot the survey ship Kestrel across the Solara sector.', width / 2, height * 0.3 + 36);
    ctx.fillText('Scan 9 planets and 3 anomalies before the five-minute window closes.', width / 2, height * 0.3 + 60);
    ctx.fillStyle = DIM;
    ctx.font = '13px ui-monospace, Menlo, Consolas, monospace';
    ctx.fillText('WASD / arrows — fly      SPACE — scan a planet in range      E — dock at home', width / 2, height * 0.3 + 104);
    ctx.fillText('Fuel is real: depots refuel you, ice asteroids can be mined, and an empty tank adrift ends the mission.', width / 2, height * 0.3 + 126);
    ctx.fillText('Dock at Wayfarer Station any time after your first survey for a safe-return bonus.', width / 2, height * 0.3 + 148);
    ctx.fillStyle = INK;
    ctx.font = '700 20px ui-monospace, Menlo, Consolas, monospace';
    ctx.fillText('Press ENTER to launch', width / 2, height * 0.3 + 196);
    if (best > 0) {
      ctx.fillStyle = ACCENT;
      ctx.font = '14px ui-monospace, Menlo, Consolas, monospace';
      ctx.fillText(`Best survey so far: ${best} pts`, width / 2, height * 0.3 + 226);
    }
    ctx.textAlign = 'left';
  }

  function drawOver(world) {
    ctx.fillStyle = 'rgba(4, 6, 15, 0.72)';
    ctx.fillRect(0, 0, width, height);
    const w = 560;
    const h = 400;
    const x = width / 2 - w / 2;
    const y = height / 2 - h / 2;
    panel(x, y, w, h);
    const s = world.endScore;
    const title = world.endReason === 'stranded' ? 'STRANDED' : world.endReason === 'returned' ? 'SAFE RETURN' : 'MISSION COMPLETE';
    ctx.textAlign = 'center';
    ctx.fillStyle = world.endReason === 'stranded' ? RED : ACCENT;
    ctx.font = '700 30px ui-monospace, Menlo, Consolas, monospace';
    ctx.fillText(title, width / 2, y + 48);
    ctx.fillStyle = INK;
    ctx.font = '15px ui-monospace, Menlo, Consolas, monospace';
    ctx.fillText(`Surveyed ${world.surveyedCount} of 12 bodies · ${Object.values(world.cargo).reduce((a, b) => a + b, 0)} cargo units hauled`, width / 2, y + 80);
    ctx.textAlign = 'left';
    ctx.font = '14px ui-monospace, Menlo, Consolas, monospace';
    const rows = [
      ['Survey points', s.survey],
      ['Cargo value', s.cargo],
      ['Leftover fuel bonus', s.fuel],
      ['Safe-return bonus', s.returned],
    ];
    rows.forEach(([label, value], i) => {
      ctx.fillStyle = DIM;
      ctx.fillText(label, x + 40, y + 120 + i * 26);
      ctx.fillStyle = INK;
      ctx.textAlign = 'right';
      ctx.fillText(String(value), x + w - 40, y + 120 + i * 26);
      ctx.textAlign = 'left';
    });
    ctx.strokeStyle = PANEL_BORDER;
    ctx.beginPath();
    ctx.moveTo(x + 40, y + 232);
    ctx.lineTo(x + w - 40, y + 232);
    ctx.stroke();
    ctx.fillStyle = ACCENT;
    ctx.font = '700 22px ui-monospace, Menlo, Consolas, monospace';
    ctx.fillText('TOTAL SCORE', x + 40, y + 264);
    ctx.textAlign = 'right';
    ctx.fillText(String(s.total), x + w - 40, y + 264);
    ctx.textAlign = 'center';
    ctx.fillStyle = INK;
    ctx.font = '15px ui-monospace, Menlo, Consolas, monospace';
    ctx.fillText('Press R to fly again', width / 2, y + 300);
    ctx.fillStyle = DIM;
    ctx.font = '12px ui-monospace, Menlo, Consolas, monospace';
    const last = world.log.slice(-3);
    last.forEach((entry, i) => {
      const line = `${entry.time}  ${entry.text}`;
      ctx.fillText(line.length > 64 ? line.slice(0, 63) + '…' : line, width / 2, y + 332 + i * 16);
    });
    ctx.textAlign = 'left';
  }

  function draw(world, screen, best, time) {
    const cam = cameraFor(world);
    drawBackground(world, cam, time);
    drawStar(cam);
    for (const p of world.planets) drawPlanet(p, cam, time);
    for (const d of world.depots) drawStation(d.x, d.y, d.radius, d.name, CYAN, cam);
    drawStation(world.home.x, world.home.y, world.home.radius, world.home.name, '#ffffff', cam);
    for (const a of world.asteroids) {
      const sx = a.x - cam.x;
      const sy = a.y - cam.y;
      if (sx < -40 || sx > width + 40 || sy < -40 || sy > height + 40) continue;
      ctx.save();
      ctx.translate(sx, sy);
      ctx.rotate(a.angle);
      ctx.fillStyle = '#b8c8dc';
      ctx.beginPath();
      ctx.moveTo(-a.radius, -a.radius * 0.5);
      ctx.lineTo(-a.radius * 0.4, -a.radius);
      ctx.lineTo(a.radius, -a.radius * 0.4);
      ctx.lineTo(a.radius * 0.7, a.radius * 0.7);
      ctx.lineTo(-a.radius * 0.6, a.radius * 0.8);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
      if (a.fuel > 0) {
        ctx.fillStyle = CYAN;
        ctx.font = '10px ui-monospace, Menlo, Consolas, monospace';
        ctx.textAlign = 'center';
        ctx.fillText('ICE', sx, sy + a.radius + 14);
      }
    }
    for (const a of world.anomalies) {
      const sx = a.x - cam.x;
      const sy = a.y - cam.y;
      if (sx < -40 || sx > width + 40 || sy < -40 || sy > height + 40) continue;
      const pulse = 0.5 + 0.5 * Math.sin(a.pulse);
      ctx.strokeStyle = `rgba(201, 184, 245, ${0.4 + pulse * 0.5})`;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(sx, sy, a.radius + pulse * 6, 0, Math.PI * 2);
      ctx.stroke();
      ctx.fillStyle = '#c9b8f5';
      ctx.beginPath();
      ctx.arc(sx, sy, 5, 0, Math.PI * 2);
      ctx.fill();
      ctx.font = '600 11px ui-monospace, Menlo, Consolas, monospace';
      ctx.textAlign = 'center';
      ctx.fillText(a.surveyed ? `✓ ${a.name}` : '?', sx, sy + a.radius + 16);
    }
    drawScanBeam(world, cam, time);
    drawShip(world, cam, time);
    if (screen === SCREEN_TITLE) {
      drawTitle(world, best);
      return;
    }
    drawHud(world, screen, best);
    if (screen === SCREEN_OVER) drawOver(world);
  }

  return { draw, resize, get width() { return width; }, get height() { return height; } };
}
