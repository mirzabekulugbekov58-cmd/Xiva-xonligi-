import { BUILDING_BLUEPRINTS, BUILTIN_CHARACTERS } from './characterRegistry';
import type {
  BuildPlot,
  BuildingType,
  CharacterDefinition,
  CombatActor,
  FloatingText,
  GamePhase,
  HudSnapshot,
  Particle,
  Projectile,
  RunOutcomeSnapshot,
} from './types';

export const WORLD_W = 450;
export const WORLD_H = 1000;
export const WALL_Y = 665;
export const GATE_X = 225;
export const GATE_Y = 670;
export const ARK_X = 225;
export const ARK_Y = 778;
export const GOLD_NODE = { x: 64, y: 588 };
export const WOOD_NODE = { x: 386, y: 588 };
export const TOTAL_WAVES = 6;
export const BEST_SCORE_STORAGE_KEY = 'xiva_qalasi_best_score_v1';

const MAX_PARTICLES = 180;
const MAX_CONCURRENT_ATTACK_TOKENS = 4;

export interface WaveSpawnEntry {
  defId: string;
  delay: number;
}

export interface SimSoundCallbacks {
  onCoin?: () => void;
  onChop?: () => void;
  onBuild?: () => void;
  onSword?: () => void;
  onBow?: () => void;
  onHeavyHit?: () => void;
  onRallyHorn?: () => void;
  onWaveStart?: () => void;
  onVictory?: () => void;
  onDefeat?: () => void;
}

export interface WorldState {
  phase: GamePhase;
  registry: Map<string, CharacterDefinition>;
  gold: number;
  wood: number;
  fortressHp: number;
  fortressMaxHp: number;
  fortressGhostHp: number;
  fortressFlashTimer: number;
  wave: number;
  totalWaves: number;
  waveState: 'preparing' | 'active' | 'cleared';
  waveTimer: number;
  spawnQueue: WaveSpawnEntry[];
  spawnTimer: number;
  score: number;
  bestScore: number;
  enemiesDefeated: number;
  elapsedSeconds: number;
  speedMultiplier: 1 | 2;
  nextUid: number;
  plots: BuildPlot[];
  selectedPlotId: string | null;
  actors: CombatActor[];
  projectiles: Projectile[];
  particles: Particle[];
  particleCursor: number;
  floatingTexts: FloatingText[];
  trainCooldowns: Record<string, number>;
  commanderSkillCooldown: number;
  commanderSkillMaxCooldown: number;
  rallyMarker: { x: number; y: number; timer: number } | null;
  hitstopTimer: number;
  trauma: number;
  time: number;
  outcome: RunOutcomeSnapshot | null;
  pendingSounds: Array<keyof SimSoundCallbacks>;
}

function loadBestScore(): number {
  if (typeof window === 'undefined' || !window.localStorage) return 0;
  try {
    const val = Number(window.localStorage.getItem(BEST_SCORE_STORAGE_KEY) || '0');
    return Number.isFinite(val) ? val : 0;
  } catch {
    return 0;
  }
}

function saveBestScore(score: number): void {
  if (typeof window === 'undefined' || !window.localStorage) return;
  try {
    window.localStorage.setItem(BEST_SCORE_STORAGE_KEY, String(Math.round(score)));
  } catch {
    // ignore storage quota errors
  }
}

function createEmptyParticles(): Particle[] {
  const list: Particle[] = [];
  for (let i = 0; i < MAX_PARTICLES; i++) {
    list.push({
      active: false,
      x: 0,
      y: 0,
      vx: 0,
      vy: 0,
      size: 2,
      life: 0,
      maxLife: 1,
      color: '#ffffff',
      kind: 'dust',
    });
  }
  return list;
}

export function spawnParticle(
  world: WorldState,
  x: number,
  y: number,
  vx: number,
  vy: number,
  size: number,
  maxLife: number,
  color: string,
  kind: Particle['kind'] = 'dust'
): void {
  const p = world.particles[world.particleCursor];
  world.particleCursor = (world.particleCursor + 1) % MAX_PARTICLES;
  p.active = true;
  p.x = x;
  p.y = y;
  p.vx = vx;
  p.vy = vy;
  p.size = size;
  p.life = maxLife;
  p.maxLife = maxLife;
  p.color = color;
  p.kind = kind;
}

export function spawnBurst(
  world: WorldState,
  x: number,
  y: number,
  count: number,
  color: string,
  kind: Particle['kind'] = 'spark',
  speed = 70
): void {
  for (let i = 0; i < count; i++) {
    const angle = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.6;
    const mag = speed * (0.45 + Math.random() * 0.75);
    spawnParticle(
      world,
      x,
      y,
      Math.cos(angle) * mag,
      Math.sin(angle) * mag - 12,
      kind === 'ring' ? 14 : 2.5 + Math.random() * 2.5,
      0.28 + Math.random() * 0.25,
      color,
      kind
    );
  }
}

export function addFloatingText(world: WorldState, x: number, y: number, text: string, color: string): void {
  world.floatingTexts.push({
    id: world.nextUid++,
    x,
    y,
    vy: -28,
    text,
    color,
    life: 0.9,
    maxLife: 0.9,
  });
}

