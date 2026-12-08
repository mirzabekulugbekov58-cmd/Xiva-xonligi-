import test from 'node:test';
import assert from 'node:assert/strict';
import {
  BUILTIN_CHARACTERS,
  createCustomCharacterDefinition,
  getMergedCharacterRegistry,
  validateCharacterInput,
} from './characterRegistry';
import {
  buildOnPlot,
  createWorldState,
  damageFortress,
  getHudSnapshot,
  rallyCommander,
  recruitUnit,
  startNextWaveEarly,
  stepWorld,
  triggerCommanderSkill,
  upgradePlot,
} from './simulation';

test('modular character registry validates and merges custom 2D characters', () => {
  const invalid = validateCharacterInput({ name: 'A', role: 'warrior', maxHp: 100, attack: 10, moveSpeed: 50 });
  assert.equal(invalid.valid, false);

  const custom = createCustomCharacterDefinition({
    name: 'Baxodir',
    title: 'Qalqonli bahodir',
    role: 'warrior',
    maxHp: 210,
    attack: 28,
    moveSpeed: 56,
    attackRange: 34,
    goldCost: 75,
    woodCost: 25,
    robeColor: '#0f766e',
    trimColor: '#fbbf24',
    headgear: 'helmet',
    weapon: 'mace',
    hasShield: true,
  });

  const merged = getMergedCharacterRegistry([custom]);
  assert.equal(merged.length, BUILTIN_CHARACTERS.length + 1);
  assert.equal(merged.find((c) => c.id === custom.id)?.isCustom, true);
});

test('game survives initial idle seconds and workers gather resources automatically', () => {
  const world = createWorldState(BUILTIN_CHARACTERS, 'playing');
  const startGold = world.gold;
  const startWood = world.wood;

  // Simulate 10 seconds with dt clamped
  for (let i = 0; i < 600; i++) {
    stepWorld(world, 1 / 60);
  }

  assert.equal(world.phase, 'playing');
  assert.ok(world.fortressHp > 0);
  assert.ok(world.gold >= startGold || world.wood >= startWood, 'workers should gather resources');
});

test('building and upgrading on a plot deducts resources and boosts state', () => {
  const world = createWorldState(BUILTIN_CHARACTERS, 'playing');
  world.gold = 400;
  world.wood = 400;

  const built = buildOnPlot(world, 'wall_left', 'burj');
  assert.equal(built.ok, true);
  assert.equal(world.plots[0].building?.type, 'burj');
  assert.equal(world.plots[0].building?.level, 1);

  const upgraded = upgradePlot(world, 'wall_left');
  assert.equal(upgraded.ok, true);
  assert.equal(world.plots[0].building?.level, 2);
});

test('recruiting custom and built-in units spawns them and enforces cooldown', () => {
  const custom = createCustomCharacterDefinition({
    name: 'Olovli Nayzachi',
    title: 'Maxsus jangchi',
    role: 'warrior',
    maxHp: 160,
    attack: 25,
    moveSpeed: 60,
    attackRange: 35,
    goldCost: 40,
    woodCost: 10,
    robeColor: '#991b1b',
    trimColor: '#fbbf24',
    headgear: 'telpak',
    weapon: 'spear',
    hasShield: false,
  });

  const world = createWorldState(getMergedCharacterRegistry([custom]), 'playing');
  const initialCount = world.actors.length;

  const res = recruitUnit(world, custom.id);
  assert.equal(res.ok, true);
  assert.equal(world.actors.length, initialCount + 1);

  // Immediate second recruit blocked by trainCooldown
  const res2 = recruitUnit(world, custom.id);
  assert.equal(res2.ok, false);
});

test('commander rally, shockwave skill, early wave start, and defeat condition work', () => {
  const world = createWorldState(BUILTIN_CHARACTERS, 'playing');
  assert.equal(rallyCommander(world, 210, 380), true);
  assert.equal(triggerCommanderSkill(world), true);
  assert.equal(triggerCommanderSkill(world), false); // on cooldown

  assert.equal(startNextWaveEarly(world), true);
  assert.equal(world.waveState, 'active');

  damageFortress(world, 9999);
  const hud = getHudSnapshot(world);
  assert.equal(hud.phase, 'gameover');
  assert.equal(hud.outcome?.victory, false);
  assert.equal(hud.fortressHp, 0);
});
