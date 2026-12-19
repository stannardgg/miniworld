import { useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  CheckCircle2,
  FastForward,
  Flame,
  Pause,
  Play,
  RotateCcw,
  Sparkles,
} from 'lucide-react';
import { mockHostSdk } from '../../../bridge/mockHostSdk';
import { FOCUS_TIMER_DEFAULT_CONFIG } from '../../../data/presets';
import { playFocusChime } from '../../../utils/audioEngine';
import type {
  FocusSessionOption,
  FocusTimerConfig,
  SimulatorTheme,
} from '../../../types/capability';

interface FocusTimerAppProps {
  config: Record<string, unknown>;
  themeColor: string;
  theme: SimulatorTheme;
}

const CELEBRATION_DOTS = [
  { x: -64, y: -48, color: '#2F8F6B', rotate: -25 },
  { x: -28, y: -68, color: '#1F8A9C', rotate: 18 },
  { x: 0, y: -74, color: '#D9822B', rotate: 42 },
  { x: 32, y: -66, color: '#4F5BD5', rotate: -20 },
  { x: 66, y: -46, color: '#E06D53', rotate: 32 },
  { x: -48, y: -16, color: '#7C5CDB', rotate: 55 },
  { x: 52, y: -18, color: '#C84B76', rotate: -48 },
];

const RING_RADIUS = 84;
const RING_CIRCUMFERENCE = 2 * Math.PI * RING_RADIUS;

