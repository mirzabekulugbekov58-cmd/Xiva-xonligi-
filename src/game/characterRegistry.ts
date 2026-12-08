import type { BuildingBlueprint, BuildingType, CharacterDefinition, CharacterRole } from './types';

export const CUSTOM_CHARS_STORAGE_KEY = 'xiva_qalasi_custom_characters_v1';

export const BUILDING_BLUEPRINTS: Record<BuildingType, BuildingBlueprint> = {
  karvonsaroy: {
    type: 'karvonsaroy',
    name: 'Karvonsaroy',
    shortDesc: '+Oltin daromad va ishchi yuki',
    goldCost: 70,
    woodCost: 45,
    maxHp: 220,
    accentColor: '#f59e0b',
  },
  bogbonlik: {
    type: 'bogbonlik',
    name: "Bog'bonlik",
    shortDesc: "+Yog'och hosili va ishchi tezligi",
    goldCost: 55,
    woodCost: 35,
    maxHp: 200,
    accentColor: '#10b981',
  },
  sipohxona: {
    type: 'sipohxona',
    name: 'Sipohxona',
    shortDesc: "Tez yollash va ko'ngilli sipoh",
    goldCost: 90,
    woodCost: 65,
    maxHp: 260,
    accentColor: '#06b6d4',
  },
  burj: {
    type: 'burj',
    name: 'Burj Minorasi',
    shortDesc: "Dushmanga o'q uzuvchi qal'a burji",
    goldCost: 85,
    woodCost: 60,
    maxHp: 300,
    accentColor: '#14b8a6',
  },
};

