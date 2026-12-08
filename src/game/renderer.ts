import { BUILDING_BLUEPRINTS } from './characterRegistry';
import {
  ARK_X,
  ARK_Y,
  GATE_X,
  GATE_Y,
  GOLD_NODE,
  WALL_Y,
  WOOD_NODE,
  WORLD_H,
  WORLD_W,
  type WorldState,
} from './simulation';
import type { BuildingInstance, CharacterDefinition, CombatActor } from './types';

const spriteCache = new Map<string, HTMLImageElement>();

function getSpriteImage(url: string): HTMLImageElement | null {
  if (typeof Image === 'undefined') return null;
  let img = spriteCache.get(url);
  if (!img) {
    img = new Image();
    img.src = url;
    spriteCache.set(url, img);
  }
  return img.complete && img.naturalWidth > 0 ? img : null;
}

let cachedStaticBg: HTMLCanvasElement | null = null;

function getStaticBgCanvas(): HTMLCanvasElement | null {
  if (typeof document === 'undefined') return null;
  if (cachedStaticBg) return cachedStaticBg;

  const scale = 2;
  const off = document.createElement('canvas');
  off.width = WORLD_W * scale;
  off.height = WORLD_H * scale;
  const octx = off.getContext('2d');
  if (!octx) return null;

  octx.save();
  octx.scale(scale, scale);
  drawStaticSkyAndDunes(octx);
  drawStaticTerrainAndOasis(octx);
  drawStaticResourceNodes(octx);
  drawStaticFortressBase(octx);
  octx.restore();

  cachedStaticBg = off;
  return cachedStaticBg;
}

