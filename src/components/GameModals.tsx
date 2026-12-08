import React from 'react';
import { RotateCcw, Play, Users, Home, Trophy, ShieldOff } from 'lucide-react';
import type { HudSnapshot } from '../game/types';

interface PauseModalProps {
  onResume: () => void;
  onRestart: () => void;
  onOpenStudio: () => void;
  onReturnTitle: () => void;
}

export const PauseModal: React.FC<PauseModalProps> = ({
  onResume,
  onRestart,
  onOpenStudio,
  onReturnTitle,
}) => {
  return (
    <div className="absolute inset-0 z-30 flex items-center justify-center bg-black/70 px-5">
      <div className="w-full max-w-[320px] rounded-2xl border border-amber-400/40 bg-[#131a27] p-5 text-center shadow-2xl">
        <h2 className="font-display text-2xl font-bold text-amber-100">O&apos;yin Pauzada</h2>
        <p className="mt-1 text-xs text-slate-300">Xiva qo&apos;shini keyingi buyruqni kutmoqda</p>

        <div className="mt-5 flex flex-col gap-2.5">
          <button
            type="button"
            onClick={(e) => {
              e.currentTarget.blur();
              onResume();
            }}
            className="flex min-h-[46px] w-full items-center justify-center gap-2 rounded-xl bg-teal-600 px-4 py-2.5 text-sm font-bold text-white hover:bg-teal-500 active:scale-[0.98]"
          >
            <Play className="h-4 w-4" />
            <span>Davom ettirish</span>
          </button>

          <button
            type="button"
            onClick={(e) => {
              e.currentTarget.blur();
              onOpenStudio();
            }}
            className="flex min-h-[44px] w-full items-center justify-center gap-2 rounded-xl border border-teal-400/35 bg-[#192436] px-4 py-2 text-sm font-semibold text-teal-100 hover:border-teal-300 active:scale-[0.98]"
          >
            <Users className="h-4 w-4" />
            <span>2D Personajlar</span>
          </button>

          <button
            type="button"
            onClick={(e) => {
              e.currentTarget.blur();
              onRestart();
            }}
            className="flex min-h-[44px] w-full items-center justify-center gap-2 rounded-xl border border-amber-400/30 bg-[#1c2331] px-4 py-2 text-sm font-semibold text-amber-100 hover:border-amber-300 active:scale-[0.98]"
          >
            <RotateCcw className="h-4 w-4" />
            <span>Qayta boshlash</span>
          </button>

          <button
            type="button"
            onClick={(e) => {
              e.currentTarget.blur();
              onReturnTitle();
            }}
            className="flex min-h-[44px] w-full items-center justify-center gap-2 rounded-xl border border-slate-700 bg-slate-900 px-4 py-2 text-sm font-medium text-slate-300 hover:text-white active:scale-[0.98]"
          >
            <Home className="h-4 w-4" />
            <span>Bosh sahifa</span>
          </button>
        </div>
      </div>
    </div>
  );
};

interface OutcomeModalProps {
  hud: HudSnapshot;
  onRestart: () => void;
  onReturnTitle: () => void;
}

export const OutcomeModal: React.FC<OutcomeModalProps> = ({ hud, onRestart, onReturnTitle }) => {
  const outcome = hud.outcome;
  if (!outcome) return null;

  return (
    <div className="absolute inset-0 z-30 flex items-center justify-center bg-black/75 px-5">
      <div className="w-full max-w-[330px] rounded-2xl border border-amber-400/45 bg-[#121926] p-5 text-center shadow-2xl">
        <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-full border border-amber-300/40 bg-[#1c2638]">
          {outcome.victory ? (
            <Trophy className="h-6 w-6 text-amber-400" />
          ) : (
            <ShieldOff className="h-6 w-6 text-red-400" />
          )}
        </div>

        <h2 className="font-display text-2xl font-bold text-amber-100">
          {outcome.victory ? "Xiva G'alabasi!" : "Qal'a Quladi"}
        </h2>
        <p className="mt-1 text-xs text-slate-300">
          {outcome.victory
            ? "Barcha bosqinchi to'lqinlar mardonavor qaytarildi."
            : "Dushman Ichan-Qal'a darvozasini yorib o'tdi."}
        </p>

        <div className="mt-4 grid grid-cols-2 gap-2 text-left">
          <div className="rounded-xl border border-slate-700/80 bg-[#182131] p-2.5">
            <div className="text-[10px] uppercase tracking-wider text-slate-400">To&apos;lqin</div>
            <div className="mt-0.5 text-base font-bold text-amber-200 font-mono-num">
              {outcome.waveReached}/{outcome.totalWaves}
            </div>
          </div>
          <div className="rounded-xl border border-slate-700/80 bg-[#182131] p-2.5">
            <div className="text-[10px] uppercase tracking-wider text-slate-400">Dushmanlar</div>
            <div className="mt-0.5 text-base font-bold text-teal-300 font-mono-num">
              {outcome.enemiesDefeated}
            </div>
          </div>
          <div className="rounded-xl border border-slate-700/80 bg-[#182131] p-2.5">
            <div className="text-[10px] uppercase tracking-wider text-slate-400">Ochko</div>
            <div className="mt-0.5 text-base font-bold text-white font-mono-num">
              {outcome.score}
            </div>
          </div>
          <div className="rounded-xl border border-slate-700/80 bg-[#182131] p-2.5">
            <div className="text-[10px] uppercase tracking-wider text-slate-400">Rekord</div>
            <div className="mt-0.5 text-base font-bold text-amber-300 font-mono-num">
              {outcome.bestScore}
            </div>
          </div>
        </div>

        <div className="mt-5 flex flex-col gap-2">
          <button
            type="button"
            data-start="true"
            onClick={(e) => {
              e.currentTarget.blur();
              onRestart();
            }}
            className="flex min-h-[46px] w-full items-center justify-center gap-2 rounded-xl bg-amber-500 px-4 py-2.5 text-sm font-bold text-slate-950 hover:bg-amber-400 active:scale-[0.98]"
          >
            <RotateCcw className="h-4 w-4" />
            <span>Qayta o&apos;ynash</span>
          </button>

          <button
            type="button"
            onClick={(e) => {
              e.currentTarget.blur();
              onReturnTitle();
            }}
            className="flex min-h-[44px] w-full items-center justify-center gap-2 rounded-xl border border-slate-700 bg-slate-900 px-4 py-2 text-sm font-medium text-slate-300 hover:text-white active:scale-[0.98]"
          >
            <Home className="h-4 w-4" />
            <span>Bosh sahifa</span>
          </button>
        </div>
      </div>
    </div>
  );
};
