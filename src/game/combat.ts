import { ANIMATIONS, getFramePhase } from './animations';
import {
  ARENA_LEFT,
  ARENA_RIGHT,
  DASH_SPEED,
  GEAR,
  GRAVITY,
  GROUND_Y,
  JUMP_VELOCITY,
  RUN_SPEED,
  WALK_SPEED,
  WEAPONS,
} from './constants';
import { computeSkeleton, getAttackHitbox, getHurtbox } from './renderer';
import { soundFX } from './sound';
import {
  AnimationName,
  DustPuff,
  FighterState,
  FloatingText,
  OpponentConfig,
  Projectile,
  SaveData,
  StarburstEffect,
} from './types';

export interface InputState {
  left: boolean;
  right: boolean;
  up: boolean;
  down: boolean;
  block: boolean;
  sprint: boolean;
  lightAttackPressed: boolean;
  heavyAttackPressed: boolean;
  swingPressed: boolean;
  grabPressed: boolean;
  magicPressed: boolean;
  dashPressed: boolean;
}

export interface BattleWorld {
  player: FighterState;
  enemy: FighterState;
  projectiles: Projectile[];
  starbursts: StarburstEffect[];
  dustPuffs: DustPuff[];
  floatingTexts: FloatingText[];
  hitstopFrames: number;
  screenFlashAlpha: number;
  shakeAmount: number;
  nextEntityId: number;
  timeSec: number;
  roundOver: boolean;
  winner: 'player' | 'enemy' | null;
  victoryTimer: number;
  coinsEarnedThisFight: number;
}

const ATTACK_ANIMS: Set<AnimationName> = new Set([
  'punch',
  'weaponSwing',
  'kick',
  'highKick',
  'lowSweep',
  'uppercut',
  'jumpKick',
  'throwGrab',
  'magic',
]);

export function createPlayerFighter(save: SaveData): FighterState {
  const weapon = WEAPONS.find((w) => w.id === save.equippedWeapon) || WEAPONS[0];
  let maxHp = 130;
  let damageReduction = 0;
  let speedMultiplier = 1;
  let staminaRegenMultiplier = 1;
  let damageMultiplier = 1;
  const accessories: FighterState['accessories'] = {};

  for (const gearId of save.equippedGear) {
    const g = GEAR.find((item) => item.id === gearId);
    if (!g) continue;
    maxHp += g.maxHpBonus;
    damageReduction += g.damageReduction;
    speedMultiplier += g.speedBonus;
    staminaRegenMultiplier += g.staminaRegenBonus;
    damageMultiplier += g.attackBonus;
    accessories[g.slot] = g.color;
  }

  return {
    id: 'player',
    name: 'Challenger',
    color: '#111111', // Player is always BLACK
    x: 260,
    y: 0,
    vx: 0,
    vy: 0,
    facing: 1,
    scale: 1,
    hp: maxHp,
    maxHp,
    stamina: 100,
    maxStamina: 100,
    anim: 'idle',
    animFrame: 0,
    animTime: 0,
    hasHitThisAttack: false,
    hitstunFrames: 0,
    blockstunFrames: 0,
    invulnerableFrames: 0,
    isBlocking: false,
    isDucking: false,
    grounded: true,
    wasGrounded: true,
    jumpPeakReached: false,
    weapon,
    accessories,
    damageMultiplier,
    damageReduction: Math.min(0.45, damageReduction),
    speedMultiplier,
    staminaRegenMultiplier,
    trail: [],
    comboCount: 0,
    aiCooldown: 0,
    aiDecisionTimer: 0,
    aiDesiredAction: 'idle',
  };
}

