import { AnimationDef, AnimationName, FramePhase, JointPose } from './types';

function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * t;
}

export function easeInOut(t: number): number {
  const clamped = Math.max(0, Math.min(1, t));
  return clamped < 0.5
    ? 2 * clamped * clamped
    : 1 - Math.pow(-2 * clamped + 2, 2) / 2;
}

export function interpolatePose(a: JointPose, b: JointPose, t: number): JointPose {
  const e = easeInOut(t);
  return {
    hipXOffset: lerp(a.hipXOffset, b.hipXOffset, e),
    hipYOffset: lerp(a.hipYOffset, b.hipYOffset, e),
    torsoAngle: lerp(a.torsoAngle, b.torsoAngle, e),
    headAngle: lerp(a.headAngle, b.headAngle, e),
    shoulderL: lerp(a.shoulderL, b.shoulderL, e),
    elbowL: lerp(a.elbowL, b.elbowL, e),
    shoulderR: lerp(a.shoulderR, b.shoulderR, e),
    elbowR: lerp(a.elbowR, b.elbowR, e),
    hipL: lerp(a.hipL, b.hipL, e),
    kneeL: lerp(a.kneeL, b.kneeL, e),
    hipR: lerp(a.hipR, b.hipR, e),
    kneeR: lerp(a.kneeR, b.kneeR, e),
  };
}

const P_IDLE_A: JointPose = {
  hipXOffset: 0,
  hipYOffset: 2,
  torsoAngle: 0.08,
  headAngle: -0.05,
  shoulderL: 0.35,
  elbowL: 1.55,
  shoulderR: 0.65,
  elbowR: 1.45,
  hipL: -0.22,
  kneeL: -0.15,
  hipR: 0.28,
  kneeR: -0.22,
};

const P_IDLE_B: JointPose = {
  ...P_IDLE_A,
  hipYOffset: 5,
  torsoAngle: 0.11,
  shoulderL: 0.3,
  shoulderR: 0.7,
};

