import React, { useState } from 'react';
import { Volume2, VolumeX, Users } from 'lucide-react';

interface TitleScreenProps {
  onStart: () => void;
  onOpenStudio: () => void;
  muted: boolean;
  onToggleMute: () => void;
  bestScore: number;
}

export const TitleScreen: React.FC<TitleScreenProps> = ({
  onStart,
  onOpenStudio,
  muted,
  onToggleMute,
  bestScore,
}) => {
  const [imgFailed, setImgFailed] = useState(false);

  return (
    <div className="absolute inset-0 z-10 overflow-hidden bg-[#131926] select-none">
      {/* Illustrated Key-Art Backdrop */}
      {!imgFailed ? (
        <img
          src="/src/assets/images/khiva_title_bg_1796705134246.jpg"
          alt="Xiva Ichan-Qal'a manzarasi"
          referrerPolicy="no-referrer"
          onError={() => setImgFailed(true)}
          className="absolute inset-0 h-full w-full object-cover"
        />
      ) : (
        <div
          className="absolute inset-0"
          style={{
            background:
              'linear-gradient(180deg, #162036 0%, #3a324c 38%, #c97d42 75%, #5c3a21 100%)',
          }}
        />
      )}

      {/* Subtle top-and-bottom readability scrims without obscuring central fortress */}
      <div
        className="pointer-events-none absolute inset-0"
        style={{
          background:
            'linear-gradient(180deg, rgba(14,18,29,0.72) 0%, rgba(14,18,29,0.12) 38%, rgba(14,18,29,0.08) 62%, rgba(12,15,22,0.88) 100%)',
        }}
      />

      {/* Top right sound button */}
      <div className="absolute top-3.5 right-3.5 z-20">
        <button
          type="button"
          onClick={(e) => {
            e.currentTarget.blur();
            onToggleMute();
          }}
          aria-label={muted ? 'Ovozni yoqish' : "Ovozni o'chirish"}
          className="flex h-10 w-10 items-center justify-center rounded-lg border border-amber-300/30 bg-[#121824]/85 text-amber-100 transition-transform active:scale-95 hover:border-teal-400"
        >
          {muted ? <VolumeX className="h-4 w-4" /> : <Volume2 className="h-4 w-4" />}
        </button>
      </div>

      {/* Upper 35% Calm Negative Space: Bespoke Inline SVG Title Emblem */}
      <div className="relative z-10 flex flex-col items-center px-5 pt-11 text-center">
        <svg
          viewBox="0 0 320 112"
          className="w-full max-w-[300px] drop-shadow-[0_6px_16px_rgba(0,0,0,0.65)]"
          aria-label="Xiva Qal'asi"
        >
          {/* Turquoise Khiva Majolica Arch Ornament */}
          <path
            d="M42 26 L128 26 Q160 4 192 26 L278 26"
            fill="none"
            stroke="#2dd4bf"
            strokeWidth="2.2"
            strokeLinecap="round"
          />
          <circle cx="160" cy="11" r="4.5" fill="#fbbf24" />
          <path d="M156 11 A5 5 0 1 0 164 11 A4 4 0 1 1 156 11" fill="#fef3c7" />

          {/* Main Display Title */}
          <text
            x="160"
            y="62"
            textAnchor="middle"
            fill="#fef3c7"
            stroke="#0f172a"
            strokeWidth="5"
            style={{
              fontFamily: 'var(--font-display)',
              fontWeight: 800,
              fontSize: '33px',
              letterSpacing: '2px',
              paintOrder: 'stroke fill',
            }}
          >
            XIVA QAL&apos;ASI
          </text>

          {/* Ornamental Turquoise Rule */}
          <line x1="68" y1="79" x2="252" y2="79" stroke="#f59e0b" strokeWidth="1.5" opacity="0.85" />
          <rect x="156" y="75" width="8" height="8" transform="rotate(45 160 79)" fill="#14b8a6" />

          {/* Subtitle */}
          <text
            x="160"
            y="101"
            textAnchor="middle"
            fill="#cbd5e1"
            stroke="#0f172a"
            strokeWidth="3"
            style={{
              fontFamily: 'var(--font-sans)',
              fontWeight: 600,
              fontSize: '12.5px',
              letterSpacing: '1.2px',
              paintOrder: 'stroke fill',
            }}
          >
            XONLIK MUDOFAASI · 2D STRATEGIYA
          </text>
        </svg>

        {bestScore > 0 && (
          <div className="mt-1 text-xs font-medium tracking-wide text-amber-200/90 font-mono-num">
            Eng yaxshi natija: {bestScore}
          </div>
        )}
      </div>

      {/* Lower Safe Area: <= 3 Menu Actions + Single Flat Control Hint */}
      <div className="absolute inset-x-0 bottom-0 z-10 flex flex-col items-center gap-2.5 px-5 pb-4">
        <button
          type="button"
          data-start="true"
          onClick={(e) => {
            e.currentTarget.blur();
            onStart();
          }}
          className="w-full max-w-[290px] min-h-[48px] rounded-xl border border-amber-300/60 bg-amber-500 px-6 py-3 text-base font-bold tracking-wide text-[#111827] shadow-[0_6px_22px_rgba(245,158,11,0.35)] transition-transform hover:bg-amber-400 active:scale-[0.98] whitespace-nowrap"
        >
          Boshlash
        </button>

        <button
          type="button"
          onClick={(e) => {
            e.currentTarget.blur();
            onOpenStudio();
          }}
          className="flex w-full max-w-[290px] min-h-[44px] items-center justify-center gap-2 rounded-xl border border-teal-400/40 bg-[#13202e]/90 px-5 py-2.5 text-sm font-semibold text-teal-100 transition-colors hover:border-teal-300 hover:bg-[#192c3e] active:scale-[0.98] whitespace-nowrap"
        >
          <Users className="h-4 w-4 text-teal-300" />
          <span>2D Personajlar va Sprite</span>
        </button>

        <p className="pt-1 text-center text-[11px] font-medium tracking-tight text-slate-300/90">
          Bosish: Qurish va Yollash · Maydon: Sarkarda · Esc: Pauza
        </p>
      </div>
    </div>
  );
};