export function createEnemyFighter(config: OpponentConfig): FighterState {
  const weapon = WEAPONS.find((w) => w.id === config.weaponId) || WEAPONS[0];
  const accessories: FighterState['accessories'] = {};
  if (config.accessory === 'headband') {
    accessories.headband = config.accessoryColor || '#FACC15';
  } else if (config.accessory === 'cape') {
    accessories.cape = config.accessoryColor || '#FACC15';
  } else if (config.accessory === 'armor') {
    accessories.armor = config.accessoryColor || '#E2E8F0';
  } else if (config.accessory === 'crownCape') {
    accessories.cape = config.accessoryColor || '#FACC15';
    accessories.headband = '#FFFFFF';
    accessories.armor = '#FACC15';
  }

  return {
    id: 'enemy',
    name: config.name,
    color: config.color,
    x: 700,
    y: 0,
    vx: 0,
    vy: 0,
    facing: -1,
    scale: config.scale,
    hp: config.maxHp,
    maxHp: config.maxHp,
    stamina: 100,
    maxStamina: 100,
    anim: 'idle',
    animFrame: 0,
    animTime: 0,
    hasHitThisAttack: false,
    hitstunFrames: 0,
    blockstunFrames: 0,
    invulnerableFrames: 0,
    isBlocking: false,
    isDucking: false,
    grounded: true,
    wasGrounded: true,
    jumpPeakReached: false,
    weapon,
    accessories,
    damageMultiplier: config.damageMultiplier,
    damageReduction: config.isBoss ? 0.08 : 0,
    speedMultiplier: config.isBoss ? 1.04 : 0.96,
    staminaRegenMultiplier: 1.05,
    trail: [],
    comboCount: 0,
    aiCooldown: 0.4,
    aiDecisionTimer: 0.25,
    aiDesiredAction: 'approach',
  };
}

export function createBattleWorld(save: SaveData, opponent: OpponentConfig): BattleWorld {
  return {
    player: createPlayerFighter(save),
    enemy: createEnemyFighter(opponent),
    projectiles: [],
    starbursts: [],
    dustPuffs: [],
    floatingTexts: [],
    hitstopFrames: 0,
    screenFlashAlpha: 0,
    shakeAmount: 0,
    nextEntityId: 1,
    timeSec: 0,
    roundOver: false,
    winner: null,
    victoryTimer: 0,
    coinsEarnedThisFight: 0,
  };
}

function setAnimation(fighter: FighterState, next: AnimationName, forceReset = false) {
  if (fighter.anim !== next || forceReset) {
    fighter.anim = next;
    fighter.animTime = 0;
    fighter.animFrame = 0;
    fighter.hasHitThisAttack = false;
  }
}

function spawnDust(world: BattleWorld, x: number, y: number, count = 4, color = 'rgba(255,255,255,0.75)') {
  for (let i = 0; i < count; i++) {
    world.dustPuffs.push({
      id: world.nextEntityId++,
      x: x + (Math.random() - 0.5) * 26,
      y: y - Math.random() * 8,
      vx: (Math.random() - 0.5) * 110,
      vy: -20 - Math.random() * 45,
      radius: 6 + Math.random() * 7,
      age: 0,
      maxAge: 0.32 + Math.random() * 0.14,
      color,
    });
  }
}

function spawnStarburst(world: BattleWorld, x: number, y: number, heavy = false) {
  const spokeCount = heavy ? 14 : 10;
  const spokes = [];
  for (let i = 0; i < spokeCount; i++) {
    const angle = (i / spokeCount) * Math.PI * 2 + (Math.random() - 0.5) * 0.22;
    spokes.push({
      angle,
      length: (heavy ? 44 : 30) + Math.random() * (heavy ? 24 : 16),
      width: (heavy ? 5.5 : 4) + Math.random() * 2,
    });
  }
  world.starbursts.push({
    id: world.nextEntityId++,
    x,
    y,
    age: 0,
    maxAge: heavy ? 0.24 : 0.18,
    spokes,
    color: '#EF4444', // Classic spiky red starburst
  });
}

function spawnFloatingText(world: BattleWorld, x: number, y: number, text: string, color: string) {
  world.floatingTexts.push({
    id: world.nextEntityId++,
    x,
    y,
    vy: -55,
    text,
    color,
    age: 0,
    maxAge: 0.72,
  });
}