export const ANIMATIONS: Record<AnimationName, AnimationDef> = {
  idle: {
    name: 'idle',
    loop: true,
    startupFrames: 0,
    activeFrames: 0,
    recoveryFrames: 0,
    totalFrames: 48,
    keyframes: [
      { pose: P_IDLE_A, duration: 0.4 },
      { pose: P_IDLE_B, duration: 0.4 },
    ],
  },

  // 6-frame walk cycle: alternating legs, opposite arm swing, slight forward torso lean
  walk: {
    name: 'walk',
    loop: true,
    startupFrames: 0,
    activeFrames: 0,
    recoveryFrames: 0,
    totalFrames: 42,
    keyframes: [
      {
        duration: 0.116,
        pose: {
          hipXOffset: 0,
          hipYOffset: 3,
          torsoAngle: 0.16,
          headAngle: -0.1,
          shoulderL: 0.55,
          elbowL: 0.45,
          shoulderR: -0.45,
          elbowR: 0.45,
          hipL: -0.45,
          kneeL: -0.18,
          hipR: 0.58,
          kneeR: -0.25,
        },
      },
      {
        duration: 0.116,
        pose: {
          hipXOffset: 0,
          hipYOffset: 1,
          torsoAngle: 0.17,
          headAngle: -0.1,
          shoulderL: 0.25,
          elbowL: 0.4,
          shoulderR: -0.15,
          elbowR: 0.45,
          hipL: -0.15,
          kneeL: -0.55,
          hipR: 0.32,
          kneeR: -0.1,
        },
      },
      {
        duration: 0.116,
        pose: {
          hipXOffset: 0,
          hipYOffset: 0,
          torsoAngle: 0.15,
          headAngle: -0.1,
          shoulderL: -0.15,
          elbowL: 0.35,
          shoulderR: 0.2,
          elbowR: 0.5,
          hipL: 0.22,
          kneeL: -0.65,
          hipR: -0.1,
          kneeR: -0.05,
        },
      },
      {
        duration: 0.116,
        pose: {
          hipXOffset: 0,
          hipYOffset: 3,
          torsoAngle: 0.16,
          headAngle: -0.1,
          shoulderL: -0.45,
          elbowL: 0.4,
          shoulderR: 0.55,
          elbowR: 0.5,
          hipL: 0.58,
          kneeL: -0.25,
          hipR: -0.45,
          kneeR: -0.18,
        },
      },
      {
        duration: 0.116,
        pose: {
          hipXOffset: 0,
          hipYOffset: 1,
          torsoAngle: 0.17,
          headAngle: -0.1,
          shoulderL: -0.15,
          elbowL: 0.4,
          shoulderR: 0.25,
          elbowR: 0.45,
          hipL: 0.32,
          kneeL: -0.1,
          hipR: -0.15,
          kneeR: -0.55,
        },
      },
      {
        duration: 0.116,
        pose: {
          hipXOffset: 0,
          hipYOffset: 0,
          torsoAngle: 0.15,
          headAngle: -0.1,
          shoulderL: 0.2,
          elbowL: 0.4,
          shoulderR: -0.15,
          elbowR: 0.4,
          hipL: -0.1,
          kneeL: -0.05,
          hipR: 0.22,
          kneeR: -0.65,
        },
      },
    ],
  },

  // 6-frame run cycle: stronger forward lean, higher knee lift, bent pumping arms
  run: {
    name: 'run',
    loop: true,
    startupFrames: 0,
    activeFrames: 0,
    recoveryFrames: 0,
    totalFrames: 30,
    keyframes: [
      {
        duration: 0.083,
        pose: {
          hipXOffset: 0,
          hipYOffset: 4,
          torsoAngle: 0.44,
          headAngle: -0.25,
          shoulderL: 1.05,
          elbowL: 1.35,
          shoulderR: -0.85,
          elbowR: 1.25,
          hipL: -0.82,
          kneeL: -0.45,
          hipR: 1.38,
          kneeR: -1.45,
        },
      },
      {
        duration: 0.083,
        pose: {
          hipXOffset: 0,
          hipYOffset: -4,
          torsoAngle: 0.46,
          headAngle: -0.25,
          shoulderL: 0.55,
          elbowL: 1.4,
          shoulderR: -0.35,
          elbowR: 1.3,
          hipL: -0.45,
          kneeL: -1.25,
          hipR: 0.95,
          kneeR: -0.55,
        },
      },
      {
        duration: 0.083,
        pose: {
          hipXOffset: 0,
          hipYOffset: 2,
          torsoAngle: 0.42,
          headAngle: -0.22,
          shoulderL: -0.25,
          elbowL: 1.3,
          shoulderR: 0.45,
          elbowR: 1.35,
          hipL: 0.38,
          kneeL: -1.55,
          hipR: 0.15,
          kneeR: -0.25,
        },
      },
      {
        duration: 0.083,
        pose: {
          hipXOffset: 0,
          hipYOffset: 4,
          torsoAngle: 0.44,
          headAngle: -0.25,
          shoulderL: -0.85,
          elbowL: 1.25,
          shoulderR: 1.05,
          elbowR: 1.35,
          hipL: 1.38,
          kneeL: -1.45,
          hipR: -0.82,
          kneeR: -0.45,
        },
      },
      {
        duration: 0.083,
        pose: {
          hipXOffset: 0,
          hipYOffset: -4,
          torsoAngle: 0.46,
          headAngle: -0.25,
          shoulderL: -0.35,
          elbowL: 1.3,
          shoulderR: 0.55,
          elbowR: 1.4,
          hipL: 0.95,
          kneeL: -0.55,
          hipR: -0.45,
          kneeR: -1.25,
        },
      },
      {
        duration: 0.083,
        pose: {
          hipXOffset: 0,
          hipYOffset: 2,
          torsoAngle: 0.42,
          headAngle: -0.22,
          shoulderL: 0.45,
          elbowL: 1.35,
          shoulderR: -0.25,
          elbowR: 1.3,
          hipL: 0.15,
          kneeL: -0.25,
          hipR: 0.38,
          kneeR: -1.55,
        },
      },
    ],
  },

  // Sprint / dash: very low forward lean, long strides, speed lines rendered behind
  dash: {
    name: 'dash',
    loop: false,
    startupFrames: 2,
    activeFrames: 12,
    recoveryFrames: 4,
    totalFrames: 18,
    keyframes: [
      {
        duration: 0.04,
        pose: {
          hipXOffset: 0,
          hipYOffset: 16,
          torsoAngle: 0.72,
          headAngle: -0.45,
          shoulderL: -0.85,
          elbowL: 0.9,
          shoulderR: 1.2,
          elbowR: 1.2,
          hipL: -0.95,
          kneeL: -0.35,
          hipR: 1.15,
          kneeR: -1.3,
        },
      },
      {
        duration: 0.16,
        pose: {
          hipXOffset: 8,
          hipYOffset: 18,
          torsoAngle: 0.88,
          headAngle: -0.55,
          shoulderL: -1.2,
          elbowL: 0.5,
          shoulderR: -0.9,
          elbowR: 0.85,
          hipL: -1.15,
          kneeL: -0.25,
          hipR: 1.4,
          kneeR: -1.15,
        },
      },
      {
        duration: 0.1,
        pose: {
          ...P_IDLE_A,
          torsoAngle: 0.3,
          hipYOffset: 6,
        },
      },
    ],
  },

  // Jump: crouch anticipation, launch arms up + knee bent, apex split/tuck, falling, landing
  jump: {
    name: 'jump',
    loop: false,
    startupFrames: 3,
    activeFrames: 24,
    recoveryFrames: 6,
    totalFrames: 33,
    keyframes: [
      // Anticipation crouch
      {
        duration: 0.05,
        pose: {
          hipXOffset: 0,
          hipYOffset: 20,
          torsoAngle: 0.35,
          headAngle: -0.2,
          shoulderL: -0.5,
          elbowL: 0.6,
          shoulderR: -0.3,
          elbowR: 0.7,
          hipL: 0.75,
          kneeL: -1.5,
          hipR: 0.85,
          kneeR: -1.6,
        },
      },
      // Launch: arms thrown up, one knee bent
      {
        duration: 0.14,
        pose: {
          hipXOffset: 0,
          hipYOffset: -6,
          torsoAngle: 0.12,
          headAngle: -0.1,
          shoulderL: 2.55,
          elbowL: 0.25,
          shoulderR: 2.75,
          elbowR: 0.2,
          hipL: -0.25,
          kneeL: -0.2,
          hipR: 1.35,
          kneeR: -1.5,
        },
      },
      // Apex tuck/split
      {
        duration: 0.18,
        pose: {
          hipXOffset: 0,
          hipYOffset: 0,
          torsoAngle: 0.22,
          headAngle: -0.1,
          shoulderL: -1.8,
          elbowL: 0.8,
          shoulderR: 1.85,
          elbowR: 0.7,
          hipL: -0.55,
          kneeL: -1.3,
          hipR: 1.25,
          kneeR: -1.4,
        },
      },
      // Falling pose
      {
        duration: 0.18,
        pose: {
          hipXOffset: 0,
          hipYOffset: 4,
          torsoAngle: 0.15,
          headAngle: 0.05,
          shoulderL: -2.1,
          elbowL: 0.4,
          shoulderR: 2.1,
          elbowR: 0.4,
          hipL: -0.2,
          kneeL: -0.6,
          hipR: 0.45,
          kneeR: -0.75,
        },
      },
    ],
  },

  duck: {
    name: 'duck',
    loop: true,
    startupFrames: 2,
    activeFrames: 0,
    recoveryFrames: 0,
    totalFrames: 24,
    keyframes: [
      {
        duration: 0.2,
        pose: {
          hipXOffset: 0,
          hipYOffset: 26,
          torsoAngle: 0.36,
          headAngle: -0.15,
          shoulderL: 0.75,
          elbowL: 1.65,
          shoulderR: 0.95,
          elbowR: 1.65,
          hipL: 0.95,
          kneeL: -1.85,
          hipR: 1.15,
          kneeR: -1.95,
        },
      },
      {
        duration: 0.2,
        pose: {
          hipXOffset: 0,
          hipYOffset: 28,
          torsoAngle: 0.38,
          headAngle: -0.15,
          shoulderL: 0.78,
          elbowL: 1.65,
          shoulderR: 0.98,
          elbowR: 1.65,
          hipL: 0.98,
          kneeL: -1.88,
          hipR: 1.18,
          kneeR: -1.98,
        },
      },
    ],
  },

  // Tired: hunched over, head down, arms hanging, heavy breathing + sweat/steam
  tired: {
    name: 'tired',
    loop: true,
    startupFrames: 0,
    activeFrames: 0,
    recoveryFrames: 0,
    totalFrames: 54,
    keyframes: [
      {
        duration: 0.45,
        pose: {
          hipXOffset: 0,
          hipYOffset: 10,
          torsoAngle: 0.56,
          headAngle: 0.42,
          shoulderL: 0.25,
          elbowL: 0.2,
          shoulderR: 0.38,
          elbowR: 0.25,
          hipL: -0.25,
          kneeL: -0.35,
          hipR: 0.35,
          kneeR: -0.42,
        },
      },
      {
        duration: 0.45,
        pose: {
          hipXOffset: 0,
          hipYOffset: 14,
          torsoAngle: 0.64,
          headAngle: 0.52,
          shoulderL: 0.2,
          elbowL: 0.15,
          shoulderR: 0.32,
          elbowR: 0.18,
          hipL: -0.28,
          kneeL: -0.4,
          hipR: 0.38,
          kneeR: -0.48,
        },
      },
    ],
  },

  // Hit-react: head snaps back, body leans away, arms flail briefly
  hitReact: {
    name: 'hitReact',
    loop: false,
    startupFrames: 0,
    activeFrames: 0,
    recoveryFrames: 16,
    totalFrames: 16,
    keyframes: [
      {
        duration: 0.08,
        pose: {
          hipXOffset: -6,
          hipYOffset: 6,
          torsoAngle: -0.48,
          headAngle: -0.58,
          shoulderL: -1.35,
          elbowL: 0.65,
          shoulderR: 1.45,
          elbowR: 0.5,
          hipL: -0.35,
          kneeL: -0.3,
          hipR: 0.42,
          kneeR: -0.25,
        },
      },
      {
        duration: 0.18,
        pose: {
          ...P_IDLE_A,
          torsoAngle: -0.15,
          headAngle: -0.2,
        },
      },
    ],
  },

  // Knockdown: falls backward, lies flat, then pushes up
  knockdown: {
    name: 'knockdown',
    loop: false,
    startupFrames: 0,
    activeFrames: 0,
    recoveryFrames: 54,
    totalFrames: 54,
    keyframes: [
      // Falling back
      {
        duration: 0.18,
        pose: {
          hipXOffset: -10,
          hipYOffset: 18,
          torsoAngle: -0.95,
          headAngle: -0.3,
          shoulderL: -1.9,
          elbowL: 0.3,
          shoulderR: 1.2,
          elbowR: 0.4,
          hipL: 0.6,
          kneeL: -0.4,
          hipR: 0.9,
          kneeR: -0.3,
        },
      },
      // Flat on back
      {
        duration: 0.38,
        pose: {
          hipXOffset: -14,
          hipYOffset: 54,
          torsoAngle: -1.52,
          headAngle: 0.1,
          shoulderL: -2.1,
          elbowL: 0.2,
          shoulderR: -1.35,
          elbowR: 0.2,
          hipL: 1.38,
          kneeL: -0.1,
          hipR: 1.52,
          kneeR: -0.18,
        },
      },
      // Pushing up
      {
        duration: 0.34,
        pose: {
          hipXOffset: 0,
          hipYOffset: 24,
          torsoAngle: 0.35,
          headAngle: -0.15,
          shoulderL: 0.6,
          elbowL: 0.4,
          shoulderR: 0.8,
          elbowR: 1.2,
          hipL: 0.85,
          kneeL: -1.65,
          hipR: 0.45,
          kneeR: -1.1,
        },
      },
    ],
  },

  // Block: arms crossed in front of body, knees bent
  block: {
    name: 'block',
    loop: true,
    startupFrames: 2,
    activeFrames: 0,
    recoveryFrames: 0,
    totalFrames: 20,
    keyframes: [
      {
        duration: 0.16,
        pose: {
          hipXOffset: -2,
          hipYOffset: 12,
          torsoAngle: 0.08,
          headAngle: 0.14,
          shoulderL: 0.95,
          elbowL: 1.65,
          shoulderR: 1.15,
          elbowR: 1.75,
          hipL: -0.45,
          kneeL: -0.55,
          hipR: 0.55,
          kneeR: -0.65,
        },
      },
      {
        duration: 0.16,
        pose: {
          hipXOffset: -2,
          hipYOffset: 14,
          torsoAngle: 0.1,
          headAngle: 0.14,
          shoulderL: 0.98,
          elbowL: 1.68,
          shoulderR: 1.18,
          elbowR: 1.78,
          hipL: -0.45,
          kneeL: -0.58,
          hipR: 0.55,
          kneeR: -0.68,
        },
      },
    ],
  },

  // Victory: arms raised or fist pump, with a small hop
  victory: {
    name: 'victory',
    loop: true,
    startupFrames: 0,
    activeFrames: 0,
    recoveryFrames: 0,
    totalFrames: 42,
    keyframes: [
      {
        duration: 0.2,
        pose: {
          hipXOffset: 0,
          hipYOffset: 8,
          torsoAngle: 0,
          headAngle: -0.1,
          shoulderL: -1.4,
          elbowL: -1.1,
          shoulderR: 1.4,
          elbowR: 1.1,
          hipL: -0.25,
          kneeL: -0.4,
          hipR: 0.25,
          kneeR: -0.4,
        },
      },
      {
        duration: 0.25,
        pose: {
          hipXOffset: 0,
          hipYOffset: -22,
          torsoAngle: -0.05,
          headAngle: -0.15,
          shoulderL: -2.65,
          elbowL: -0.15,
          shoulderR: 2.65,
          elbowR: 0.15,
          hipL: -0.25,
          kneeL: -0.75,
          hipR: 0.35,
          kneeR: -0.85,
        },
      },
      {
        duration: 0.25,
        pose: {
          hipXOffset: 0,
          hipYOffset: 2,
          torsoAngle: 0.04,
          headAngle: -0.1,
          shoulderL: -2.4,
          elbowL: -0.35,
          shoulderR: 2.55,
          elbowR: 0.25,
          hipL: -0.2,
          kneeL: -0.15,
          hipR: 0.25,
          kneeR: -0.15,
        },
      },
    ],
  },

  // COMBAT ANIMATIONS WITH STARTUP / ACTIVE / RECOVERY TIMING DATA

  // Punch: quick forward arm extension with slight torso twist
  punch: {
    name: 'punch',
    loop: false,
    startupFrames: 4,
    activeFrames: 5,
    recoveryFrames: 9,
    totalFrames: 18,
    hitbox: {
      offsetX: 58,
      offsetY: -98,
      width: 58,
      height: 44,
      damage: 12,
      knockbackX: 210,
      knockbackY: -60,
      hitstunFrames: 14,
      staminaCost: 8,
    },
    keyframes: [
      // Startup windup
      {
        duration: 0.067,
        pose: {
          hipXOffset: -2,
          hipYOffset: 4,
          torsoAngle: -0.08,
          headAngle: 0.05,
          shoulderL: 0.6,
          elbowL: 1.5,
          shoulderR: -0.45,
          elbowR: 1.75,
          hipL: -0.32,
          kneeL: -0.25,
          hipR: 0.38,
          kneeR: -0.32,
        },
      },
      // Active extension
      {
        duration: 0.083,
        pose: {
          hipXOffset: 8,
          hipYOffset: 4,
          torsoAngle: 0.28,
          headAngle: -0.15,
          shoulderL: -0.3,
          elbowL: 1.5,
          shoulderR: 1.58,
          elbowR: 0.04,
          hipL: -0.45,
          kneeL: -0.2,
          hipR: 0.48,
          kneeR: -0.35,
        },
      },
      // Recovery
      {
        duration: 0.15,
        pose: P_IDLE_A,
      },
    ],
  },

  // Weapon swing: wide arc with glowing trail
  weaponSwing: {
    name: 'weaponSwing',
    loop: false,
    startupFrames: 7,
    activeFrames: 7,
    recoveryFrames: 12,
    totalFrames: 26,
    hitbox: {
      offsetX: 74,
      offsetY: -102,
      width: 92,
      height: 92,
      damage: 18,
      knockbackX: 290,
      knockbackY: -110,
      hitstunFrames: 18,
      staminaCost: 14,
    },
    keyframes: [
      // Raise high behind
      {
        duration: 0.117,
        pose: {
          hipXOffset: -4,
          hipYOffset: 4,
          torsoAngle: -0.22,
          headAngle: 0.1,
          shoulderL: 0.2,
          elbowL: 1.2,
          shoulderR: 2.95,
          elbowR: 0.35,
          hipL: -0.35,
          kneeL: -0.2,
          hipR: 0.35,
          kneeR: -0.25,
        },
      },
      // Wide arc slash downward/forward
      {
        duration: 0.117,
        pose: {
          hipXOffset: 12,
          hipYOffset: 8,
          torsoAngle: 0.42,
          headAngle: -0.2,
          shoulderL: -0.65,
          elbowL: 0.9,
          shoulderR: 1.15,
          elbowR: 0.05,
          hipL: -0.55,
          kneeL: -0.15,
          hipR: 0.65,
          kneeR: -0.55,
        },
      },
      // Follow-through & recovery
      {
        duration: 0.2,
        pose: P_IDLE_A,
      },
    ],
  },

  // Kick: standing leg planted, kicking leg straight out at waist height, torso leaning back
  kick: {
    name: 'kick',
    loop: false,
    startupFrames: 6,
    activeFrames: 6,
    recoveryFrames: 11,
    totalFrames: 23,
    hitbox: {
      offsetX: 66,
      offsetY: -86,
      width: 68,
      height: 44,
      damage: 15,
      knockbackX: 270,
      knockbackY: -90,
      hitstunFrames: 16,
      staminaCost: 11,
    },
    keyframes: [
      // Chamber knee
      {
        duration: 0.1,
        pose: {
          hipXOffset: -2,
          hipYOffset: 2,
          torsoAngle: -0.18,
          headAngle: 0.1,
          shoulderL: 0.35,
          elbowL: 1.5,
          shoulderR: 0.6,
          elbowR: 1.5,
          hipL: -0.12,
          kneeL: -0.1,
          hipR: 1.3,
          kneeR: -1.55,
        },
      },
      // Full straight waist-height extension
      {
        duration: 0.1,
        pose: {
          hipXOffset: 4,
          hipYOffset: 2,
          torsoAngle: -0.4,
          headAngle: 0.25,
          shoulderL: -0.45,
          elbowL: 1.3,
          shoulderR: 0.75,
          elbowR: 1.3,
          hipL: -0.18,
          kneeL: -0.05,
          hipR: 1.66,
          kneeR: 0.0,
        },
      },
      // Recovery
      {
        duration: 0.183,
        pose: P_IDLE_A,
      },
    ],
  },

  // High kick: upward angled kick
  highKick: {
    name: 'highKick',
    loop: false,
    startupFrames: 7,
    activeFrames: 6,
    recoveryFrames: 13,
    totalFrames: 26,
    hitbox: {
      offsetX: 64,
      offsetY: -124,
      width: 68,
      height: 54,
      damage: 19,
      knockbackX: 260,
      knockbackY: -220,
      hitstunFrames: 20,
      staminaCost: 14,
    },
    keyframes: [
      {
        duration: 0.117,
        pose: {
          hipXOffset: -4,
          hipYOffset: 4,
          torsoAngle: -0.25,
          headAngle: 0.15,
          shoulderL: 0.25,
          elbowL: 1.4,
          shoulderR: 0.55,
          elbowR: 1.4,
          hipL: -0.15,
          kneeL: -0.1,
          hipR: 1.4,
          kneeR: -1.6,
        },
      },
      {
        duration: 0.1,
        pose: {
          hipXOffset: 4,
          hipYOffset: 2,
          torsoAngle: -0.58,
          headAngle: 0.35,
          shoulderL: -0.65,
          elbowL: 1.1,
          shoulderR: 0.45,
          elbowR: 1.4,
          hipL: -0.22,
          kneeL: -0.02,
          hipR: 2.25,
          kneeR: 0.0,
        },
      },
      {
        duration: 0.217,
        pose: P_IDLE_A,
      },
    ],
  },

  // Low sweep: crouching leg sweep along the ground
  lowSweep: {
    name: 'lowSweep',
    loop: false,
    startupFrames: 6,
    activeFrames: 7,
    recoveryFrames: 14,
    totalFrames: 27,
    hitbox: {
      offsetX: 64,
      offsetY: -36,
      width: 78,
      height: 36,
      damage: 14,
      knockbackX: 160,
      knockbackY: -180,
      hitstunFrames: 24,
      causesKnockdown: true,
      isLow: true,
      staminaCost: 14,
    },
    keyframes: [
      {
        duration: 0.1,
        pose: {
          hipXOffset: -2,
          hipYOffset: 24,
          torsoAngle: 0.25,
          headAngle: -0.1,
          shoulderL: 0.5,
          elbowL: 1.4,
          shoulderR: 0.7,
          elbowR: 1.4,
          hipL: 0.9,
          kneeL: -1.8,
          hipR: 1.0,
          kneeR: -1.8,
        },
      },
      {
        duration: 0.117,
        pose: {
          hipXOffset: 8,
          hipYOffset: 30,
          torsoAngle: -0.32,
          headAngle: 0.2,
          shoulderL: -0.55,
          elbowL: 0.6,
          shoulderR: 0.55,
          elbowR: 0.8,
          hipL: 0.95,
          kneeL: -1.9,
          hipR: 1.48,
          kneeR: -0.02,
        },
      },
      {
        duration: 0.233,
        pose: P_IDLE_A,
      },
    ],
  },

  // Uppercut: rising upward punch with body lift
  uppercut: {
    name: 'uppercut',
    loop: false,
    startupFrames: 6,
    activeFrames: 6,
    recoveryFrames: 14,
    totalFrames: 26,
    hitbox: {
      offsetX: 50,
      offsetY: -124,
      width: 54,
      height: 74,
      damage: 20,
      knockbackX: 180,
      knockbackY: -340,
      hitstunFrames: 22,
      staminaCost: 15,
    },
    keyframes: [
      {
        duration: 0.1,
        pose: {
          hipXOffset: 0,
          hipYOffset: 20,
          torsoAngle: 0.3,
          headAngle: -0.15,
          shoulderL: 0.5,
          elbowL: 1.5,
          shoulderR: -0.2,
          elbowR: 1.7,
          hipL: 0.7,
          kneeL: -1.4,
          hipR: 0.8,
          kneeR: -1.4,
        },
      },
      {
        duration: 0.1,
        pose: {
          hipXOffset: 6,
          hipYOffset: -14,
          torsoAngle: -0.18,
          headAngle: -0.1,
          shoulderL: -0.35,
          elbowL: 1.35,
          shoulderR: 2.65,
          elbowR: 0.65,
          hipL: -0.15,
          kneeL: -0.15,
          hipR: 0.3,
          kneeR: -0.45,
        },
      },
      {
        duration: 0.233,
        pose: P_IDLE_A,
      },
    ],
  },

  // Jump kick: airborne flying kick
  jumpKick: {
    name: 'jumpKick',
    loop: false,
    startupFrames: 4,
    activeFrames: 14,
    recoveryFrames: 8,
    totalFrames: 26,
    hitbox: {
      offsetX: 62,
      offsetY: -78,
      width: 72,
      height: 48,
      damage: 18,
      knockbackX: 300,
      knockbackY: -140,
      hitstunFrames: 18,
      staminaCost: 12,
    },
    keyframes: [
      {
        duration: 0.067,
        pose: {
          hipXOffset: 0,
          hipYOffset: 0,
          torsoAngle: -0.15,
          headAngle: 0.05,
          shoulderL: 0.2,
          elbowL: 1.4,
          shoulderR: 0.6,
          elbowR: 1.4,
          hipL: 0.9,
          kneeL: -1.5,
          hipR: 1.1,
          kneeR: -1.6,
        },
      },
      {
        duration: 0.233,
        pose: {
          hipXOffset: 4,
          hipYOffset: 0,
          torsoAngle: -0.48,
          headAngle: 0.25,
          shoulderL: -0.75,
          elbowL: 1.0,
          shoulderR: 0.85,
          elbowR: 1.2,
          hipL: 0.85,
          kneeL: -1.6,
          hipR: 1.42,
          kneeR: 0.0,
        },
      },
      {
        duration: 0.133,
        pose: P_IDLE_A,
      },
    ],
  },

  // Throw / grab: both arms reach forward, then flip/slam
  throwGrab: {
    name: 'throwGrab',
    loop: false,
    startupFrames: 5,
    activeFrames: 6,
    recoveryFrames: 15,
    totalFrames: 26,
    hitbox: {
      offsetX: 52,
      offsetY: -94,
      width: 58,
      height: 58,
      damage: 22,
      knockbackX: -340, // flips opponent behind or slams forward
      knockbackY: -280,
      hitstunFrames: 26,
      causesKnockdown: true,
      isGrab: true,
      staminaCost: 16,
    },
    keyframes: [
      // Reach forward with both arms
      {
        duration: 0.083,
        pose: {
          hipXOffset: 6,
          hipYOffset: 6,
          torsoAngle: 0.34,
          headAngle: -0.18,
          shoulderL: 1.48,
          elbowL: 0.15,
          shoulderR: 1.56,
          elbowR: 0.12,
          hipL: -0.4,
          kneeL: -0.25,
          hipR: 0.55,
          kneeR: -0.45,
        },
      },
      // Overhead pull / flip motion
      {
        duration: 0.1,
        pose: {
          hipXOffset: -4,
          hipYOffset: 10,
          torsoAngle: -0.55,
          headAngle: 0.15,
          shoulderL: -2.4,
          elbowL: -0.3,
          shoulderR: -2.2,
          elbowR: -0.3,
          hipL: -0.5,
          kneeL: -0.35,
          hipR: 0.65,
          kneeR: -0.55,
        },
      },
      {
        duration: 0.25,
        pose: P_IDLE_A,
      },
    ],
  },

  // Magic: arms raised with colored glow around hands, launches projectile
  magic: {
    name: 'magic',
    loop: false,
    startupFrames: 10,
    activeFrames: 6,
    recoveryFrames: 14,
    totalFrames: 30,
    hitbox: {
      offsetX: 60,
      offsetY: -102,
      width: 56,
      height: 56,
      damage: 20,
      knockbackX: 280,
      knockbackY: -140,
      hitstunFrames: 20,
      isMagic: true,
      staminaCost: 24,
    },
    keyframes: [
      // Arms raised charging glow
      {
        duration: 0.167,
        pose: {
          hipXOffset: -2,
          hipYOffset: 4,
          torsoAngle: -0.14,
          headAngle: -0.15,
          shoulderL: -2.35,
          elbowL: -0.35,
          shoulderR: 2.35,
          elbowR: 0.35,
          hipL: -0.3,
          kneeL: -0.25,
          hipR: 0.35,
          kneeR: -0.25,
        },
      },
      // Thrust palms forward
      {
        duration: 0.1,
        pose: {
          hipXOffset: 8,
          hipYOffset: 6,
          torsoAngle: 0.26,
          headAngle: -0.15,
          shoulderL: 1.48,
          elbowL: 0.08,
          shoulderR: 1.56,
          elbowR: 0.08,
          hipL: -0.45,
          kneeL: -0.2,
          hipR: 0.5,
          kneeR: -0.35,
        },
      },
      {
        duration: 0.233,
        pose: P_IDLE_A,
      },
    ],
  },
};

