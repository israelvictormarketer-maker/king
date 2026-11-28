import { ANIMATIONS, getFramePhase, samplePose } from './animations';
import { CANVAS_HEIGHT, CANVAS_WIDTH, GROUND_Y, SKELETON } from './constants';
import {
  ArenaTheme,
  ComputedSkeleton,
  DustPuff,
  FighterState,
  FloatingText,
  Projectile,
  StarburstEffect,
  Vec2,
} from './types';

export function computeSkeleton(fighter: FighterState): ComputedSkeleton {
  const pose = samplePose(fighter.anim, fighter.animTime);
  const f = fighter.facing;
  const s = fighter.scale;

  const root: Vec2 = { x: fighter.x, y: GROUND_Y + fighter.y };
  const hip: Vec2 = {
    x: root.x + pose.hipXOffset * f * s,
    y: root.y + (pose.hipYOffset - SKELETON.hipHeight) * s,
  };

  const shoulder: Vec2 = {
    x: hip.x + Math.sin(pose.torsoAngle) * SKELETON.torsoLen * s * f,
    y: hip.y - Math.cos(pose.torsoAngle) * SKELETON.torsoLen * s,
  };

  const headTilt = pose.torsoAngle + pose.headAngle;
  const neck: Vec2 = {
    x: shoulder.x + Math.sin(headTilt) * SKELETON.neckLen * s * f,
    y: shoulder.y - Math.cos(headTilt) * SKELETON.neckLen * s,
  };

  const head: Vec2 = {
    x: neck.x + Math.sin(headTilt) * SKELETON.headRadius * s * f,
    y: neck.y - Math.cos(headTilt) * SKELETON.headRadius * s,
  };

  const elbowL: Vec2 = {
    x: shoulder.x + Math.sin(pose.shoulderL) * SKELETON.upperArmLen * s * f,
    y: shoulder.y + Math.cos(pose.shoulderL) * SKELETON.upperArmLen * s,
  };
  const handL: Vec2 = {
    x: elbowL.x + Math.sin(pose.shoulderL + pose.elbowL) * SKELETON.forearmLen * s * f,
    y: elbowL.y + Math.cos(pose.shoulderL + pose.elbowL) * SKELETON.forearmLen * s,
  };

  const elbowR: Vec2 = {
    x: shoulder.x + Math.sin(pose.shoulderR) * SKELETON.upperArmLen * s * f,
    y: shoulder.y + Math.cos(pose.shoulderR) * SKELETON.upperArmLen * s,
  };
  const handR: Vec2 = {
    x: elbowR.x + Math.sin(pose.shoulderR + pose.elbowR) * SKELETON.forearmLen * s * f,
    y: elbowR.y + Math.cos(pose.shoulderR + pose.elbowR) * SKELETON.forearmLen * s,
  };

  const kneeL: Vec2 = {
    x: hip.x + Math.sin(pose.hipL) * SKELETON.thighLen * s * f,
    y: hip.y + Math.cos(pose.hipL) * SKELETON.thighLen * s,
  };
  const footL: Vec2 = {
    x: kneeL.x + Math.sin(pose.hipL + pose.kneeL) * SKELETON.shinLen * s * f,
    y: kneeL.y + Math.cos(pose.hipL + pose.kneeL) * SKELETON.shinLen * s,
  };

  const kneeR: Vec2 = {
    x: hip.x + Math.sin(pose.hipR) * SKELETON.thighLen * s * f,
    y: hip.y + Math.cos(pose.hipR) * SKELETON.thighLen * s,
  };
  const footR: Vec2 = {
    x: kneeR.x + Math.sin(pose.hipR + pose.kneeR) * SKELETON.shinLen * s * f,
    y: kneeR.y + Math.cos(pose.hipR + pose.kneeR) * SKELETON.shinLen * s,
  };

  // Weapon orientation from forearm direction
  const forearmAngle = pose.shoulderR + pose.elbowR - 0.35;
  const weaponLength = (46 + fighter.weapon.rangeBonus) * s;
  const weaponBase = { x: handR.x, y: handR.y };
  const weaponTip = {
    x: handR.x + Math.sin(forearmAngle) * weaponLength * f,
    y: handR.y + Math.cos(forearmAngle) * weaponLength,
  };

  return {
    root,
    hip,
    shoulder,
    neck,
    head,
    elbowL,
    handL,
    elbowR,
    handR,
    kneeL,
    footL,
    kneeR,
    footR,
    weaponBase,
    weaponTip,
    facing: f,
    scale: s,
  };
}