function tryStartAttack(
  world: BattleWorld,
  fighter: FighterState,
  anim: AnimationName
): boolean {
  const def = ANIMATIONS[anim];
  const cost = def.hitbox?.staminaCost ?? (anim === 'dash' ? 14 : 8);
  if (fighter.stamina < cost * 0.6) return false;
  fighter.stamina = Math.max(0, fighter.stamina - cost);
  setAnimation(fighter, anim, true);
  fighter.isBlocking = false;
  fighter.isDucking = anim === 'lowSweep';

  if (anim === 'dash') {
    fighter.vx = fighter.facing * DASH_SPEED * fighter.speedMultiplier;
    spawnDust(world, fighter.x, GROUND_Y + fighter.y, 4);
    soundFX.playWhoosh(320);
  } else if (anim === 'magic') {
    soundFX.playMagic();
  } else if (anim === 'weaponSwing') {
    soundFX.playWhoosh(180);
  } else {
    soundFX.playWhoosh(250);
  }
  return true;
}

function applyInputToFighter(
  world: BattleWorld,
  fighter: FighterState,
  opponent: FighterState,
  input: InputState
) {
  if (world.roundOver) {
    if (fighter.id === world.winner && fighter.grounded) {
      setAnimation(fighter, 'victory');
    }
    fighter.vx *= 0.85;
    return;
  }

  // Locked in hitstun, knockdown, or active non-looping attack
  if (fighter.hitstunFrames > 0 || fighter.anim === 'knockdown') {
    return;
  }

  const isAttacking = ATTACK_ANIMS.has(fighter.anim) || fighter.anim === 'dash';
  if (isAttacking) {
    const def = ANIMATIONS[fighter.anim];
    if (fighter.animFrame < def.totalFrames) {
      // Allow slight horizontal drift in air during jumpKick
      if (fighter.anim === 'jumpKick' && !fighter.grounded) {
        if (input.left) fighter.vx -= 14;
        if (input.right) fighter.vx += 14;
      }
      return;
    }
  }

  // Auto-face opponent in neutral states
  fighter.facing = opponent.x >= fighter.x ? 1 : -1;

  // Check combat triggers first
  if (input.dashPressed && fighter.grounded) {
    if (tryStartAttack(world, fighter, 'dash')) return;
  }
  if (input.magicPressed && fighter.grounded) {
    if (tryStartAttack(world, fighter, 'magic')) return;
  }
  if (input.grabPressed && fighter.grounded) {
    if (tryStartAttack(world, fighter, 'throwGrab')) return;
  }
  if (input.swingPressed) {
    const swingAnim = fighter.weapon.shape !== 'fists' ? 'weaponSwing' : 'punch';
    if (tryStartAttack(world, fighter, swingAnim)) return;
  }

  if (input.lightAttackPressed) {
    if (!fighter.grounded) {
      if (tryStartAttack(world, fighter, 'jumpKick')) return;
    } else if (input.down) {
      if (tryStartAttack(world, fighter, 'lowSweep')) return;
    } else if (input.up) {
      if (tryStartAttack(world, fighter, 'uppercut')) return;
    } else {
      const movingForward =
        (fighter.facing === 1 && input.right) || (fighter.facing === -1 && input.left);
      const useSwing = fighter.weapon.shape !== 'fists' && movingForward;
      if (tryStartAttack(world, fighter, useSwing ? 'weaponSwing' : 'punch')) return;
    }
  }

  if (input.heavyAttackPressed) {
    if (!fighter.grounded) {
      if (tryStartAttack(world, fighter, 'jumpKick')) return;
    } else if (input.down) {
      if (tryStartAttack(world, fighter, 'lowSweep')) return;
    } else if (input.up) {
      if (tryStartAttack(world, fighter, 'highKick')) return;
    } else {
      if (tryStartAttack(world, fighter, 'kick')) return;
    }
  }

  // Block
  if (input.block && fighter.grounded) {
    fighter.isBlocking = true;
    fighter.isDucking = false;
    fighter.vx *= 0.72;
    setAnimation(fighter, 'block');
    return;
  }
  fighter.isBlocking = false;

  // Duck
  if (input.down && fighter.grounded) {
    fighter.isDucking = true;
    fighter.vx *= 0.75;
    setAnimation(fighter, 'duck');
    return;
  }
  fighter.isDucking = false;

  // Jump
  if (input.up && fighter.grounded) {
    fighter.vy = JUMP_VELOCITY;
    fighter.grounded = false;
    setAnimation(fighter, 'jump', true);
    spawnDust(world, fighter.x, GROUND_Y, 4);
    soundFX.playWhoosh(290);
    return;
  }

  // Horizontal movement
  const dir = (input.right ? 1 : 0) - (input.left ? 1 : 0);
  if (dir !== 0) {
    const moveSpeed = (input.sprint ? RUN_SPEED : WALK_SPEED) * fighter.speedMultiplier;
    fighter.vx = dir * moveSpeed;
    if (fighter.grounded) {
      setAnimation(fighter, input.sprint ? 'run' : 'walk');
    }
  } else {
    fighter.vx *= fighter.grounded ? 0.72 : 0.94;
    if (fighter.grounded) {
      const isTired = fighter.hp < fighter.maxHp * 0.25 || fighter.stamina <= 5;
      setAnimation(fighter, isTired ? 'tired' : 'idle');
    }
  }
}