export function samplePose(animName: AnimationName, animTime: number): JointPose {
  const def = ANIMATIONS[animName];
  const keyframes = def.keyframes;
  if (keyframes.length === 1) return keyframes[0].pose;

  const totalDuration = keyframes.reduce((sum, kf) => sum + kf.duration, 0);
  if (totalDuration <= 0) return keyframes[0].pose;

  let t = animTime;
  if (def.loop) {
    t = ((t % totalDuration) + totalDuration) % totalDuration;
  } else {
    t = Math.max(0, Math.min(totalDuration - 0.0001, t));
  }

  let acc = 0;
  for (let i = 0; i < keyframes.length; i++) {
    const kf = keyframes[i];
    if (t <= acc + kf.duration || i === keyframes.length - 1) {
      const localT = kf.duration > 0 ? (t - acc) / kf.duration : 1;
      const nextIndex = def.loop ? (i + 1) % keyframes.length : Math.min(i + 1, keyframes.length - 1);
      return interpolatePose(kf.pose, keyframes[nextIndex].pose, localT);
    }
    acc += kf.duration;
  }

  return keyframes[keyframes.length - 1].pose;
}

export function getFramePhase(animName: AnimationName, animFrame: number): FramePhase {
  const def = ANIMATIONS[animName];
  if (def.loop && def.startupFrames === 0 && def.activeFrames === 0) {
    return 'loop';
  }
  if (animFrame < def.startupFrames) return 'startup';
  if (animFrame < def.startupFrames + def.activeFrames) return 'active';
  return 'recovery';
}
