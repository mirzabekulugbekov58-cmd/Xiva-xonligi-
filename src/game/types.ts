export type GamePhase = 'title' | 'playing' | 'paused' | 'gameover';

export type CharacterRole = 'worker' | 'warrior' | 'commander' | 'enemy';
export type Faction = 'khiva' | 'raider';

export type WeaponStyle = 'pickaxe' | 'shamshir' | 'bow' | 'spear' | 'mace' | 'ram';
export type HeadgearStyle = 'telpak' | 'turban' | 'helmet' | 'crown' | 'bandana';
export type EnemyBehavior = 'rusher' | 'kiter' | 'vanguard' | 'siege';

export interface CharacterVisualConfig {
  robeColor: string;
  trimColor: string;
  skinColor: string;
  headgear: HeadgearStyle;
  weapon: WeaponStyle;
  hasShield?: boolean;
  scale?: number;
  /** Optional custom 2D PNG/SVG sprite image or horizontal sprite sheet */
  spriteDataUrl?: string;
  spriteFrames?: number;
}

export interface CharacterDefinition {
  id: string;
  name: string;
  title: string;
  role: CharacterRole;
  faction: Faction;
  maxHp: number;
  attack: number;
  attackRange: number;
  attackCooldown: number;
  moveSpeed: number;
  goldCost: number;
  woodCost: number;
  trainCooldown: number;
  /** For enemies, governs movement & windup behavior */
  enemyBehavior?: EnemyBehavior;
  /** Windup duration before heavy attack hits (seconds) */
  windupDuration?: number;
  /** Splash radius for commander / siege units */
  splashRadius?: number;
  /** Carry capacity for workers */
  carryCapacity?: number;
  visual: CharacterVisualConfig;
  isCustom?: boolean;
}

export type BuildingType = 'karvonsaroy' | 'bogbonlik' | 'sipohxona' | 'burj';

export interface BuildingBlueprint {
  type: BuildingType;
  name: string;
  shortDesc: string;
  goldCost: number;
  woodCost: number;
  maxHp: number;
  accentColor: string;
}

export interface BuildPlot {
  id: string;
  x: number;
  y: number;
  label: string;
  zone: 'wall' | 'courtyard';
  building: BuildingInstance | null;
}

export interface BuildingInstance {
  type: BuildingType;
  level: number;
  hp: number;
  maxHp: number;
  cooldownTimer: number;
  flashTimer: number;
  buildAnimTimer: number;
}

export type AttackPhase = 'idle' | 'windup' | 'active' | 'recovery';

export interface CombatActor {
  uid: number;
  defId: string;
  faction: Faction;
  role: CharacterRole;
  x: number;
  y: number;
  vx: number;
  vy: number;
  hp: number;
  maxHp: number;
  facing: number; // 1 = right, -1 = left
  walkPhase: number;
  scaleX: number;
  scaleY: number;
  flashTimer: number;
  attackTimer: number;
  attackPhase: AttackPhase;
  windupTimer: number;
  windupMax: number;
  hasAttackToken: boolean;
  targetUid: number | null;
  koTimer: number; // > 0 when dying (0.35s topple/fade)
  isDead: boolean;
  // Worker specific
  workerState?: 'toNode' | 'harvesting' | 'toBase' | 'repairing';
  harvestTarget?: 'gold' | 'wood';
  carryAmount?: number;
  harvestTimer?: number;
  // Commander specific
  rallyX?: number;
  rallyY?: number;
  buffTimer?: number;
}

export interface Projectile {
  id: number;
  faction: Faction;
  x: number;
  y: number;
  vx: number;
  vy: number;
  damage: number;
  life: number;
  color: string;
  isHeavy?: boolean;
}

export interface Particle {
  active: boolean;
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  life: number;
  maxLife: number;
  color: string;
  kind: 'dust' | 'spark' | 'blood' | 'leaf' | 'ring';
}

export interface FloatingText {
  id: number;
  x: number;
  y: number;
  vy: number;
  text: string;
  color: string;
  life: number;
  maxLife: number;
}

export interface RunOutcomeSnapshot {
  victory: boolean;
  waveReached: number;
  totalWaves: number;
  score: number;
  bestScore: number;
  enemiesDefeated: number;
  fortressHp: number;
  fortressMaxHp: number;
  elapsedSeconds: number;
}

export interface HudSnapshot {
  phase: GamePhase;
  gold: number;
  wood: number;
  fortressHp: number;
  fortressMaxHp: number;
  fortressGhostHp: number;
  wave: number;
  totalWaves: number;
  waveState: 'preparing' | 'active' | 'cleared';
  waveTimer: number;
  score: number;
  bestScore: number;
  enemiesDefeated: number;
  unitCount: number;
  workerCount: number;
  commanderCooldown: number;
  commanderMaxCooldown: number;
  commanderAlive: boolean;
  selectedPlotId: string | null;
  selectedPlotBuilding: BuildingInstance | null;
  trainCooldowns: Record<string, number>;
  speedMultiplier: 1 | 2;
  outcome: RunOutcomeSnapshot | null;
}