function buildEnemyAIInput(
  world: BattleWorld,
  enemy: FighterState,
  player: FighterState,
  config: OpponentConfig,
  dt: number
): InputState {
  const input: InputState = {
    left: false,
    right: false,
    up: false,
    down: false,
    block: false,
    sprint: false,
    lightAttackPressed: false,
    heavyAttackPressed: false,
    swingPressed: false,
    grabPressed: false,
    magicPressed: false,
    dashPressed: false,
  };

  if (world.roundOver || enemy.hitstunFrames > 0 || enemy.anim === 'knockdown') {
    return input;
  }

  const dist = Math.abs(player.x - enemy.x);
  const towardRight = player.x > enemy.x;

  enemy.aiCooldown = Math.max(0, enemy.aiCooldown - dt);
  enemy.aiDecisionTimer -= dt;

  // React to player attacking nearby
  const playerAttacking = ATTACK_ANIMS.has(player.anim);
  if (playerAttacking && dist < 130 && Math.random() < config.aiReaction * 0.14) {
    enemy.aiDesiredAction = 'block';
    enemy.aiDecisionTimer = 0.25;
  }

  if (enemy.aiDecisionTimer <= 0) {
    enemy.aiDecisionTimer = 0.2 + Math.random() * 0.35;
    if (dist > 260) {
      enemy.aiDesiredAction = 'approach';
    } else if (dist < 64 && Math.random() < 0.3) {
      enemy.aiDesiredAction = 'retreat';
    } else if (Math.random() < 0.22) {
      enemy.aiDesiredAction = 'idle';
    } else {
      enemy.aiDesiredAction = 'approach';
    }
  }

  // Movement
  if (enemy.aiDesiredAction === 'block') {
    input.block = true;
  } else if (enemy.aiDesiredAction === 'approach' && dist > 86) {
    if (towardRight) input.right = true;
    else input.left = true;
    if (dist > 190 && enemy.stamina > 30) {
      input.sprint = true;
    }
  } else if (enemy.aiDesiredAction === 'retreat') {
    if (towardRight) input.left = true;
    else input.right = true;
  }

  // Attacks
  if (enemy.aiCooldown <= 0 && enemy.stamina >= 14) {
    if (dist < 105 && Math.random() < config.aiAggression * 0.28) {
      const roll = Math.random();
      if (roll < 0.24) {
        input.lightAttackPressed = true;
      } else if (roll < 0.48) {
        input.heavyAttackPressed = true;
      } else if (roll < 0.68 && enemy.weapon.shape !== 'fists') {
        input.swingPressed = true;
      } else if (roll < 0.8) {
        input.down = true;
        input.lightAttackPressed = true; // lowSweep
      } else if (roll < 0.9 && config.isBoss) {
        input.grabPressed = true;
      } else {
        input.up = true;
        input.heavyAttackPressed = true; // highKick
      }
      enemy.aiCooldown = 0.42 + (1 - config.aiAggression) * 0.55;
    } else if (dist > 190 && dist < 380 && Math.random() < config.aiAggression * 0.08) {
      if (config.isBoss && enemy.stamina > 35 && Math.random() < 0.55) {
        input.magicPressed = true;
        enemy.aiCooldown = 0.95;
      } else {
        input.dashPressed = true;
        enemy.aiCooldown = 0.75;
      }
    }
  }

  return input;
}

