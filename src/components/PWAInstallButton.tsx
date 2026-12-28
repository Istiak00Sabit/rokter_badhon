import React, { useState } from 'react';
import { Download } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { usePWAInstall } from '../hooks/usePWAInstall';

export const PWAInstallButton: React.FC = () => {
  const { language } = useApp();
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [showIOSGuide, setShowIOSGuide] = useState(false);

  if (isInstalled) {
    return null;
  }

  if (isInstallable) {
    return (
      <button
        type="button"
        onClick={() => void install()}
        className="w-full h-11 rounded-xl bg-[#C81E2B] hover:bg-[#8F111B] text-white text-sm font-bold inline-flex items-center justify-center gap-2 transition-all active:scale-[0.985] cursor-pointer shadow-[0_8px_18px_-8px_rgba(143,17,27,0.65)]"
      >
        <Download className="h-4 w-4 shrink-0" />
        <span>{language === 'bn' ? 'অ্যাপ ইনস্টল করুন' : 'Install App'}</span>
      </button>
    );
  }

  if (isIOS) {
    return (
      <>
        <button
          type="button"
          onClick={() => setShowIOSGuide(true)}
          className="w-full h-11 rounded-xl border border-[#C81E2B]/35 bg-white hover:bg-[#FDE8EA] text-[#C81E2B] text-sm font-bold inline-flex items-center justify-center gap-2 transition-all active:scale-[0.985] cursor-pointer"
        >
          <Download className="h-4 w-4 shrink-0" />
          <span>{language === 'bn' ? 'iPhone-এ ইনস্টল করুন' : 'Install on iPhone'}</span>
        </button>

        {showIOSGuide && (
          <div
            className="fixed inset-0 z-50 bg-black/45 flex items-center justify-center p-4"
            role="dialog"
            aria-modal="true"
          >
            <div className="bg-white rounded-2xl max-w-sm w-full p-6 shadow-xl space-y-4">
              <h3 className="text-lg font-bold text-[#212121]">
                {language === 'bn' ? 'হোম স্ক্রিনে যোগ করুন' : 'Add to Home Screen'}
              </h3>
              <p className="text-sm text-[#757575] leading-relaxed">
                {language === 'bn' ? (
                  <>
                    ১. Safari-এর নিচের <strong>Share</strong> বাটনে ট্যাপ করুন।
                    <br />
                    ২. নিচে স্ক্রল করে <strong>Add to Home Screen</strong> নির্বাচন করুন।
                  </>
                ) : (
                  <>
                    1. Tap the <strong>Share</strong> button in Safari.
                    <br />
                    2. Scroll down and tap <strong>Add to Home Screen</strong>.
                  </>
                )}
              </p>
              <button
                type="button"
                onClick={() => setShowIOSGuide(false)}
                className="w-full h-10 rounded-xl bg-[#E53935] text-white text-sm font-bold hover:bg-[#B71C1C] cursor-pointer"
              >
                {language === 'bn' ? 'বন্ধ করুন' : 'Close'}
              </button>
            </div>
          </div>
        )}
      </>
    );
  }

  return null;
};