function createInitialPlots(): BuildPlot[] {
  return [
    { id: 'wall_left', x: 92, y: 665, label: "G'arbiy Burj", zone: 'wall', building: null },
    { id: 'wall_right', x: 358, y: 665, label: 'Sharqiy Burj', zone: 'wall', building: null },
    { id: 'court_left', x: 108, y: 745, label: "G'arbiy Hovli", zone: 'courtyard', building: null },
    { id: 'court_right', x: 342, y: 745, label: 'Sharqiy Hovli', zone: 'courtyard', building: null },
    { id: 'oasis_left', x: 98, y: 816, label: 'Bozor Joyi', zone: 'courtyard', building: null },
    { id: 'oasis_right', x: 352, y: 816, label: "Bog' Joyi", zone: 'courtyard', building: null },
  ];
}

export function buildRegistryMap(defs: CharacterDefinition[]): Map<string, CharacterDefinition> {
  const map = new Map<string, CharacterDefinition>();
  for (const d of defs) {
    map.set(d.id, d);
  }
  return map;
}

export function spawnActor(
  world: WorldState,
  defId: string,
  x: number,
  y: number,
  extra?: Partial<CombatActor>
): CombatActor | null {
  const def = world.registry.get(defId);
  if (!def) return null;
  const actor: CombatActor = {
    uid: world.nextUid++,
    defId: def.id,
    faction: def.faction,
    role: def.role,
    x,
    y,
    vx: 0,
    vy: 0,
    hp: def.maxHp,
    maxHp: def.maxHp,
    facing: 1,
    walkPhase: Math.random() * Math.PI * 2,
    scaleX: 1,
    scaleY: 1,
    flashTimer: 0,
    attackTimer: 0,
    attackPhase: 'idle',
    windupTimer: 0,
    windupMax: def.windupDuration ?? 0.2,
    hasAttackToken: false,
    targetUid: null,
    koTimer: 0,
    isDead: false,
    ...extra,
  };
  world.actors.push(actor);
  return actor;
}

export function createWorldState(
  characterDefs: CharacterDefinition[] = BUILTIN_CHARACTERS,
  initialPhase: GamePhase = 'title'
): WorldState {
  const registry = buildRegistryMap(characterDefs);
  const world: WorldState = {
    phase: initialPhase,
    registry,
    gold: 185,
    wood: 120,
    fortressHp: 600,
    fortressMaxHp: 600,
    fortressGhostHp: 600,
    fortressFlashTimer: 0,
    wave: 1,
    totalWaves: TOTAL_WAVES,
    waveState: 'preparing',
    waveTimer: 8,
    spawnQueue: [],
    spawnTimer: 0,
    score: 0,
    bestScore: loadBestScore(),
    enemiesDefeated: 0,
    elapsedSeconds: 0,
    speedMultiplier: 1,
    nextUid: 1,
    plots: createInitialPlots(),
    selectedPlotId: null,
    actors: [],
    projectiles: [],
    particles: createEmptyParticles(),
    particleCursor: 0,
    floatingTexts: [],
    trainCooldowns: {},
    commanderSkillCooldown: 0,
    commanderSkillMaxCooldown: 10,
    rallyMarker: null,
    hitstopTimer: 0,
    trauma: 0,
    time: 0,
    outcome: null,
    pendingSounds: [],
  };

  // Seed starting Khiva garrison & workers so the world feels alive immediately
  spawnActor(world, 'ishchi', 175, 725, {
    workerState: 'toNode',
    harvestTarget: 'gold',
    carryAmount: 0,
    harvestTimer: 0,
  });
  spawnActor(world, 'ishchi', 275, 725, {
    workerState: 'toNode',
    harvestTarget: 'wood',
    carryAmount: 0,
    harvestTimer: 0,
  });
  spawnActor(world, 'qilichboz', 180, 560);
  spawnActor(world, 'qilichboz', 270, 560);
  spawnActor(world, 'sarkarda', 225, 520, { rallyX: 225, rallyY: 500 });

  return world;
}

export function updateWorldRegistry(world: WorldState, characterDefs: CharacterDefinition[]): void {
  world.registry = buildRegistryMap(characterDefs);
}

function generateWaveQueue(world: WorldState, waveNum: number): WaveSpawnEntry[] {
  const queue: WaveSpawnEntry[] = [];
  const customEnemies = Array.from(world.registry.values()).filter(
    (c) => c.role === 'enemy' && c.isCustom
  );

  const rushers = 3 + waveNum * 2;
  const archers = waveNum >= 2 ? waveNum : 0;
  const vanguards = waveNum >= 3 ? Math.max(1, waveNum - 2) : 0;
  const sieges = waveNum >= 5 ? waveNum - 4 : 0;

  for (let i = 0; i < rushers; i++) {
    queue.push({ defId: 'bosqinchi', delay: i === 0 ? 0.3 : 1.15 });
  }
  for (let i = 0; i < archers; i++) {
    queue.push({ defId: 'sahro_kamonchisi', delay: 1.35 });
  }
  for (let i = 0; i < vanguards; i++) {
    queue.push({ defId: 'temir_nayzachi', delay: 1.8 });
  }
  for (let i = 0; i < sieges; i++) {
    queue.push({ defId: 'manjaniq', delay: 2.2 });
  }
  if (waveNum >= 2 && customEnemies.length > 0) {
    for (const ce of customEnemies) {
      queue.push({ defId: ce.id, delay: 1.5 });
    }
  }

  return queue;
}

export function startWave(world: WorldState): void {
  world.waveState = 'active';
  world.spawnQueue = generateWaveQueue(world, world.wave);
  world.spawnTimer = 0.2;
  world.pendingSounds.push('onWaveStart');
  addFloatingText(world, WORLD_W / 2, 230, `${world.wave}-to'lqin hujumi!`, '#f59e0b');
}

