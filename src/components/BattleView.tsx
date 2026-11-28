import { useCallback, useEffect, useRef, useState } from 'react';
import {
  ArrowLeft,
  Bug,
  Coins,
  Gamepad2,
  HelpCircle,
  Pause,
  Play,
  RotateCcw,
  ShoppingBag,
  Volume2,
  VolumeX,
} from 'lucide-react';
import {
  BattleWorld,
  InputState,
  createBattleWorld,
  stepBattleWorld,
} from '../game/combat';
import { ARENAS, CANVAS_HEIGHT, CANVAS_WIDTH } from '../game/constants';
import { drawArenaBackground, drawEffects, drawFighter } from '../game/renderer';
import { soundFX } from '../game/sound';
import { SaveData } from '../game/types';

interface BattleViewProps {
  arenaIndex: number;
  isBoss: boolean;
  save: SaveData;
  onFightComplete: (won: boolean, coinsEarned: number) => void;
  onNextFight: () => void;
  onOpenShop: () => void;
  onBackToArenas: () => void;
  onOpenControls: () => void;
  onToggleMute: () => void;
}

interface HudSnapshot {
  playerHp: number;
  playerMaxHp: number;
  playerStamina: number;
  enemyHp: number;
  enemyMaxHp: number;
  enemyStamina: number;
  playerStateLabel: string;
  enemyStateLabel: string;
  coinsEarned: number;
  winner: 'player' | 'enemy' | null;
}