function formatClock(totalSeconds: number): string {
  const clamped = Math.max(0, Math.ceil(totalSeconds));
  const mins = Math.floor(clamped / 60);
  const secs = clamped % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

export function FocusTimerApp({ config, themeColor, theme }: FocusTimerAppProps) {
  const isDark = theme === 'dark';

  const parsed = useMemo(() => {
    const raw = config as Partial<FocusTimerConfig>;
    const sessions: FocusSessionOption[] =
      Array.isArray(raw.sessions) && raw.sessions.length >= 2
        ? raw.sessions.map((s, idx) => ({
            id: s?.id || `session-${idx}`,
            label: s?.label || `专注场景 ${idx + 1}`,
            tag: s?.tag || '专注时段',
            durationMin:
              typeof s?.durationMin === 'number' &&
              Number.isFinite(s.durationMin) &&
              s.durationMin >= 1 &&
              s.durationMin <= 180
                ? Math.round(s.durationMin)
                : 15,
            accent:
              s?.accent ||
              FOCUS_TIMER_DEFAULT_CONFIG.sessions[
                idx % FOCUS_TIMER_DEFAULT_CONFIG.sessions.length
              ].accent,
            encourageTip:
              s?.encourageTip || '保持节奏，每一次专注都在悄悄积累能量。',
          }))
        : FOCUS_TIMER_DEFAULT_CONFIG.sessions;

    return {
      subtitle: raw.subtitle || FOCUS_TIMER_DEFAULT_CONFIG.subtitle,
      completeTitle: raw.completeTitle || FOCUS_TIMER_DEFAULT_CONFIG.completeTitle,
      sessions,
    };
  }, [config]);

  const [selectedSessionId, setSelectedSessionId] = useState<string>(
    () => parsed.sessions[0]?.id ?? 'deep'
  );

  const activeSession = useMemo(
    () => parsed.sessions.find((s) => s.id === selectedSessionId) ?? parsed.sessions[0],
    [parsed.sessions, selectedSessionId]
  );

  const totalSec = (activeSession?.durationMin ?? 25) * 60;

  const [remainingSec, setRemainingSec] = useState<number>(totalSec);
  const [isRunning, setIsRunning] = useState(false);
  const [demoFast, setDemoFast] = useState(false);
  const [completed, setCompleted] = useState(false);
  const [completedCount, setCompletedCount] = useState(0);
  const [burstKey, setBurstKey] = useState(0);

  const completedCountRef = useRef(0);
  const prevDurationKeyRef = useRef(`${activeSession.id}:${totalSec}`);

  // 当切换场景或在左侧修改时长时，同步更新未在运行中的倒计时
  useEffect(() => {
    const nextKey = `${activeSession.id}:${totalSec}`;
    if (prevDurationKeyRef.current !== nextKey) {
      prevDurationKeyRef.current = nextKey;
      setIsRunning(false);
      setCompleted(false);
      setRemainingSec(totalSec);
    }
  }, [activeSession.id, totalSec]);

  // 倒计时主循环（100ms 步进，确保 1x 与 60x 演示模式都平滑流畅）
  useEffect(() => {
    if (!isRunning) return;
    const stepMs = 100;
    const decrement = demoFast ? 6 : 0.1;

    const timer = setInterval(() => {
      setRemainingSec((prev) => {
        const next = prev - decrement;
        if (next <= 0) {
          clearInterval(timer);
          setIsRunning(false);
          setCompleted(true);
          const nextCount = completedCountRef.current + 1;
          completedCountRef.current = nextCount;
          setCompletedCount(nextCount);
          setBurstKey((k) => k + 1);
          playFocusChime('complete');
          mockHostSdk.emit('completeFocus', {
            session: activeSession.label,
            durationMin: activeSession.durationMin,
            completedCount: nextCount,
          });
          mockHostSdk.emit('setMood', 'happy');
          return 0;
        }
        return next;
      });
    }, stepMs);

    return () => clearInterval(timer);
  }, [isRunning, demoFast, activeSession.label, activeSession.durationMin]);

  const handleSelectSession = (session: FocusSessionOption) => {
    setSelectedSessionId(session.id);
    setIsRunning(false);
    setCompleted(false);
    setRemainingSec(session.durationMin * 60);
    prevDurationKeyRef.current = `${session.id}:${session.durationMin * 60}`;
    mockHostSdk.emit('setMood', session.id === 'breathe' ? 'calm' : 'focused');
  };

  const handleToggleRun = () => {
    if (isRunning) {
      setIsRunning(false);
      playFocusChime('pause');
      mockHostSdk.emit('pauseFocus', {
        session: activeSession.label,
        remainingSec: Math.ceil(remainingSec),
      });
      return;
    }

    if (remainingSec <= 0 || completed) {
      setRemainingSec(totalSec);
      setCompleted(false);
    }

    setIsRunning(true);
    playFocusChime('start');
    mockHostSdk.emit('startFocus', {
      session: activeSession.label,
      durationMin: activeSession.durationMin,
      speedMode: demoFast ? '60x' : '1x',
    });
  };

  const handleReset = () => {
    setIsRunning(false);
    setCompleted(false);
    setRemainingSec(totalSec);
  };

  const accent = activeSession?.accent || themeColor;
  const progressRatio = totalSec > 0 ? Math.min(1, Math.max(0, 1 - remainingSec / totalSec)) : 0;
  const dashOffset = RING_CIRCUMFERENCE * (1 - progressRatio);

  return (
    <div className="flex h-full flex-col px-5 pb-5 pt-2">
      {/* 顶部引导语 + 今日打卡计数 */}
      <div className="flex items-center justify-between gap-2">
        <p className={`text-xs leading-relaxed ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>
          {parsed.subtitle}
        </p>
        <span
          className={`inline-flex shrink-0 items-center gap-1 rounded-full px-2.5 py-0.5 text-[10px] font-semibold tabular-nums ${
            isDark ? 'bg-white/10 text-slate-200' : 'bg-slate-100 text-slate-700'
          }`}
        >
          <Flame className="h-3 w-3" style={{ color: accent }} aria-hidden="true" />
          已打卡 {completedCount}
        </span>
      </div>

      {/* 场景切换 2 列胶囊网格 */}
      <div className="mt-3 grid grid-cols-2 gap-2">
        {parsed.sessions.map((session) => {
          const isSelected = session.id === activeSession.id;
          return (
            <motion.button
              key={session.id}
              type="button"
              whileTap={{ scale: 0.97 }}
              onClick={() => handleSelectSession(session)}
              style={
                isSelected
                  ? {
                      borderColor: session.accent,
                      backgroundColor: isDark ? `${session.accent}24` : `${session.accent}12`,
                    }
                  : undefined
              }
              className={`flex items-center justify-between rounded-2xl border px-3 py-2 text-left transition ${
                isSelected
                  ? 'shadow-sm'
                  : isDark
                    ? 'border-white/10 bg-white/5 hover:bg-white/10'
                    : 'border-slate-200/80 bg-white hover:border-slate-300'
              }`}
            >
              <div className="min-w-0">
                <div className="flex items-center gap-1.5">
                  <span
                    className="h-2 w-2 shrink-0 rounded-full"
                    style={{ backgroundColor: session.accent }}
                  />
                  <span
                    className={`truncate text-xs font-semibold ${
                      isDark ? 'text-white' : 'text-slate-900'
                    }`}
                  >
                    {session.label}
                  </span>
                </div>
                <span
                  className={`mt-0.5 block truncate text-[10px] ${
                    isDark ? 'text-slate-400' : 'text-slate-500'
                  }`}
                >
                  {session.tag}
                </span>
              </div>
              <span
                className={`ml-1.5 shrink-0 text-[11px] font-semibold tabular-nums ${
                  isDark ? 'text-slate-300' : 'text-slate-600'
                }`}
              >
                {session.durationMin}m
              </span>
            </motion.button>
          );
        })}
      </div>

      {/* 居中 SVG 环形专注表盘 */}
      <div className="relative mt-4 flex items-center justify-center">
        {/* 运行时呼吸微光环 */}
        {isRunning && (
          <motion.div
            aria-hidden="true"
            animate={{ scale: [0.96, 1.04, 0.96], opacity: [0.22, 0.42, 0.22] }}
            transition={{ repeat: Infinity, duration: 2.8, ease: 'easeInOut' }}
            className="pointer-events-none absolute h-[204px] w-[204px] rounded-full blur-md"
            style={{ backgroundColor: `${accent}33` }}
          />
        )}

        <div
          className={`relative flex h-[196px] w-[196px] items-center justify-center rounded-full shadow-md ${
            isDark ? 'bg-slate-900/90 ring-1 ring-white/10' : 'bg-white ring-1 ring-slate-200/80'
          }`}
        >
          <svg viewBox="0 0 196 196" className="h-full w-full -rotate-90">
            <circle
              cx="98"
              cy="98"
              r={RING_RADIUS}
              fill="none"
              stroke={isDark ? 'rgba(255,255,255,0.08)' : '#E2E8F0'}
              strokeWidth="10"
            />
            <circle
              cx="98"
              cy="98"
              r={RING_RADIUS}
              fill="none"
              stroke={accent}
              strokeWidth="10"
              strokeLinecap="round"
              strokeDasharray={RING_CIRCUMFERENCE}
              strokeDashoffset={dashOffset}
              style={{ transition: 'stroke-dashoffset 120ms linear, stroke 240ms ease' }}
            />
          </svg>

          {/* 表盘中心时间与状态 */}
          <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
            <span
              className="rounded-full px-2 py-0.5 text-[10px] font-semibold text-white"
              style={{ backgroundColor: accent }}
            >
              {completed ? '已完成' : isRunning ? '心流进行中' : activeSession.tag}
            </span>
            <span
              className={`mt-1.5 text-[34px] font-bold leading-none tracking-tight tabular-nums ${
                isDark ? 'text-white' : 'text-slate-900'
              }`}
            >
              {formatClock(remainingSec)}
            </span>
            <span
              className={`mt-1.5 text-[11px] font-medium ${
                isDark ? 'text-slate-400' : 'text-slate-500'
              }`}
            >
              {activeSession.label} · {activeSession.durationMin} 分钟
            </span>
          </div>
        </div>

        {/* 达成庆祝粒子 */}
        <AnimatePresence>
          {burstKey > 0 && completed && (
            <div
              key={burstKey}
              aria-hidden="true"
              className="pointer-events-none absolute left-1/2 top-1/2 z-20"
            >
              {CELEBRATION_DOTS.map((dot, idx) => (
                <motion.span
                  key={idx}
                  initial={{ x: 0, y: 0, opacity: 1, scale: 0.6, rotate: 0 }}
                  animate={{ x: dot.x, y: dot.y, opacity: 0, scale: 1.1, rotate: dot.rotate }}
                  transition={{ duration: 0.9, ease: [0.16, 1, 0.3, 1] }}
                  className="absolute h-2.5 w-2.5 rounded-sm"
                  style={{ backgroundColor: dot.color }}
                />
              ))}
            </div>
          )}
        </AnimatePresence>
      </div>

      {/* 控制操作区：主按钮 + 重置 + 60x 演示倍速 */}
      <div className="mt-4 flex items-center gap-2">
        <button
          type="button"
          onClick={handleToggleRun}
          style={{ backgroundColor: accent }}
          className="flex flex-1 items-center justify-center gap-2 rounded-2xl py-2.5 text-sm font-semibold text-white shadow-sm transition hover:brightness-95 active:scale-[0.98]"
        >
          {isRunning ? (
            <>
              <Pause className="h-4 w-4" aria-hidden="true" />
              <span>暂停专注</span>
            </>
          ) : (
            <>
              <Play className="ml-0.5 h-4 w-4" aria-hidden="true" />
              <span>{completed ? '再来一轮' : remainingSec < totalSec ? '继续专注' : '开始专注'}</span>
            </>
          )}
        </button>

        <button
          type="button"
          onClick={handleReset}
          aria-label="重置倒计时"
          className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl border transition active:scale-95 ${
            isDark
              ? 'border-white/10 bg-white/5 text-slate-200 hover:bg-white/10'
              : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
          }`}
        >
          <RotateCcw className="h-4 w-4" aria-hidden="true" />
        </button>

        <button
          type="button"
          onClick={() => setDemoFast((prev) => !prev)}
          aria-pressed={demoFast}
          title="开启 60 倍速可快速体验计时完成效果"
          className={`inline-flex h-10 shrink-0 items-center gap-1 rounded-2xl border px-2.5 text-[11px] font-semibold transition active:scale-95 ${
            demoFast
              ? 'border-amber-400/50 bg-amber-500/15 text-amber-600 dark:text-amber-300'
              : isDark
                ? 'border-white/10 bg-white/5 text-slate-300 hover:bg-white/10'
                : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
          }`}
        >
          <FastForward className="h-3.5 w-3.5" aria-hidden="true" />
          <span>{demoFast ? '60x' : '1x'}</span>
        </button>
      </div>

      {/* 底部反馈卡片：完成鼓励 or 实用提示 */}
      <div className="mt-3.5 flex-1">
        <AnimatePresence mode="wait">
          {completed ? (
            <motion.div
              key={`done-${burstKey}`}
              initial={{ opacity: 0, y: 8, scale: 0.97 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: -6 }}
              transition={{ duration: 0.24, ease: [0.16, 1, 0.3, 1] }}
              className={`rounded-2xl border p-3.5 ${
                isDark
                  ? 'border-emerald-500/30 bg-emerald-500/10'
                  : 'border-emerald-200 bg-emerald-50/70'
              }`}
            >
              <div className="flex items-center gap-1.5 text-xs font-semibold text-emerald-600 dark:text-emerald-400">
                <CheckCircle2 className="h-4 w-4 shrink-0" aria-hidden="true" />
                <span>{parsed.completeTitle}</span>
              </div>
              <p
                className={`mt-1.5 text-xs leading-relaxed ${
                  isDark ? 'text-slate-200' : 'text-slate-700'
                }`}
              >
                {activeSession.encourageTip}
              </p>
            </motion.div>
          ) : (
            <motion.div
              key="idle-tip"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              className={`rounded-2xl border border-dashed p-3 text-center text-[11px] leading-relaxed ${
                isDark
                  ? 'border-white/15 text-slate-400'
                  : 'border-slate-200 text-slate-500'
              }`}
            >
              <span className="inline-flex items-center gap-1 font-medium">
                <Sparkles className="h-3 w-3" style={{ color: accent }} aria-hidden="true" />
                点击右侧 <strong>1x / 60x</strong> 可切换演示倍速，快速试听完成铃声与打卡联动
              </span>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
}