export function startNextWaveEarly(world: WorldState): boolean {
  if (world.phase !== 'playing' || world.waveState !== 'preparing') return false;
  const bonus = Math.max(10, Math.round(world.waveTimer * 3));
  world.gold += bonus;
  world.score += bonus;
  addFloatingText(world, ARK_X, ARK_Y - 42, `+${bonus} jasorat oltini`, '#fbbf24');
  world.pendingSounds.push('onCoin');
  startWave(world);
  return true;
}

export function buildOnPlot(
  world: WorldState,
  plotId: string,
  type: BuildingType
): { ok: boolean; reason?: string } {
  if (world.phase !== 'playing') return { ok: false, reason: "O'yin faol emas" };
  const plot = world.plots.find((p) => p.id === plotId);
  if (!plot) return { ok: false, reason: 'Joy topilmadi' };
  if (plot.building) return { ok: false, reason: 'Bu joy band' };

  const bp = BUILDING_BLUEPRINTS[type];
  if (world.gold < bp.goldCost || world.wood < bp.woodCost) {
    return { ok: false, reason: 'Resurs yetarli emas' };
  }

  world.gold -= bp.goldCost;
  world.wood -= bp.woodCost;
  plot.building = {
    type,
    level: 1,
    hp: bp.maxHp,
    maxHp: bp.maxHp,
    cooldownTimer: type === 'sipohxona' ? 8 : 2.5,
    flashTimer: 0,
    buildAnimTimer: 0.35,
  };
  world.score += 45;
  world.pendingSounds.push('onBuild');
  spawnBurst(world, plot.x, plot.y, 14, bp.accentColor, 'spark', 65);
  addFloatingText(world, plot.x, plot.y - 24, `${bp.name} qurildi`, bp.accentColor);
  return { ok: true };
}

export function upgradePlot(world: WorldState, plotId: string): { ok: boolean; reason?: string } {
  if (world.phase !== 'playing') return { ok: false, reason: "O'yin faol emas" };
  const plot = world.plots.find((p) => p.id === plotId);
  if (!plot || !plot.building) return { ok: false, reason: 'Bino topilmadi' };
  if (plot.building.level >= 3) return { ok: false, reason: 'Eng yuqori daraja' };

  const bp = BUILDING_BLUEPRINTS[plot.building.type];
  const goldCost = Math.round(bp.goldCost * (0.75 * plot.building.level));
  const woodCost = Math.round(bp.woodCost * (0.75 * plot.building.level));
  if (world.gold < goldCost || world.wood < woodCost) {
    return { ok: false, reason: 'Resurs yetarli emas' };
  }

  world.gold -= goldCost;
  world.wood -= woodCost;
  plot.building.level += 1;
  plot.building.maxHp = Math.round(plot.building.maxHp * 1.3);
  plot.building.hp = plot.building.maxHp;
  plot.building.buildAnimTimer = 0.35;
  world.score += 65;
  world.pendingSounds.push('onBuild');
  spawnBurst(world, plot.x, plot.y, 16, '#fbbf24', 'spark', 80);
  addFloatingText(world, plot.x, plot.y - 28, `Daraja ${plot.building.level}!`, '#fbbf24');
  return { ok: true };
}

export function demolishPlot(world: WorldState, plotId: string): boolean {
  const plot = world.plots.find((p) => p.id === plotId);
  if (!plot || !plot.building) return false;
  const bp = BUILDING_BLUEPRINTS[plot.building.type];
  const refundGold = Math.round(bp.goldCost * 0.4);
  const refundWood = Math.round(bp.woodCost * 0.4);
  world.gold += refundGold;
  world.wood += refundWood;
  plot.building = null;
  spawnBurst(world, plot.x, plot.y, 10, '#cbd5e1', 'dust', 50);
  return true;
}

export function recruitUnit(world: WorldState, defId: string): { ok: boolean; reason?: string } {
  if (world.phase !== 'playing') return { ok: false, reason: "O'yin faol emas" };
  const def = world.registry.get(defId);
  if (!def || def.faction !== 'khiva') return { ok: false, reason: 'Personaj topilmadi' };

  const cd = world.trainCooldowns[defId] || 0;
  if (cd > 0.05) return { ok: false, reason: 'Tayyorlanmoqda' };

  if (def.role === 'commander') {
    const aliveCommander = world.actors.some((a) => !a.isDead && a.role === 'commander');
    if (aliveCommander) return { ok: false, reason: 'Sarkarda jang maydonida' };
  }

  if (world.gold < def.goldCost || world.wood < def.woodCost) {
    return { ok: false, reason: 'Resurs yetarli emas' };
  }

  world.gold -= def.goldCost;
  world.wood -= def.woodCost;

  // Sipohxona buildings reduce warrior/commander cooldown
  const sipohLevel = world.plots.reduce(
    (acc, p) => (p.building?.type === 'sipohxona' ? acc + p.building.level : acc),
    0
  );
  const cdFactor = Math.max(0.45, 1 - sipohLevel * 0.14);
  world.trainCooldowns[defId] = def.trainCooldown * cdFactor;

  const spawnX = GATE_X + (Math.random() - 0.5) * 44;
  const spawnY = def.role === 'worker' ? ARK_Y - 26 : GATE_Y - 18;
  const extra: Partial<CombatActor> =
    def.role === 'worker'
      ? {
          workerState: 'toNode',
          harvestTarget:
            world.actors.filter((a) => !a.isDead && a.role === 'worker' && a.harvestTarget === 'gold')
              .length <=
            world.actors.filter((a) => !a.isDead && a.role === 'worker' && a.harvestTarget === 'wood')
              .length
              ? 'gold'
              : 'wood',
          carryAmount: 0,
          harvestTimer: 0,
        }
      : def.role === 'commander'
        ? { rallyX: 225, rallyY: 470 }
        : {};

  const unit = spawnActor(world, def.id, spawnX, spawnY, extra);
  if (unit) {
    unit.scaleX = 0.78;
    unit.scaleY = 1.24;
  }

  world.score += 15;
  world.pendingSounds.push(def.role === 'commander' ? 'onRallyHorn' : 'onBuild');
  spawnBurst(world, spawnX, spawnY, 8, def.visual.trimColor, 'spark', 50);
  addFloatingText(world, spawnX, spawnY - 22, `+${def.name}`, '#5eead4');
  return { ok: true };
}