export function getHurtbox(fighter: FighterState) {
  const s = fighter.scale;
  const duckScale = fighter.isDucking || fighter.anim === 'lowSweep' ? 0.62 : 1;
  const w = 54 * s;
  const h = (fighter.anim === 'knockdown' ? 42 : 146 * duckScale) * s;
  return {
    x: fighter.x - w / 2,
    y: GROUND_Y + fighter.y - h,
    width: w,
    height: h,
  };
}

export function getAttackHitbox(fighter: FighterState) {
  const def = ANIMATIONS[fighter.anim];
  if (!def.hitbox) return null;
  const hb = def.hitbox;
  const s = fighter.scale;
  const rangeExtra =
    fighter.anim === 'weaponSwing' ? fighter.weapon.rangeBonus * 0.9 : 0;
  const w = (hb.width + rangeExtra) * s;
  const h = hb.height * s;
  const centerX =
    fighter.x + fighter.facing * (hb.offsetX + rangeExtra * 0.45) * s;
  const centerY = GROUND_Y + fighter.y + hb.offsetY * s;
  return {
    x: centerX - w / 2,
    y: centerY - h / 2,
    width: w,
    height: h,
    spec: hb,
  };
}

export function drawArenaBackground(
  ctx: CanvasRenderingContext2D,
  arena: ArenaTheme,
  timeSec: number
) {
  // Bright saturated vertical gradient
  const skyGrad = ctx.createLinearGradient(0, 0, 0, GROUND_Y);
  skyGrad.addColorStop(0, arena.bgTop);
  skyGrad.addColorStop(1, arena.bgBottom);
  ctx.fillStyle = skyGrad;
  ctx.fillRect(0, 0, CANVAS_WIDTH, GROUND_Y);

  // Radial light burst behind fighters
  const cx = CANVAS_WIDTH * 0.5;
  const cy = GROUND_Y * 0.54;
  const maxR = CANVAS_WIDTH * 0.72;

  const radial = ctx.createRadialGradient(cx, cy, 12, cx, cy, maxR * 0.72);
  radial.addColorStop(0, arena.burstCenter);
  radial.addColorStop(0.28, 'rgba(255, 255, 255, 0.55)');
  radial.addColorStop(1, 'rgba(255, 255, 255, 0)');
  ctx.fillStyle = radial;
  ctx.fillRect(0, 0, CANVAS_WIDTH, GROUND_Y);

  // Crisp rotating cartoon light rays
  ctx.save();
  ctx.beginPath();
  ctx.rect(0, 0, CANVAS_WIDTH, GROUND_Y);
  ctx.clip();
  ctx.translate(cx, cy);
  ctx.rotate(timeSec * 0.08);

  const rayCount = 14;
  ctx.fillStyle = arena.burstRayColor;
  for (let i = 0; i < rayCount; i++) {
    const a0 = (i / rayCount) * Math.PI * 2;
    const a1 = a0 + (Math.PI / rayCount) * 0.88;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(Math.cos(a0) * maxR, Math.sin(a0) * maxR);
    ctx.lineTo(Math.cos(a1) * maxR, Math.sin(a1) * maxR);
    ctx.closePath();
    ctx.fill();
  }
  ctx.restore();

  // Bright solid arena floor
  const floorGrad = ctx.createLinearGradient(0, GROUND_Y, 0, CANVAS_HEIGHT);
  floorGrad.addColorStop(0, arena.floorTop);
  floorGrad.addColorStop(1, arena.floorBottom);
  ctx.fillStyle = floorGrad;
  ctx.fillRect(0, GROUND_Y, CANVAS_WIDTH, CANVAS_HEIGHT - GROUND_Y);

  // Crisp horizon stripe
  ctx.fillStyle = arena.floorLine;
  ctx.fillRect(0, GROUND_Y - 4, CANVAS_WIDTH, 8);
}

