import React from 'react';
import { FastForward, Hammer, Pause, Play, ShieldAlert, Volume2, VolumeX, X, ArrowUpCircle, Trash2 } from 'lucide-react';
import { BUILDING_BLUEPRINTS } from '../game/characterRegistry';
import type { BuildingType, CharacterDefinition, HudSnapshot } from '../game/types';

interface GameHudProps {
  hud: HudSnapshot;
  recruitables: CharacterDefinition[];
  muted: boolean;
  onToggleMute: () => void;
  onPause: () => void;
  onToggleSpeed: () => void;
  onRecruit: (defId: string) => void;
  onBuild: (plotId: string, type: BuildingType) => void;
  onUpgradePlot: (plotId: string) => void;
  onDemolishPlot: (plotId: string) => void;
  onClearPlotSelection: () => void;
  onSelectEmptyPlot: () => void;
  onTriggerSkill: () => void;
  onStartWaveEarly: () => void;
}

export const GameHud: React.FC<GameHudProps> = ({
  hud,
  recruitables,
  muted,
  onToggleMute,
  onPause,
  onToggleSpeed,
  onRecruit,
  onBuild,
  onUpgradePlot,
  onDemolishPlot,
  onClearPlotSelection,
  onSelectEmptyPlot,
  onTriggerSkill,
  onStartWaveEarly,
}) => {
  const hpPct = Math.max(0, Math.min(100, (hud.fortressHp / hud.fortressMaxHp) * 100));
  const ghostPct = Math.max(0, Math.min(100, (hud.fortressGhostHp / hud.fortressMaxHp) * 100));
  const selectedBuilding = hud.selectedPlotBuilding;

  return (
    <div className="pointer-events-none absolute inset-0 z-20 flex flex-col justify-between">
      {/* Top Perimeter Status Cluster (Over sky zone, <= 8% height, fits 9:20 width cleanly) */}
      <div className="flex flex-col gap-1 px-2 pt-1.5">
        <div className="flex items-center justify-between gap-1.5">
          {/* Left: Fortress HP & Resources */}
          <div className="pointer-events-auto flex min-w-0 items-center gap-2 rounded-xl border border-amber-400/25 bg-[#111722]/90 px-2 py-1 shadow-md">
            <svg viewBox="0 0 24 24" className="h-4 w-4 shrink-0" aria-hidden="true">
              <path
                d="M12 2L4 5.5V11.5C4 16.6 7.4 21.1 12 22.5C16.6 21.1 20 16.6 20 11.5V5.5L12 2Z"
                fill="#0f766e"
                stroke="#fbbf24"
                strokeWidth="1.6"
              />
              <path d="M9 14V10A3 3 0 0 1 15 10V14Z" fill="#fde68a" />
            </svg>
            <div className="flex flex-col">
              <div className="flex items-baseline justify-between gap-1.5">
                <span className="text-[10px] font-bold text-amber-100 font-mono-num">
                  {hud.fortressHp}
                </span>
                <div className="flex items-center gap-2 text-[10px] font-bold font-mono-num">
                  <span className="flex items-center gap-0.5 text-amber-300" title="Oltin">
                    <svg viewBox="0 0 24 24" className="h-3 w-3 shrink-0" aria-hidden="true">
                      <circle cx="12" cy="12" r="9" fill="#f59e0b" stroke="#78350f" strokeWidth="1.8" />
                    </svg>
                    <span>{hud.gold}</span>
                  </span>
                  <span className="flex items-center gap-0.5 text-emerald-300" title="Yog'och">
                    <svg viewBox="0 0 24 24" className="h-3 w-3 shrink-0" aria-hidden="true">
                      <rect x="4" y="7" width="16" height="10" rx="3" fill="#92400e" stroke="#34d399" strokeWidth="1.5" />
                    </svg>
                    <span>{hud.wood}</span>
                  </span>
                </div>
              </div>
              <div className="relative mt-0.5 h-1.5 w-28 overflow-hidden rounded-full bg-slate-800">
                <div
                  className="absolute inset-y-0 left-0 bg-amber-300/70"
                  style={{ width: `${ghostPct}%` }}
                />
                <div
                  className={`absolute inset-y-0 left-0 ${
                    hpPct > 45 ? 'bg-teal-400' : hpPct > 22 ? 'bg-amber-400' : 'bg-red-500'
                  }`}
                  style={{ width: `${hpPct}%` }}
                />
              </div>
            </div>
          </div>

          {/* Center-Right: Wave & Utility Controls */}
          <div className="pointer-events-auto flex shrink-0 items-center gap-1">
            <div className="flex flex-col items-end rounded-lg border border-amber-400/25 bg-[#111722]/90 px-2 py-1 text-right shadow-md">
              <span className="text-[10px] font-bold text-amber-200 font-mono-num whitespace-nowrap">
                {hud.wave}/{hud.totalWaves}-to&apos;lqin
              </span>
              <span className="text-[9px] text-slate-300 font-mono-num whitespace-nowrap">
                {hud.score} · {hud.unitCount} qo&apos;shin
              </span>
            </div>

            <button
              type="button"
              tabIndex={-1}
              onClick={(e) => {
                e.currentTarget.blur();
                onToggleSpeed();
              }}
              aria-label="Tezlikni o'zgartirish"
              className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border text-[11px] font-bold font-mono-num transition-colors active:scale-95 ${
                hud.speedMultiplier === 2
                  ? 'border-teal-400 bg-teal-600 text-white'
                  : 'border-amber-400/30 bg-[#111722]/90 text-slate-200 hover:border-teal-400'
              }`}
            >
              {hud.speedMultiplier === 2 ? '2x' : <FastForward className="h-3.5 w-3.5" />}
            </button>

            <button
              type="button"
              tabIndex={-1}
              onClick={(e) => {
                e.currentTarget.blur();
                onToggleMute();
              }}
              aria-label={muted ? 'Ovozni yoqish' : "Ovozni o'chirish"}
              className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-amber-400/30 bg-[#111722]/90 text-slate-200 hover:border-teal-400 active:scale-95"
            >
              {muted ? <VolumeX className="h-3.5 w-3.5" /> : <Volume2 className="h-3.5 w-3.5" />}
            </button>

            <button
              type="button"
              tabIndex={-1}
              onClick={(e) => {
                e.currentTarget.blur();
                onPause();
              }}
              aria-label="Pauza"
              className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-amber-400/30 bg-[#111722]/90 text-slate-200 hover:border-amber-300 active:scale-95"
            >
              {hud.phase === 'paused' ? <Play className="h-3.5 w-3.5" /> : <Pause className="h-3.5 w-3.5" />}
            </button>
          </div>
        </div>

        {/* Sub-bar right-aligned early wave call button when preparing */}
        {hud.waveState === 'preparing' && (
          <div className="flex justify-end">
            <button
              type="button"
              onClick={(e) => {
                e.currentTarget.blur();
                onStartWaveEarly();
              }}
              className="pointer-events-auto rounded-lg border border-amber-300/60 bg-amber-500 px-2.5 py-1 text-[10px] font-bold text-slate-950 shadow hover:bg-amber-400 active:scale-95 whitespace-nowrap"
            >
              Hujumni chaqirish ({hud.waveTimer}s)
            </button>
          </div>
        )}
      </div>

      {/* Bottom Mobile Thumb-Friendly Command Dock */}
      <div className="pointer-events-auto border-t border-amber-400/25 bg-[#101622]/95 px-2.5 pt-2 pb-2.5 shadow-[0_-8px_24px_rgba(0,0,0,0.45)]">
        {hud.selectedPlotId ? (
          /* Contextual Building Panel */
          <div className="flex flex-col gap-2">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-amber-200">
                {selectedBuilding
                  ? `${BUILDING_BLUEPRINTS[selectedBuilding.type].name} · Daraja ${selectedBuilding.level}`
                  : 'Bino qurish joyi tanlandi'}
              </span>
              <button
                type="button"
                onClick={(e) => {
                  e.currentTarget.blur();
                  onClearPlotSelection();
                }}
                aria-label="Qurish oynasini yopish"
                className="flex h-7 w-7 items-center justify-center rounded-md bg-slate-800 text-slate-300 hover:bg-slate-700"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {selectedBuilding ? (
              <div className="grid grid-cols-2 gap-2">
                {selectedBuilding.level < 3 ? (
                  (() => {
                    const bp = BUILDING_BLUEPRINTS[selectedBuilding.type];
                    const gCost = Math.round(bp.goldCost * (0.75 * selectedBuilding.level));
                    const wCost = Math.round(bp.woodCost * (0.75 * selectedBuilding.level));
                    const canAfford = hud.gold >= gCost && hud.wood >= wCost;
                    return (
                      <button
                        type="button"
                        disabled={!canAfford}
                        onClick={(e) => {
                          e.currentTarget.blur();
                          onUpgradePlot(hud.selectedPlotId!);
                        }}
                        className={`flex min-h-[48px] items-center justify-center gap-2 rounded-lg border px-3 py-2 text-xs font-bold transition-transform active:scale-95 ${
                          canAfford
                            ? 'border-teal-400/60 bg-teal-700 text-white hover:bg-teal-600'
                            : 'border-slate-700 bg-slate-800/70 text-slate-500'
                        }`}
                      >
                        <ArrowUpCircle className="h-4 w-4 shrink-0" />
                        <span>
                          Kuchaytirish ({gCost}o/{wCost}y)
                        </span>
                      </button>
                    );
                  })()
                ) : (
                  <div className="flex min-h-[48px] items-center justify-center rounded-lg border border-amber-400/30 bg-slate-800/70 text-xs font-semibold text-amber-300">
                    Maksimal daraja
                  </div>
                )}

                <button
                  type="button"
                  onClick={(e) => {
                    e.currentTarget.blur();
                    onDemolishPlot(hud.selectedPlotId!);
                  }}
                  className="flex min-h-[48px] items-center justify-center gap-2 rounded-lg border border-red-400/40 bg-red-950/70 px-3 py-2 text-xs font-bold text-red-200 hover:bg-red-900/80 active:scale-95"
                >
                  <Trash2 className="h-4 w-4 shrink-0" />
                  <span>Buzish (+40%)</span>
                </button>
              </div>
            ) : (
              <div className="grid grid-cols-2 gap-1.5">
                {(Object.keys(BUILDING_BLUEPRINTS) as BuildingType[]).map((bType) => {
                  const bp = BUILDING_BLUEPRINTS[bType];
                  const canAfford = hud.gold >= bp.goldCost && hud.wood >= bp.woodCost;
                  return (
                    <button
                      key={bType}
                      type="button"
                      disabled={!canAfford}
                      onClick={(e) => {
                        e.currentTarget.blur();
                        onBuild(hud.selectedPlotId!, bType);
                      }}
                      className={`flex min-h-[46px] flex-col items-start justify-center rounded-lg border px-2.5 py-1.5 text-left transition-transform active:scale-95 ${
                        canAfford
                          ? 'border-amber-400/40 bg-[#1a2436] text-slate-100 hover:border-teal-400'
                          : 'border-slate-800 bg-slate-900/60 text-slate-500'
                      }`}
                    >
                      <div className="flex w-full items-center justify-between gap-1">
                        <span className="truncate text-xs font-bold">{bp.name}</span>
                        <span className="text-[10px] font-bold text-amber-300 font-mono-num shrink-0">
                          {bp.goldCost}o · {bp.woodCost}y
                        </span>
                      </div>
                      <span className="truncate w-full text-[10px] text-slate-400">{bp.shortDesc}</span>
                    </button>
                  );
                })}
              </div>
            )}
          </div>
        ) : (
          /* Default Army Recruitment & Tactical Skill Dock */
          <div className="flex flex-col gap-1.5">
            <div className="flex items-center justify-between gap-2">
              <button
                type="button"
                onClick={(e) => {
                  e.currentTarget.blur();
                  onSelectEmptyPlot();
                }}
                className="flex min-h-[34px] items-center gap-1.5 rounded-lg border border-amber-400/40 bg-[#1b2434] px-2.5 py-1 text-xs font-bold text-amber-200 hover:border-amber-300 active:scale-95 whitespace-nowrap"
              >
                <Hammer className="h-3.5 w-3.5 text-amber-400" />
                <span>Bino qurish</span>
              </button>

              <button
                type="button"
                disabled={!hud.commanderAlive || hud.commanderCooldown > 0}
                onClick={(e) => {
                  e.currentTarget.blur();
                  onTriggerSkill();
                }}
                className={`flex min-h-[34px] items-center gap-1.5 rounded-lg border px-2.5 py-1 text-xs font-bold transition-transform active:scale-95 whitespace-nowrap ${
                  hud.commanderAlive && hud.commanderCooldown <= 0
                    ? 'border-teal-400 bg-teal-600 text-white hover:bg-teal-500'
                    : 'border-slate-700 bg-slate-800/80 text-slate-400'
                }`}
              >
                <ShieldAlert className="h-3.5 w-3.5" />
                <span>
                  {!hud.commanderAlive
                    ? 'Sarkarda yollang'
                    : hud.commanderCooldown > 0
                      ? `Hujum zarbasi (${hud.commanderCooldown}s)`
                      : 'Hujum zarbasi!'}
                </span>
              </button>
            </div>

            <div className="flex items-stretch gap-1.5 overflow-x-auto pb-0.5 khiva-scroll">
              {recruitables.map((unit) => {
                const cd = hud.trainCooldowns[unit.id] || 0;
                const isCmdBlocked = unit.role === 'commander' && hud.commanderAlive;
                const canAfford = hud.gold >= unit.goldCost && hud.wood >= unit.woodCost;
                const disabled = !canAfford || cd > 0.05 || isCmdBlocked;

                return (
                  <button
                    key={unit.id}
                    type="button"
                    disabled={disabled}
                    onClick={(e) => {
                      e.currentTarget.blur();
                      onRecruit(unit.id);
                    }}
                    className={`relative flex min-h-[50px] min-w-[82px] flex-1 flex-col items-center justify-center rounded-lg border px-2 py-1 text-center transition-transform active:scale-95 ${
                      disabled
                        ? 'border-slate-800 bg-slate-900/70 text-slate-500'
                        : 'border-teal-400/35 bg-[#172233] text-slate-100 hover:border-amber-300'
                    }`}
                  >
                    <span
                      className="mb-0.5 h-2 w-6 rounded-full"
                      style={{ backgroundColor: unit.visual.robeColor }}
                    />
                    <span className="max-w-[78px] truncate text-[11px] font-bold leading-tight">
                      {unit.name}
                    </span>
                    <span className="text-[10px] font-semibold text-amber-300 font-mono-num">
                      {isCmdBlocked
                        ? 'Maydonda'
                        : cd > 0.05
                          ? `${cd.toFixed(1)}s`
                          : `${unit.goldCost}o${unit.woodCost > 0 ? `/${unit.woodCost}y` : ''}`}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