export const BUILTIN_CHARACTERS: CharacterDefinition[] = [
  {
    id: 'ishchi',
    name: 'Ishchi',
    title: "Bog'bon va konchi",
    role: 'worker',
    faction: 'khiva',
    maxHp: 75,
    attack: 6,
    attackRange: 26,
    attackCooldown: 1.1,
    moveSpeed: 64,
    goldCost: 35,
    woodCost: 0,
    trainCooldown: 2.2,
    carryCapacity: 12,
    visual: {
      robeColor: '#b45309',
      trimColor: '#fde68a',
      skinColor: '#e2b488',
      headgear: 'turban',
      weapon: 'pickaxe',
      scale: 0.94,
    },
  },
  {
    id: 'qilichboz',
    name: 'Qilichboz',
    title: "Xiva qal'a posboni",
    role: 'warrior',
    faction: 'khiva',
    maxHp: 155,
    attack: 22,
    attackRange: 30,
    attackCooldown: 0.85,
    moveSpeed: 58,
    goldCost: 50,
    woodCost: 15,
    trainCooldown: 2.8,
    visual: {
      robeColor: '#0f766e',
      trimColor: '#fbbf24',
      skinColor: '#e2b488',
      headgear: 'helmet',
      weapon: 'shamshir',
      hasShield: true,
      scale: 1.0,
    },
  },
  {
    id: 'kamonchi',
    name: 'Kamonchi',
    title: "Voha mergani",
    role: 'warrior',
    faction: 'khiva',
    maxHp: 95,
    attack: 18,
    attackRange: 175,
    attackCooldown: 1.15,
    moveSpeed: 62,
    goldCost: 60,
    woodCost: 35,
    trainCooldown: 3.0,
    visual: {
      robeColor: '#115e59',
      trimColor: '#5eead4',
      skinColor: '#deb084',
      headgear: 'telpak',
      weapon: 'bow',
      scale: 0.98,
    },
  },
  {
    id: 'sarkarda',
    name: 'Sarkarda',
    title: "Xonlik qo'mondoni",
    role: 'commander',
    faction: 'khiva',
    maxHp: 340,
    attack: 36,
    attackRange: 38,
    attackCooldown: 0.8,
    moveSpeed: 68,
    goldCost: 130,
    woodCost: 50,
    trainCooldown: 8.0,
    splashRadius: 65,
    visual: {
      robeColor: '#991b1b',
      trimColor: '#f59e0b',
      skinColor: '#e2b488',
      headgear: 'crown',
      weapon: 'shamshir',
      hasShield: true,
      scale: 1.22,
    },
  },
  // Enemy archetypes
  {
    id: 'bosqinchi',
    name: 'Bosqinchi',
    title: 'Sahro chavandoz piyodasi',
    role: 'enemy',
    faction: 'raider',
    maxHp: 85,
    attack: 12,
    attackRange: 28,
    attackCooldown: 0.95,
    moveSpeed: 68,
    goldCost: 0,
    woodCost: 0,
    trainCooldown: 0,
    enemyBehavior: 'rusher',
    windupDuration: 0.25,
    visual: {
      robeColor: '#451a03',
      trimColor: '#ef4444',
      skinColor: '#d9a477',
      headgear: 'bandana',
      weapon: 'shamshir',
      scale: 0.96,
    },
  },
  {
    id: 'sahro_kamonchisi',
    name: 'Sahro Kamonchisi',
    title: "Uzoqdan o'q uzuvchi",
    role: 'enemy',
    faction: 'raider',
    maxHp: 72,
    attack: 15,
    attackRange: 170,
    attackCooldown: 1.55,
    moveSpeed: 54,
    goldCost: 0,
    woodCost: 0,
    trainCooldown: 0,
    enemyBehavior: 'kiter',
    windupDuration: 0.45,
    visual: {
      robeColor: '#3f2e21',
      trimColor: '#fb923c',
      skinColor: '#d9a477',
      headgear: 'turban',
      weapon: 'bow',
      scale: 0.95,
    },
  },
  {
    id: 'temir_nayzachi',
    name: 'Temir Nayzachi',
    title: "Qalqonli og'ir jangchi",
    role: 'enemy',
    faction: 'raider',
    maxHp: 210,
    attack: 24,
    attackRange: 34,
    attackCooldown: 1.25,
    moveSpeed: 42,
    goldCost: 0,
    woodCost: 0,
    trainCooldown: 0,
    enemyBehavior: 'vanguard',
    windupDuration: 0.48,
    visual: {
      robeColor: '#334155',
      trimColor: '#f87171',
      skinColor: '#cfa07a',
      headgear: 'helmet',
      weapon: 'spear',
      hasShield: true,
      scale: 1.12,
    },
  },
  {
    id: 'manjaniq',
    name: 'Devor Buzuvchi',
    title: "Qal'a darvozasiga zarba",
    role: 'enemy',
    faction: 'raider',
    maxHp: 460,
    attack: 48,
    attackRange: 44,
    attackCooldown: 1.85,
    moveSpeed: 30,
    goldCost: 0,
    woodCost: 0,
    trainCooldown: 0,
    enemyBehavior: 'siege',
    windupDuration: 0.65,
    splashRadius: 55,
    visual: {
      robeColor: '#27272a',
      trimColor: '#dc2626',
      skinColor: '#c9936d',
      headgear: 'telpak',
      weapon: 'ram',
      scale: 1.38,
    },
  },
];