function drawLimb(
  ctx: CanvasRenderingContext2D,
  a: Vec2,
  b: Vec2,
  width: number,
  color: string
) {
  ctx.strokeStyle = color;
  ctx.lineWidth = width;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.beginPath();
  ctx.moveTo(a.x, a.y);
  ctx.lineTo(b.x, b.y);
  ctx.stroke();
}

function drawWeapon(
  ctx: CanvasRenderingContext2D,
  fighter: FighterState,
  skel: ComputedSkeleton
) {
  if (fighter.weapon.shape === 'fists') return;

  // Draw glowing weapon trail first
  if (fighter.trail.length >= 2) {
    for (let i = 1; i < fighter.trail.length; i++) {
      const prev = fighter.trail[i - 1];
      const curr = fighter.trail[i];
      ctx.save();
      ctx.globalAlpha = curr.alpha * 0.52;
      ctx.fillStyle = curr.color;
      ctx.beginPath();
      ctx.moveTo(prev.base.x, prev.base.y);
      ctx.lineTo(prev.tip.x, prev.tip.y);
      ctx.lineTo(curr.tip.x, curr.tip.y);
      ctx.lineTo(curr.base.x, curr.base.y);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    }
  }

  const base = skel.weaponBase;
  const tip = skel.weaponTip;
  const dx = tip.x - base.x;
  const dy = tip.y - base.y;
  const len = Math.hypot(dx, dy) || 1;
  const ux = dx / len;
  const uy = dy / len;
  const px = -uy;
  const py = ux;
  const s = skel.scale;

  ctx.save();
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';

  // Soft glow behind active weapon swings
  if (fighter.anim === 'weaponSwing') {
    ctx.strokeStyle = fighter.weapon.trailColor;
    ctx.globalAlpha = 0.45;
    ctx.lineWidth = 18 * s;
    ctx.beginPath();
    ctx.moveTo(base.x, base.y);
    ctx.lineTo(tip.x, tip.y);
    ctx.stroke();
    ctx.globalAlpha = 1;
  }

  switch (fighter.weapon.shape) {
    case 'staff': {
      // Extends slightly behind hand too
      const backX = base.x - ux * 22 * s;
      const backY = base.y - uy * 22 * s;
      ctx.strokeStyle = fighter.weapon.bladeColor;
      ctx.lineWidth = 10 * s;
      ctx.beginPath();
      ctx.moveTo(backX, backY);
      ctx.lineTo(tip.x, tip.y);
      ctx.stroke();
      break;
    }
    case 'katana': {
      // Handle + guard + sleek blade
      const hiltEnd = { x: base.x + ux * 14 * s, y: base.y + uy * 14 * s };
      ctx.strokeStyle = '#334155';
      ctx.lineWidth = 8 * s;
      ctx.beginPath();
      ctx.moveTo(base.x - ux * 8 * s, base.y - uy * 8 * s);
      ctx.lineTo(hiltEnd.x, hiltEnd.y);
      ctx.stroke();

      ctx.strokeStyle = '#FACC15';
      ctx.lineWidth = 6 * s;
      ctx.beginPath();
      ctx.moveTo(hiltEnd.x - px * 9 * s, hiltEnd.y - py * 9 * s);
      ctx.lineTo(hiltEnd.x + px * 9 * s, hiltEnd.y + py * 9 * s);
      ctx.stroke();

      ctx.strokeStyle = fighter.weapon.bladeColor;
      ctx.lineWidth = 8 * s;
      ctx.beginPath();
      ctx.moveTo(hiltEnd.x, hiltEnd.y);
      ctx.lineTo(tip.x, tip.y);
      ctx.stroke();
      break;
    }
    case 'halberd': {
      ctx.strokeStyle = '#78350F';
      ctx.lineWidth = 9 * s;
      ctx.beginPath();
      ctx.moveTo(base.x - ux * 20 * s, base.y - uy * 20 * s);
      ctx.lineTo(tip.x, tip.y);
      ctx.stroke();

      // Crescent axe blade near tip
      ctx.fillStyle = fighter.weapon.bladeColor;
      const headMid = { x: tip.x - ux * 14 * s, y: tip.y - uy * 14 * s };
      ctx.beginPath();
      ctx.moveTo(tip.x + ux * 6 * s, tip.y + uy * 6 * s);
      ctx.lineTo(headMid.x + px * 20 * s * fighter.facing, headMid.y + py * 20 * s * fighter.facing);
      ctx.lineTo(headMid.x - ux * 12 * s, headMid.y - uy * 12 * s);
      ctx.closePath();
      ctx.fill();
      break;
    }
    case 'hammer': {
      ctx.strokeStyle = '#475569';
      ctx.lineWidth = 9 * s;
      ctx.beginPath();
      ctx.moveTo(base.x - ux * 10 * s, base.y - uy * 10 * s);
      ctx.lineTo(tip.x, tip.y);
      ctx.stroke();

      // Chunky hammer head
      ctx.fillStyle = fighter.weapon.bladeColor;
      ctx.beginPath();
      const hw = 16 * s;
      const hh = 22 * s;
      ctx.moveTo(tip.x - ux * hw - px * hh, tip.y - uy * hw - py * hh);
      ctx.lineTo(tip.x + ux * hw - px * hh, tip.y + uy * hw - py * hh);
      ctx.lineTo(tip.x + ux * hw + px * hh, tip.y + uy * hw + py * hh);
      ctx.lineTo(tip.x - ux * hw + px * hh, tip.y - uy * hw + py * hh);
      ctx.closePath();
      ctx.fill();
      break;
    }
    case 'prismBlade': {
      const hiltEnd = { x: base.x + ux * 14 * s, y: base.y + uy * 14 * s };
      ctx.strokeStyle = '#0F172A';
      ctx.lineWidth = 9 * s;
      ctx.beginPath();
      ctx.moveTo(base.x - ux * 8 * s, base.y - uy * 8 * s);
      ctx.lineTo(hiltEnd.x, hiltEnd.y);
      ctx.stroke();

      ctx.strokeStyle = fighter.weapon.trailColor;
      ctx.lineWidth = 12 * s;
      ctx.beginPath();
      ctx.moveTo(hiltEnd.x, hiltEnd.y);
      ctx.lineTo(tip.x, tip.y);
      ctx.stroke();

      ctx.strokeStyle = '#FFFFFF';
      ctx.lineWidth = 5 * s;
      ctx.beginPath();
      ctx.moveTo(hiltEnd.x, hiltEnd.y);
      ctx.lineTo(tip.x - ux * 4 * s, tip.y - uy * 4 * s);
      ctx.stroke();
      break;
    }
  }
  ctx.restore();
}