export function BattleView({
  arenaIndex,
  isBoss,
  save,
  onFightComplete,
  onNextFight,
  onOpenShop,
  onBackToArenas,
  onOpenControls,
  onToggleMute,
}: BattleViewProps) {
  const arena = ARENAS[arenaIndex];
  const opponent = isBoss ? arena.boss : arena.rival;

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const worldRef = useRef<BattleWorld | null>(null);
  const reportedResultRef = useRef(false);

  const [paused, setPaused] = useState(false);
  const [debugMode, setDebugMode] = useState(false);
  const [showTouchPad, setShowTouchPad] = useState(true);
  const pausedRef = useRef(false);
  const debugRef = useRef(false);

  pausedRef.current = paused;
  debugRef.current = debugMode;

  const [hud, setHud] = useState<HudSnapshot>(() => ({
    playerHp: 130,
    playerMaxHp: 130,
    playerStamina: 100,
    enemyHp: opponent.maxHp,
    enemyMaxHp: opponent.maxHp,
    enemyStamina: 100,
    playerStateLabel: 'READY',
    enemyStateLabel: 'READY',
    coinsEarned: 0,
    winner: null,
  }));

  // Live held keys + one-shot action queue
  const heldKeysRef = useRef<Set<string>>(new Set());
  const touchHeldRef = useRef({
    left: false,
    right: false,
    up: false,
    down: false,
    block: false,
    sprint: false,
  });
  const pendingActionsRef = useRef({
    light: false,
    heavy: false,
    swing: false,
    grab: false,
    magic: false,
    dash: false,
  });

  const resetBattle = useCallback(() => {
    const fresh = createBattleWorld(save, opponent);
    worldRef.current = fresh;
    reportedResultRef.current = false;
    setPaused(false);
    setHud({
      playerHp: fresh.player.hp,
      playerMaxHp: fresh.player.maxHp,
      playerStamina: fresh.player.stamina,
      enemyHp: fresh.enemy.hp,
      enemyMaxHp: fresh.enemy.maxHp,
      enemyStamina: fresh.enemy.stamina,
      playerStateLabel: 'READY',
      enemyStateLabel: 'READY',
      coinsEarned: 0,
      winner: null,
    });
  }, [save, opponent]);

  useEffect(() => {
    resetBattle();
  }, [resetBattle]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'F1') {
        e.preventDefault();
        setDebugMode((d) => !d);
        return;
      }
      if (e.key === 'Escape') {
        setPaused((p) => !p);
        return;
      }

      const code = e.code;
      if (
        ['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(code)
      ) {
        e.preventDefault();
      }

      if (!e.repeat) {
        if (code === 'KeyJ' || code === 'KeyZ') pendingActionsRef.current.light = true;
        if (code === 'KeyL' || code === 'KeyX') pendingActionsRef.current.heavy = true;
        if (code === 'KeyQ' || code === 'KeyO') pendingActionsRef.current.swing = true;
        if (code === 'KeyU' || code === 'KeyC') pendingActionsRef.current.grab = true;
        if (code === 'KeyI' || code === 'KeyV') pendingActionsRef.current.magic = true;
        if (code === 'KeyE') pendingActionsRef.current.dash = true;
      }
      heldKeysRef.current.add(code);
    };

    const onKeyUp = (e: KeyboardEvent) => {
      heldKeysRef.current.delete(e.code);
    };

    const onBlur = () => {
      heldKeysRef.current.clear();
    };

    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    window.addEventListener('blur', onBlur);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      window.removeEventListener('blur', onBlur);
    };
  }, []);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let rafId = 0;
    let lastTs = performance.now();
    let hudSyncAccum = 0;

    const loop = (now: number) => {
      const dt = Math.min(0.033, (now - lastTs) / 1000);
      lastTs = now;

      const world = worldRef.current;
      if (world) {
        if (!pausedRef.current) {
          const keys = heldKeysRef.current;
          const touch = touchHeldRef.current;
          const pending = pendingActionsRef.current;

          const input: InputState = {
            left: keys.has('KeyA') || keys.has('ArrowLeft') || touch.left,
            right: keys.has('KeyD') || keys.has('ArrowRight') || touch.right,
            up:
              keys.has('KeyW') ||
              keys.has('ArrowUp') ||
              keys.has('Space') ||
              touch.up,
            down: keys.has('KeyS') || keys.has('ArrowDown') || touch.down,
            block: keys.has('KeyK') || keys.has('KeyF') || touch.block,
            sprint: keys.has('ShiftLeft') || keys.has('ShiftRight') || touch.sprint,
            lightAttackPressed: pending.light,
            heavyAttackPressed: pending.heavy,
            swingPressed: pending.swing,
            grabPressed: pending.grab,
            magicPressed: pending.magic,
            dashPressed: pending.dash,
          };

          pending.light = false;
          pending.heavy = false;
          pending.swing = false;
          pending.grab = false;
          pending.magic = false;
          pending.dash = false;

          stepBattleWorld(world, input, opponent, dt);

          if (world.roundOver && !reportedResultRef.current && world.victoryTimer >= 0.95) {
            reportedResultRef.current = true;
            const totalReward =
              world.winner === 'player'
                ? opponent.coinReward + world.coinsEarnedThisFight
                : Math.max(10, Math.floor(world.coinsEarnedThisFight * 0.5));
            world.coinsEarnedThisFight = totalReward;
            onFightComplete(world.winner === 'player', totalReward);
          }
        }

        // Render frame
        ctx.save();
        ctx.clearRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);
        if (world.shakeAmount > 0.2) {
          const sx = (Math.random() - 0.5) * world.shakeAmount;
          const sy = (Math.random() - 0.5) * world.shakeAmount;
          ctx.translate(sx, sy);
        }

        drawArenaBackground(ctx, arena, world.timeSec);
        drawFighter(ctx, world.enemy, world.timeSec, debugRef.current);
        drawFighter(ctx, world.player, world.timeSec, debugRef.current);
        drawEffects(
          ctx,
          world.projectiles,
          world.starbursts,
          world.dustPuffs,
          world.floatingTexts,
          world.screenFlashAlpha
        );
        ctx.restore();

        hudSyncAccum += dt;
        if (hudSyncAccum >= 0.05) {
          hudSyncAccum = 0;
          const pTired =
            world.player.hp < world.player.maxHp * 0.25 || world.player.stamina <= 5;
          const eTired =
            world.enemy.hp < world.enemy.maxHp * 0.25 || world.enemy.stamina <= 5;
          setHud({
            playerHp: Math.ceil(world.player.hp),
            playerMaxHp: world.player.maxHp,
            playerStamina: Math.round(world.player.stamina),
            enemyHp: Math.ceil(world.enemy.hp),
            enemyMaxHp: world.enemy.maxHp,
            enemyStamina: Math.round(world.enemy.stamina),
            playerStateLabel: world.player.isBlocking
              ? 'GUARD'
              : pTired
                ? 'TIRED'
                : 'READY',
            enemyStateLabel: world.enemy.isBlocking
              ? 'GUARD'
              : eTired
                ? 'TIRED'
                : 'READY',
            coinsEarned: world.coinsEarnedThisFight,
            winner:
              world.roundOver && world.victoryTimer >= 0.95 ? world.winner : null,
          });
        }
      }

      rafId = requestAnimationFrame(loop);
    };

    rafId = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(rafId);
  }, [arena, opponent, onFightComplete]);

  const setTouchHold = (key: keyof typeof touchHeldRef.current, active: boolean) => {
    touchHeldRef.current[key] = active;
  };

  const triggerAction = (key: keyof typeof pendingActionsRef.current) => {
    pendingActionsRef.current[key] = true;
  };

  const playerHpPct = Math.max(0, Math.min(100, (hud.playerHp / hud.playerMaxHp) * 100));
  const enemyHpPct = Math.max(0, Math.min(100, (hud.enemyHp / hud.enemyMaxHp) * 100));

  return (
    <div className="min-h-screen bg-slate-950 text-white flex flex-col select-none">
      {/* Top Compact HUD */}
      <header className="w-full max-w-6xl mx-auto px-3 sm:px-6 pt-3 pb-2">
        <div className="flex flex-wrap items-center justify-between gap-3 mb-2.5">
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onBackToArenas}
              className="min-h-10 px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-semibold inline-flex items-center gap-1.5 transition-colors whitespace-nowrap"
            >
              <ArrowLeft className="w-4 h-4" />
              Arenas
            </button>
            <div className="text-xs sm:text-sm font-semibold text-slate-300 whitespace-nowrap">
              Act {arena.actNumber} · {arena.name} ·{' '}
              <span className="text-white">{opponent.name}</span>
            </div>
          </div>

          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => setDebugMode((d) => !d)}
              title="Toggle Debug Hitboxes (F1)"
              className={`min-h-10 px-2.5 py-1.5 rounded-lg text-xs font-mono-num font-bold inline-flex items-center gap-1.5 transition-colors whitespace-nowrap ${
                debugMode
                  ? 'bg-emerald-500 text-slate-950'
                  : 'bg-slate-800 text-slate-300 hover:bg-slate-700'
              }`}
            >
              <Bug className="w-3.5 h-3.5" />
              F1
            </button>
            <button
              type="button"
              onClick={() => setShowTouchPad((v) => !v)}
              title="Toggle On-Screen Controls"
              className={`min-h-10 px-2.5 py-1.5 rounded-lg text-xs font-semibold inline-flex items-center gap-1.5 transition-colors whitespace-nowrap ${
                showTouchPad
                  ? 'bg-sky-500 text-slate-950'
                  : 'bg-slate-800 text-slate-300 hover:bg-slate-700'
              }`}
            >
              <Gamepad2 className="w-4 h-4" />
              Pad
            </button>
            <button
              type="button"
              onClick={onOpenControls}
              className="min-h-10 min-w-10 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 inline-flex items-center justify-center transition-colors"
              aria-label="Controls"
            >
              <HelpCircle className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={onToggleMute}
              className="min-h-10 min-w-10 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 inline-flex items-center justify-center transition-colors"
              aria-label={save.muted ? 'Unmute' : 'Mute'}
            >
              {save.muted ? (
                <VolumeX className="w-4 h-4" />
              ) : (
                <Volume2 className="w-4 h-4" />
              )}
            </button>
            <button
              type="button"
              onClick={() => setPaused((p) => !p)}
              className="min-h-10 min-w-10 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 inline-flex items-center justify-center transition-colors"
              aria-label={paused ? 'Resume' : 'Pause'}
            >
              {paused ? <Play className="w-4 h-4" /> : <Pause className="w-4 h-4" />}
            </button>
          </div>
        </div>

        {/* Dual Health & Stamina Bars */}
        <div className="grid grid-cols-2 gap-3 sm:gap-6 items-start">
          {/* Player Meter */}
          <div>
            <div className="flex items-center justify-between text-xs mb-1">
              <span className="font-bold text-white">You · {hud.playerStateLabel}</span>
              <span className="font-mono-num text-slate-300">
                HP: {hud.playerHp}/{hud.playerMaxHp}
              </span>
            </div>
            <div className="h-3.5 w-full rounded-full bg-slate-800 overflow-hidden">
              <div
                className={`h-full transition-all duration-100 ${
                  playerHpPct < 25 ? 'bg-rose-500' : 'bg-emerald-400'
                }`}
                style={{ width: `${playerHpPct}%` }}
              />
            </div>
            <div className="mt-1 flex items-center gap-2">
              <div className="h-1.5 flex-1 rounded-full bg-slate-800 overflow-hidden">
                <div
                  className="h-full bg-sky-400 transition-all duration-75"
                  style={{ width: `${hud.playerStamina}%` }}
                />
              </div>
              <span className="font-mono-num text-[11px] text-sky-300">
                STM {hud.playerStamina}
              </span>
            </div>
          </div>

          {/* Opponent Meter */}
          <div>
            <div className="flex items-center justify-between text-xs mb-1">
              <span className="font-mono-num text-slate-300">
                HP: {hud.enemyHp}/{hud.enemyMaxHp}
              </span>
              <span className="font-bold text-white">
                {opponent.name} · {hud.enemyStateLabel}
              </span>
            </div>
            <div className="h-3.5 w-full rounded-full bg-slate-800 overflow-hidden flex justify-end">
              <div
                className="h-full bg-rose-500 transition-all duration-100"
                style={{ width: `${enemyHpPct}%` }}
              />
            </div>
            <div className="mt-1 flex items-center gap-2">
              <span className="font-mono-num text-[11px] text-amber-300">
                STM {hud.enemyStamina}
              </span>
              <div className="h-1.5 flex-1 rounded-full bg-slate-800 overflow-hidden flex justify-end">
                <div
                  className="h-full bg-amber-400 transition-all duration-75"
                  style={{ width: `${hud.enemyStamina}%` }}
                />
              </div>
            </div>
          </div>
        </div>
      </header>

      {/* Main Arena Stage */}
      <main className="flex-1 flex flex-col items-center justify-center px-2 sm:px-6 pb-3">
        <div className="relative w-full max-w-5xl aspect-[16/9] rounded-2xl overflow-hidden shadow-2xl border border-slate-800 bg-sky-500">
          <canvas
            ref={canvasRef}
            width={CANVAS_WIDTH}
            height={CANVAS_HEIGHT}
            className="w-full h-full block"
          />

          {/* Pause Overlay */}
          {paused && !hud.winner && (
            <div className="absolute inset-0 bg-slate-950/70 flex items-center justify-center p-4">
              <div className="bg-white text-slate-900 rounded-2xl p-6 w-full max-w-sm text-center shadow-2xl">
                <h2 className="font-display text-2xl font-extrabold">Match Paused</h2>
                <p className="text-sm text-slate-500 mt-1">
                  Act {arena.actNumber} · {opponent.name}
                </p>
                <div className="mt-5 flex flex-col gap-2.5">
                  <button
                    type="button"
                    onClick={() => setPaused(false)}
                    className="min-h-11 w-full rounded-xl bg-slate-900 text-white font-semibold text-sm hover:bg-slate-800 transition-colors"
                  >
                    Resume
                  </button>
                  <button
                    type="button"
                    onClick={resetBattle}
                    className="min-h-11 w-full rounded-xl bg-slate-100 text-slate-900 font-semibold text-sm hover:bg-slate-200 transition-colors"
                  >
                    Restart Fight
                  </button>
                  <button
                    type="button"
                    onClick={onBackToArenas}
                    className="min-h-11 w-full rounded-xl border border-slate-200 text-slate-700 font-semibold text-sm hover:bg-slate-50 transition-colors"
                  >
                    Exit to Arenas
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* Victory / Defeat Modal */}
          {hud.winner && (
            <div className="absolute inset-0 bg-slate-950/70 flex items-center justify-center p-4">
              <div className="bg-white text-slate-900 rounded-2xl p-6 w-full max-w-md text-center shadow-2xl">
                <p className="text-xs font-semibold text-slate-500">
                  Act {arena.actNumber} · {arena.name}
                </p>
                <h2 className="font-display text-3xl font-black mt-1">
                  {hud.winner === 'player' ? 'Victory!' : 'Defeated'}
                </h2>
                <p className="text-sm text-slate-600 mt-1">
                  {hud.winner === 'player'
                    ? `You knocked out ${opponent.name}.`
                    : `${opponent.name} took this round.`}
                </p>

                <div className="mt-4 py-3 px-4 rounded-xl bg-amber-50 border border-amber-200 inline-flex items-center gap-2 font-mono-num font-bold text-amber-900">
                  <Coins className="w-5 h-5 text-amber-600" />
                  <span>+{hud.coinsEarned} Coins Earned</span>
                </div>

                <div className="mt-5 grid grid-cols-2 gap-2.5">
                  {hud.winner === 'player' ? (
                    <button
                      type="button"
                      onClick={onNextFight}
                      className="col-span-2 min-h-11 rounded-xl bg-slate-900 text-white font-semibold text-sm hover:bg-slate-800 transition-colors"
                    >
                      {arenaIndex === ARENAS.length - 1 && isBoss
                        ? 'Back to Arenas'
                        : 'Next Fight'}
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={resetBattle}
                      className="col-span-2 min-h-11 rounded-xl bg-slate-900 text-white font-semibold text-sm hover:bg-slate-800 transition-colors inline-flex items-center justify-center gap-2"
                    >
                      <RotateCcw className="w-4 h-4" />
                      Play Again
                    </button>
                  )}

                  <button
                    type="button"
                    onClick={onOpenShop}
                    className="min-h-11 rounded-xl bg-amber-400 text-slate-950 font-semibold text-sm hover:bg-amber-300 transition-colors inline-flex items-center justify-center gap-1.5"
                  >
                    <ShoppingBag className="w-4 h-4" />
                    Shop
                  </button>
                  <button
                    type="button"
                    onClick={onBackToArenas}
                    className="min-h-11 rounded-xl border border-slate-200 text-slate-800 font-semibold text-sm hover:bg-slate-50 transition-colors"
                  >
                    Arenas
                  </button>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Responsive Touch / Mouse Controls */}
        {showTouchPad && (
          <div className="w-full max-w-5xl mt-3 flex flex-wrap items-center justify-between gap-3 px-1">
            {/* Movement Pad */}
            <div className="flex items-center gap-1.5 sm:gap-2">
              <button
                type="button"
                onPointerDown={() => setTouchHold('left', true)}
                onPointerUp={() => setTouchHold('left', false)}
                onPointerLeave={() => setTouchHold('left', false)}
                onPointerCancel={() => setTouchHold('left', false)}
                className="touch-control-btn min-h-12 min-w-12 px-3 rounded-xl bg-slate-800 active:bg-sky-500 active:text-slate-950 font-bold text-sm"
              >
                Left
              </button>
              <button
                type="button"
                onPointerDown={() => setTouchHold('up', true)}
                onPointerUp={() => setTouchHold('up', false)}
                onPointerLeave={() => setTouchHold('up', false)}
                onPointerCancel={() => setTouchHold('up', false)}
                className="touch-control-btn min-h-12 min-w-12 px-3 rounded-xl bg-slate-800 active:bg-sky-500 active:text-slate-950 font-bold text-sm"
              >
                Jump
              </button>
              <button
                type="button"
                onPointerDown={() => setTouchHold('down', true)}
                onPointerUp={() => setTouchHold('down', false)}
                onPointerLeave={() => setTouchHold('down', false)}
                onPointerCancel={() => setTouchHold('down', false)}
                className="touch-control-btn min-h-12 min-w-12 px-3 rounded-xl bg-slate-800 active:bg-sky-500 active:text-slate-950 font-bold text-sm"
              >
                Duck
              </button>
              <button
                type="button"
                onPointerDown={() => setTouchHold('right', true)}
                onPointerUp={() => setTouchHold('right', false)}
                onPointerLeave={() => setTouchHold('right', false)}
                onPointerCancel={() => setTouchHold('right', false)}
                className="touch-control-btn min-h-12 min-w-12 px-3 rounded-xl bg-slate-800 active:bg-sky-500 active:text-slate-950 font-bold text-sm"
              >
                Right
              </button>
              <button
                type="button"
                onPointerDown={() => triggerAction('dash')}
                className="touch-control-btn min-h-12 px-3 rounded-xl bg-slate-700 active:bg-amber-400 active:text-slate-950 font-bold text-sm"
              >
                Dash
              </button>
            </div>

            {/* Combat Buttons */}
            <div className="flex flex-wrap items-center gap-1.5 sm:gap-2">
              <button
                type="button"
                onPointerDown={() => setTouchHold('block', true)}
                onPointerUp={() => setTouchHold('block', false)}
                onPointerLeave={() => setTouchHold('block', false)}
                onPointerCancel={() => setTouchHold('block', false)}
                className="touch-control-btn min-h-12 px-3.5 rounded-xl bg-slate-700 active:bg-white active:text-slate-950 font-bold text-sm"
              >
                Block
              </button>
              <button
                type="button"
                onPointerDown={() => triggerAction('light')}
                className="touch-control-btn min-h-12 px-3.5 rounded-xl bg-rose-600 active:bg-rose-400 font-bold text-sm"
              >
                Punch
              </button>
              <button
                type="button"
                onPointerDown={() => triggerAction('heavy')}
                className="touch-control-btn min-h-12 px-3.5 rounded-xl bg-orange-600 active:bg-orange-400 font-bold text-sm"
              >
                Kick
              </button>
              <button
                type="button"
                onPointerDown={() => triggerAction('swing')}
                className="touch-control-btn min-h-12 px-3.5 rounded-xl bg-sky-600 active:bg-sky-400 font-bold text-sm"
              >
                Swing
              </button>
              <button
                type="button"
                onPointerDown={() => triggerAction('grab')}
                className="touch-control-btn min-h-12 px-3.5 rounded-xl bg-emerald-600 active:bg-emerald-400 font-bold text-sm"
              >
                Throw
              </button>
              <button
                type="button"
                onPointerDown={() => triggerAction('magic')}
                className="touch-control-btn min-h-12 px-3.5 rounded-xl bg-violet-600 active:bg-violet-400 font-bold text-sm"
              >
                Magic
              </button>
            </div>
          </div>
        )}
      </main>
    </div>
  );
}
