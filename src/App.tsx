import { useCallback, useEffect, useState } from 'react';
import {
  Coins,
  HelpCircle,
  ShoppingBag,
  Swords,
  Trophy,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { ArenaSelect } from './components/ArenaSelect';
import { BattleView } from './components/BattleView';
import { ControlsModal } from './components/ControlsModal';
import { PWAInstallButton } from './components/PWAInstallButton';
import { ShopView } from './components/ShopModal';
import { TitlePreviewCanvas } from './components/TitlePreviewCanvas';
import { ARENAS, DEFAULT_SAVE_DATA, GAME_TITLE, WEAPONS } from './game/constants';
import { soundFX } from './game/sound';
import { GameScreen, SaveData } from './game/types';

const STORAGE_KEY = 'stick_clash_save_v1';

function loadSaveData(): SaveData {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return DEFAULT_SAVE_DATA;
    const parsed = JSON.parse(raw) as Partial<SaveData>;
    return {
      ...DEFAULT_SAVE_DATA,
      ...parsed,
      ownedWeapons:
        Array.isArray(parsed.ownedWeapons) && parsed.ownedWeapons.length > 0
          ? parsed.ownedWeapons
          : ['fists'],
      ownedGear: Array.isArray(parsed.ownedGear) ? parsed.ownedGear : [],
      equippedGear: Array.isArray(parsed.equippedGear) ? parsed.equippedGear : [],
      clearedBossArenas: Array.isArray(parsed.clearedBossArenas)
        ? parsed.clearedBossArenas
        : [],
    };
  } catch {
    return DEFAULT_SAVE_DATA;
  }
}