function drawAccessories(
  ctx: CanvasRenderingContext2D,
  fighter: FighterState,
  skel: ComputedSkeleton,
  timeSec: number,
  layer: 'behind' | 'front'
) {
  const s = skel.scale;
  const f = skel.facing;

  if (layer === 'behind' && fighter.accessories.cape) {
    const wave = Math.sin(timeSec * 7 + fighter.x * 0.04) * 10 * s;
    const drag = -fighter.vx * 0.04;
    ctx.fillStyle = fighter.accessories.cape;
    ctx.beginPath();
    ctx.moveTo(skel.shoulder.x - 4 * f * s, skel.shoulder.y + 2 * s);
    ctx.lineTo(
      skel.hip.x - (36 * s - drag) * f,
      skel.hip.y + 42 * s + wave * 0.5
    );
    ctx.lineTo(
      skel.hip.x - (56 * s - drag) * f,
      skel.hip.y + 24 * s + wave
    );
    ctx.closePath();
    ctx.fill();
  }

  if (layer === 'front') {
    if (fighter.accessories.armor) {
      // Clean flat shoulder & chest plates
      ctx.fillStyle = fighter.accessories.armor;
      ctx.beginPath();
      ctx.arc(skel.shoulder.x, skel.shoulder.y + 2 * s, 15 * s, 0, Math.PI * 2);
      ctx.fill();

      const midTorso = {
        x: (skel.shoulder.x + skel.hip.x) * 0.5,
        y: (skel.shoulder.y + skel.hip.y) * 0.5,
      };
      ctx.beginPath();
      ctx.arc(midTorso.x, midTorso.y, 12 * s, 0, Math.PI * 2);
      ctx.fill();
    }

    if (fighter.accessories.headband) {
      const r = SKELETON.headRadius * s;
      const tailWave = Math.sin(timeSec * 10) * 6 * s;
      ctx.fillStyle = fighter.accessories.headband;
      // Band across head
      ctx.fillRect(skel.head.x - r * 0.95, skel.head.y - r * 0.45, r * 1.9, 8 * s);
      // Fluttering tails behind head
      ctx.beginPath();
      ctx.moveTo(skel.head.x - r * 0.85 * f, skel.head.y - r * 0.28);
      ctx.lineTo(skel.head.x - (r + 24 * s) * f, skel.head.y - r * 0.45 + tailWave);
      ctx.lineTo(skel.head.x - (r + 18 * s) * f, skel.head.y - r * 0.05 + tailWave);
      ctx.closePath();
      ctx.fill();
    }

    if (fighter.accessories.bracers) {
      ctx.fillStyle = fighter.accessories.bracers;
      ctx.beginPath();
      ctx.arc(skel.handL.x, skel.handL.y, 10 * s, 0, Math.PI * 2);
      ctx.arc(skel.handR.x, skel.handR.y, 10 * s, 0, Math.PI * 2);
      ctx.fill();
    }
  }
}

