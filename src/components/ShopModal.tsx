import { useEffect, useRef, useState } from 'react';
import { ArrowLeft, Check, Coins } from 'lucide-react';
import { ANIMATIONS } from '../game/animations';
import { createPlayerFighter } from '../game/combat';
import { ARENAS, GEAR, WEAPONS } from '../game/constants';
import { computeSkeleton, drawArenaBackground, drawFighter } from '../game/renderer';
import { soundFX } from '../game/sound';
import { SaveData } from '../game/types';

interface ShopViewProps {
  save: SaveData;
  onUpdateSave: (next: SaveData) => void;
  onBack: () => void;
}

export function ShopView({ save, onUpdateSave, onBack }: ShopViewProps) {
  const [tab, setTab] = useState<'weapons' | 'gear'>('weapons');
  const previewCanvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = previewCanvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const fighter = createPlayerFighter(save);
    fighter.x = 200;
    fighter.facing = 1;
    let timeSec = 0;
    let rafId = 0;
    let lastTs = performance.now();

    const loop = (now: number) => {
      const dt = Math.min(0.033, (now - lastTs) / 1000);
      lastTs = now;
      timeSec += dt;

      // Alternate between idle and weaponSwing to showcase equipped weapon & trail
      const cycle = timeSec % 2.4;
      const targetAnim =
        cycle > 1.25 && fighter.weapon.shape !== 'fists'
          ? 'weaponSwing'
          : cycle > 1.25
            ? 'punch'
            : 'idle';

      if (fighter.anim !== targetAnim) {
        fighter.anim = targetAnim;
        fighter.animTime = 0;
        fighter.animFrame = 0;
      }

      fighter.animTime += dt;
      const def = ANIMATIONS[fighter.anim];
      fighter.animFrame = def.loop
        ? Math.floor((fighter.animTime * 60) % def.totalFrames)
        : Math.min(def.totalFrames, Math.floor(fighter.animTime * 60));

      if (fighter.weapon.shape !== 'fists' && fighter.anim === 'weaponSwing') {
        const skel = computeSkeleton(fighter);
        fighter.trail.push({
          base: { ...skel.weaponBase },
          tip: { ...skel.weaponTip },
          alpha: 0.9,
          color: fighter.weapon.trailColor,
        });
        if (fighter.trail.length > 8) fighter.trail.shift();
      }
      for (let i = fighter.trail.length - 1; i >= 0; i--) {
        fighter.trail[i].alpha -= dt * 5;
        if (fighter.trail[i].alpha <= 0) fighter.trail.splice(i, 1);
      }

      ctx.save();
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      ctx.scale(canvas.width / 400, canvas.height / 340);
      ctx.save();
      ctx.translate(-280, -165);
      drawArenaBackground(ctx, ARENAS[0], timeSec);
      ctx.restore();
      ctx.save();
      ctx.translate(0, -165);
      drawFighter(ctx, fighter, timeSec, false);
      ctx.restore();
      ctx.restore();

      rafId = requestAnimationFrame(loop);
    };

    rafId = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(rafId);
  }, [save]);

  const handleBuyOrEquipWeapon = (weaponId: string, cost: number) => {
    const owned = save.ownedWeapons.includes(weaponId);
    if (owned) {
      soundFX.playWhoosh(320);
      onUpdateSave({ ...save, equippedWeapon: weaponId });
      return;
    }
    if (save.coins < cost) return;
    soundFX.playCoin();
    onUpdateSave({
      ...save,
      coins: save.coins - cost,
      ownedWeapons: [...save.ownedWeapons, weaponId],
      equippedWeapon: weaponId,
    });
  };

  const handleBuyOrToggleGear = (gearId: string, cost: number) => {
    const owned = save.ownedGear.includes(gearId);
    if (owned) {
      const isEquipped = save.equippedGear.includes(gearId);
      soundFX.playWhoosh(280);
      onUpdateSave({
        ...save,
        equippedGear: isEquipped
          ? save.equippedGear.filter((id) => id !== gearId)
          : [...save.equippedGear, gearId],
      });
      return;
    }
    if (save.coins < cost) return;
    soundFX.playCoin();
    onUpdateSave({
      ...save,
      coins: save.coins - cost,
      ownedGear: [...save.ownedGear, gearId],
      equippedGear: [...save.equippedGear, gearId],
    });
  };

  const fighterStats = createPlayerFighter(save);

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 py-6">
        <div className="flex flex-wrap items-center justify-between gap-4 pb-6 border-b border-slate-200">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={onBack}
              className="min-h-11 px-4 py-2 rounded-xl bg-white border border-slate-200 text-slate-800 text-sm font-semibold hover:bg-slate-100 transition-colors inline-flex items-center gap-2 whitespace-nowrap shrink-0"
            >
              <ArrowLeft className="w-4 h-4" />
              Back
            </button>
            <div>
              <h1 className="font-display text-2xl sm:text-3xl font-extrabold tracking-tight">
                Armory & Gear Shop
              </h1>
              <p className="text-sm text-slate-500">
                Equip weapons with glowing swing trails and protective accessories.
              </p>
            </div>
          </div>

          <div className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-amber-50 border border-amber-200 text-amber-900 font-mono-num font-bold text-base">
            <Coins className="w-5 h-5 text-amber-600" />
            <span>{save.coins} Coins</span>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 mt-6 items-start">
          {/* Left: Live Fighter Preview */}
          <div className="lg:col-span-4 bg-white rounded-2xl border border-slate-200 p-4 shadow-sm">
            <div className="aspect-[400/340] w-full rounded-xl overflow-hidden bg-sky-500">
              <canvas
                ref={previewCanvasRef}
                width={400}
                height={340}
                className="w-full h-full block"
              />
            </div>

            <div className="mt-4 pt-4 border-t border-slate-100 space-y-2 text-sm">
              <div className="flex justify-between">
                <span className="text-slate-500">Equipped Weapon</span>
                <span className="font-semibold text-slate-900">{fighterStats.weapon.name}</span>
              </div>
              <div className="flex justify-between font-mono-num">
                <span className="text-slate-500 font-sans">Max Health</span>
                <span className="font-bold text-slate-900">{fighterStats.maxHp} HP</span>
              </div>
              <div className="flex justify-between font-mono-num">
                <span className="text-slate-500 font-sans">Attack Power</span>
                <span className="font-bold text-slate-900">
                  +{fighterStats.weapon.damageBonus} · {Math.round(fighterStats.damageMultiplier * 100)}%
                </span>
              </div>
              <div className="flex justify-between font-mono-num">
                <span className="text-slate-500 font-sans">Armor Reduction</span>
                <span className="font-bold text-slate-900">
                  {Math.round(fighterStats.damageReduction * 100)}%
                </span>
              </div>
            </div>
          </div>

          {/* Right: Weapons / Gear Catalog */}
          <div className="lg:col-span-8">
            <div className="inline-flex p-1 bg-slate-200/75 rounded-xl mb-5">
              <button
                type="button"
                onClick={() => setTab('weapons')}
                className={`min-h-10 px-5 py-2 rounded-lg text-sm font-semibold transition-colors whitespace-nowrap ${
                  tab === 'weapons'
                    ? 'bg-white text-slate-900 shadow-sm'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                Weapons ({WEAPONS.length})
              </button>
              <button
                type="button"
                onClick={() => setTab('gear')}
                className={`min-h-10 px-5 py-2 rounded-lg text-sm font-semibold transition-colors whitespace-nowrap ${
                  tab === 'gear'
                    ? 'bg-white text-slate-900 shadow-sm'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                Gear & Accessories ({GEAR.length})
              </button>
            </div>

            {tab === 'weapons' ? (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {WEAPONS.map((w) => {
                  const owned = save.ownedWeapons.includes(w.id);
                  const equipped = save.equippedWeapon === w.id;
                  const canAfford = save.coins >= w.cost;

                  return (
                    <div
                      key={w.id}
                      className={`bg-white rounded-2xl p-5 border transition-colors ${
                        equipped ? 'border-slate-900 ring-1 ring-slate-900' : 'border-slate-200'
                      }`}
                    >
                      <div className="flex items-start justify-between gap-3">
                        <div>
                          <h3 className="font-display text-lg font-bold text-slate-900">
                            {w.name}
                          </h3>
                          <p className="text-xs text-slate-500 mt-0.5 font-mono-num">
                            +{w.damageBonus} DMG · +{w.rangeBonus}px Reach
                          </p>
                        </div>
                        <span
                          className="w-5 h-5 rounded-full shrink-0 border border-slate-200"
                          style={{ backgroundColor: w.trailColor }}
                          title="Trail color"
                        />
                      </div>

                      <p className="text-sm text-slate-600 mt-3">{w.description}</p>

                      <div className="mt-4 pt-3 border-t border-slate-100 flex items-center justify-between">
                        <span className="font-mono-num text-sm font-bold text-slate-800">
                          {owned ? (equipped ? 'Equipped' : 'Owned') : `${w.cost} Coins`}
                        </span>

                        <button
                          type="button"
                          disabled={!owned && !canAfford}
                          onClick={() => handleBuyOrEquipWeapon(w.id, w.cost)}
                          className={`min-h-10 px-4 py-2 rounded-lg text-sm font-semibold transition-colors inline-flex items-center gap-1.5 whitespace-nowrap ${
                            equipped
                              ? 'bg-emerald-600 text-white'
                              : owned
                                ? 'bg-slate-900 text-white hover:bg-slate-800'
                                : canAfford
                                  ? 'bg-sky-600 text-white hover:bg-sky-500'
                                  : 'bg-slate-200 text-slate-400 cursor-not-allowed'
                          }`}
                        >
                          {equipped ? (
                            <>
                              <Check className="w-4 h-4" /> Equipped
                            </>
                          ) : owned ? (
                            'Equip'
                          ) : (
                            `Buy · ${w.cost}`
                          )}
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {GEAR.map((g) => {
                  const owned = save.ownedGear.includes(g.id);
                  const equipped = save.equippedGear.includes(g.id);
                  const canAfford = save.coins >= g.cost;

                  return (
                    <div
                      key={g.id}
                      className={`bg-white rounded-2xl p-5 border transition-colors ${
                        equipped ? 'border-slate-900 ring-1 ring-slate-900' : 'border-slate-200'
                      }`}
                    >
                      <div className="flex items-start justify-between gap-3">
                        <div>
                          <h3 className="font-display text-lg font-bold text-slate-900">
                            {g.name}
                          </h3>
                          <p className="text-xs text-slate-500 mt-0.5 font-mono-num">
                            +{g.maxHpBonus} HP · {Math.round(g.damageReduction * 100)}% Armor · +
                            {Math.round(g.attackBonus * 100)}% ATK
                          </p>
                        </div>
                        <span
                          className="w-5 h-5 rounded-full shrink-0 border border-slate-200"
                          style={{ backgroundColor: g.color }}
                        />
                      </div>

                      <p className="text-sm text-slate-600 mt-3">{g.description}</p>

                      <div className="mt-4 pt-3 border-t border-slate-100 flex items-center justify-between">
                        <span className="font-mono-num text-sm font-bold text-slate-800">
                          {owned ? (equipped ? 'Equipped' : 'Owned') : `${g.cost} Coins`}
                        </span>

                        <button
                          type="button"
                          disabled={!owned && !canAfford}
                          onClick={() => handleBuyOrToggleGear(g.id, g.cost)}
                          className={`min-h-10 px-4 py-2 rounded-lg text-sm font-semibold transition-colors inline-flex items-center gap-1.5 whitespace-nowrap ${
                            equipped
                              ? 'bg-emerald-600 text-white hover:bg-emerald-700'
                              : owned
                                ? 'bg-slate-900 text-white hover:bg-slate-800'
                                : canAfford
                                  ? 'bg-sky-600 text-white hover:bg-sky-500'
                                  : 'bg-slate-200 text-slate-400 cursor-not-allowed'
                          }`}
                        >
                          {equipped ? (
                            <>
                              <Check className="w-4 h-4" /> Unequip
                            </>
                          ) : owned ? (
                            'Equip'
                          ) : (
                            `Buy · ${g.cost}`
                          )}
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