export function rallyCommander(world: WorldState, targetX: number, targetY: number): boolean {
  if (world.phase !== 'playing') return false;
  const clampedX = Math.max(42, Math.min(WORLD_W - 42, targetX));
  const clampedY = Math.max(185, Math.min(640, targetY));

  world.rallyMarker = { x: clampedX, y: clampedY, timer: 1.1 };
  const commander = world.actors.find((a) => !a.isDead && a.role === 'commander');
  if (commander) {
    commander.rallyX = clampedX;
    commander.rallyY = clampedY;
  }
  // Gently guide idle/patrol warriors toward the rally point too
  for (const a of world.actors) {
    if (!a.isDead && a.role === 'warrior') {
      a.rallyX = clampedX + (Math.random() - 0.5) * 60;
      a.rallyY = clampedY + (Math.random() - 0.5) * 40;
    }
  }
  spawnBurst(world, clampedX, clampedY, 8, '#14b8a6', 'ring', 42);
  return true;
}

export function triggerCommanderSkill(world: WorldState): boolean {
  if (world.phase !== 'playing') return false;
  if (world.commanderSkillCooldown > 0.05) return false;
  const commander = world.actors.find((a) => !a.isDead && a.role === 'commander');
  if (!commander) return false;

  world.commanderSkillCooldown = world.commanderSkillMaxCooldown;
  world.pendingSounds.push('onRallyHorn');
  world.trauma = Math.min(1, world.trauma + 0.45);
  world.hitstopTimer = 0.045;

  spawnBurst(world, commander.x, commander.y, 18, '#fbbf24', 'spark', 130);
  spawnBurst(world, commander.x, commander.y, 1, '#14b8a6', 'ring', 1);
  addFloatingText(world, commander.x, commander.y - 36, 'Hujum zarbasi!', '#fbbf24');

  // Buff nearby allies and damage/knockback nearby enemies
  for (const actor of world.actors) {
    if (actor.isDead) continue;
    const dx = actor.x - commander.x;
    const dy = actor.y - commander.y;
    const dist = Math.hypot(dx, dy);

    if (actor.faction === 'khiva' && dist <= 160) {
      actor.buffTimer = 5.5;
      actor.scaleX = 1.2;
      actor.scaleY = 0.84;
    } else if (actor.faction === 'raider' && dist <= 125) {
      damageActor(world, actor, 52, true);
      if (dist > 1) {
        actor.x += (dx / dist) * 26;
        actor.y += (dy / dist) * 26;
      }
    }
  }
  return true;
}

export function damageActor(
  world: WorldState,
  target: CombatActor,
  amount: number,
  isHeavy = false
): void {
  if (target.isDead) return;
  target.hp -= amount;
  target.flashTimer = 0.055;
  target.scaleX = 1.2;
  target.scaleY = 0.82;

  if (isHeavy) {
    world.hitstopTimer = Math.max(world.hitstopTimer, 0.038);
    world.trauma = Math.min(1, world.trauma + 0.24);
    world.pendingSounds.push('onHeavyHit');
  }

  if (target.hp <= 0) {
    target.hp = 0;
    target.isDead = true;
    target.koTimer = 0.36;
    target.hasAttackToken = false;

    if (target.faction === 'raider') {
      const def = world.registry.get(target.defId);
      const bounty = def?.enemyBehavior === 'siege' ? 42 : def?.enemyBehavior === 'vanguard' ? 22 : 12;
      world.gold += bounty;
      world.enemiesDefeated += 1;
      world.score += bounty * 2;
      addFloatingText(world, target.x, target.y - 20, `+${bounty} oltin`, '#fbbf24');
      spawnBurst(world, target.x, target.y, 12, '#f59e0b', 'spark', 85);
    } else {
      spawnBurst(world, target.x, target.y, 10, '#94a3b8', 'dust', 65);
    }
  }
}

export function damageFortress(world: WorldState, amount: number): void {
  if (world.phase !== 'playing') return;
  world.fortressHp = Math.max(0, world.fortressHp - amount);
  world.fortressFlashTimer = 0.08;
  world.trauma = Math.min(1, world.trauma + 0.22);

  if (world.fortressHp <= 0) {
    finishGame(world, false);
  }
}

export function finishGame(world: WorldState, victory: boolean): void {
  if (world.phase === 'gameover') return;
  const bonus = victory ? Math.round(world.fortressHp * 0.5 + world.gold * 0.4) : 0;
  world.score += bonus;
  if (world.score > world.bestScore) {
    world.bestScore = world.score;
    saveBestScore(world.bestScore);
  }
  world.outcome = {
    victory,
    waveReached: world.wave,
    totalWaves: world.totalWaves,
    score: world.score,
    bestScore: world.bestScore,
    enemiesDefeated: world.enemiesDefeated,
    fortressHp: Math.round(world.fortressHp),
    fortressMaxHp: world.fortressMaxHp,
    elapsedSeconds: Math.round(world.elapsedSeconds),
  };
  world.phase = 'gameover';
  world.pendingSounds.push(victory ? 'onVictory' : 'onDefeat');
}

