import React, { useEffect, useRef, useState } from 'react';
import { Plus, Trash2, Upload, X, Download } from 'lucide-react';
import { createCustomCharacterDefinition, validateCharacterInput } from '../game/characterRegistry';
import { drawCharacterPreview } from '../game/renderer';
import type { CharacterDefinition, CharacterRole, HeadgearStyle, WeaponStyle } from '../game/types';

interface CharacterStudioModalProps {
  characters: CharacterDefinition[];
  onAddCustom: (char: CharacterDefinition) => void;
  onRemoveCustom: (id: string) => void;
  onImportJson: (chars: CharacterDefinition[]) => void;
  onClose: () => void;
}

const MiniPreviewCanvas: React.FC<{ def: CharacterDefinition; animate?: boolean }> = ({
  def,
  animate = false,
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const paint = (t: number) => {
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      drawCharacterPreview(ctx, def, t, canvas.width / 2, canvas.height - 14, 1.55);
    };

    paint(0.4);
    if (!animate) return;

    const timer = window.setInterval(() => {
      paint(performance.now() * 0.001);
    }, 66);
    return () => window.clearInterval(timer);
  }, [def, animate]);

  return (
    <canvas
      ref={canvasRef}
      width={72}
      height={76}
      className="shrink-0 rounded-lg border border-slate-700/80 bg-[#0d131d]"
    />
  );
};

