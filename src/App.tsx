import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { CharacterStudioModal } from './components/CharacterStudioModal';
import { OutcomeModal, PauseModal } from './components/GameModals';
import { GameHud } from './components/GameHud';
import { TitleScreen } from './components/TitleScreen';
import { soundEngine } from './game/audio';
import {
  getMergedCharacterRegistry,
  getRecruitableCharacters,
  loadCustomCharacters,
  saveCustomCharacters,
} from './game/characterRegistry';
import { drawWorld } from './game/renderer';
import {
  WORLD_H,
  WORLD_W,
  buildOnPlot,
  createWorldState,
  demolishPlot,
  getHudSnapshot,
  rallyCommander,
  recruitUnit,
  startNextWaveEarly,
  stepWorld,
  triggerCommanderSkill,
  updateWorldRegistry,
  upgradePlot,
  type WorldState,
} from './game/simulation';
import type { BuildingType, CharacterDefinition, GamePhase, HudSnapshot } from './game/types';

function shouldAutostart(): boolean {
  if (typeof window === 'undefined') return false;
  return new URLSearchParams(window.location.search).get('autostart') === '1';
}

export default function App() {
  const [customChars, setCustomChars] = useState<CharacterDefinition[]>(() => loadCustomCharacters());
  const allCharacters = useMemo(() => getMergedCharacterRegistry(customChars), [customChars]);
  const recruitables = useMemo(() => getRecruitableCharacters(allCharacters), [allCharacters]);

  const initialAutoStart = useMemo(() => shouldAutostart(), []);
  const worldRef = useRef<WorldState | null>(null);
  if (!worldRef.current) {
    worldRef.current = createWorldState(allCharacters, initialAutoStart ? 'playing' : 'title');
  }

  const [hud, setHud] = useState<HudSnapshot>(() => getHudSnapshot(worldRef.current!));
  const [muted, setMuted] = useState(false);
  const [studioOpen, setStudioOpen] = useState(false);

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const containerRef = useRef<HTMLDivElement | null>(null);

  // Sync body dataset.state with game phase
  useEffect(() => {
    document.body.dataset.state = hud.phase;
  }, [hud.phase]);

  // Keep simulation registry synchronized when user adds/removes custom 2D characters
  useEffect(() => {
    if (worldRef.current) {
      updateWorldRegistry(worldRef.current, allCharacters);
    }
  }, [allCharacters]);

  const syncHudNow = useCallback(() => {
    if (worldRef.current) {
      setHud(getHudSnapshot(worldRef.current));
    }
  }, []);

  const setGamePhase = useCallback(
    (nextPhase: GamePhase) => {
      const w = worldRef.current;
      if (!w) return;
      w.phase = nextPhase;
      document.body.dataset.state = nextPhase;
      syncHudNow();
    },
    [syncHudNow]
  );

  const handleStart = useCallback(() => {
    const w = createWorldState(allCharacters, 'playing');
    worldRef.current = w;
    document.body.dataset.state = 'playing';
    setStudioOpen(false);
    soundEngine.playWaveStart();
    setHud(getHudSnapshot(w));
    canvasRef.current?.focus();
  }, [allCharacters]);

  const handleTogglePause = useCallback(() => {
    const w = worldRef.current;
    if (!w) return;
    if (w.phase === 'playing') {
      setGamePhase('paused');
    } else if (w.phase === 'paused') {
      setGamePhase('playing');
      canvasRef.current?.focus();
    }
  }, [setGamePhase]);

  const handleReturnTitle = useCallback(() => {
    const w = createWorldState(allCharacters, 'title');
    worldRef.current = w;
    document.body.dataset.state = 'title';
    setHud(getHudSnapshot(w));
  }, [allCharacters]);

  const handleToggleMute = useCallback(() => {
    const nextMuted = soundEngine.toggleMute();
    setMuted(nextMuted);
  }, []);

  const handleToggleSpeed = useCallback(() => {
    const w = worldRef.current;
    if (!w) return;
    w.speedMultiplier = w.speedMultiplier === 1 ? 2 : 1;
    soundEngine.playClick();
    syncHudNow();
  }, [syncHudNow]);

  // Keyboard shortcuts
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (studioOpen) {
        if (e.key === 'Escape') {
          setStudioOpen(false);
        }
        return;
      }

      const w = worldRef.current;
      if (!w) return;

      if (w.phase === 'title' && (e.key === 'Enter' || e.key === ' ')) {
        e.preventDefault();
        handleStart();
        return;
      }

      if (e.key === 'm' || e.key === 'M') {
        handleToggleMute();
        return;
      }

      if (e.key === 'Escape' || e.key === 'p' || e.key === 'P') {
        if (w.phase === 'playing' || w.phase === 'paused') {
          e.preventDefault();
          handleTogglePause();
        }
        return;
      }

      if (w.phase === 'playing') {
        const idx = ['1', '2', '3', '4', '5'].indexOf(e.key);
        if (idx !== -1 && recruitables[idx]) {
          recruitUnit(w, recruitables[idx].id);
          syncHudNow();
        }
        if (e.key === ' ') {
          e.preventDefault();
          triggerCommanderSkill(w);
          syncHudNow();
        }
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [handleStart, handleToggleMute, handleTogglePause, recruitables, studioOpen, syncHudNow]);

  // Canvas ResizeObserver + 60fps Simulation & Render Loop
  useEffect(() => {
    const canvas = canvasRef.current;
    const container = containerRef.current;
    if (!canvas || !container) return;

    const resizeCanvas = () => {
      const rect = container.getBoundingClientRect();
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const targetW = Math.max(180, Math.round(rect.width * dpr));
      const targetH = Math.max(400, Math.round(rect.height * dpr));
      if (canvas.width !== targetW || canvas.height !== targetH) {
        canvas.width = targetW;
        canvas.height = targetH;
      }
    };

    resizeCanvas();
    const observer = new ResizeObserver(resizeCanvas);
    observer.observe(container);

    let rafId = 0;
    let lastTime = performance.now();
    let hudAccumulator = 0;
    let lastDrawnPhase: GamePhase | null = null;
    let lastHudKey = '';

    const loop = (now: number) => {
      const rawDt = (now - lastTime) / 1000;
      lastTime = now;

      const world = worldRef.current;
      if (world) {
        const prevPhase = world.phase;
        if (world.phase === 'playing') {
          stepWorld(world, rawDt);

          if (world.pendingSounds.length > 0) {
            for (const snd of world.pendingSounds) {
              if (snd === 'onCoin') soundEngine.playCoin();
              else if (snd === 'onChop') soundEngine.playChop();
              else if (snd === 'onBuild') soundEngine.playBuild();
              else if (snd === 'onSword') soundEngine.playSword();
              else if (snd === 'onBow') soundEngine.playBow();
              else if (snd === 'onHeavyHit') soundEngine.playHeavyHit();
              else if (snd === 'onRallyHorn') soundEngine.playRallyHorn();
              else if (snd === 'onWaveStart') soundEngine.playWaveStart();
              else if (snd === 'onVictory') soundEngine.playVictory();
              else if (snd === 'onDefeat') soundEngine.playDefeat();
            }
            world.pendingSounds.length = 0;
          }
        }

        if (world.phase === 'playing' || lastDrawnPhase !== world.phase) {
          lastDrawnPhase = world.phase;
          const ctx = canvas.getContext('2d');
          if (ctx) {
            drawWorld(ctx, world, canvas.width, canvas.height);
          }
        }

        hudAccumulator += rawDt;
        if (prevPhase !== world.phase || hudAccumulator >= 0.12) {
          hudAccumulator = 0;
          const snap = getHudSnapshot(world);
          const key = `${snap.phase}|${snap.gold}|${snap.wood}|${snap.fortressHp}|${snap.fortressGhostHp}|${snap.wave}|${snap.waveState}|${snap.waveTimer}|${snap.score}|${snap.unitCount}|${snap.commanderCooldown}|${snap.commanderAlive}|${snap.selectedPlotId}|${snap.speedMultiplier}|${Object.values(snap.trainCooldowns).map((v) => v.toFixed(1)).join(',')}`;
          if (key !== lastHudKey || prevPhase !== world.phase) {
            lastHudKey = key;
            setHud(snap);
          }
        }
      }

      rafId = requestAnimationFrame(loop);
    };

    rafId = requestAnimationFrame(loop);
    return () => {
      cancelAnimationFrame(rafId);
      observer.disconnect();
    };
  }, []);

  // Canvas touch / click handler via live bounding rect
  const handleCanvasPointerDown = useCallback(
    (e: React.PointerEvent<HTMLCanvasElement>) => {
      const w = worldRef.current;
      const canvas = canvasRef.current;
      if (!w || !canvas || w.phase !== 'playing') return;

      const rect = canvas.getBoundingClientRect();
      const wx = ((e.clientX - rect.left) / rect.width) * WORLD_W;
      const wy = ((e.clientY - rect.top) / rect.height) * WORLD_H;

      // Check build plots first
      let tappedPlot = null;
      let minPlotDist = 32;
      for (const plot of w.plots) {
        const d = Math.hypot(plot.x - wx, plot.y - wy);
        if (d < minPlotDist) {
          minPlotDist = d;
          tappedPlot = plot;
        }
      }

      if (tappedPlot) {
        w.selectedPlotId = w.selectedPlotId === tappedPlot.id ? null : tappedPlot.id;
        soundEngine.playClick();
        syncHudNow();
        return;
      }

      // Otherwise clear plot selection & rally Commander if tapped in combat field
      if (w.selectedPlotId) {
        w.selectedPlotId = null;
      }
      if (wy >= 165 && wy <= 645) {
        rallyCommander(w, wx, wy);
        soundEngine.playClick();
      }
      syncHudNow();
    },
    [syncHudNow]
  );

  // Character Studio handlers
  const handleAddCustomChar = useCallback((char: CharacterDefinition) => {
    setCustomChars((prev) => {
      const next = [...prev, char];
      saveCustomCharacters(next);
      return next;
    });
    soundEngine.playBuild();
  }, []);

  const handleRemoveCustomChar = useCallback((id: string) => {
    setCustomChars((prev) => {
      const next = prev.filter((c) => c.id !== id);
      saveCustomCharacters(next);
      return next;
    });
    soundEngine.playClick();
  }, []);

  const handleImportJson = useCallback((imported: CharacterDefinition[]) => {
    setCustomChars((prev) => {
      const map = new Map(prev.map((c) => [c.id, c]));
      for (const item of imported) {
        map.set(item.id, { ...item, isCustom: true });
      }
      const next = Array.from(map.values());
      saveCustomCharacters(next);
      return next;
    });
    soundEngine.playBuild();
  }, []);

  return (
    <main className="relative flex h-[100dvh] w-full items-center justify-center overflow-hidden bg-[#0b0e14]">
      {/* Subtle atmospheric desert ambient backdrop around the 20:9 mobile frame on wide desktop screens */}
      <div
        className="pointer-events-none absolute inset-0 opacity-35"
        style={{
          background:
            'radial-gradient(circle at 50% 45%, rgba(20, 184, 166, 0.16), rgba(217, 119, 6, 0.08) 45%, transparent 75%)',
        }}
      />

      {/* Strict 20:9 Vertical Mobile Game Shell */}
      <div
        ref={containerRef}
        data-testid="game-viewport-20-9"
        style={{ height: 'min(97dvh, calc(100vw * 20 / 9))' }}
        className="relative aspect-[9/20] max-w-full overflow-hidden rounded-2xl border border-amber-400/25 bg-[#121824] shadow-[0_24px_70px_rgba(0,0,0,0.75)]"
      >
        {/* Isolated Canvas Mount */}
        <canvas
          ref={canvasRef}
          tabIndex={0}
          data-testid="khiva-canvas"
          onPointerDown={handleCanvasPointerDown}
          className="block h-full w-full touch-none outline-none"
        />

        {/* Title Screen */}
        {hud.phase === 'title' && (
          <TitleScreen
            onStart={handleStart}
            onOpenStudio={() => {
              soundEngine.playClick();
              setStudioOpen(true);
            }}
            muted={muted}
            onToggleMute={handleToggleMute}
            bestScore={hud.bestScore}
          />
        )}

        {/* Active Gameplay HUD */}
        {(hud.phase === 'playing' || hud.phase === 'paused') && (
          <GameHud
            hud={hud}
            recruitables={recruitables}
            muted={muted}
            onToggleMute={handleToggleMute}
            onPause={handleTogglePause}
            onToggleSpeed={handleToggleSpeed}
            onRecruit={(defId) => {
              if (!worldRef.current) return;
              recruitUnit(worldRef.current, defId);
              syncHudNow();
            }}
            onBuild={(plotId: string, bType: BuildingType) => {
              if (!worldRef.current) return;
              const res = buildOnPlot(worldRef.current, plotId, bType);
              if (res.ok) worldRef.current.selectedPlotId = null;
              syncHudNow();
            }}
            onUpgradePlot={(plotId: string) => {
              if (!worldRef.current) return;
              upgradePlot(worldRef.current, plotId);
              syncHudNow();
            }}
            onDemolishPlot={(plotId: string) => {
              if (!worldRef.current) return;
              demolishPlot(worldRef.current, plotId);
              worldRef.current.selectedPlotId = null;
              syncHudNow();
            }}
            onClearPlotSelection={() => {
              if (!worldRef.current) return;
              worldRef.current.selectedPlotId = null;
              syncHudNow();
            }}
            onSelectEmptyPlot={() => {
              if (!worldRef.current) return;
              const empty = worldRef.current.plots.find((p) => !p.building) ?? worldRef.current.plots[0];
              worldRef.current.selectedPlotId = empty ? empty.id : null;
              soundEngine.playClick();
              syncHudNow();
            }}
            onTriggerSkill={() => {
              if (!worldRef.current) return;
              triggerCommanderSkill(worldRef.current);
              syncHudNow();
            }}
            onStartWaveEarly={() => {
              if (!worldRef.current) return;
              startNextWaveEarly(worldRef.current);
              syncHudNow();
            }}
          />
        )}

        {/* Pause Modal */}
        {hud.phase === 'paused' && !studioOpen && (
          <PauseModal
            onResume={handleTogglePause}
            onRestart={handleStart}
            onOpenStudio={() => {
              soundEngine.playClick();
              setStudioOpen(true);
            }}
            onReturnTitle={handleReturnTitle}
          />
        )}

        {/* Victory / Game Over Modal */}
        {hud.phase === 'gameover' && (
          <OutcomeModal
            hud={hud}
            onRestart={handleStart}
            onReturnTitle={handleReturnTitle}
          />
        )}

        {/* Modular 2D Character & Sprite Studio Modal */}
        {studioOpen && (
          <CharacterStudioModal
            characters={allCharacters}
            onAddCustom={handleAddCustomChar}
            onRemoveCustom={handleRemoveCustomChar}
            onImportJson={handleImportJson}
            onClose={() => {
              soundEngine.playClick();
              setStudioOpen(false);
            }}
          />
        )}
      </div>
    </main>
  );
}