function getBuildBonus(world: WorldState, type: BuildingType): number {
  let total = 0;
  for (const p of world.plots) {
    if (p.building && p.building.type === type) {
      total += p.building.level;
    }
  }
  return total;
}

function stepWorker(world: WorldState, actor: CombatActor, def: CharacterDefinition, dt: number): void {
  const orchardBonus = getBuildBonus(world, 'bogbonlik');
  const caravanseraiBonus = getBuildBonus(world, 'karvonsaroy');
  const speed = def.moveSpeed * (1 + orchardBonus * 0.14);
  const carryCap = (def.carryCapacity ?? 12) + caravanseraiBonus * 4;

  // Repair fortress if damaged and worker has no carry
  if (
    world.fortressHp < world.fortressMaxHp * 0.7 &&
    (actor.carryAmount ?? 0) === 0 &&
    actor.workerState !== 'harvesting'
  ) {
    actor.workerState = 'repairing';
  }

  if (actor.workerState === 'repairing') {
    const dx = GATE_X - actor.x;
    const dy = GATE_Y + 18 - actor.y;
    const dist = Math.hypot(dx, dy);
    if (dist > 18) {
      moveToward(actor, GATE_X, GATE_Y + 18, speed, dt);
    } else {
      actor.harvestTimer = (actor.harvestTimer ?? 0) + dt;
      if (actor.harvestTimer >= 1.1) {
        actor.harvestTimer = 0;
        world.fortressHp = Math.min(world.fortressMaxHp, world.fortressHp + 16);
        spawnBurst(world, GATE_X, GATE_Y, 5, '#5eead4', 'spark', 40);
        addFloatingText(world, GATE_X, GATE_Y - 22, '+16 taʼmir', '#5eead4');
        if (world.fortressHp >= world.fortressMaxHp * 0.85) {
          actor.workerState = 'toNode';
        }
      }
    }
    return;
  }

  const targetNode = actor.harvestTarget === 'wood' ? WOOD_NODE : GOLD_NODE;

  if (actor.workerState === 'toNode') {
    const dist = Math.hypot(targetNode.x - actor.x, targetNode.y - actor.y);
    if (dist > 18) {
      moveToward(actor, targetNode.x, targetNode.y, speed, dt);
    } else {
      actor.workerState = 'harvesting';
      actor.harvestTimer = 0;
    }
  } else if (actor.workerState === 'harvesting') {
    actor.harvestTimer = (actor.harvestTimer ?? 0) + dt;
    actor.attackPhase = Math.sin(actor.harvestTimer * 9) > 0 ? 'active' : 'windup';
    if (actor.harvestTimer >= 1.5) {
      actor.carryAmount = carryCap;
      actor.workerState = 'toBase';
      actor.attackPhase = 'idle';
      spawnBurst(
        world,
        targetNode.x,
        targetNode.y,
        4,
        actor.harvestTarget === 'wood' ? '#10b981' : '#fbbf24',
        'spark',
        40
      );
      world.pendingSounds.push(actor.harvestTarget === 'wood' ? 'onChop' : 'onCoin');
    }
  } else {
    // toBase
    const dist = Math.hypot(ARK_X - actor.x, ARK_Y - actor.y);
    if (dist > 26) {
      moveToward(actor, ARK_X, ARK_Y, speed, dt);
    } else {
      const gained = actor.carryAmount ?? carryCap;
      if (actor.harvestTarget === 'wood') {
        world.wood += gained;
        addFloatingText(world, ARK_X + 16, ARK_Y - 24, `+${gained} yog'och`, '#34d399');
      } else {
        world.gold += gained;
        addFloatingText(world, ARK_X - 16, ARK_Y - 24, `+${gained} oltin`, '#fbbf24');
      }
      world.score += Math.round(gained * 0.5);
      actor.carryAmount = 0;
      actor.workerState = 'toNode';
      world.pendingSounds.push('onCoin');
    }
  }
}

function moveToward(actor: CombatActor, tx: number, ty: number, speed: number, dt: number): void {
  const dx = tx - actor.x;
  const dy = ty - actor.y;
  const dist = Math.hypot(dx, dy);
  if (dist < 1) return;
  const step = Math.min(dist, speed * dt);
  actor.vx = (dx / dist) * speed;
  actor.vy = (dy / dist) * speed;
  actor.x += (dx / dist) * step;
  actor.y += (dy / dist) * step;
  if (Math.abs(dx) > 1.5) {
    actor.facing = dx >= 0 ? 1 : -1;
  }
  actor.walkPhase += step * 0.16;
}

