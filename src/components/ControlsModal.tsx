import { X } from 'lucide-react';

interface ControlsModalProps {
  onClose: () => void;
}

const MOVES: Array<{ input: string; move: string; detail: string }> = [
  { input: 'A / D or Left / Right', move: 'Walk & Run', detail: 'Hold Shift while moving to Run' },
  { input: 'E or Shift + Tap', move: 'Sprint / Dash', detail: 'Low forward dash with speed lines' },
  { input: 'W / Up / Space', move: 'Jump', detail: 'Leap over low sweeps or launch aerial kicks' },
  { input: 'S / Down', move: 'Duck', detail: 'Crouch low and guard' },
  { input: 'K / F', move: 'Block', detail: 'Cross arms to cut incoming damage by 80%' },
  { input: 'J / Z', move: 'Punch', detail: 'Fast forward strike' },
  { input: 'Q / Forward + J', move: 'Weapon Swing', detail: 'Wide glowing arc with equipped weapon' },
  { input: 'L / X', move: 'Kick', detail: 'Waist-height straight kick' },
  { input: 'Up + L', move: 'High Kick', detail: 'Upward head-height launcher kick' },
  { input: 'Down + J / L', move: 'Low Sweep', detail: 'Crouching sweep that knocks down blockers' },
  { input: 'Up + J', move: 'Uppercut', detail: 'Rising heavy strike' },
  { input: 'Air + J / L', move: 'Jump Kick', detail: 'Flying mid-air kick' },
  { input: 'U / C', move: 'Throw / Grab', detail: 'Reach forward and flip nearby opponents' },
  { input: 'I / V', move: 'Magic Blast', detail: 'Raise glowing hands and fire energy orb' },
  { input: 'F1', move: 'Debug Overlay', detail: 'Show hitboxes, joint dots, and frame phase' },
];

export function ControlsModal({ onClose }: ControlsModalProps) {
  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4"
      onClick={onClose}
    >
      <div
        className="w-full max-w-2xl rounded-2xl bg-white text-slate-900 shadow-2xl border border-slate-200 overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-200">
          <div>
            <h2 className="font-display text-xl font-extrabold tracking-tight text-slate-900">
              Controls & Move List
            </h2>
            <p className="text-sm text-slate-500">
              Keyboard shortcuts and on-screen touch buttons are both active in battle.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="min-h-10 min-w-10 inline-flex items-center justify-center rounded-lg text-slate-500 hover:text-slate-900 hover:bg-slate-100 transition-colors"
            aria-label="Close controls"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="max-h-[70vh] overflow-y-auto px-6 py-4 divide-y divide-slate-100">
          {MOVES.map((item) => (
            <div
              key={item.move}
              className="py-2.5 flex flex-col sm:flex-row sm:items-center justify-between gap-1 sm:gap-4"
            >
              <div className="flex items-center gap-3">
                <span className="font-semibold text-sm text-slate-900">{item.move}</span>
                <span className="text-xs text-slate-500">{item.detail}</span>
              </div>
              <kbd className="font-mono-num text-xs font-semibold text-slate-700 bg-slate-100 border border-slate-200 rounded-md px-2.5 py-1 whitespace-nowrap self-start sm:self-auto">
                {item.input}
              </kbd>
            </div>
          ))}
        </div>

        <div className="px-6 py-4 bg-slate-50 border-t border-slate-200 flex justify-end">
          <button
            type="button"
            onClick={onClose}
            className="px-5 py-2.5 rounded-lg bg-slate-900 text-white text-sm font-semibold hover:bg-slate-800 transition-colors whitespace-nowrap"
          >
            Got It
          </button>
        </div>
      </div>
    </div>
  );
}
