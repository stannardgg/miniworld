import { useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { Check, PartyPopper, RotateCw } from 'lucide-react';
import { mockHostSdk } from '../../../bridge/mockHostSdk';
import { EAT_WHEEL_DEFAULT_CONFIG } from '../../../data/presets';
import { playSfx, playWheelTick, preloadWheelTick } from '../../../utils/audioEngine';
import type { EatWheelConfig, EatWheelOption, SimulatorTheme } from '../../../types/capability';

interface EatWheelAppProps {
  config: Record<string, unknown>;
  themeColor: string;
  theme: SimulatorTheme;
}

const CONFETTI_PARTICLES = [
  { x: -70, y: -56, color: '#E06D53', rotate: -35 },
  { x: -35, y: -74, color: '#D9822B', rotate: 20 },
  { x: 0, y: -82, color: '#2F8F6B', rotate: 45 },
  { x: 38, y: -72, color: '#4F5BD5', rotate: -25 },
  { x: 72, y: -54, color: '#C84B76', rotate: 30 },
  { x: -55, y: -22, color: '#1F8A9C', rotate: 60 },
  { x: 58, y: -24, color: '#7C5CDB', rotate: -55 },
];

function polarToCartesian(cx: number, cy: number, r: number, angleDeg: number) {
  const rad = ((angleDeg - 90) * Math.PI) / 180;
  return {
    x: cx + r * Math.cos(rad),
    y: cy + r * Math.sin(rad),
  };
}

function describeSlice(
  cx: number,
  cy: number,
  r: number,
  startAngle: number,
  endAngle: number
): string {
  const start = polarToCartesian(cx, cy, r, endAngle);
  const end = polarToCartesian(cx, cy, r, startAngle);
  const largeArcFlag = endAngle - startAngle <= 180 ? '0' : '1';
  return `M ${cx} ${cy} L ${start.x} ${start.y} A ${r} ${r} 0 ${largeArcFlag} 0 ${end.x} ${end.y} Z`;
}

export function EatWheelApp({ config, themeColor, theme }: EatWheelAppProps) {
  const isDark = theme === 'dark';

  const parsed = useMemo(() => {
    const raw = config as Partial<EatWheelConfig>;
    const foods: EatWheelOption[] =
      Array.isArray(raw.foods) && raw.foods.length >= 2
        ? raw.foods.map((f, idx) => ({
            id: f?.id || `food-${idx}`,
            label: f?.label || `选项 ${idx + 1}`,
            tag: f?.tag || '今日推荐',
            color: f?.color || EAT_WHEEL_DEFAULT_CONFIG.foods[idx % EAT_WHEEL_DEFAULT_CONFIG.foods.length].color,
            tip: f?.tip || '跟着转盘走，准没错',
          }))
        : EAT_WHEEL_DEFAULT_CONFIG.foods;

    return {
      subtitle: raw.subtitle || EAT_WHEEL_DEFAULT_CONFIG.subtitle,
      spinDurationMs:
        typeof raw.spinDurationMs === 'number' && raw.spinDurationMs >= 1000
          ? raw.spinDurationMs
          : 5200,
      celebrateText: raw.celebrateText || EAT_WHEEL_DEFAULT_CONFIG.celebrateText,
      foods,
    };
  }, [config]);

  const [rotation, setRotation] = useState(0);
  const [spinning, setSpinning] = useState(false);
  const [selected, setSelected] = useState<EatWheelOption | null>(null);
  const [confirmed, setConfirmed] = useState(false);
  const [burstKey, setBurstKey] = useState(0);
  const [pointerTilt, setPointerTilt] = useState(0);

  const rafRef = useRef<number | null>(null);
  const pointerResetTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    return () => {
      if (rafRef.current !== null) {
        cancelAnimationFrame(rafRef.current);
      }
      if (pointerResetTimerRef.current) {
        clearTimeout(pointerResetTimerRef.current);
      }
    };
  }, []);

  const sliceCount = parsed.foods.length;
  const sliceAngle = 360 / sliceCount;

  const handleSpin = () => {
    if (spinning) return;
    setSpinning(true);
    setConfirmed(false);
    preloadWheelTick();

    const winnerIndex = Math.floor(Math.random() * sliceCount);
    const winner = parsed.foods[winnerIndex];

    // 计算目标角度，使中奖扇区中心精准停在正上方指针处（0deg）
    const sliceCenterAngle = winnerIndex * sliceAngle + sliceAngle / 2;
    const desiredMod = (360 - sliceCenterAngle) % 360;
    const startRotation = rotation;
    const currentMod = ((startRotation % 360) + 360) % 360;
    const delta = (desiredMod - currentMod + 360) % 360;
    // 3 圈舒缓旋转 + 目标偏移，配合 5.2s 时长节奏更从容
    const extraSpins = 3 * 360;
    const totalDelta = extraSpins + delta;
    const targetRotation = startRotation + totalDelta;
    const durationMs = parsed.spinDurationMs;

    mockHostSdk.emit('playSound', { id: 'wheel_spin', optionsCount: sliceCount, durationMs });

    if (rafRef.current !== null) {
      cancelAnimationFrame(rafRef.current);
    }

    const startTime = performance.now();
    let lastPegIndex = Math.floor(startRotation / sliceAngle);
    let lastTickAt = 0;

    const triggerPointerKick = () => {
      setPointerTilt(-16);
      if (pointerResetTimerRef.current) {
        clearTimeout(pointerResetTimerRef.current);
      }
      pointerResetTimerRef.current = setTimeout(() => {
        setPointerTilt(0);
      }, 65);
    };

    const step = (now: number) => {
      const elapsed = now - startTime;
      const t = Math.min(1, elapsed / durationMs);
      // 缓出惯性曲线：前段舒缓加速滑行，后段自然柔和减速
      const eased = 1 - Math.pow(1 - t, 3.6);
      const currentAngle = startRotation + totalDelta * eased;
      setRotation(currentAngle);

      // 根据当前角度精确检测扇区分界线经过顶部指针，实现 1:1 音画同步
      const currentPegIndex = Math.floor(currentAngle / sliceAngle);
      if (currentPegIndex > lastPegIndex) {
        lastPegIndex = currentPegIndex;
        // 最小间隔保护，避免极快初段帧内声音堆叠
        if (now - lastTickAt >= 42) {
          lastTickAt = now;
          const speedRatio = Math.pow(1 - t, 2.6);
          playWheelTick(speedRatio);
          triggerPointerKick();
        }
      }

      if (t < 1) {
        rafRef.current = requestAnimationFrame(step);
      } else {
        rafRef.current = null;
        setRotation(targetRotation);
        setPointerTilt(0);
        playSfx('wheel-win', { volume: 0.85 });
        setSpinning(false);
        setSelected(winner);
        setBurstKey((k) => k + 1);
        mockHostSdk.emit('setMood', 'excited');
      }
    };

    rafRef.current = requestAnimationFrame(step);
  };

  const handleConfirmChoice = () => {
    if (!selected) return;
    setConfirmed(true);
    playSfx('wheel-confirm', { volume: 0.8 });
    mockHostSdk.emit('confirmChoice', {
      food: selected.label,
      tag: selected.tag,
    });
  };

  return (
    <div className="flex h-full flex-col items-center px-5 pb-5 pt-2">
      <p
        className={`text-center text-xs leading-relaxed ${
          isDark ? 'text-slate-400' : 'text-slate-500'
        }`}
      >
        {parsed.subtitle}
      </p>

      {/* SVG 彩色矢量转盘 */}
      <div className="relative mt-4 flex items-center justify-center">
        {/* 顶部居中指针（随拨片过格轻微弹动） */}
        <div
          className="absolute -top-2.5 z-20 flex flex-col items-center transition-transform duration-75"
          style={{ transform: `rotate(${pointerTilt}deg)`, transformOrigin: '50% 0%' }}
        >
          <div
            className="h-0 w-0 border-x-[9px] border-t-[15px] border-x-transparent drop-shadow-md"
            style={{ borderTopColor: isDark ? '#F8FAFC' : '#0F172A' }}
          />
        </div>

        {/* 外环底托 */}
        <div
          className={`relative rounded-full p-2 shadow-lg ${
            isDark ? 'bg-slate-800 ring-1 ring-white/10' : 'bg-white ring-1 ring-slate-200'
          }`}
        >
          <div
            style={{ transform: `rotate(${rotation}deg)` }}
            className="h-[236px] w-[236px] will-change-transform"
          >
            <svg viewBox="0 0 240 240" className="h-full w-full">
              {parsed.foods.map((food, idx) => {
                const startAngle = idx * sliceAngle;
                const endAngle = startAngle + sliceAngle;
                const midAngle = startAngle + sliceAngle / 2;
                const isCrowded = sliceCount > 8;
                const labelPos = polarToCartesian(120, 120, isCrowded ? 73 : 74, midAngle);
                const shortLabel =
                  food.label.length > 5 ? `${food.label.slice(0, 5)}…` : food.label;
                const labelRotation = isCrowded ? midAngle - 90 : midAngle;

                return (
                  <g key={food.id || idx}>
                    <path
                      d={describeSlice(120, 120, 114, startAngle, endAngle)}
                      fill={food.color}
                      stroke={isDark ? '#0F172A' : '#FFFFFF'}
                      strokeWidth={isCrowded ? '2' : '2.5'}
                    />
                    <text
                      x={labelPos.x}
                      y={labelPos.y}
                      fill="#FFFFFF"
                      fontSize={isCrowded ? '9.5' : sliceCount > 7 ? '10' : '11.5'}
                      fontWeight="700"
                      textAnchor="middle"
                      dominantBaseline="middle"
                      transform={`rotate(${labelRotation}, ${labelPos.x}, ${labelPos.y})`}
                    >
                      {shortLabel}
                    </text>
                  </g>
                );
              })}
            </svg>
          </div>

          {/* 居中转轴按钮 */}
          <button
            type="button"
            disabled={spinning}
            onClick={handleSpin}
            aria-label="开始转一转"
            className="absolute left-1/2 top-1/2 z-10 flex h-14 w-14 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full border-4 border-white text-xs font-bold text-white shadow-md transition active:scale-95 disabled:opacity-75"
            style={{ backgroundColor: themeColor }}
          >
            {spinning ? <RotateCw className="h-5 w-5 animate-spin" /> : 'GO'}
          </button>
        </div>

        {/* 轻量彩带庆祝粒子 */}
        <AnimatePresence>
          {burstKey > 0 && selected && !spinning && (
            <div
              key={burstKey}
              aria-hidden="true"
              className="pointer-events-none absolute left-1/2 top-1/2 z-30"
            >
              {CONFETTI_PARTICLES.map((p, idx) => (
                <motion.span
                  key={idx}
                  initial={{ x: 0, y: 0, opacity: 1, scale: 0.6, rotate: 0 }}
                  animate={{ x: p.x, y: p.y, opacity: 0, scale: 1.1, rotate: p.rotate }}
                  transition={{ duration: 0.9, ease: [0.16, 1, 0.3, 1] }}
                  className="absolute h-2.5 w-2.5 rounded-sm"
                  style={{ backgroundColor: p.color }}
                />
              ))}
            </div>
          )}
        </AnimatePresence>
      </div>

      {/* 主操作按钮 */}
      <button
        type="button"
        disabled={spinning}
        onClick={handleSpin}
        style={{ backgroundColor: themeColor }}
        className="mt-5 flex w-full items-center justify-center gap-2 rounded-2xl py-3 text-sm font-semibold text-white shadow-sm transition hover:brightness-95 active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-70"
      >
        <RotateCw className={`h-4 w-4 ${spinning ? 'animate-spin' : ''}`} aria-hidden="true" />
        <span>{spinning ? '正在为你挑选美味...' : selected ? '再转一次' : '开始转一转'}</span>
      </button>

      {/* 结果推荐卡片 */}
      <div className="mt-4 w-full flex-1">
        <AnimatePresence mode="wait">
          {selected && !spinning ? (
            <motion.div
              key={selected.id + burstKey}
              initial={{ opacity: 0, y: 10, scale: 0.96 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: -6 }}
              transition={{ duration: 0.24, ease: [0.16, 1, 0.3, 1] }}
              className={`rounded-2xl border p-4 ${
                isDark
                  ? 'border-white/10 bg-slate-900/90'
                  : 'border-slate-200/80 bg-white shadow-sm'
              }`}
            >
              <div className="flex items-start justify-between gap-2">
                <div>
                  <div className="flex items-center gap-1.5 text-[11px] font-medium" style={{ color: selected.color }}>
                    <PartyPopper className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>{parsed.celebrateText}</span>
                  </div>
                  <h3
                    className={`mt-1 text-lg font-bold ${
                      isDark ? 'text-white' : 'text-slate-900'
                    }`}
                  >
                    {selected.label}
                  </h3>
                </div>
                <span
                  className="shrink-0 rounded-full px-2.5 py-0.5 text-[11px] font-semibold text-white"
                  style={{ backgroundColor: selected.color }}
                >
                  {selected.tag}
                </span>
              </div>

              <p
                className={`mt-1.5 text-xs leading-relaxed ${
                  isDark ? 'text-slate-300' : 'text-slate-600'
                }`}
              >
                {selected.tip}
              </p>

              <button
                type="button"
                onClick={handleConfirmChoice}
                disabled={confirmed}
                className={`mt-3 flex w-full items-center justify-center gap-1.5 rounded-xl py-2 text-xs font-semibold transition ${
                  confirmed
                    ? 'bg-emerald-500/15 text-emerald-600'
                    : isDark
                      ? 'bg-white/10 text-white hover:bg-white/15'
                      : 'bg-slate-100 text-slate-800 hover:bg-slate-200/80'
                }`}
              >
                <Check className="h-3.5 w-3.5" aria-hidden="true" />
                {confirmed ? '已锁定今晚菜单' : '就吃这个了'}
              </button>
            </motion.div>
          ) : (
            <motion.div
              key="idle-hint"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              className={`rounded-2xl border border-dashed p-3.5 text-center text-xs ${
                isDark
                  ? 'border-white/15 text-slate-400'
                  : 'border-slate-200 text-slate-500'
              }`}
            >
              当前共加载 <strong className="tabular-nums">{sliceCount}</strong> 道菜品，左侧修改配置可实时重绘转盘
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
}