function stepCombatant(
  world: WorldState,
  actor: CombatActor,
  def: CharacterDefinition,
  dt: number,
  activeAttackTokens: { count: number }
): void {
  const isEnemy = actor.faction === 'raider';
  const buffMult = (actor.buffTimer ?? 0) > 0 ? 1.3 : 1;
  const speed = def.moveSpeed * ((actor.buffTimer ?? 0) > 0 ? 1.18 : 1);

  // Find Commander aura for allies
  let auraMult = 1;
  if (!isEnemy && actor.role !== 'commander') {
    const cmd = world.actors.find(
      (c) => !c.isDead && c.role === 'commander' && Math.hypot(c.x - actor.x, c.y - actor.y) <= 130
    );
    if (cmd) auraMult = 1.22;
  }

  // Pick nearest opposite-faction alive actor
  let bestTarget: CombatActor | null = null;
  let bestDist = Infinity;
  for (const other of world.actors) {
    if (other.isDead || other.faction === actor.faction) continue;
    // Siege enemies ignore distant allies unless very close
    if (isEnemy && def.enemyBehavior === 'siege') {
      const d = Math.hypot(other.x - actor.x, other.y - actor.y);
      if (d > 58) continue;
    }
    const d = Math.hypot(other.x - actor.x, other.y - actor.y);
    if (d < bestDist) {
      bestDist = d;
      bestTarget = other;
    }
  }

  // Enemy wall/gate targeting if no defender closer
  const distToGate = Math.hypot(GATE_X - actor.x, GATE_Y - actor.y);
  const targetingFortress =
    isEnemy &&
    (def.enemyBehavior === 'siege' || !bestTarget || distToGate < bestDist * 0.85) &&
    distToGate <= Math.max(def.attackRange + 14, 52);

  if (actor.attackTimer > 0) {
    actor.attackTimer = Math.max(0, actor.attackTimer - dt);
  }

  // Handle active windup state
  if (actor.attackPhase === 'windup') {
    actor.windupTimer -= dt;
    if (actor.windupTimer <= 0) {
      actor.attackPhase = 'active';
      actor.attackTimer = def.attackCooldown;
      actor.hasAttackToken = false;
      const dmg = Math.round(def.attack * buffMult * auraMult);

      if (def.attackRange > 85) {
        // Fire projectile
        const tx = bestTarget ? bestTarget.x : GATE_X;
        const ty = bestTarget ? bestTarget.y : GATE_Y;
        const dx = tx - actor.x;
        const dy = ty - actor.y;
        const len = Math.max(1, Math.hypot(dx, dy));
        const projSpeed = 290;
        world.projectiles.push({
          id: world.nextUid++,
          faction: actor.faction,
          x: actor.x,
          y: actor.y - 10,
          vx: (dx / len) * projSpeed,
          vy: (dy / len) * projSpeed,
          damage: dmg,
          life: 1.4,
          color: isEnemy ? '#fb923c' : '#2dd4bf',
        });
        world.pendingSounds.push('onBow');
      } else if (targetingFortress) {
        damageFortress(world, dmg);
        spawnBurst(world, GATE_X, GATE_Y, isEnemy && def.enemyBehavior === 'siege' ? 14 : 6, '#ef4444', 'dust', 70);
        world.pendingSounds.push(def.enemyBehavior === 'siege' ? 'onHeavyHit' : 'onSword');
      } else if (bestTarget && bestDist <= def.attackRange + 20) {
        if (def.splashRadius) {
          for (const enemy of world.actors) {
            if (!enemy.isDead && enemy.faction !== actor.faction) {
              if (Math.hypot(enemy.x - bestTarget.x, enemy.y - bestTarget.y) <= def.splashRadius) {
                damageActor(world, enemy, dmg, actor.role === 'commander');
              }
            }
          }
          spawnBurst(world, bestTarget.x, bestTarget.y, 10, '#fbbf24', 'spark', 75);
        } else {
          damageActor(world, bestTarget, dmg, def.enemyBehavior === 'vanguard');
        }
        world.pendingSounds.push('onSword');
      }
    }
    return;
  }

  if (actor.attackPhase === 'active') {
    actor.attackPhase = 'recovery';
    return;
  }
  if (actor.attackPhase === 'recovery' && actor.attackTimer < def.attackCooldown * 0.55) {
    actor.attackPhase = 'idle';
  }

  // Determine if within range to attack
  if (targetingFortress) {
    if (actor.attackTimer <= 0) {
      if (!isEnemy || activeAttackTokens.count < MAX_CONCURRENT_ATTACK_TOKENS) {
        if (isEnemy) activeAttackTokens.count += 1;
        actor.hasAttackToken = isEnemy;
        actor.attackPhase = 'windup';
        actor.windupMax = def.windupDuration ?? 0.28;
        actor.windupTimer = actor.windupMax;
      }
    }
    return;
  }

  if (bestTarget && bestDist <= def.attackRange) {
    actor.facing = bestTarget.x >= actor.x ? 1 : -1;
    // Kiter policy: if enemy kiter and target too close, backstep slightly
    if (isEnemy && def.enemyBehavior === 'kiter' && bestDist < 78 && actor.attackTimer > 0.25) {
      moveToward(worldFallbackActor(actor), actor.x, Math.max(175, actor.y - 40), speed * 0.75, dt);
      return;
    }

    if (actor.attackTimer <= 0) {
      if (!isEnemy || activeAttackTokens.count < MAX_CONCURRENT_ATTACK_TOKENS) {
        if (isEnemy) activeAttackTokens.count += 1;
        actor.hasAttackToken = isEnemy;
        actor.attackPhase = 'windup';
        actor.windupMax = def.windupDuration ?? 0.16;
        actor.windupTimer = actor.windupMax;
      }
    }
    return;
  }

  // Movement policy
  if (isEnemy) {
    if (bestTarget && def.enemyBehavior !== 'siege' && bestDist < 190) {
      moveToward(actor, bestTarget.x, bestTarget.y, speed, dt);
    } else {
      // March toward Khiva Gate along subtle lane funnel
      const bridgeX = actor.x < WORLD_W / 2 ? 128 : 322;
      if (actor.y < 420) {
        moveToward(actor, bridgeX, 445, speed, dt);
      } else {
        moveToward(actor, GATE_X, GATE_Y - 12, speed, dt);
      }
    }
  } else {
    // Khiva Ally movement
    if (bestTarget && (actor.role === 'commander' ? bestDist < 180 : bestDist < 240)) {
      moveToward(actor, bestTarget.x, bestTarget.y, speed, dt);
    } else {
      const homeX = actor.rallyX ?? (actor.role === 'commander' ? 225 : 155 + ((actor.uid * 47) % 140));
      const homeY = actor.rallyY ?? (actor.role === 'commander' ? 495 : 535 + ((actor.uid * 29) % 65));
      if (Math.hypot(homeX - actor.x, homeY - actor.y) > 10) {
        moveToward(actor, homeX, homeY, speed, dt);
      }
    }
  }
}