function rectsOverlap(
  a: { x: number; y: number; width: number; height: number },
  b: { x: number; y: number; width: number; height: number }
) {
  return (
    a.x < b.x + b.width &&
    a.x + a.width > b.x &&
    a.y < b.y + b.height &&
    a.y + a.height > b.y
  );
}

function applyHit(
  world: BattleWorld,
  attacker: FighterState,
  defender: FighterState,
  damage: number,
  knockbackX: number,
  knockbackY: number,
  hitstunFrames: number,
  impactX: number,
  impactY: number,
  options?: { causesKnockdown?: boolean; isLow?: boolean; isGrab?: boolean; dirSign?: number }
) {
  const dir = options?.dirSign ?? attacker.facing;
  const blocked =
    defender.isBlocking &&
    !options?.isGrab &&
    !options?.isLow &&
    defender.facing !== dir;

  if (blocked) {
    const chip = Math.max(1, Math.round(damage * 0.2));
    defender.hp = Math.max(0, defender.hp - chip);
    defender.vx = dir * knockbackX * 0.35;
    defender.blockstunFrames = 8;
    soundFX.playBlock();
    spawnFloatingText(world, impactX, impactY - 24, `BLOCKED`, '#E2E8F0');
    world.hitstopFrames = 2;
    return;
  }

  const reduced = Math.max(1, Math.round(damage * (1 - defender.damageReduction)));
  defender.hp = Math.max(0, defender.hp - reduced);
  defender.vx = dir * knockbackX;
  if (knockbackY < 0) {
    defender.vy = knockbackY;
    defender.grounded = false;
  }
  defender.isBlocking = false;
  defender.isDucking = false;

  const heavy = reduced >= 18 || !!options?.causesKnockdown;
  if (defender.hp <= 0 || options?.causesKnockdown) {
    setAnimation(defender, 'knockdown', true);
    defender.hitstunFrames = 42;
  } else {
    setAnimation(defender, 'hitReact', true);
    defender.hitstunFrames = hitstunFrames;
  }

  spawnStarburst(world, impactX, impactY, heavy);
  spawnFloatingText(
    world,
    impactX,
    impactY - 26,
    options?.isGrab ? `THROW -${reduced}` : `-${reduced}`,
    '#FEF08A'
  );
  world.screenFlashAlpha = heavy ? 0.35 : 0.2;
  world.shakeAmount = heavy ? 9 : 4;
  world.hitstopFrames = heavy ? 4 : 2;
  soundFX.playHit(heavy);

  // Reward coins on player hits!
  if (attacker.id === 'player') {
    const coinGain = heavy ? 4 : 2;
    world.coinsEarnedThisFight += coinGain;
  }
}

