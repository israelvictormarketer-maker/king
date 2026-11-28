export type AnimationName =
  | 'idle'
  | 'walk'
  | 'run'
  | 'dash'
  | 'jump'
  | 'duck'
  | 'tired'
  | 'hitReact'
  | 'knockdown'
  | 'block'
  | 'victory'
  | 'punch'
  | 'weaponSwing'
  | 'kick'
  | 'highKick'
  | 'lowSweep'
  | 'uppercut'
  | 'jumpKick'
  | 'throwGrab'
  | 'magic';

export type FramePhase = 'startup' | 'active' | 'recovery' | 'loop';

export interface JointPose {
  hipXOffset: number;
  hipYOffset: number;
  torsoAngle: number; // 0 = straight up, + = lean forward, - = lean back
  headAngle: number; // relative to torso, + = nod forward, - = snap back
  shoulderL: number; // 0 = straight down, + = forward, - = backward
  elbowL: number; // relative to shoulderL, + = bend forward/up
  shoulderR: number;
  elbowR: number;
  hipL: number; // 0 = straight down, + = forward, - = backward
  kneeL: number; // relative to hipL, - = natural backward knee bend
  hipR: number;
  kneeR: number;
}

export interface Keyframe {
  pose: JointPose;
  duration: number; // seconds
}

export interface HitboxSpec {
  offsetX: number; // forward from root
  offsetY: number; // up from ground (negative = up)
  width: number;
  height: number;
  damage: number;
  knockbackX: number;
  knockbackY: number;
  hitstunFrames: number;
  causesKnockdown?: boolean;
  isLow?: boolean;
  isGrab?: boolean;
  isMagic?: boolean;
  staminaCost: number;
}

export interface AnimationDef {
  name: AnimationName;
  loop: boolean;
  keyframes: Keyframe[];
  startupFrames: number;
  activeFrames: number;
  recoveryFrames: number;
  totalFrames: number;
  hitbox?: HitboxSpec;
}

export type WeaponShape =
  | 'fists'
  | 'staff'
  | 'katana'
  | 'halberd'
  | 'hammer'
  | 'prismBlade';

export interface WeaponDef {
  id: string;
  name: string;
  cost: number;
  damageBonus: number;
  rangeBonus: number;
  trailColor: string;
  bladeColor: string;
  shape: WeaponShape;
  description: string;
}

export type GearSlot = 'headband' | 'armor' | 'cape' | 'bracers';

export interface GearDef {
  id: string;
  name: string;
  slot: GearSlot;
  cost: number;
  color: string;
  maxHpBonus: number;
  damageReduction: number;
  speedBonus: number;
  staminaRegenBonus: number;
  attackBonus: number;
  description: string;
}

export type BossAccessory = 'headband' | 'cape' | 'armor' | 'crownCape';

export interface OpponentConfig {
  id: string;
  name: string;
  title: string;
  color: string;
  isBoss: boolean;
  scale: number;
  maxHp: number;
  damageMultiplier: number;
  aiAggression: number; // 0..1
  aiReaction: number; // 0..1
  accessory?: BossAccessory;
  accessoryColor?: string;
  weaponId: string;
  coinReward: number;
}

export interface ArenaTheme {
  id: number;
  actNumber: number;
  name: string;
  subtitle: string;
  bgTop: string;
  bgBottom: string;
  burstCenter: string;
  burstRayColor: string;
  floorTop: string;
  floorBottom: string;
  floorLine: string;
  accentColor: string;
  rival: OpponentConfig;
  boss: OpponentConfig;
}

export interface Vec2 {
  x: number;
  y: number;
}

export interface ComputedSkeleton {
  root: Vec2;
  hip: Vec2;
  shoulder: Vec2;
  neck: Vec2;
  head: Vec2;
  elbowL: Vec2;
  handL: Vec2;
  elbowR: Vec2;
  handR: Vec2;
  kneeL: Vec2;
  footL: Vec2;
  kneeR: Vec2;
  footR: Vec2;
  weaponBase: Vec2;
  weaponTip: Vec2;
  facing: 1 | -1;
  scale: number;
}

export interface TrailSample {
  base: Vec2;
  tip: Vec2;
  alpha: number;
  color: string;
}

export interface FighterState {
  id: 'player' | 'enemy';
  name: string;
  color: string;
  x: number;
  y: number; // 0 = ground, negative = in air
  vx: number;
  vy: number;
  facing: 1 | -1;
  scale: number;
  hp: number;
  maxHp: number;
  stamina: number;
  maxStamina: number;
  anim: AnimationName;
  animFrame: number;
  animTime: number;
  hasHitThisAttack: boolean;
  hitstunFrames: number;
  blockstunFrames: number;
  invulnerableFrames: number;
  isBlocking: boolean;
  isDucking: boolean;
  grounded: boolean;
  wasGrounded: boolean;
  jumpPeakReached: boolean;
  weapon: WeaponDef;
  accessories: {
    headband?: string;
    armor?: string;
    cape?: string;
    bracers?: string;
  };
  damageMultiplier: number;
  damageReduction: number;
  speedMultiplier: number;
  staminaRegenMultiplier: number;
  trail: TrailSample[];
  comboCount: number;
  aiCooldown: number;
  aiDecisionTimer: number;
  aiDesiredAction: 'approach' | 'retreat' | 'idle' | 'block' | 'strafe';
}

export interface Projectile {
  id: number;
  owner: 'player' | 'enemy';
  x: number;
  y: number;
  vx: number;
  radius: number;
  color: string;
  damage: number;
  life: number;
}

export interface StarburstEffect {
  id: number;
  x: number;
  y: number;
  age: number;
  maxAge: number;
  spokes: Array<{ angle: number; length: number; width: number }>;
  color: string;
}

export interface DustPuff {
  id: number;
  x: number;
  y: number;
  vx: number;
  vy: number;
  radius: number;
  age: number;
  maxAge: number;
  color: string;
}

export interface FloatingText {
  id: number;
  x: number;
  y: number;
  vy: number;
  text: string;
  color: string;
  age: number;
  maxAge: number;
}

export interface SaveData {
  coins: number;
  unlockedArenaIndex: number; // 0..5
  clearedBossArenas: number[]; // arena indices whose boss was defeated
  ownedWeapons: string[];
  equippedWeapon: string;
  ownedGear: string[];
  equippedGear: string[];
  muted: boolean;
}

export type GameScreen = 'TITLE' | 'ARENAS' | 'SHOP' | 'FIGHT';