function worldFallbackActor(a: CombatActor): CombatActor {
  return a;
}

function stepBuildings(world: WorldState, dt: number): void {
  for (const plot of world.plots) {
    const b = plot.building;
    if (!b) continue;
    if (b.flashTimer > 0) b.flashTimer = Math.max(0, b.flashTimer - dt);
    if (b.buildAnimTimer > 0) b.buildAnimTimer = Math.max(0, b.buildAnimTimer - dt);

    b.cooldownTimer -= dt;
    if (b.cooldownTimer > 0) continue;

    if (b.type === 'karvonsaroy') {
      b.cooldownTimer = 4.2;
      const gain = 7 + b.level * 5;
      world.gold += gain;
      world.score += 5;
      addFloatingText(world, plot.x, plot.y - 20, `+${gain} oltin`, '#fbbf24');
    } else if (b.type === 'bogbonlik') {
      b.cooldownTimer = 4.2;
      const gain = 7 + b.level * 5;
      world.wood += gain;
      world.score += 5;
      addFloatingText(world, plot.x, plot.y - 20, `+${gain} yog'och`, '#34d399');
    } else if (b.type === 'sipohxona') {
      b.cooldownTimer = Math.max(11, 20 - b.level * 3);
      const allies = world.actors.filter((a) => !a.isDead && a.faction === 'khiva' && a.role === 'warrior');
      if (allies.length < 14) {
        spawnActor(world, 'qilichboz', plot.x, plot.y - 30);
        addFloatingText(world, plot.x, plot.y - 22, "Ko'ngilli sipoh!", '#5eead4');
      }
    } else if (b.type === 'burj') {
      // Watchtower fires at nearest enemy within 255px
      let nearest: CombatActor | null = null;
      let minD = 255 + b.level * 25;
      for (const a of world.actors) {
        if (a.isDead || a.faction !== 'raider') continue;
        const d = Math.hypot(a.x - plot.x, a.y - plot.y);
        if (d < minD) {
          minD = d;
          nearest = a;
        }
      }
      if (nearest) {
        b.cooldownTimer = Math.max(0.55, 1.05 - b.level * 0.14);
        const dx = nearest.x - plot.x;
        const dy = nearest.y - (plot.y - 24);
        const len = Math.max(1, Math.hypot(dx, dy));
        const speed = 340;
        world.projectiles.push({
          id: world.nextUid++,
          faction: 'khiva',
          x: plot.x,
          y: plot.y - 24,
          vx: (dx / len) * speed,
          vy: (dy / len) * speed,
          damage: 18 + b.level * 8,
          life: 1.2,
          color: '#14b8a6',
          isHeavy: true,
        });
        world.pendingSounds.push('onBow');
      } else {
        b.cooldownTimer = 0.25;
      }
    }
  }
}