function updateFighterPhysics(world: BattleWorld, f: FighterState, dt: number) {
  if (f.hitstunFrames > 0) f.hitstunFrames--;
  if (f.blockstunFrames > 0) f.blockstunFrames--;
  if (f.invulnerableFrames > 0) f.invulnerableFrames--;

  // Stamina regen when not attacking
  const isAttacking = ATTACK_ANIMS.has(f.anim) || f.anim === 'dash';
  if (!isAttacking) {
    const regenRate = (f.isBlocking ? 10 : 25) * f.staminaRegenMultiplier;
    f.stamina = Math.min(f.maxStamina, f.stamina + regenRate * dt);
  }

  // Gravity & vertical motion
  f.wasGrounded = f.grounded;
  if (!f.grounded) {
    f.vy += GRAVITY * dt;
    f.y += f.vy * dt;
    if (f.y >= 0) {
      f.y = 0;
      f.vy = 0;
      f.grounded = true;
      spawnDust(world, f.x, GROUND_Y, 5);
      if (f.anim === 'jump' || f.anim === 'jumpKick') {
        setAnimation(f, 'idle');
      }
    }
  }

  // Horizontal integration & arena bounds
  f.x += f.vx * dt;
  if (f.x < ARENA_LEFT) {
    f.x = ARENA_LEFT;
    f.vx = 0;
  } else if (f.x > ARENA_RIGHT) {
    f.x = ARENA_RIGHT;
    f.vx = 0;
  }

  if (f.hitstunFrames > 0) {
    f.vx *= 0.91;
  }

  // Advance animation time & frame counter
  f.animTime += dt;
  const def = ANIMATIONS[f.anim];
  if (def.loop) {
    f.animFrame = Math.floor((f.animTime * 60) % def.totalFrames);
  } else {
    f.animFrame = Math.min(def.totalFrames, Math.floor(f.animTime * 60));
    if (f.animFrame >= def.totalFrames && f.grounded && f.hitstunFrames <= 0) {
      const isTired = f.hp < f.maxHp * 0.25 || f.stamina <= 5;
      setAnimation(f, isTired ? 'tired' : 'idle');
    }
  }

  // Weapon glowing trail sampling
  if (f.weapon.shape !== 'fists' && (f.anim === 'weaponSwing' || f.anim === 'uppercut')) {
    const skel = computeSkeleton(f);
    f.trail.push({
      base: { ...skel.weaponBase },
      tip: { ...skel.weaponTip },
      alpha: 0.95,
      color: f.weapon.trailColor,
    });
    if (f.trail.length > 8) f.trail.shift();
  }
  for (let i = f.trail.length - 1; i >= 0; i--) {
    f.trail[i].alpha -= dt * 5.2;
    if (f.trail[i].alpha <= 0) {
      f.trail.splice(i, 1);
    }
  }
}