export function drawWorld(
  ctx: CanvasRenderingContext2D,
  world: WorldState,
  canvasWidth: number,
  canvasHeight: number
): void {
  const scaleX = canvasWidth / WORLD_W;
  const scaleY = canvasHeight / WORLD_H;

  ctx.save();
  ctx.scale(scaleX, scaleY);

  // Camera shake from trauma^2
  if (world.trauma > 0.005) {
    const shake = world.trauma * world.trauma * 7.5;
    const ox = (Math.random() - 0.5) * 2 * shake;
    const oy = (Math.random() - 0.5) * 2 * shake;
    ctx.translate(ox, oy);
  }

  const bg = getStaticBgCanvas();
  if (bg) {
    ctx.drawImage(bg, 0, 0, WORLD_W, WORLD_H);
  } else {
    drawStaticSkyAndDunes(ctx);
    drawStaticTerrainAndOasis(ctx);
    drawStaticResourceNodes(ctx);
    drawStaticFortressBase(ctx);
  }

  drawAnimatedEnvironment(ctx, world);
  drawBuildPlots(ctx, world);

  // Rally marker
  if (world.rallyMarker) {
    const { x, y, timer } = world.rallyMarker;
    const alpha = Math.min(1, timer);
    const radius = 14 + (1.1 - timer) * 26;
    ctx.save();
    ctx.strokeStyle = `rgba(45, 212, 191, ${alpha * 0.85})`;
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.ellipse(x, y, radius, radius * 0.52, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.fillStyle = `rgba(20, 184, 166, ${alpha * 0.25})`;
    ctx.fill();
    ctx.restore();
  }

  // Y-sorted actors for true 2D depth
  const sortedActors = [...world.actors].sort((a, b) => a.y - b.y);
  for (const actor of sortedActors) {
    const def = world.registry.get(actor.defId);
    if (def) {
      drawActor(ctx, actor, def, world.time);
    }
  }

  // Projectiles
  for (const proj of world.projectiles) {
    const angle = Math.atan2(proj.vy, proj.vx);
    ctx.save();
    ctx.translate(proj.x, proj.y);
    ctx.rotate(angle);
    ctx.strokeStyle = '#1e293b';
    ctx.lineWidth = proj.isHeavy ? 4.5 : 3;
    ctx.beginPath();
    ctx.moveTo(-9, 0);
    ctx.lineTo(7, 0);
    ctx.stroke();

    ctx.strokeStyle = proj.color;
    ctx.lineWidth = proj.isHeavy ? 2.5 : 1.8;
    ctx.beginPath();
    ctx.moveTo(-9, 0);
    ctx.lineTo(7, 0);
    ctx.stroke();

    ctx.fillStyle = '#f8fafc';
    ctx.beginPath();
    ctx.moveTo(9, 0);
    ctx.lineTo(4, -2.5);
    ctx.lineTo(4, 2.5);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }

  // Pooled particles
  for (const p of world.particles) {
    if (!p.active) continue;
    const alpha = Math.max(0, p.life / p.maxLife);
    ctx.save();
    ctx.globalAlpha = alpha;
    if (p.kind === 'ring') {
      ctx.strokeStyle = p.color;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.ellipse(p.x, p.y, p.size, p.size * 0.56, 0, 0, Math.PI * 2);
      ctx.stroke();
    } else {
      ctx.fillStyle = p.color;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  // Floating combat/resource texts
  ctx.save();
  ctx.textAlign = 'center';
  ctx.font = '700 12px "Plus Jakarta Sans", sans-serif';
  for (const ft of world.floatingTexts) {
    const alpha = Math.max(0, Math.min(1, ft.life / (ft.maxLife * 0.5)));
    ctx.globalAlpha = alpha;
    ctx.lineWidth = 3;
    ctx.strokeStyle = 'rgba(14, 17, 22, 0.88)';
    ctx.strokeText(ft.text, ft.x, ft.y);
    ctx.fillStyle = ft.color;
    ctx.fillText(ft.text, ft.x, ft.y);
  }
  ctx.restore();

  ctx.restore();
}

function drawStaticSkyAndDunes(ctx: CanvasRenderingContext2D): void {
  const skyGrad = ctx.createLinearGradient(0, 0, 0, 175);
  skyGrad.addColorStop(0, '#182238');
  skyGrad.addColorStop(0.55, '#463856');
  skyGrad.addColorStop(1, '#d98c4a');
  ctx.fillStyle = skyGrad;
  ctx.fillRect(0, 0, WORLD_W, 175);

  // Subtle warm setting sun halo behind northern dunes
  const sunGrad = ctx.createRadialGradient(225, 130, 8, 225, 130, 135);
  sunGrad.addColorStop(0, 'rgba(253, 224, 71, 0.48)');
  sunGrad.addColorStop(0.5, 'rgba(245, 158, 11, 0.18)');
  sunGrad.addColorStop(1, 'rgba(245, 158, 11, 0)');
  ctx.fillStyle = sunGrad;
  ctx.fillRect(0, 20, WORLD_W, 160);

  // Distant silhouettes of desert watchposts & dunes
  ctx.fillStyle = '#92522d';
  ctx.beginPath();
  ctx.moveTo(0, 145);
  ctx.quadraticCurveTo(95, 102, 195, 135);
  ctx.quadraticCurveTo(310, 98, 450, 138);
  ctx.lineTo(450, 180);
  ctx.lineTo(0, 180);
  ctx.closePath();
  ctx.fill();

  // Distant caravan watchtower silhouettes on dune ridge
  ctx.fillStyle = '#7c4322';
  ctx.fillRect(72, 104, 14, 24);
  ctx.beginPath();
  ctx.arc(79, 104, 7, Math.PI, 0);
  ctx.fill();
  ctx.fillRect(356, 106, 16, 22);
  ctx.fillRect(361, 95, 6, 13);

  ctx.fillStyle = '#b76c3a';
  ctx.beginPath();
  ctx.moveTo(0, 162);
  ctx.quadraticCurveTo(130, 128, 255, 155);
  ctx.quadraticCurveTo(360, 132, 450, 156);
  ctx.lineTo(450, 185);
  ctx.lineTo(0, 185);
  ctx.closePath();
  ctx.fill();
}

function drawStaticTerrainAndOasis(ctx: CanvasRenderingContext2D): void {
  // Base warm Kyzylkum sand field
  const sandGrad = ctx.createLinearGradient(0, 155, 0, WORLD_H);
  sandGrad.addColorStop(0, '#c7854b');
  sandGrad.addColorStop(0.28, '#d49a5f');
  sandGrad.addColorStop(0.65, '#c2844c');
  sandGrad.addColorStop(1, '#8d5b34');
  ctx.fillStyle = sandGrad;
  ctx.fillRect(0, 155, WORLD_W, WORLD_H - 155);

  // Textured desert dune ridges & sandstone outcrops
  ctx.strokeStyle = 'rgba(138, 82, 40, 0.24)';
  ctx.lineWidth = 1.5;
  for (let y = 195; y < 650; y += 42) {
    ctx.beginPath();
    ctx.moveTo(15, y);
    ctx.quadraticCurveTo(140, y - 11, 260, y + 4);
    ctx.quadraticCurveTo(360, y + 12, 435, y - 5);
    ctx.stroke();
  }

  // Scattered sandstone rocks along upper desert flank
  const rocks = [
    [52, 235, 10],
    [392, 260, 12],
    [76, 330, 8],
    [374, 345, 9],
  ];
  for (const [rx, ry, rr] of rocks) {
    ctx.fillStyle = '#8b5732';
    ctx.beginPath();
    ctx.ellipse(rx, ry, rr, rr * 0.62, 0.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#a66d43';
    ctx.beginPath();
    ctx.ellipse(rx - 2, ry - 2, rr * 0.65, rr * 0.4, 0.2, 0, Math.PI * 2);
    ctx.fill();
  }

  // Caravan sandy road leading from northern horizon to Khiva Gate
  ctx.fillStyle = 'rgba(232, 190, 132, 0.42)';
  ctx.beginPath();
  ctx.moveTo(195, 145);
  ctx.lineTo(255, 145);
  ctx.quadraticCurveTo(270, 380, 265, 675);
  ctx.lineTo(185, 675);
  ctx.quadraticCurveTo(180, 380, 195, 145);
  ctx.closePath();
  ctx.fill();

  // Organic multi-lobed oasis grass meadows flanking the Ariq canal
  const drawOasisMeadow = (cx: number, cy: number, scale: number) => {
    ctx.save();
    ctx.translate(cx, cy);
    ctx.scale(scale, scale);
    ctx.fillStyle = 'rgba(67, 124, 65, 0.72)';
    ctx.beginPath();
    ctx.ellipse(0, 0, 74, 42, -0.1, 0, Math.PI * 2);
    ctx.ellipse(-34, 14, 44, 28, 0.2, 0, Math.PI * 2);
    ctx.ellipse(38, -8, 48, 30, -0.25, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = 'rgba(92, 152, 76, 0.52)';
    ctx.beginPath();
    ctx.ellipse(-6, -4, 46, 24, 0, 0, Math.PI * 2);
    ctx.fill();

    // Grass tufts
    ctx.strokeStyle = '#3f6212';
    ctx.lineWidth = 1.4;
    for (let i = -2; i <= 2; i++) {
      const gx = i * 22;
      const gy = (i % 2) * 10;
      ctx.beginPath();
      ctx.moveTo(gx, gy);
      ctx.lineTo(gx - 3, gy - 6);
      ctx.moveTo(gx, gy);
      ctx.lineTo(gx + 3, gy - 5);
      ctx.stroke();
    }
    ctx.restore();
  };
  drawOasisMeadow(92, 446, 1.15);
  drawOasisMeadow(358, 444, 1.15);
  drawOasisMeadow(378, 590, 0.92);

  // Flowing Ariq irrigation canal bed across y ~ 438
  ctx.fillStyle = '#5c4028';
  ctx.beginPath();
  ctx.moveTo(0, 422);
  ctx.quadraticCurveTo(115, 434, 225, 424);
  ctx.quadraticCurveTo(335, 414, WORLD_W, 428);
  ctx.lineTo(WORLD_W, 462);
  ctx.quadraticCurveTo(335, 448, 225, 458);
  ctx.quadraticCurveTo(115, 468, 0, 456);
  ctx.closePath();
  ctx.fill();

  const waterGrad = ctx.createLinearGradient(0, 424, 0, 460);
  waterGrad.addColorStop(0, '#0f766e');
  waterGrad.addColorStop(0.5, '#14b8a6');
  waterGrad.addColorStop(1, '#0d9488');
  ctx.fillStyle = waterGrad;
  ctx.beginPath();
  ctx.moveTo(0, 427);
  ctx.quadraticCurveTo(115, 439, 225, 429);
  ctx.quadraticCurveTo(335, 419, WORLD_W, 433);
  ctx.lineTo(WORLD_W, 456);
  ctx.quadraticCurveTo(335, 442, 225, 452);
  ctx.quadraticCurveTo(115, 462, 0, 450);
  ctx.closePath();
  ctx.fill();

  // Twin arched timber & mudbrick bridges over the Ariq
  drawBridge(ctx, 128, 442);
  drawBridge(ctx, 322, 442);
}

function drawBridge(ctx: CanvasRenderingContext2D, cx: number, cy: number): void {
  ctx.save();
  ctx.fillStyle = '#5c3a21';
  ctx.fillRect(cx - 28, cy - 22, 56, 44);
  ctx.fillStyle = '#8b5a2b';
  for (let py = cy - 18; py <= cy + 16; py += 6) {
    ctx.fillRect(cx - 25, py, 50, 4);
  }
  ctx.fillStyle = '#d6a46c';
  ctx.fillRect(cx - 29, cy - 23, 6, 46);
  ctx.fillRect(cx + 23, cy - 23, 6, 46);
  ctx.fillStyle = '#14b8a6';
  ctx.fillRect(cx - 29, cy - 4, 6, 8);
  ctx.fillRect(cx + 23, cy - 4, 6, 8);
  ctx.restore();
}

function drawStaticResourceNodes(ctx: CanvasRenderingContext2D): void {
  // Left: Gold Quarry Vein
  ctx.save();
  ctx.translate(GOLD_NODE.x, GOLD_NODE.y);
  ctx.fillStyle = 'rgba(0,0,0,0.24)';
  ctx.beginPath();
  ctx.ellipse(0, 12, 32, 12, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = '#7c5333';
  ctx.beginPath();
  ctx.moveTo(-28, 12);
  ctx.lineTo(-18, -14);
  ctx.lineTo(4, -20);
  ctx.lineTo(26, -8);
  ctx.lineTo(30, 12);
  ctx.closePath();
  ctx.fill();

  ctx.fillStyle = '#9c6b43';
  ctx.beginPath();
  ctx.moveTo(-18, -14);
  ctx.lineTo(4, -20);
  ctx.lineTo(14, -4);
  ctx.lineTo(-8, 6);
  ctx.closePath();
  ctx.fill();

  ctx.fillStyle = '#fbbf24';
  const nuggets = [
    [-10, -4, 4.5],
    [4, -10, 5],
    [13, 2, 4],
    [-2, 5, 3.8],
  ];
  for (const [nx, ny, r] of nuggets) {
    ctx.beginPath();
    ctx.arc(nx, ny, r, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.font = '700 10px "Plus Jakarta Sans", sans-serif';
  ctx.textAlign = 'center';
  ctx.fillStyle = '#fde68a';
  ctx.fillText('Oltin koni', 0, 27);
  ctx.restore();

  // Right: Oasis Wood Orchard
  ctx.save();
  ctx.translate(WOOD_NODE.x, WOOD_NODE.y);
  ctx.fillStyle = 'rgba(0,0,0,0.22)';
  ctx.beginPath();
  ctx.ellipse(0, 12, 34, 13, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = '#78350f';
  ctx.fillRect(-20, 2, 24, 9);
  ctx.fillStyle = '#b45309';
  ctx.beginPath();
  ctx.arc(-20, 6.5, 4.5, 0, Math.PI * 2);
  ctx.fill();

  const drawOrchardTree = (tx: number, ty: number, r: number) => {
    ctx.fillStyle = '#5c3a21';
    ctx.fillRect(tx - 3, ty, 6, 16);
    ctx.fillStyle = '#15803d';
    ctx.beginPath();
    ctx.arc(tx, ty - 4, r, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#22c55e';
    ctx.beginPath();
    ctx.arc(tx - 4, ty - 7, r * 0.65, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#ef4444';
    ctx.beginPath();
    ctx.arc(tx + 5, ty - 5, 2.1, 0, Math.PI * 2);
    ctx.arc(tx - 5, ty - 1, 2.1, 0, Math.PI * 2);
    ctx.fill();
  };
  drawOrchardTree(-10, -10, 14);
  drawOrchardTree(14, -4, 15);

  ctx.font = '700 10px "Plus Jakarta Sans", sans-serif';
  ctx.textAlign = 'center';
  ctx.fillStyle = '#a7f3d0';
  ctx.fillText("Voha bog'i", 0, 27);
  ctx.restore();
}

function drawStaticFortressBase(ctx: CanvasRenderingContext2D): void {
  // Inner Ichan-Qal'a cobblestone courtyard below the wall
  const courtGrad = ctx.createLinearGradient(0, WALL_Y, 0, WORLD_H);
  courtGrad.addColorStop(0, '#9c6d45');
  courtGrad.addColorStop(0.5, '#865b38');
  courtGrad.addColorStop(1, '#5d3e26');
  ctx.fillStyle = courtGrad;
  ctx.fillRect(16, WALL_Y, WORLD_W - 32, WORLD_H - WALL_Y);

  // Subtle geometric courtyard tile grid & royal walkway to Xon Arki
  ctx.strokeStyle = 'rgba(253, 230, 138, 0.08)';
  ctx.lineWidth = 1;
  for (let y = WALL_Y + 24; y < 860; y += 24) {
    ctx.beginPath();
    ctx.moveTo(28, y);
    ctx.lineTo(WORLD_W - 28, y);
    ctx.stroke();
  }
  ctx.fillStyle = 'rgba(20, 184, 166, 0.14)';
  ctx.fillRect(GATE_X - 20, WALL_Y + 10, 40, ARK_Y - WALL_Y);

  // Side mudbrick perimeter walls framing the courtyard
  ctx.fillStyle = '#a1673c';
  ctx.fillRect(12, WALL_Y, 10, WORLD_H - WALL_Y);
  ctx.fillRect(WORLD_W - 22, WALL_Y, 10, WORLD_H - WALL_Y);

  // Main Fortress Wall spanning x: 16..434 at WALL_Y
  ctx.fillStyle = '#b87a4b';
  ctx.fillRect(16, WALL_Y - 14, WORLD_W - 32, 26);

  // Brick masonry course lines
  ctx.strokeStyle = 'rgba(69, 26, 3, 0.28)';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(16, WALL_Y - 2);
  ctx.lineTo(WORLD_W - 16, WALL_Y - 2);
  ctx.moveTo(16, WALL_Y + 5);
  ctx.lineTo(WORLD_W - 16, WALL_Y + 5);
  ctx.stroke();

  // Turquoise majolica tile band along top of wall
  ctx.fillStyle = '#0d9488';
  ctx.fillRect(16, WALL_Y - 11, WORLD_W - 32, 4);

  // Crenellated merlons
  ctx.fillStyle = '#c98a57';
  for (let wx = 20; wx < WORLD_W - 24; wx += 18) {
    if (wx > GATE_X - 36 && wx < GATE_X + 26) continue;
    ctx.fillRect(wx, WALL_Y - 21, 11, 8);
  }

  // Ota Darvoza Gatehouse (center of wall)
  ctx.fillStyle = '#a4683c';
  ctx.fillRect(GATE_X - 34, WALL_Y - 30, 68, 42);
  for (const gx of [GATE_X - 34, GATE_X + 20]) {
    ctx.fillStyle = '#c48350';
    ctx.fillRect(gx, WALL_Y - 38, 14, 50);
    ctx.fillStyle = '#14b8a6';
    ctx.beginPath();
    ctx.arc(gx + 7, WALL_Y - 38, 7, Math.PI, 0);
    ctx.fill();
  }
  ctx.fillStyle = '#451a03';
  ctx.beginPath();
  ctx.moveTo(GATE_X - 15, WALL_Y + 12);
  ctx.lineTo(GATE_X - 15, WALL_Y - 10);
  ctx.arc(GATE_X, WALL_Y - 10, 15, Math.PI, 0);
  ctx.lineTo(GATE_X + 15, WALL_Y + 12);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = '#fbbf24';
  ctx.lineWidth = 1.5;
  ctx.stroke();

  // Iconic Kalta Minor Minaret beside the Ark!
  drawKaltaMinor(ctx, ARK_X + 68, ARK_Y - 8);

  // Main Ark (Xon Saroyi) Citadel
  ctx.save();
  ctx.translate(ARK_X, ARK_Y);
  ctx.fillStyle = 'rgba(0,0,0,0.3)';
  ctx.beginPath();
  ctx.ellipse(0, 18, 52, 16, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = '#c48350';
  ctx.fillRect(-44, -24, 88, 42);
  ctx.fillStyle = '#8c552e';
  ctx.fillRect(-48, 12, 96, 8);

  ctx.fillStyle = '#0f766e';
  ctx.fillRect(-20, -32, 40, 44);
  ctx.strokeStyle = '#5eead4';
  ctx.lineWidth = 1.5;
  ctx.strokeRect(-18, -30, 36, 40);

  ctx.fillStyle = '#1e293b';
  ctx.beginPath();
  ctx.moveTo(-11, 12);
  ctx.lineTo(-11, -10);
  ctx.arc(0, -10, 11, Math.PI, 0);
  ctx.lineTo(11, 12);
  ctx.closePath();
  ctx.fill();

  const domeGrad = ctx.createLinearGradient(-22, -58, 22, -30);
  domeGrad.addColorStop(0, '#2dd4bf');
  domeGrad.addColorStop(0.6, '#0d9488');
  domeGrad.addColorStop(1, '#115e59');
  ctx.fillStyle = domeGrad;
  ctx.beginPath();
  ctx.arc(0, -32, 21, Math.PI, 0);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#fbbf24';
  ctx.fillRect(-1.5, -62, 3, 10);
  ctx.beginPath();
  ctx.arc(0, -64, 3.2, 0, Math.PI * 2);
  ctx.fill();

  ctx.font = '700 10px "Cinzel", Georgia, serif';
  ctx.textAlign = 'center';
  ctx.fillStyle = '#fef3c7';
  ctx.fillText('XON ARKI', 0, 32);
  ctx.restore();
}

function drawAnimatedEnvironment(ctx: CanvasRenderingContext2D, world: WorldState): void {
  const time = world.time;

  // Animated water shimmer ripples in Ariq canal
  ctx.strokeStyle = 'rgba(204, 251, 241, 0.5)';
  ctx.lineWidth = 1.4;
  for (let i = 0; i < 8; i++) {
    const rx = ((i * 64 + time * 24) % (WORLD_W + 30)) - 15;
    const ry = 439 + Math.sin(rx * 0.025) * 5;
    ctx.beginPath();
    ctx.moveTo(rx, ry);
    ctx.lineTo(rx + 18, ry - 1);
    ctx.stroke();
  }

  // Warm flickering torch glows on Ota Darvoza turrets
  const glow = 0.35 + Math.sin(time * 9) * 0.1;
  for (const gx of [GATE_X - 27, GATE_X + 27]) {
    ctx.fillStyle = `rgba(251, 191, 36, ${glow})`;
    ctx.beginPath();
    ctx.arc(gx, WALL_Y - 12, 8, 0, Math.PI * 2);
    ctx.fill();
  }

  // Hit flash overlay on Ark & Gate when damaged
  if (world.fortressFlashTimer > 0) {
    ctx.fillStyle = 'rgba(254, 202, 202, 0.45)';
    ctx.fillRect(GATE_X - 34, WALL_Y - 30, 68, 42);
    ctx.fillRect(ARK_X - 44, ARK_Y - 24, 88, 42);
  }

  // Swaying oasis palms
  drawPalmTree(ctx, 26, 398, 1.0, time);
  drawPalmTree(ctx, 424, 392, 1.05, time + 1.2);
  drawPalmTree(ctx, 32, 695, 0.9, time + 2.1);
  drawPalmTree(ctx, 418, 695, 0.92, time + 0.5);
}

function drawPalmTree(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  scale: number,
  time: number
): void {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(scale, scale);

  ctx.fillStyle = 'rgba(0,0,0,0.22)';
  ctx.beginPath();
  ctx.ellipse(6, 4, 15, 6, 0, 0, Math.PI * 2);
  ctx.fill();

  const sway = Math.sin(time * 1.8 + x) * 2.5;
  ctx.strokeStyle = '#6b4423';
  ctx.lineWidth = 6;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.quadraticCurveTo(4, -20, sway, -38);
  ctx.stroke();

  ctx.translate(sway, -38);
  for (let i = 0; i < 6; i++) {
    const ang = (Math.PI * 2 * i) / 6 + Math.sin(time * 1.5 + i) * 0.06;
    ctx.save();
    ctx.rotate(ang);
    ctx.fillStyle = i % 2 === 0 ? '#2f855a' : '#276749';
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.quadraticCurveTo(12, -7, 24, 2);
    ctx.quadraticCurveTo(11, 4, 0, 0);
    ctx.fill();
    ctx.restore();
  }
  ctx.restore();
}

function drawKaltaMinor(ctx: CanvasRenderingContext2D, x: number, y: number): void {
  ctx.save();
  ctx.translate(x, y);
  ctx.fillStyle = 'rgba(0,0,0,0.26)';
  ctx.beginPath();
  ctx.ellipse(0, 6, 20, 7, 0, 0, Math.PI * 2);
  ctx.fill();

  const grad = ctx.createLinearGradient(-15, 0, 15, 0);
  grad.addColorStop(0, '#0f766e');
  grad.addColorStop(0.35, '#2dd4bf');
  grad.addColorStop(0.75, '#0d9488');
  grad.addColorStop(1, '#134e4a');
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.moveTo(-16, 4);
  ctx.lineTo(-12, -52);
  ctx.lineTo(12, -52);
  ctx.lineTo(16, 4);
  ctx.closePath();
  ctx.fill();

  // Horizontal decorative tile bands
  const bands = [-10, -24, -38, -48];
  for (let i = 0; i < bands.length; i++) {
    ctx.fillStyle = i % 2 === 0 ? '#fef08a' : '#1e3a8a';
    ctx.fillRect(-13 + i * 0.6, bands[i], 26 - i * 1.2, 3.2);
  }
  ctx.restore();
}

function drawBuildPlots(ctx: CanvasRenderingContext2D, world: WorldState): void {
  for (const plot of world.plots) {
    const isSelected = world.selectedPlotId === plot.id;
    ctx.save();
    ctx.translate(plot.x, plot.y);

    // Selection halo
    if (isSelected) {
      const pulse = 27 + Math.sin(world.time * 6) * 2.5;
      ctx.strokeStyle = '#2dd4bf';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.ellipse(0, 2, pulse, pulse * 0.62, 0, 0, Math.PI * 2);
      ctx.stroke();
    }

    if (!plot.building) {
      // Empty stone foundation pad
      ctx.fillStyle = isSelected ? 'rgba(20, 184, 166, 0.28)' : 'rgba(30, 41, 59, 0.45)';
      ctx.strokeStyle = isSelected ? '#5eead4' : 'rgba(251, 191, 36, 0.55)';
      ctx.lineWidth = 1.6;
      ctx.setLineDash([4, 3]);
      ctx.beginPath();
      ctx.ellipse(0, 2, 22, 14, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.setLineDash([]);

      // Plus sign affordance
      ctx.strokeStyle = isSelected ? '#ffffff' : '#fde68a';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(-5, 2);
      ctx.lineTo(5, 2);
      ctx.moveTo(0, -3);
      ctx.lineTo(0, 7);
      ctx.stroke();
    } else {
      drawBuilding(ctx, plot.building, world.time);
    }
    ctx.restore();
  }
}

function drawBuilding(ctx: CanvasRenderingContext2D, b: BuildingInstance, time: number): void {
  const bp = BUILDING_BLUEPRINTS[b.type];
  const bounce = b.buildAnimTimer > 0 ? 1 + Math.sin((b.buildAnimTimer / 0.35) * Math.PI) * 0.16 : 1;
  ctx.save();
  ctx.scale(bounce, 2 - bounce);

  ctx.fillStyle = 'rgba(0,0,0,0.28)';
  ctx.beginPath();
  ctx.ellipse(0, 8, 25, 11, 0, 0, Math.PI * 2);
  ctx.fill();

  if (b.type === 'karvonsaroy') {
    ctx.fillStyle = '#b45309';
    ctx.fillRect(-20, -14, 40, 22);
    ctx.fillStyle = '#f59e0b';
    ctx.beginPath();
    ctx.arc(0, -14, 15, Math.PI, 0);
    ctx.fill();
    ctx.fillStyle = '#fef3c7';
    ctx.fillRect(-7, -4, 14, 12);
    ctx.fillStyle = '#1e293b';
    ctx.fillRect(-4, -1, 8, 9);
  } else if (b.type === 'bogbonlik') {
    ctx.fillStyle = '#5c3a21';
    ctx.fillRect(-18, -12, 36, 20);
    ctx.fillStyle = '#10b981';
    ctx.beginPath();
    ctx.arc(-8, -14, 12, 0, Math.PI * 2);
    ctx.arc(9, -12, 11, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#f43f5e';
    ctx.beginPath();
    ctx.arc(-9, -15, 2.2, 0, Math.PI * 2);
    ctx.arc(10, -13, 2.2, 0, Math.PI * 2);
    ctx.fill();
  } else if (b.type === 'sipohxona') {
    ctx.fillStyle = '#7c2d12';
    ctx.fillRect(-21, -13, 42, 21);
    // Pointed turquoise command pavilion roof
    ctx.fillStyle = '#0e7490';
    ctx.beginPath();
    ctx.moveTo(-24, -12);
    ctx.lineTo(0, -30);
    ctx.lineTo(24, -12);
    ctx.closePath();
    ctx.fill();
    // Banner flag
    const wave = Math.sin(time * 5) * 2;
    ctx.fillStyle = '#fbbf24';
    ctx.fillRect(-1, -40, 2, 12);
    ctx.fillStyle = '#ef4444';
    ctx.beginPath();
    ctx.moveTo(1, -40);
    ctx.lineTo(12, -37 + wave);
    ctx.lineTo(1, -33);
    ctx.closePath();
    ctx.fill();
  } else {
    // Burj Watchtower
    ctx.fillStyle = '#c48350';
    ctx.fillRect(-14, -28, 28, 36);
    ctx.fillStyle = '#14b8a6';
    ctx.fillRect(-15, -24, 30, 5);
    ctx.fillStyle = '#0f766e';
    ctx.beginPath();
    ctx.arc(0, -28, 15, Math.PI, 0);
    ctx.fill();
    ctx.fillStyle = '#fbbf24';
    ctx.beginPath();
    ctx.arc(0, -44, 2.5, 0, Math.PI * 2);
    ctx.fill();
  }

  // Level pips under building
  for (let i = 0; i < b.level; i++) {
    ctx.fillStyle = bp.accentColor;
    ctx.beginPath();
    ctx.arc(-((b.level - 1) * 5) + i * 10, 14, 2.8, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.restore();
}

export function drawActor(
  ctx: CanvasRenderingContext2D,
  actor: CombatActor,
  def: CharacterDefinition,
  time: number
): void {
  const koProgress = actor.isDead ? Math.max(0, actor.koTimer / 0.36) : 1;
  ctx.save();
  ctx.translate(actor.x, actor.y);

  // Commander golden aura
  if (actor.role === 'commander' && !actor.isDead) {
    const auraR = 26 + Math.sin(time * 4) * 2;
    ctx.strokeStyle = 'rgba(251, 191, 36, 0.45)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.ellipse(0, 2, auraR, auraR * 0.45, 0, 0, Math.PI * 2);
    ctx.stroke();
  }

  // Buffed unit glow ring
  if ((actor.buffTimer ?? 0) > 0 && !actor.isDead) {
    ctx.strokeStyle = 'rgba(45, 212, 191, 0.7)';
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.ellipse(0, 2, 15, 7, 0, 0, Math.PI * 2);
    ctx.stroke();
  }

  // Enemy heavy attack windup telegraph ring
  if (actor.faction === 'raider' && actor.attackPhase === 'windup' && !actor.isDead) {
    const ratio = 1 - actor.windupTimer / Math.max(0.05, actor.windupMax);
    ctx.strokeStyle = `rgba(239, 68, 68, ${0.4 + ratio * 0.55})`;
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.ellipse(0, 2, 18 * (1.2 - ratio * 0.3), 8 * (1.2 - ratio * 0.3), 0, 0, Math.PI * 2);
    ctx.stroke();
  }

  // Shadow
  ctx.fillStyle = `rgba(0, 0, 0, ${0.28 * koProgress})`;
  ctx.beginPath();
  ctx.ellipse(0, 3, 11 * (def.visual.scale ?? 1), 5, 0, 0, Math.PI * 2);
  ctx.fill();

  if (actor.isDead) {
    ctx.globalAlpha = koProgress;
    ctx.rotate((1 - koProgress) * actor.facing * 1.4);
  }

  const walkBob = Math.abs(Math.sin(actor.walkPhase)) * 2.5;
  ctx.translate(0, -walkBob);
  ctx.scale(actor.facing * actor.scaleX, actor.scaleY);

  const isFlashing = actor.flashTimer > 0;
  drawCharacterFigure(ctx, def, actor.walkPhase, actor.attackPhase, isFlashing);

  // Worker carrying gold/wood indicator
  if (actor.role === 'worker' && (actor.carryAmount ?? 0) > 0 && !actor.isDead) {
    ctx.fillStyle = actor.harvestTarget === 'wood' ? '#10b981' : '#fbbf24';
    ctx.strokeStyle = '#0f172a';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.arc(8, -16, 4.8, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  }

  ctx.restore();

  // Crisp HP bar if damaged or commander/siege
  if (!actor.isDead && (actor.hp < actor.maxHp || actor.role === 'commander' || def.enemyBehavior === 'siege')) {
    const w = actor.role === 'commander' || def.enemyBehavior === 'siege' ? 32 : 22;
    const h = 3.5;
    const bx = actor.x - w / 2;
    const by = actor.y - 38 * (def.visual.scale ?? 1);
    const pct = Math.max(0, Math.min(1, actor.hp / actor.maxHp));

    ctx.fillStyle = 'rgba(15, 23, 42, 0.85)';
    ctx.fillRect(bx - 1, by - 1, w + 2, h + 2);
    ctx.fillStyle = actor.faction === 'khiva' ? '#14b8a6' : '#ef4444';
    ctx.fillRect(bx, by, w * pct, h);
  }
}

export function drawCharacterPreview(
  ctx: CanvasRenderingContext2D,
  def: CharacterDefinition,
  time: number,
  cx: number,
  cy: number,
  previewScale = 1.9
): void {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.fillStyle = 'rgba(0,0,0,0.28)';
  ctx.beginPath();
  ctx.ellipse(0, 6, 14 * previewScale, 6 * previewScale, 0, 0, Math.PI * 2);
  ctx.fill();

  const bob = Math.abs(Math.sin(time * 4)) * 2.5;
  ctx.translate(0, -bob);
  ctx.scale(previewScale, previewScale);
  drawCharacterFigure(ctx, def, time * 4, Math.sin(time * 2.4) > 0.6 ? 'active' : 'idle', false);
  ctx.restore();
}

function drawCharacterFigure(
  ctx: CanvasRenderingContext2D,
  def: CharacterDefinition,
  walkPhase: number,
  attackPhase: CombatActor['attackPhase'],
  isFlashing: boolean
): void {
  const s = def.visual.scale ?? 1;
  ctx.save();
  ctx.scale(s, s);

  // Custom uploaded 2D sprite support!
  if (def.visual.spriteDataUrl) {
    const img = getSpriteImage(def.visual.spriteDataUrl);
    if (img) {
      const frames = Math.max(1, def.visual.spriteFrames ?? 1);
      const fw = img.naturalWidth / frames;
      const fh = img.naturalHeight;
      const frameIndex = frames > 1 ? Math.floor((walkPhase * 1.4) % frames) : 0;
      const targetH = 34;
      const targetW = (fw / fh) * targetH;
      ctx.drawImage(
        img,
        frameIndex * fw,
        0,
        fw,
        fh,
        -targetW / 2,
        -targetH + 3,
        targetW,
        targetH
      );
      if (isFlashing) {
        ctx.fillStyle = 'rgba(255, 255, 255, 0.72)';
        ctx.fillRect(-targetW / 2, -targetH + 3, targetW, targetH);
      }
      ctx.restore();
      return;
    }
  }

  const robe = isFlashing ? '#ffffff' : def.visual.robeColor;
  const trim = isFlashing ? '#ffffff' : def.visual.trimColor;
  const skin = isFlashing ? '#ffffff' : def.visual.skinColor;

  // Animated legs
  const legSwing = Math.sin(walkPhase) * 3.5;
  ctx.strokeStyle = isFlashing ? '#ffffff' : '#1e293b';
  ctx.lineWidth = 3.2;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(-3, -6);
  ctx.lineTo(-3 + legSwing, 2);
  ctx.moveTo(3, -6);
  ctx.lineTo(3 - legSwing, 2);
  ctx.stroke();

  // Traditional Chapan robe torso
  ctx.fillStyle = robe;
  ctx.beginPath();
  ctx.moveTo(-8, -6);
  ctx.lineTo(-6, -21);
  ctx.lineTo(6, -21);
  ctx.lineTo(8, -6);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = '#0f172a';
  ctx.lineWidth = 1.2;
  ctx.stroke();

  // Trim & Belbog' waist sash
  ctx.fillStyle = trim;
  ctx.fillRect(-6.5, -12, 13, 3);
  ctx.fillRect(-1.5, -21, 3, 15);

  // Shield on front/off hand if equipped
  if (def.visual.hasShield) {
    ctx.fillStyle = isFlashing ? '#ffffff' : '#d97706';
    ctx.strokeStyle = '#fef3c7';
    ctx.lineWidth = 1.3;
    ctx.beginPath();
    ctx.arc(-6, -13, 5.8, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  }

  // Head
  ctx.fillStyle = skin;
  ctx.beginPath();
  ctx.arc(0, -25.5, 5.2, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#0f172a';
  ctx.lineWidth = 1;
  ctx.stroke();

  // Headgear
  if (def.visual.headgear === 'telpak') {
    ctx.fillStyle = isFlashing ? '#ffffff' : '#292524';
    ctx.beginPath();
    ctx.ellipse(0, -29.5, 7.2, 5.2, 0, 0, Math.PI * 2);
    ctx.fill();
  } else if (def.visual.headgear === 'turban') {
    ctx.fillStyle = isFlashing ? '#ffffff' : '#f8fafc';
    ctx.beginPath();
    ctx.ellipse(0, -29, 6.8, 4.4, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = trim;
    ctx.fillRect(-2, -31.5, 4, 3);
  } else if (def.visual.headgear === 'helmet') {
    ctx.fillStyle = isFlashing ? '#ffffff' : '#94a3b8';
    ctx.beginPath();
    ctx.arc(0, -26.5, 5.8, Math.PI, 0);
    ctx.lineTo(0, -35);
    ctx.closePath();
    ctx.fill();
  } else if (def.visual.headgear === 'crown') {
    ctx.fillStyle = isFlashing ? '#ffffff' : '#f59e0b';
    ctx.beginPath();
    ctx.moveTo(-6, -28);
    ctx.lineTo(-4, -34);
    ctx.lineTo(0, -31);
    ctx.lineTo(4, -34);
    ctx.lineTo(6, -28);
    ctx.closePath();
    ctx.fill();
    // Red plume
    ctx.fillStyle = isFlashing ? '#ffffff' : '#ef4444';
    ctx.beginPath();
    ctx.ellipse(-2, -35, 3, 2, -0.3, 0, Math.PI * 2);
    ctx.fill();
  } else {
    // bandana
    ctx.fillStyle = isFlashing ? '#ffffff' : trim;
    ctx.fillRect(-5.5, -30, 11, 3.2);
  }

  // Animated weapon arm
  let armAngle = 0;
  if (attackPhase === 'windup') armAngle = -0.95;
  else if (attackPhase === 'active') armAngle = 1.05;
  else if (attackPhase === 'recovery') armAngle = 0.45;
  else armAngle = Math.sin(walkPhase) * 0.14;

  ctx.save();
  ctx.translate(5, -16);
  ctx.rotate(armAngle);

  if (def.visual.weapon === 'shamshir') {
    ctx.strokeStyle = isFlashing ? '#ffffff' : '#e2e8f0';
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.quadraticCurveTo(8, -8, 12, -14);
    ctx.stroke();
    ctx.fillStyle = '#fbbf24';
    ctx.fillRect(-2, -1, 5, 2.2);
  } else if (def.visual.weapon === 'bow') {
    ctx.strokeStyle = isFlashing ? '#ffffff' : '#b45309';
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.arc(3, -3, 9, -1.2, 1.2);
    ctx.stroke();
    ctx.strokeStyle = '#e2e8f0';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(6, -11);
    ctx.lineTo(6, 5);
    ctx.stroke();
  } else if (def.visual.weapon === 'spear') {
    ctx.strokeStyle = isFlashing ? '#ffffff' : '#78350f';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(-2, 6);
    ctx.lineTo(10, -18);
    ctx.stroke();
    ctx.fillStyle = '#cbd5e1';
    ctx.beginPath();
    ctx.moveTo(10, -18);
    ctx.lineTo(12, -23);
    ctx.lineTo(7, -19);
    ctx.closePath();
    ctx.fill();
  } else if (def.visual.weapon === 'pickaxe') {
    ctx.strokeStyle = '#78350f';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(0, 2);
    ctx.lineTo(7, -10);
    ctx.stroke();
    ctx.strokeStyle = '#94a3b8';
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.moveTo(3, -12);
    ctx.lineTo(11, -7);
    ctx.stroke();
  } else if (def.visual.weapon === 'mace') {
    ctx.strokeStyle = '#78350f';
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(8, -11);
    ctx.stroke();
    ctx.fillStyle = '#cbd5e1';
    ctx.beginPath();
    ctx.arc(9, -12, 3.6, 0, Math.PI * 2);
    ctx.fill();
  } else if (def.visual.weapon === 'ram') {
    ctx.fillStyle = '#5c3a21';
    ctx.fillRect(-2, -4, 18, 6);
    ctx.fillStyle = '#dc2626';
    ctx.fillRect(14, -5, 5, 8);
  }

  ctx.restore();
  ctx.restore();
}