export function stepWorld(world: WorldState, rawDt: number): void {
  const clampedDt = Math.min(rawDt, 0.05);
  if (world.phase !== 'playing') return;

  const dt = clampedDt * world.speedMultiplier;
  world.time += dt;

  // Smooth ghost HP bar decay & screen trauma
  if (world.fortressGhostHp > world.fortressHp) {
    world.fortressGhostHp = Math.max(world.fortressHp, world.fortressGhostHp - 110 * clampedDt);
  } else {
    world.fortressGhostHp = world.fortressHp;
  }
  if (world.fortressFlashTimer > 0) {
    world.fortressFlashTimer = Math.max(0, world.fortressFlashTimer - clampedDt);
  }
  world.trauma = Math.max(0, world.trauma - 1.8 * clampedDt);

  // Update particles & floating texts even during hitstop
  for (const p of world.particles) {
    if (!p.active) continue;
    p.life -= clampedDt;
    if (p.life <= 0) {
      p.active = false;
      continue;
    }
    if (p.kind !== 'ring') {
      p.x += p.vx * clampedDt;
      p.y += p.vy * clampedDt;
      p.vy += 65 * clampedDt;
    } else {
      p.size += 180 * clampedDt;
    }
  }

  for (let i = world.floatingTexts.length - 1; i >= 0; i--) {
    const ft = world.floatingTexts[i];
    ft.life -= clampedDt;
    ft.y += ft.vy * clampedDt;
    if (ft.life <= 0) {
      world.floatingTexts.splice(i, 1);
    }
  }

  if (world.rallyMarker) {
    world.rallyMarker.timer -= clampedDt;
    if (world.rallyMarker.timer <= 0) world.rallyMarker = null;
  }

  if (world.hitstopTimer > 0) {
    world.hitstopTimer = Math.max(0, world.hitstopTimer - clampedDt);
    return;
  }

  world.elapsedSeconds += dt;

  // Cooldowns
  for (const key of Object.keys(world.trainCooldowns)) {
    if (world.trainCooldowns[key] > 0) {
      world.trainCooldowns[key] = Math.max(0, world.trainCooldowns[key] - dt);
    }
  }
  if (world.commanderSkillCooldown > 0) {
    world.commanderSkillCooldown = Math.max(0, world.commanderSkillCooldown - dt);
  }

  // Wave lifecycle
  if (world.waveState === 'preparing') {
    world.waveTimer -= dt;
    if (world.waveTimer <= 0) {
      startWave(world);
    }
  } else if (world.waveState === 'active') {
    if (world.spawnQueue.length > 0) {
      world.spawnTimer -= dt;
      if (world.spawnTimer <= 0) {
        const entry = world.spawnQueue.shift()!;
        const laneX = 85 + ((world.nextUid * 97) % (WORLD_W - 170));
        spawnActor(world, entry.defId, laneX, 145);
        world.spawnTimer = entry.delay;
      }
    } else {
      const aliveEnemies = world.actors.some((a) => !a.isDead && a.faction === 'raider');
      if (!aliveEnemies) {
        if (world.wave >= world.totalWaves) {
          finishGame(world, true);
          return;
        }
        world.wave += 1;
        world.waveState = 'preparing';
        world.waveTimer = 11;
        world.gold += 55;
        world.wood += 30;
        addFloatingText(world, WORLD_W / 2, 340, "To'lqin qaytarildi! +55 oltin", '#34d399');
        world.pendingSounds.push('onCoin');
      }
    }
  }

  // Buildings
  stepBuildings(world, dt);

  // Actors
  const activeAttackTokens = {
    count: world.actors.filter((a) => !a.isDead && a.faction === 'raider' && a.hasAttackToken).length,
  };

  for (let i = world.actors.length - 1; i >= 0; i--) {
    const actor = world.actors[i];
    // Spring squash/stretch back to 1
    actor.scaleX += (1 - actor.scaleX) * Math.min(1, dt * 14);
    actor.scaleY += (1 - actor.scaleY) * Math.min(1, dt * 14);
    if (actor.flashTimer > 0) actor.flashTimer = Math.max(0, actor.flashTimer - dt);
    if ((actor.buffTimer ?? 0) > 0) actor.buffTimer = Math.max(0, (actor.buffTimer ?? 0) - dt);

    if (actor.isDead) {
      actor.koTimer -= dt;
      if (actor.koTimer <= 0) {
        world.actors.splice(i, 1);
      }
      continue;
    }

    const def = world.registry.get(actor.defId);
    if (!def) continue;

    if (actor.role === 'worker') {
      stepWorker(world, actor, def, dt);
    } else {
      stepCombatant(world, actor, def, dt, activeAttackTokens);
    }
  }

  // Projectiles
  for (let i = world.projectiles.length - 1; i >= 0; i--) {
    const proj = world.projectiles[i];
    proj.life -= dt;
    proj.x += proj.vx * dt;
    proj.y += proj.vy * dt;

    let hit = false;
    for (const target of world.actors) {
      if (target.isDead || target.faction === proj.faction) continue;
      if (Math.hypot(target.x - proj.x, target.y - proj.y) <= 18) {
        damageActor(world, target, proj.damage, proj.isHeavy);
        spawnBurst(world, proj.x, proj.y, 4, proj.color, 'spark', 45);
        hit = true;
        break;
      }
    }

    if (!hit && proj.faction === 'raider' && Math.hypot(GATE_X - proj.x, GATE_Y - proj.y) <= 26) {
      damageFortress(world, proj.damage);
      spawnBurst(world, proj.x, proj.y, 4, '#ef4444', 'dust', 45);
      hit = true;
    }

    if (hit || proj.life <= 0) {
      world.projectiles.splice(i, 1);
    }
  }
}

export function getHudSnapshot(world: WorldState): HudSnapshot {
  const selectedPlot = world.selectedPlotId
    ? world.plots.find((p) => p.id === world.selectedPlotId) ?? null
    : null;
  const commander = world.actors.find((a) => !a.isDead && a.role === 'commander');

  return {
    phase: world.phase,
    gold: Math.round(world.gold),
    wood: Math.round(world.wood),
    fortressHp: Math.round(world.fortressHp),
    fortressMaxHp: world.fortressMaxHp,
    fortressGhostHp: Math.round(world.fortressGhostHp),
    wave: world.wave,
    totalWaves: world.totalWaves,
    waveState: world.waveState,
    waveTimer: Math.ceil(world.waveTimer),
    score: Math.round(world.score),
    bestScore: Math.round(world.bestScore),
    enemiesDefeated: world.enemiesDefeated,
    unitCount: world.actors.filter((a) => !a.isDead && a.faction === 'khiva' && a.role !== 'worker').length,
    workerCount: world.actors.filter((a) => !a.isDead && a.role === 'worker').length,
    commanderCooldown:
      world.commanderSkillCooldown >= 1
        ? Math.ceil(world.commanderSkillCooldown)
        : Number(world.commanderSkillCooldown.toFixed(1)),
    commanderMaxCooldown: world.commanderSkillMaxCooldown,
    commanderAlive: Boolean(commander),
    selectedPlotId: world.selectedPlotId,
    selectedPlotBuilding: selectedPlot?.building ? { ...selectedPlot.building } : null,
    trainCooldowns: { ...world.trainCooldowns },
    speedMultiplier: world.speedMultiplier,
    outcome: world.outcome ? { ...world.outcome } : null,
  };
}