export function stepBattleWorld(
  world: BattleWorld,
  playerInput: InputState,
  opponentConfig: OpponentConfig,
  dt: number
) {
  const clampedDt = Math.min(0.033, dt);
  world.timeSec += clampedDt;

  // Decay screen flash & camera shake
  world.screenFlashAlpha = Math.max(0, world.screenFlashAlpha - clampedDt * 2.4);
  world.shakeAmount = Math.max(0, world.shakeAmount - clampedDt * 38);

  // Hitstop freeze frames for crisp impact feel
  if (world.hitstopFrames > 0) {
    world.hitstopFrames--;
    return;
  }

  const enemyInput = buildEnemyAIInput(
    world,
    world.enemy,
    world.player,
    opponentConfig,
    clampedDt
  );

  applyInputToFighter(world, world.player, world.enemy, playerInput);
  applyInputToFighter(world, world.enemy, world.player, enemyInput);

  updateFighterPhysics(world, world.player, clampedDt);
  updateFighterPhysics(world, world.enemy, clampedDt);

  // Push fighters apart slightly so they don't overlap on the exact same X
  const minSep = 42 * Math.max(world.player.scale, world.enemy.scale);
  const dx = world.enemy.x - world.player.x;
  if (Math.abs(dx) < minSep && Math.abs(world.player.y - world.enemy.y) < 90) {
    const push = (minSep - Math.abs(dx)) * 0.5;
    const sign = dx >= 0 ? 1 : -1;
    world.player.x = Math.max(ARENA_LEFT, world.player.x - sign * push);
    world.enemy.x = Math.min(ARENA_RIGHT, world.enemy.x + sign * push);
  }

  // Spawn magic projectiles on active frame of 'magic'
  [world.player, world.enemy].forEach((f) => {
    if (
      f.anim === 'magic' &&
      !f.hasHitThisAttack &&
      getFramePhase(f.anim, f.animFrame) === 'active'
    ) {
      f.hasHitThisAttack = true;
      const skel = computeSkeleton(f);
      world.projectiles.push({
        id: world.nextEntityId++,
        owner: f.id,
        x: skel.handR.x + f.facing * 12,
        y: skel.handR.y,
        vx: f.facing * 520,
        radius: 14 * f.scale,
        color: f.id === 'player' ? '#38BDF8' : f.color,
        damage: Math.round((20 + f.weapon.damageBonus * 0.4) * f.damageMultiplier),
        life: 1.8,
      });
    }
  });

  // Melee hit detection during 'active' frames
  if (!world.roundOver) {
    const pairs: Array<[FighterState, FighterState]> = [
      [world.player, world.enemy],
      [world.enemy, world.player],
    ];
    for (const [atk, def] of pairs) {
      if (atk.hasHitThisAttack || atk.anim === 'magic') continue;
      if (getFramePhase(atk.anim, atk.animFrame) !== 'active') continue;

      const hitbox = getAttackHitbox(atk);
      if (!hitbox) continue;
      const hurtbox = getHurtbox(def);

      if (rectsOverlap(hitbox, hurtbox)) {
        atk.hasHitThisAttack = true;
        const weaponExtra =
          atk.anim === 'weaponSwing'
            ? atk.weapon.damageBonus
            : atk.weapon.damageBonus * 0.35;
        const finalDmg = Math.round(
          (hitbox.spec.damage + weaponExtra) * atk.damageMultiplier
        );
        const impactX = (Math.max(hitbox.x, hurtbox.x) + Math.min(hitbox.x + hitbox.width, hurtbox.x + hurtbox.width)) * 0.5;
        const impactY = (Math.max(hitbox.y, hurtbox.y) + Math.min(hitbox.y + hitbox.height, hurtbox.y + hurtbox.height)) * 0.5;

        applyHit(
          world,
          atk,
          def,
          finalDmg,
          hitbox.spec.knockbackX,
          hitbox.spec.knockbackY,
          hitbox.spec.hitstunFrames,
          impactX,
          impactY,
          {
            causesKnockdown: hitbox.spec.causesKnockdown,
            isLow: hitbox.spec.isLow,
            isGrab: hitbox.spec.isGrab,
            dirSign: atk.facing,
          }
        );
      }
    }
  }

  // Update projectiles & check projectile hits
  for (let i = world.projectiles.length - 1; i >= 0; i--) {
    const p = world.projectiles[i];
    p.x += p.vx * clampedDt;
    p.life -= clampedDt;
    const target = p.owner === 'player' ? world.enemy : world.player;
    const attacker = p.owner === 'player' ? world.player : world.enemy;
    const hurt = getHurtbox(target);
    const pBox = {
      x: p.x - p.radius,
      y: p.y - p.radius,
      width: p.radius * 2,
      height: p.radius * 2,
    };

    if (!world.roundOver && rectsOverlap(pBox, hurt)) {
      applyHit(
        world,
        attacker,
        target,
        p.damage,
        240,
        -110,
        18,
        p.x,
        p.y,
        { dirSign: p.vx >= 0 ? 1 : -1 }
      );
      world.projectiles.splice(i, 1);
      continue;
    }

    if (p.life <= 0 || p.x < -40 || p.x > 1000) {
      world.projectiles.splice(i, 1);
    }
  }

  // Update effects
  for (let i = world.starbursts.length - 1; i >= 0; i--) {
    world.starbursts[i].age += clampedDt;
    if (world.starbursts[i].age >= world.starbursts[i].maxAge) {
      world.starbursts.splice(i, 1);
    }
  }

  for (let i = world.dustPuffs.length - 1; i >= 0; i--) {
    const d = world.dustPuffs[i];
    d.age += clampedDt;
    d.x += d.vx * clampedDt;
    d.y += d.vy * clampedDt;
    if (d.age >= d.maxAge) world.dustPuffs.splice(i, 1);
  }

  for (let i = world.floatingTexts.length - 1; i >= 0; i--) {
    const ft = world.floatingTexts[i];
    ft.age += clampedDt;
    ft.y += ft.vy * clampedDt;
    if (ft.age >= ft.maxAge) world.floatingTexts.splice(i, 1);
  }

  // Check KO
  if (!world.roundOver) {
    if (world.enemy.hp <= 0) {
      world.roundOver = true;
      world.winner = 'player';
      world.victoryTimer = 0;
      setAnimation(world.enemy, 'knockdown', true);
      soundFX.playKO();
      setTimeout(() => soundFX.playVictory(), 280);
    } else if (world.player.hp <= 0) {
      world.roundOver = true;
      world.winner = 'enemy';
      world.victoryTimer = 0;
      setAnimation(world.player, 'knockdown', true);
      soundFX.playKO();
    }
  } else {
    world.victoryTimer += clampedDt;
  }
}