export default function App() {
  const [save, setSave] = useState<SaveData>(loadSaveData);
  const [screen, setScreen] = useState<GameScreen>('TITLE');
  const [activeArenaIdx, setActiveArenaIdx] = useState(0);
  const [activeIsBoss, setActiveIsBoss] = useState(false);
  const [showControls, setShowControls] = useState(false);

  useEffect(() => {
    soundFX.muted = save.muted;
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(save));
    } catch {
      // ignore storage errors
    }
  }, [save]);

  const handleToggleMute = useCallback(() => {
    setSave((prev) => ({ ...prev, muted: !prev.muted }));
  }, []);

  const handleStartQuickFight = () => {
    const targetArena = Math.min(save.unlockedArenaIndex, ARENAS.length - 1);
    const bossAlreadyCleared = save.clearedBossArenas.includes(targetArena);
    setActiveArenaIdx(targetArena);
    setActiveIsBoss(false);
    if (bossAlreadyCleared && targetArena === ARENAS.length - 1) {
      setActiveIsBoss(true);
    }
    setScreen('FIGHT');
  };

  const handleSelectMatch = (arenaIdx: number, isBoss: boolean) => {
    setActiveArenaIdx(arenaIdx);
    setActiveIsBoss(isBoss);
    setScreen('FIGHT');
  };

  const handleFightComplete = useCallback(
    (won: boolean, coinsEarned: number) => {
      setSave((prev) => {
        const nextCoins = prev.coins + coinsEarned;
        if (!won) {
          return { ...prev, coins: nextCoins };
        }
        let nextUnlocked = prev.unlockedArenaIndex;
        let nextCleared = prev.clearedBossArenas;
        if (activeIsBoss) {
          if (!nextCleared.includes(activeArenaIdx)) {
            nextCleared = [...nextCleared, activeArenaIdx];
          }
          if (activeArenaIdx + 1 > nextUnlocked && activeArenaIdx + 1 < ARENAS.length) {
            nextUnlocked = activeArenaIdx + 1;
          }
        }
        return {
          ...prev,
          coins: nextCoins,
          unlockedArenaIndex: nextUnlocked,
          clearedBossArenas: nextCleared,
        };
      });
    },
    [activeArenaIdx, activeIsBoss]
  );

  const handleNextFight = () => {
    if (!activeIsBoss) {
      setActiveIsBoss(true);
      setScreen('FIGHT');
    } else if (activeArenaIdx + 1 < ARENAS.length) {
      setActiveArenaIdx(activeArenaIdx + 1);
      setActiveIsBoss(false);
      setScreen('FIGHT');
    } else {
      setScreen('ARENAS');
    }
  };

  const equippedWeapon =
    WEAPONS.find((w) => w.id === save.equippedWeapon) || WEAPONS[0];

  if (screen === 'FIGHT') {
    return (
      <>
        <BattleView
          key={`${activeArenaIdx}-${activeIsBoss ? 'boss' : 'rival'}`}
          arenaIndex={activeArenaIdx}
          isBoss={activeIsBoss}
          save={save}
          onFightComplete={handleFightComplete}
          onNextFight={handleNextFight}
          onOpenShop={() => setScreen('SHOP')}
          onBackToArenas={() => setScreen('ARENAS')}
          onOpenControls={() => setShowControls(true)}
          onToggleMute={handleToggleMute}
        />
        {showControls && <ControlsModal onClose={() => setShowControls(false)} />}
      </>
    );
  }

  if (screen === 'ARENAS') {
    return (
      <>
        <ArenaSelect
          save={save}
          onSelectMatch={handleSelectMatch}
          onOpenShop={() => setScreen('SHOP')}
          onBack={() => setScreen('TITLE')}
        />
        {showControls && <ControlsModal onClose={() => setShowControls(false)} />}
      </>
    );
  }

  if (screen === 'SHOP') {
    return (
      <>
        <ShopView
          save={save}
          onUpdateSave={setSave}
          onBack={() => setScreen('ARENAS')}
        />
        {showControls && <ControlsModal onClose={() => setShowControls(false)} />}
      </>
    );
  }

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 flex flex-col">
      {/* 3-Zone Top Bar */}
      <header className="w-full max-w-6xl mx-auto px-4 sm:px-6 py-4 flex items-center justify-between gap-8 border-b border-slate-200">
        <a
          href="#top"
          onClick={(e) => {
            e.preventDefault();
            setScreen('TITLE');
          }}
          className="font-display text-xl font-black tracking-tight text-slate-900 whitespace-nowrap shrink-0"
        >
          {GAME_TITLE}
        </a>

        <nav className="hidden md:flex items-center gap-7 text-sm font-semibold text-slate-600">
          <button
            type="button"
            onClick={() => setScreen('ARENAS')}
            className="hover:text-slate-900 transition-colors whitespace-nowrap shrink-0"
          >
            Six Arenas
          </button>
          <button
            type="button"
            onClick={() => setScreen('SHOP')}
            className="hover:text-slate-900 transition-colors whitespace-nowrap shrink-0"
          >
            Armory Shop
          </button>
          <button
            type="button"
            onClick={() => setShowControls(true)}
            className="hover:text-slate-900 transition-colors whitespace-nowrap shrink-0"
          >
            Move List
          </button>
          <button
            type="button"
            onClick={handleToggleMute}
            className="hover:text-slate-900 transition-colors whitespace-nowrap shrink-0 inline-flex items-center gap-1.5"
          >
            {save.muted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
            {save.muted ? 'Muted' : 'Sound On'}
          </button>
        </nav>

        <div className="shrink-0">
          <button
            type="button"
            onClick={handleStartQuickFight}
            className="min-h-10 px-5 py-2 rounded-xl bg-slate-900 text-white text-sm font-semibold hover:bg-slate-800 transition-colors whitespace-nowrap shrink-0"
          >
            Start Game
          </button>
        </div>
      </header>

      {/* Main Hero */}
      <main className="flex-1 w-full max-w-6xl mx-auto px-4 sm:px-6 py-8 sm:py-12">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-stretch">
          <div className="lg:col-span-5 flex flex-col justify-center">
            <p className="text-sm font-semibold text-sky-700">
              Six Acts · 12 Rivals & Bosses · Classic Stickman Combat
            </p>
            <h1 className="font-display text-4xl sm:text-5xl font-black tracking-tight text-slate-900 mt-2 text-balance">
              Battle Through Six Bright Arenas.
            </h1>
            <p className="text-base text-slate-600 mt-4 leading-relaxed">
              Master punches, high kicks, low sweeps, throws, and glowing weapon arcs.
              Earn coins from every clash to unlock blades, hammers, capes, and armor.
            </p>

            <div className="mt-6 flex flex-wrap items-center gap-3">
              <button
                type="button"
                onClick={() => setScreen('ARENAS')}
                className="min-h-12 px-6 py-3 rounded-xl bg-slate-900 text-white font-semibold text-sm hover:bg-slate-800 transition-colors inline-flex items-center gap-2 whitespace-nowrap"
              >
                <Swords className="w-4 h-4" />
                Choose Arena
              </button>
              <button
                type="button"
                onClick={() => setScreen('SHOP')}
                className="min-h-12 px-5 py-3 rounded-xl bg-amber-400 text-slate-950 font-semibold text-sm hover:bg-amber-300 transition-colors inline-flex items-center gap-2 whitespace-nowrap"
              >
                <ShoppingBag className="w-4 h-4" />
                Weapons & Gear
              </button>
              <button
                type="button"
                onClick={() => setShowControls(true)}
                className="min-h-12 px-4 py-3 rounded-xl bg-white border border-slate-200 text-slate-800 font-semibold text-sm hover:bg-slate-100 transition-colors inline-flex items-center gap-2 whitespace-nowrap"
              >
                <HelpCircle className="w-4 h-4" />
                Controls
              </button>
              <PWAInstallButton />
            </div>

            <div className="mt-8 pt-6 border-t border-slate-200 grid grid-cols-3 gap-4">
              <div>
                <div className="text-xs text-slate-500">Coins</div>
                <div className="font-mono-num text-lg font-bold text-slate-900 inline-flex items-center gap-1.5 mt-0.5">
                  <Coins className="w-4 h-4 text-amber-600" />
                  {save.coins}
                </div>
              </div>
              <div>
                <div className="text-xs text-slate-500">Arenas Cleared</div>
                <div className="font-mono-num text-lg font-bold text-slate-900 inline-flex items-center gap-1.5 mt-0.5">
                  <Trophy className="w-4 h-4 text-sky-600" />
                  {save.clearedBossArenas.length}/{ARENAS.length}
                </div>
              </div>
              <div>
                <div className="text-xs text-slate-500">Weapon</div>
                <div className="text-sm font-bold text-slate-900 mt-1 truncate">
                  {equippedWeapon.name}
                </div>
              </div>
            </div>
          </div>

          <div className="lg:col-span-7">
            <div className="w-full h-full min-h-[260px] aspect-[16/9] rounded-2xl overflow-hidden border border-slate-200 shadow-lg bg-sky-500">
              <TitlePreviewCanvas save={save} />
            </div>
          </div>
        </div>

        {/* Clean 3-column summary row */}
        <section className="mt-12 pt-8 border-t border-slate-200 grid grid-cols-1 md:grid-cols-3 gap-6">
          <div>
            <h2 className="font-display text-lg font-bold text-slate-900">
              01. Smooth Stickman Motion
            </h2>
            <p className="text-sm text-slate-600 mt-1.5 leading-relaxed">
              Every fighter uses a full joint-angle skeleton with ease-in-out keyframe
              interpolation, auto-facing, and startup/active/recovery hit frames.
            </p>
          </div>
          <div>
            <h2 className="font-display text-lg font-bold text-slate-900">
              02. Six Bright Acts & Bosses
            </h2>
            <p className="text-sm text-slate-600 mt-1.5 leading-relaxed">
              Fight colorful rivals and larger armored or caped bosses across six distinct
              radial-burst arenas from Azure Dojo to Solar Apex.
            </p>
          </div>
          <div>
            <h2 className="font-display text-lg font-bold text-slate-900">
              03. Weapons, Gear & Debug Mode
            </h2>
            <p className="text-sm text-slate-600 mt-1.5 leading-relaxed">
              Spend battle coins on katanas, halberds, hammers, headbands, and capes.
              Press F1 in any match to inspect hitboxes, joints, and animation frames.
            </p>
          </div>
        </section>
      </main>

      {showControls && <ControlsModal onClose={() => setShowControls(false)} />}
    </div>
  );
}
