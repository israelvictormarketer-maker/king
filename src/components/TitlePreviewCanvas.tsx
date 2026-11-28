import { useEffect, useRef } from 'react';
import { ANIMATIONS } from '../game/animations';
import { createEnemyFighter, createPlayerFighter } from '../game/combat';
import { ARENAS, CANVAS_HEIGHT, CANVAS_WIDTH } from '../game/constants';
import { drawArenaBackground, drawFighter } from '../game/renderer';
import { AnimationName, SaveData } from '../game/types';

interface TitlePreviewCanvasProps {
  save: SaveData;
}

const DEMO_SEQUENCE: AnimationName[] = [
  'idle',
  'walk',
  'run',
  'dash',
  'jump',
  'punch',
  'weaponSwing',
  'kick',
  'highKick',
  'lowSweep',
  'uppercut',
  'magic',
  'victory',
];

export function TitlePreviewCanvas({ save }: TitlePreviewCanvasProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const player = createPlayerFighter(save);
    player.x = 340;
    player.facing = 1;

    const rival = createEnemyFighter(ARENAS[0].boss);
    rival.x = 620;
    rival.facing = -1;

    let animIdx = 0;
    let timeSec = 0;
    let stepTimer = 0;
    let rafId = 0;
    let lastTs = performance.now();

    const loop = (now: number) => {
      const dt = Math.min(0.033, (now - lastTs) / 1000);
      lastTs = now;
      timeSec += dt;
      stepTimer += dt;

      if (stepTimer >= 1.15) {
        stepTimer = 0;
        animIdx = (animIdx + 1) % DEMO_SEQUENCE.length;
        const nextAnim = DEMO_SEQUENCE[animIdx];
        player.anim = nextAnim;
        player.animTime = 0;
        player.animFrame = 0;

        rival.anim =
          nextAnim === 'punch' || nextAnim === 'weaponSwing'
            ? 'block'
            : nextAnim === 'kick' || nextAnim === 'highKick'
              ? 'hitReact'
              : nextAnim === 'victory'
                ? 'tired'
                : 'idle';
        rival.animTime = 0;
        rival.animFrame = 0;
      }

      [player, rival].forEach((f) => {
        f.animTime += dt;
        const def = ANIMATIONS[f.anim];
        f.animFrame = def.loop
          ? Math.floor((f.animTime * 60) % def.totalFrames)
          : Math.min(def.totalFrames, Math.floor(f.animTime * 60));
        if (f.anim === 'jump') {
          const p = Math.min(1, f.animTime / 0.55);
          f.y = -Math.sin(p * Math.PI) * 110;
        } else {
          f.y = 0;
        }
        f.isBlocking = f.anim === 'block';
      });

      ctx.clearRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);
      drawArenaBackground(ctx, ARENAS[0], timeSec);
      drawFighter(ctx, player, timeSec, false);
      drawFighter(ctx, rival, timeSec, false);

      rafId = requestAnimationFrame(loop);
    };

    rafId = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(rafId);
  }, [save]);

  return (
    <canvas
      ref={canvasRef}
      width={CANVAS_WIDTH}
      height={CANVAS_HEIGHT}
      className="w-full h-full object-cover rounded-2xl"
    />
  );
}