export const CharacterStudioModal: React.FC<CharacterStudioModalProps> = ({
  characters,
  onAddCustom,
  onRemoveCustom,
  onImportJson,
  onClose,
}) => {
  const [tab, setTab] = useState<'roster' | 'create'>('roster');
  const [name, setName] = useState('Bahodir');
  const [title, setTitle] = useState('Qalqonli Xiva jangchisi');
  const [role, setRole] = useState<CharacterRole>('warrior');
  const [maxHp, setMaxHp] = useState(180);
  const [attack, setAttack] = useState(26);
  const [moveSpeed, setMoveSpeed] = useState(60);
  const [attackRange, setAttackRange] = useState(34);
  const [goldCost, setGoldCost] = useState(65);
  const [woodCost, setWoodCost] = useState(20);
  const [robeColor, setRobeColor] = useState('#0f766e');
  const [trimColor, setTrimColor] = useState('#fbbf24');
  const [headgear, setHeadgear] = useState<HeadgearStyle>('helmet');
  const [weapon, setWeapon] = useState<WeaponStyle>('shamshir');
  const [hasShield, setHasShield] = useState(true);
  const [spriteDataUrl, setSpriteDataUrl] = useState<string>('');
  const [spriteFrames, setSpriteFrames] = useState<number>(1);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const previewDef = createCustomCharacterDefinition({
    name: name || 'Yangi',
    title,
    role,
    maxHp,
    attack,
    moveSpeed,
    attackRange,
    goldCost,
    woodCost,
    robeColor,
    trimColor,
    headgear,
    weapon,
    hasShield,
    spriteDataUrl: spriteDataUrl || undefined,
    spriteFrames,
  });

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setSpriteDataUrl(reader.result);
      }
    };
    reader.readAsDataURL(file);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const check = validateCharacterInput(previewDef);
    if (!check.valid) {
      setErrorMsg(check.error || "Ma'lumotlar noto'g'ri");
      return;
    }
    setErrorMsg(null);
    onAddCustom(previewDef);
    setTab('roster');
  };

  const handleExport = () => {
    const customOnly = characters.filter((c) => c.isCustom);
    const blob = new Blob([JSON.stringify(customOnly, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'xiva_personajlar.json';
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleImport = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const parsed = JSON.parse(String(reader.result));
        if (Array.isArray(parsed)) {
          const validList = parsed.filter((item) => validateCharacterInput(item).valid);
          if (validList.length > 0) {
            onImportJson(validList);
          }
        }
      } catch {
        // ignore invalid json
      }
    };
    reader.readAsDataURL(file);
    // Actually read as text for JSON import
  };

  const handleImportJsonText = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const parsed = JSON.parse(String(reader.result));
        if (Array.isArray(parsed)) {
          const validList = parsed.filter((item) => validateCharacterInput(item).valid);
          if (validList.length > 0) {
            onImportJson(validList);
          }
        }
      } catch {
        setErrorMsg("JSON fayl formati noto'g'ri");
      }
    };
    reader.readAsText(file);
  };

  // Prevent unused handler warning
  void handleImport;

  return (
    <div className="absolute inset-0 z-40 flex flex-col bg-[#0f1520] text-slate-100">
      {/* Header */}
      <div className="flex items-center justify-between border-b border-amber-400/25 px-4 py-3">
        <div>
          <h2 className="font-display text-lg font-bold text-amber-100">2D Personajlar Tizimi</h2>
          <p className="text-[11px] text-slate-400">Modulli qo&apos;shin va sprite boshqaruvi</p>
        </div>
        <button
          type="button"
          onClick={onClose}
          aria-label="Yopish"
          className="flex h-9 w-9 items-center justify-center rounded-lg border border-slate-700 bg-slate-800 text-slate-200 hover:border-amber-300"
        >
          <X className="h-4 w-4" />
        </button>
      </div>

      {/* Tabs */}
      <div className="flex items-center gap-2 border-b border-slate-800 px-4 py-2">
        <button
          type="button"
          onClick={() => setTab('roster')}
          className={`flex-1 min-h-[38px] rounded-lg px-3 text-xs font-bold transition-colors ${
            tab === 'roster' ? 'bg-teal-600 text-white' : 'bg-slate-800/70 text-slate-300'
          }`}
        >
          Barcha personajlar ({characters.length})
        </button>
        <button
          type="button"
          onClick={() => setTab('create')}
          className={`flex flex-1 min-h-[38px] items-center justify-center gap-1 rounded-lg px-3 text-xs font-bold transition-colors ${
            tab === 'create' ? 'bg-amber-500 text-slate-950' : 'bg-slate-800/70 text-slate-300'
          }`}
        >
          <Plus className="h-3.5 w-3.5" />
          <span>Yangi 2D qo&apos;shish</span>
        </button>
      </div>

      {/* Content */}
      <div className="flex-1 overflow-y-auto px-4 py-3 khiva-scroll">
        {tab === 'roster' ? (
          <div className="flex flex-col gap-2.5">
            <div className="flex items-center justify-between gap-2 pb-1">
              <button
                type="button"
                onClick={handleExport}
                className="flex items-center gap-1.5 rounded-lg border border-slate-700 bg-slate-800/80 px-2.5 py-1.5 text-[11px] font-semibold text-slate-200 hover:border-teal-400"
              >
                <Download className="h-3.5 w-3.5" />
                <span>JSON eksport</span>
              </button>
              <label className="flex cursor-pointer items-center gap-1.5 rounded-lg border border-slate-700 bg-slate-800/80 px-2.5 py-1.5 text-[11px] font-semibold text-slate-200 hover:border-teal-400">
                <Upload className="h-3.5 w-3.5" />
                <span>JSON import</span>
                <input type="file" accept=".json,application/json" onChange={handleImportJsonText} className="hidden" />
              </label>
            </div>

            {characters.map((ch) => (
              <div
                key={ch.id}
                className="flex items-center gap-3 rounded-xl border border-slate-800 bg-[#151e2c] p-2.5"
              >
                <MiniPreviewCanvas def={ch} />
                <div className="min-w-0 flex-1">
                  <div className="flex items-center justify-between gap-2">
                    <span className="truncate text-sm font-bold text-amber-100">{ch.name}</span>
                    {ch.isCustom && (
                      <button
                        type="button"
                        onClick={() => onRemoveCustom(ch.id)}
                        aria-label={`${ch.name} ni o'chirish`}
                        className="rounded p-1 text-red-400 hover:bg-red-950/60"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    )}
                  </div>
                  <div className="truncate text-[11px] text-slate-400">
                    {ch.role === 'worker'
                      ? 'Ishchi'
                      : ch.role === 'commander'
                        ? 'Sarkarda'
                        : ch.role === 'enemy'
                          ? 'Dushman'
                          : 'Jangchi'}{' '}
                    · {ch.title}
                  </div>
                  <div className="mt-1 flex items-center gap-2.5 text-[11px] font-mono-num text-teal-300">
                    <span>Jon: {ch.maxHp}</span>
                    <span>Zarba: {ch.attack}</span>
                    <span>Tezlik: {ch.moveSpeed}</span>
                  </div>
                </div>
              </div>
            ))}
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="flex flex-col gap-3 pb-4">
            <div className="flex items-center gap-3 rounded-xl border border-slate-800 bg-[#151e2c] p-3">
              <MiniPreviewCanvas def={previewDef} />
              <div className="flex-1 text-xs text-slate-300">
                <div className="font-bold text-amber-200">{previewDef.name}</div>
                <div className="mt-0.5 text-[11px] text-slate-400">
                  Jonli 2D ko&apos;rinish — yangi personaj darhol o&apos;yinga qo&apos;shiladi.
                </div>
              </div>
            </div>

            {errorMsg && (
              <div className="rounded-lg border border-red-500/50 bg-red-950/60 px-3 py-2 text-xs text-red-200">
                {errorMsg}
              </div>
            )}

            <div className="grid grid-cols-2 gap-2">
              <label className="flex flex-col gap-1 text-[11px] font-semibold text-slate-300">
                Nomi
                <input
                  type="text"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="rounded-lg border border-slate-700 bg-slate-900 px-2.5 py-2 text-xs text-white"
                  required
                />
              </label>
              <label className="flex flex-col gap-1 text-[11px] font-semibold text-slate-300">
                Turi (Rol)
                <select
                  value={role}
                  onChange={(e) => setRole(e.target.value as CharacterRole)}
                  className="rounded-lg border border-slate-700 bg-slate-900 px-2.5 py-2 text-xs text-white"
                >
                  <option value="warrior">Jangchi (Himoya)</option>
                  <option value="worker">Ishchi (Resurs)</option>
                  <option value="commander">Sarkarda (Qo&apos;mondon)</option>
                  <option value="enemy">Dushman (To&apos;lqin)</option>
                </select>
              </label>
            </div>

            <label className="flex flex-col gap-1 text-[11px] font-semibold text-slate-300">
              Tavsif
              <input
                type="text"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                className="rounded-lg border border-slate-700 bg-slate-900 px-2.5 py-2 text-xs text-white"
              />
            </label>

            <div className="grid grid-cols-3 gap-2">
              <label className="flex flex-col gap-1 text-[11px] font-semibold text-slate-300">
                Jon (HP)
                <input
                  type="number"
                  min={20}
                  max={1500}
                  value={maxHp}
                  onChange={(e) => setMaxHp(Number(e.target.value))}
                  className="rounded-lg border border-slate-700 bg-slate-900 px-2 py-1.5 text-xs text-white font-mono-num"
                />
              </label>
              <label className="flex flex-col gap-1 text-[11px] font-semibold text-slate-300">
                Zarba
                <input
                  type="number"
                  min={2}
                  max={250}
                  value={attack}
                  onChange={(e) => setAttack(Number(e.target.value))}
                  className="rounded-lg border border-slate-700 bg-slate-900 px-2 py-1.5 text-xs text-white font-mono-num"
                />
              </label>
              <label className="flex flex-col gap-1 text-[11px] font-semibold text-slate-300">
                Masofa
                <input
                  type="number"
                  min={20}
                  max={220}
                  value={attackRange}
                  onChange={(e) => setAttackRange(Number(e.target.value))}
                  className="rounded-lg border border-slate-700 bg-slate-900 px-2 py-1.5 text-xs text-white font-mono-num"
                />
              </label>
            </div>

            <div className="grid grid-cols-3 gap-2">
              <label className="flex flex-col gap-1 text-[11px] font-semibold text-slate-300">
                Tezlik
                <input
                  type="number"
                  min={20}
                  max={150}
                  value={moveSpeed}
                  onChange={(e) => setMoveSpeed(Number(e.target.value))}
                  className="rounded-lg border border-slate-700 bg-slate-900 px-2 py-1.5 text-xs text-white font-mono-num"
                />
              </label>
              <label className="flex flex-col gap-1 text-[11px] font-semibold text-slate-300">
                Oltin narxi
                <input
                  type="number"
                  min={15}
                  max={400}
                  value={goldCost}
                  onChange={(e) => setGoldCost(Number(e.target.value))}
                  disabled={role === 'enemy'}
                  className="rounded-lg border border-slate-700 bg-slate-900 px-2 py-1.5 text-xs text-white font-mono-num"
                />
              </label>
              <label className="flex flex-col gap-1 text-[11px] font-semibold text-slate-300">
                Yog&apos;och
                <input
                  type="number"
                  min={0}
                  max={300}
                  value={woodCost}
                  onChange={(e) => setWoodCost(Number(e.target.value))}
                  disabled={role === 'enemy'}
                  className="rounded-lg border border-slate-700 bg-slate-900 px-2 py-1.5 text-xs text-white font-mono-num"
                />
              </label>
            </div>

            <div className="grid grid-cols-2 gap-2">
              <label className="flex flex-col gap-1 text-[11px] font-semibold text-slate-300">
                Bosh kiyim
                <select
                  value={headgear}
                  onChange={(e) => setHeadgear(e.target.value as HeadgearStyle)}
                  className="rounded-lg border border-slate-700 bg-slate-900 px-2 py-2 text-xs text-white"
                >
                  <option value="helmet">Dubulg&apos;a</option>
                  <option value="telpak">Telpak</option>
                  <option value="turban">Salla</option>
                  <option value="crown">Sarkarda toji</option>
                  <option value="bandana">Bog&apos;ich</option>
                </select>
              </label>

              <label className="flex flex-col gap-1 text-[11px] font-semibold text-slate-300">
                Qurol
                <select
                  value={weapon}
                  onChange={(e) => {
                    const w = e.target.value as WeaponStyle;
                    setWeapon(w);
                    if (w === 'bow' && attackRange < 120) setAttackRange(165);
                    if (w !== 'bow' && attackRange > 80) setAttackRange(34);
                  }}
                  className="rounded-lg border border-slate-700 bg-slate-900 px-2 py-2 text-xs text-white"
                >
                  <option value="shamshir">Shamshir (Qilich)</option>
                  <option value="bow">Kamon (Uzoq)</option>
                  <option value="spear">Nayza</option>
                  <option value="mace">Cho&apos;qmor</option>
                  <option value="pickaxe">Ketmon / Cho&apos;kich</option>
                </select>
              </label>
            </div>

            <div className="flex items-center justify-between gap-2 rounded-xl border border-slate-800 bg-[#151e2c] px-3 py-2">
              <label className="flex items-center gap-2 text-xs text-slate-200">
                <input
                  type="color"
                  value={robeColor}
                  onChange={(e) => setRobeColor(e.target.value)}
                  className="h-7 w-7 rounded bg-transparent"
                />
                <span>Chopon</span>
              </label>
              <label className="flex items-center gap-2 text-xs text-slate-200">
                <input
                  type="color"
                  value={trimColor}
                  onChange={(e) => setTrimColor(e.target.value)}
                  className="h-7 w-7 rounded bg-transparent"
                />
                <span>Naqsh</span>
              </label>
              <label className="flex items-center gap-1.5 text-xs text-slate-200">
                <input
                  type="checkbox"
                  checked={hasShield}
                  onChange={(e) => setHasShield(e.target.checked)}
                />
                <span>Qalqon</span>
              </label>
            </div>

            {/* Optional Custom 2D Sprite Upload */}
            <div className="rounded-xl border border-teal-500/30 bg-[#121e2b] p-3">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-teal-200">
                  Maxsus 2D Sprite yuklash (ixtiyoriy)
                </span>
                {spriteDataUrl && (
                  <button
                    type="button"
                    onClick={() => setSpriteDataUrl('')}
                    className="text-[11px] text-red-300 underline"
                  >
                    Tozalash
                  </button>
                )}
              </div>
              <div className="mt-2 flex items-center gap-2">
                <label className="flex flex-1 cursor-pointer items-center justify-center gap-1.5 rounded-lg border border-dashed border-teal-400/50 bg-slate-900/70 px-3 py-2 text-xs font-semibold text-teal-200 hover:bg-slate-900">
                  <Upload className="h-3.5 w-3.5" />
                  <span>{spriteDataUrl ? 'Sprite yuklandi ✓' : 'PNG / SVG Sprite tanlash'}</span>
                  <input type="file" accept="image/*" onChange={handleFileChange} className="hidden" />
                </label>
                <label className="flex items-center gap-1 text-[11px] text-slate-300">
                  Kadrlar:
                  <input
                    type="number"
                    min={1}
                    max={12}
                    value={spriteFrames}
                    onChange={(e) => setSpriteFrames(Math.max(1, Number(e.target.value)))}
                    className="w-12 rounded border border-slate-700 bg-slate-900 px-1.5 py-1 text-center text-xs font-mono-num"
                  />
                </label>
              </div>
            </div>

            <button
              type="submit"
              className="min-h-[46px] w-full rounded-xl bg-amber-500 px-4 py-2.5 text-sm font-bold text-slate-950 hover:bg-amber-400 active:scale-[0.98]"
            >
              Personajni saqlash
            </button>
          </form>
        )}
      </div>
    </div>
  );
};