export function drawFighter(
  ctx: CanvasRenderingContext2D,
  fighter: FighterState,
  timeSec: number,
  debugMode: boolean
) {
  const skel = computeSkeleton(fighter);
  const limbW = SKELETON.lineWidth * skel.scale;

  // Ground shadow ellipse
  const shadowScale = Math.max(0.45, 1 + fighter.y / 280);
  ctx.fillStyle = 'rgba(0, 0, 0, 0.18)';
  ctx.beginPath();
  ctx.ellipse(
    fighter.x,
    GROUND_Y + 4,
    34 * skel.scale * shadowScale,
    9 * skel.scale * shadowScale,
    0,
    0,
    Math.PI * 2
  );
  ctx.fill();

  // Dash speed lines trailing behind
  if (fighter.anim === 'dash') {
    ctx.save();
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.85)';
    ctx.lineWidth = 5;
    ctx.lineCap = 'round';
    const dir = -fighter.facing;
    for (let i = 0; i < 4; i++) {
      const ly = skel.hip.y - 34 + i * 22;
      const lx = fighter.x + dir * (28 + (i % 2) * 18);
      ctx.beginPath();
      ctx.moveTo(lx, ly);
      ctx.lineTo(lx + dir * (38 + i * 10), ly);
      ctx.stroke();
    }
    ctx.restore();
  }

  // Cape behind body
  drawAccessories(ctx, fighter, skel, timeSec, 'behind');

  // Back limbs (left arm & left leg)
  drawLimb(ctx, skel.hip, skel.kneeL, limbW, fighter.color);
  drawLimb(ctx, skel.kneeL, skel.footL, limbW, fighter.color);
  drawLimb(ctx, skel.shoulder, skel.elbowL, limbW, fighter.color);
  drawLimb(ctx, skel.elbowL, skel.handL, limbW, fighter.color);

  // Torso & neck
  drawLimb(ctx, skel.hip, skel.shoulder, limbW * 1.12, fighter.color);
  drawLimb(ctx, skel.shoulder, skel.neck, limbW * 0.85, fighter.color);

  // Round head (NO face, NO outline)
  ctx.fillStyle = fighter.color;
  ctx.beginPath();
  ctx.arc(skel.head.x, skel.head.y, SKELETON.headRadius * skel.scale, 0, Math.PI * 2);
  ctx.fill();

  // Front leg
  drawLimb(ctx, skel.hip, skel.kneeR, limbW, fighter.color);
  drawLimb(ctx, skel.kneeR, skel.footR, limbW, fighter.color);

  // Weapon attached to front hand joint
  drawWeapon(ctx, fighter, skel);

  // Front arm
  drawLimb(ctx, skel.shoulder, skel.elbowR, limbW, fighter.color);
  drawLimb(ctx, skel.elbowR, skel.handR, limbW, fighter.color);

  // Front accessories (armor, headband, bracers)
  drawAccessories(ctx, fighter, skel, timeSec, 'front');

  // Magic hand glow orbs
  if (fighter.anim === 'magic') {
    const glowColor = fighter.id === 'player' ? '#38BDF8' : fighter.color;
    const pulse = 1 + Math.sin(timeSec * 24) * 0.2;
    [skel.handL, skel.handR].forEach((hand) => {
      ctx.save();
      ctx.fillStyle = glowColor;
      ctx.globalAlpha = 0.45;
      ctx.beginPath();
      ctx.arc(hand.x, hand.y, 20 * pulse * skel.scale, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#FFFFFF';
      ctx.globalAlpha = 0.85;
      ctx.beginPath();
      ctx.arc(hand.x, hand.y, 9 * pulse * skel.scale, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    });
  }

  // Tired sweat/steam marks above head
  if (fighter.anim === 'tired') {
    const bob = (timeSec * 2.5) % 1;
    ctx.save();
    ctx.strokeStyle = '#38BDF8';
    ctx.lineWidth = 4;
    ctx.lineCap = 'round';
    for (let i = -1; i <= 1; i += 2) {
      const sx = skel.head.x + i * 18 * skel.scale;
      const sy = skel.head.y - 32 * skel.scale - bob * 12;
      ctx.globalAlpha = 1 - bob;
      ctx.beginPath();
      ctx.moveTo(sx, sy);
      ctx.lineTo(sx + i * 6, sy - 10);
      ctx.stroke();
    }
    ctx.restore();
  }

  // Block shield arc
  if (fighter.isBlocking) {
    ctx.save();
    ctx.strokeStyle = '#FFFFFF';
    ctx.globalAlpha = 0.65;
    ctx.lineWidth = 6;
    ctx.lineCap = 'round';
    const bx = fighter.x + fighter.facing * 26 * skel.scale;
    const by = skel.shoulder.y + 10 * skel.scale;
    ctx.beginPath();
    ctx.arc(
      bx,
      by,
      46 * skel.scale,
      fighter.facing === 1 ? -0.9 : Math.PI - 0.9,
      fighter.facing === 1 ? 0.9 : Math.PI + 0.9
    );
    ctx.stroke();
    ctx.restore();
  }

  // F1 Debug Overlay: hurtboxes, hitboxes, joint positions, animation name + phase
  if (debugMode) {
    const hurt = getHurtbox(fighter);
    ctx.save();
    ctx.strokeStyle = '#22C55E';
    ctx.lineWidth = 2;
    ctx.setLineDash([6, 4]);
    ctx.strokeRect(hurt.x, hurt.y, hurt.width, hurt.height);
    ctx.setLineDash([]);

    const atk = getAttackHitbox(fighter);
    const phase = getFramePhase(fighter.anim, fighter.animFrame);
    if (atk) {
      ctx.strokeStyle =
        phase === 'active' ? '#EF4444' : phase === 'startup' ? '#FACC15' : '#94A3B8';
      ctx.fillStyle =
        phase === 'active'
          ? 'rgba(239, 68, 68, 0.28)'
          : phase === 'startup'
            ? 'rgba(250, 204, 21, 0.16)'
            : 'rgba(148, 163, 184, 0.12)';
      ctx.lineWidth = 2;
      ctx.fillRect(atk.x, atk.y, atk.width, atk.height);
      ctx.strokeRect(atk.x, atk.y, atk.width, atk.height);
    }

    // Joint dots
    const joints: Vec2[] = [
      skel.hip,
      skel.shoulder,
      skel.neck,
      skel.head,
      skel.elbowL,
      skel.handL,
      skel.elbowR,
      skel.handR,
      skel.kneeL,
      skel.footL,
      skel.kneeR,
      skel.footR,
    ];
    ctx.fillStyle = '#06B6D4';
    joints.forEach((j) => {
      ctx.beginPath();
      ctx.arc(j.x, j.y, 4, 0, Math.PI * 2);
      ctx.fill();
    });

    // Animation label & timing phase
    const def = ANIMATIONS[fighter.anim];
    const label = `${fighter.anim.toUpperCase()} [${phase.toUpperCase()}] F:${fighter.animFrame}/${def.totalFrames}`;
    ctx.font = '700 12px "JetBrains Mono", monospace';
    const textW = ctx.measureText(label).width;
    const lx = Math.max(12, Math.min(CANVAS_WIDTH - textW - 22, fighter.x - textW / 2 - 6));
    const ly = skel.head.y - 44 * skel.scale;
    ctx.fillStyle = 'rgba(15, 23, 42, 0.85)';
    ctx.fillRect(lx, ly - 15, textW + 12, 20);
    ctx.fillStyle = '#F8FAFC';
    ctx.fillText(label, lx + 6, ly - 1);
    ctx.restore();
  }
}

export function drawEffects(
  ctx: CanvasRenderingContext2D,
  projectiles: Projectile[],
  starbursts: StarburstEffect[],
  dustPuffs: DustPuff[],
  floatingTexts: FloatingText[],
  screenFlashAlpha: number
) {
  // Dust puffs
  for (const d of dustPuffs) {
    const t = d.age / d.maxAge;
    ctx.save();
    ctx.globalAlpha = (1 - t) * 0.7;
    ctx.fillStyle = d.color;
    ctx.beginPath();
    ctx.arc(d.x, d.y, d.radius * (0.7 + t * 0.6), 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  // Magic projectiles
  for (const p of projectiles) {
    ctx.save();
    ctx.fillStyle = p.color;
    ctx.globalAlpha = 0.4;
    ctx.beginPath();
    ctx.arc(p.x, p.y, p.radius * 1.65, 0, Math.PI * 2);
    ctx.fill();

    ctx.globalAlpha = 1;
    ctx.fillStyle = p.color;
    ctx.beginPath();
    ctx.arc(p.x, p.y, p.radius, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#FFFFFF';
    ctx.beginPath();
    ctx.arc(p.x, p.y, p.radius * 0.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  // Spiky red starburst hit effects
  for (const sb of starbursts) {
    const t = sb.age / sb.maxAge;
    const expand = 0.65 + t * 0.65;
    ctx.save();
    ctx.globalAlpha = 1 - t * 0.85;
    ctx.strokeStyle = sb.color;
    ctx.lineCap = 'round';
    for (const spoke of sb.spokes) {
      const inner = 8 * expand;
      const outer = spoke.length * expand;
      ctx.lineWidth = spoke.width * (1 - t * 0.4);
      ctx.beginPath();
      ctx.moveTo(sb.x + Math.cos(spoke.angle) * inner, sb.y + Math.sin(spoke.angle) * inner);
      ctx.lineTo(sb.x + Math.cos(spoke.angle) * outer, sb.y + Math.sin(spoke.angle) * outer);
      ctx.stroke();
    }
    ctx.restore();
  }

  // Floating damage & coin pops
  for (const ft of floatingTexts) {
    const t = ft.age / ft.maxAge;
    ctx.save();
    ctx.globalAlpha = 1 - Math.pow(t, 1.8);
    ctx.font = '800 18px "Outfit", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillStyle = ft.color;
    ctx.fillText(ft.text, ft.x, ft.y);
    ctx.restore();
  }

  // Brief screen flash on impact
  if (screenFlashAlpha > 0.01) {
    ctx.save();
    ctx.fillStyle = `rgba(255, 255, 255, ${screenFlashAlpha})`;
    ctx.fillRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);
    ctx.restore();
  }
}
