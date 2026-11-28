import { ArrowLeft, Coins, Crown, Lock, ShoppingBag, Swords } from 'lucide-react';
import { ARENAS } from '../game/constants';
import { SaveData } from '../game/types';

interface ArenaSelectProps {
  save: SaveData;
  onSelectMatch: (arenaIdx: number, isBoss: boolean) => void;
  onOpenShop: () => void;
  onBack: () => void;
}

export function ArenaSelect({
  save,
  onSelectMatch,
  onOpenShop,
  onBack,
}: ArenaSelectProps) {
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
              Home
            </button>
            <div>
              <h1 className="font-display text-2xl sm:text-3xl font-extrabold tracking-tight">
                Six Arenas
              </h1>
              <p className="text-sm text-slate-500">
                Defeat each arena rival and boss to unlock the next act and earn coins.
              </p>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <div className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-amber-50 border border-amber-200 text-amber-900 font-mono-num font-bold text-sm">
              <Coins className="w-4 h-4 text-amber-600" />
              <span>{save.coins} Coins</span>
            </div>
            <button
              type="button"
              onClick={onOpenShop}
              className="min-h-11 px-4 py-2 rounded-xl bg-slate-900 text-white text-sm font-semibold hover:bg-slate-800 transition-colors inline-flex items-center gap-2 whitespace-nowrap"
            >
              <ShoppingBag className="w-4 h-4" />
              Shop
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5 mt-6">
          {ARENAS.map((arena, idx) => {
            const unlocked = idx <= save.unlockedArenaIndex;
            const bossCleared = save.clearedBossArenas.includes(idx);

            return (
              <div
                key={arena.id}
                className={`rounded-2xl border overflow-hidden bg-white transition-all ${
                  unlocked ? 'border-slate-200 shadow-sm' : 'border-slate-200 opacity-75'
                }`}
              >
                {/* Bright saturated gradient banner matching the arena's radial burst */}
                <div
                  className="h-28 p-5 flex flex-col justify-between relative overflow-hidden"
                  style={{
                    background: `radial-gradient(circle at 75% 45%, ${arena.burstCenter} 0%, ${arena.bgBottom} 38%, ${arena.bgTop} 100%)`,
                  }}
                >
                  <div className="flex items-center justify-between text-xs font-semibold text-slate-900">
                    <span>
                      Act {arena.actNumber} · {arena.subtitle}
                    </span>
                    {bossCleared ? (
                      <span className="font-mono-num text-emerald-950 bg-white/80 px-2 py-0.5 rounded">
                        Cleared
                      </span>
                    ) : !unlocked ? (
                      <Lock className="w-4 h-4 text-slate-900" />
                    ) : null}
                  </div>
                  <h2 className="font-display text-2xl font-extrabold text-slate-900 tracking-tight">
                    {arena.name}
                  </h2>
                </div>

                <div className="p-5 space-y-4">
                  {/* Rival Fight */}
                  <div className="flex items-center justify-between gap-3">
                    <div>
                      <div className="flex items-center gap-2">
                        <span
                          className="w-3.5 h-3.5 rounded-full shrink-0"
                          style={{ backgroundColor: arena.rival.color }}
                        />
                        <span className="font-semibold text-slate-900 text-sm">
                          {arena.rival.name}
                        </span>
                      </div>
                      <p className="text-xs text-slate-500 mt-0.5 font-mono-num">
                        Rival · {arena.rival.maxHp} HP · +{arena.rival.coinReward} Coins
                      </p>
                    </div>
                    <button
                      type="button"
                      disabled={!unlocked}
                      onClick={() => onSelectMatch(idx, false)}
                      className={`min-h-10 px-3.5 py-2 rounded-lg text-xs font-semibold inline-flex items-center gap-1.5 whitespace-nowrap transition-colors ${
                        unlocked
                          ? 'bg-slate-900 text-white hover:bg-slate-800'
                          : 'bg-slate-100 text-slate-400 cursor-not-allowed'
                      }`}
                    >
                      <Swords className="w-3.5 h-3.5" />
                      Fight Rival
                    </button>
                  </div>

                  <div className="h-px bg-slate-100" />

                  {/* Boss Fight */}
                  <div className="flex items-center justify-between gap-3">
                    <div>
                      <div className="flex items-center gap-2">
                        <span
                          className="w-3.5 h-3.5 rounded-full shrink-0"
                          style={{ backgroundColor: arena.boss.color }}
                        />
                        <span className="font-semibold text-slate-900 text-sm">
                          {arena.boss.name}
                        </span>
                      </div>
                      <p className="text-xs text-slate-500 mt-0.5 font-mono-num">
                        Boss · {arena.boss.maxHp} HP · +{arena.boss.coinReward} Coins
                      </p>
                    </div>
                    <button
                      type="button"
                      disabled={!unlocked}
                      onClick={() => onSelectMatch(idx, true)}
                      className={`min-h-10 px-3.5 py-2 rounded-lg text-xs font-semibold inline-flex items-center gap-1.5 whitespace-nowrap transition-colors ${
                        unlocked
                          ? 'bg-amber-500 text-slate-950 hover:bg-amber-400'
                          : 'bg-slate-100 text-slate-400 cursor-not-allowed'
                      }`}
                    >
                      <Crown className="w-3.5 h-3.5" />
                      Fight Boss
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