export function loadCustomCharacters(): CharacterDefinition[] {
  if (typeof window === 'undefined' || !window.localStorage) {
    return [];
  }
  try {
    const raw = window.localStorage.getItem(CUSTOM_CHARS_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter((c): c is CharacterDefinition => validateCharacterInput(c).valid);
  } catch {
    return [];
  }
}

export function saveCustomCharacters(customChars: CharacterDefinition[]): void {
  if (typeof window === 'undefined' || !window.localStorage) {
    return;
  }
  window.localStorage.setItem(CUSTOM_CHARS_STORAGE_KEY, JSON.stringify(customChars));
}

export function getMergedCharacterRegistry(customChars: CharacterDefinition[]): CharacterDefinition[] {
  const map = new Map<string, CharacterDefinition>();
  for (const ch of BUILTIN_CHARACTERS) {
    map.set(ch.id, ch);
  }
  for (const ch of customChars) {
    map.set(ch.id, { ...ch, isCustom: true });
  }
  return Array.from(map.values());
}

export function getRecruitableCharacters(registry: CharacterDefinition[]): CharacterDefinition[] {
  return registry.filter((c) => c.faction === 'khiva');
}

export function validateCharacterInput(
  input: Partial<CharacterDefinition>
): { valid: boolean; error?: string } {
  if (!input.name || input.name.trim().length < 2) {
    return { valid: false, error: "Personaj nomi kamida 2 ta harfdan iborat bo'lishi kerak." };
  }
  const validRoles: CharacterRole[] = ['worker', 'warrior', 'commander', 'enemy'];
  if (!input.role || !validRoles.includes(input.role)) {
    return { valid: false, error: "Personaj turi noto'g'ri." };
  }
  if (typeof input.maxHp !== 'number' || input.maxHp < 20 || input.maxHp > 2000) {
    return { valid: false, error: "Jon (HP) 20 dan 2000 gacha bo'lishi kerak." };
  }
  if (typeof input.attack !== 'number' || input.attack < 1 || input.attack > 300) {
    return { valid: false, error: "Hujum kuchi 1 dan 300 gacha bo'lishi kerak." };
  }
  if (typeof input.moveSpeed !== 'number' || input.moveSpeed < 15 || input.moveSpeed > 180) {
    return { valid: false, error: "Tezlik 15 dan 180 gacha bo'lishi kerak." };
  }
  if (!input.visual || !input.visual.robeColor || !input.visual.weapon) {
    return { valid: false, error: "Ko'rinish sozlamalari to'liq emas." };
  }
  return { valid: true };
}

export function createCustomCharacterDefinition(params: {
  name: string;
  title: string;
  role: CharacterRole;
  maxHp: number;
  attack: number;
  moveSpeed: number;
  attackRange: number;
  goldCost: number;
  woodCost: number;
  robeColor: string;
  trimColor: string;
  headgear: CharacterDefinition['visual']['headgear'];
  weapon: CharacterDefinition['visual']['weapon'];
  hasShield: boolean;
  spriteDataUrl?: string;
  spriteFrames?: number;
}): CharacterDefinition {
  const cleanSlug = params.name
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '_')
    .replace(/^_+|_+$/g, '');
  const id = `custom_${cleanSlug || 'unit'}_${Date.now().toString(36)}`;
  const isEnemy = params.role === 'enemy';

  return {
    id,
    name: params.name.trim(),
    title: params.title.trim() || (isEnemy ? 'Yangi dushman' : "Xiva qo'shini"),
    role: params.role,
    faction: isEnemy ? 'raider' : 'khiva',
    maxHp: Math.round(params.maxHp),
    attack: Math.round(params.attack),
    attackRange: Math.round(params.attackRange),
    attackCooldown: params.weapon === 'bow' ? 1.15 : 0.9,
    moveSpeed: Math.round(params.moveSpeed),
    goldCost: isEnemy ? 0 : Math.max(15, Math.round(params.goldCost)),
    woodCost: isEnemy ? 0 : Math.max(0, Math.round(params.woodCost)),
    trainCooldown: params.role === 'commander' ? 7.0 : 2.8,
    enemyBehavior: isEnemy
      ? params.attackRange > 90
        ? 'kiter'
        : params.maxHp >= 250
          ? 'siege'
          : 'rusher'
      : undefined,
    windupDuration: isEnemy ? 0.35 : undefined,
    splashRadius: params.role === 'commander' ? 60 : undefined,
    carryCapacity: params.role === 'worker' ? 14 : undefined,
    visual: {
      robeColor: params.robeColor,
      trimColor: params.trimColor,
      skinColor: '#e2b488',
      headgear: params.headgear,
      weapon: params.weapon,
      hasShield: params.hasShield,
      scale: params.role === 'commander' ? 1.18 : 1.0,
      spriteDataUrl: params.spriteDataUrl || undefined,
      spriteFrames: params.spriteFrames && params.spriteFrames > 1 ? params.spriteFrames : 1,
    },
    isCustom: true,
  };
}
