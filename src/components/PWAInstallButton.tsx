import { useState } from 'react';
import { Download, Smartphone, X } from 'lucide-react';
import { usePWAInstall } from '../hooks/usePWAInstall';

export function PWAInstallButton() {
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [showGuide, setShowGuide] = useState(false);

  if (isInstalled) {
    return null;
  }

  if (isInstallable) {
    return (
      <button
        type="button"
        onClick={install}
        className="min-h-12 px-5 py-3 rounded-xl bg-sky-600 text-white font-semibold text-sm hover:bg-sky-500 transition-colors inline-flex items-center gap-2 whitespace-nowrap"
      >
        <Download className="w-4 h-4" />
        Install App
      </button>
    );
  }

  return (
    <>
      <button
        type="button"
        onClick={() => setShowGuide(true)}
        className="min-h-12 px-4 py-3 rounded-xl bg-white border border-slate-200 text-slate-800 font-semibold text-sm hover:bg-slate-100 transition-colors inline-flex items-center gap-2 whitespace-nowrap"
      >
        <Smartphone className="w-4 h-4" />
        Install on Phone
      </button>

      {showGuide && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4"
          onClick={() => setShowGuide(false)}
        >
          <div
            className="w-full max-w-md rounded-2xl bg-white text-slate-900 p-6 shadow-2xl border border-slate-200"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between">
              <h3 className="font-display text-xl font-extrabold">
                Install Stick Clash on Phone
              </h3>
              <button
                type="button"
                onClick={() => setShowGuide(false)}
                className="min-h-10 min-w-10 rounded-lg text-slate-500 hover:bg-slate-100 inline-flex items-center justify-center"
                aria-label="Close install guide"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="mt-4 space-y-4 text-sm text-slate-600">
              {isIOS ? (
                <div className="space-y-2">
                  <p className="font-semibold text-slate-900">iPhone / iPad (Safari)</p>
                  <p>1. Tap the Share button in the Safari toolbar.</p>
                  <p>2. Scroll down and tap Add to Home Screen.</p>
                  <p>3. Tap Add to launch Stick Clash full-screen like an app.</p>
                </div>
              ) : (
                <>
                  <div className="space-y-1.5">
                    <p className="font-semibold text-slate-900">Android (Chrome)</p>
                    <p>
                      Open the app link in Chrome, tap the three-dot menu, and select
                      Install app or Add to Home screen.
                    </p>
                  </div>
                  <div className="h-px bg-slate-100" />
                  <div className="space-y-1.5">
                    <p className="font-semibold text-slate-900">iPhone / iPad (Safari)</p>
                    <p>
                      Open the app link in Safari, tap Share, and select Add to Home
                      Screen.
                    </p>
                  </div>
                </>
              )}
            </div>

            <button
              type="button"
              onClick={() => setShowGuide(false)}
              className="mt-5 min-h-11 w-full rounded-xl bg-slate-900 text-white text-sm font-semibold hover:bg-slate-800 transition-colors"
            >
              Done
            </button>
          </div>
        </div>
      )}
    </>
  );
}
