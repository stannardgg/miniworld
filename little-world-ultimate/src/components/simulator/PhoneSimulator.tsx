import { useLayoutEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { Battery, ShieldAlert, Sparkles, Volume2, Wifi } from 'lucide-react';
import { useWorkbenchStore } from '../../store/useWorkbenchStore';
import { CapabilityRenderer } from './CapabilityRenderer';

const PHONE_BASE_WIDTH = 375;
const PHONE_BASE_HEIGHT = 812;
const STAGE_PADDING_X = 16;
const STAGE_PADDING_Y = 12;
const MIN_SCALE = 0.42;

export function PhoneSimulator() {
  const simulatorTheme = useWorkbenchStore((s) => s.simulatorTheme);
  const dynamicIsland = useWorkbenchStore((s) => s.dynamicIsland);
  const jsonValid = useWorkbenchStore((s) => s.jsonParseResult.valid);

  const stageRef = useRef<HTMLDivElement | null>(null);
  const [scale, setScale] = useState(1);

  useLayoutEffect(() => {
    const el = stageRef.current;
    if (!el) return;

    const updateScale = () => {
      const availW = Math.max(0, el.clientWidth - STAGE_PADDING_X);
      const isDesktopSplit = window.matchMedia('(min-width: 1024px)').matches;

      if (isDesktopSplit) {
        const availH = Math.max(0, el.clientHeight - STAGE_PADDING_Y);
        if (availW === 0 || availH === 0) return;
        const next = Math.min(1, availW / PHONE_BASE_WIDTH, availH / PHONE_BASE_HEIGHT);
        setScale(Math.max(MIN_SCALE, Number(next.toFixed(4))));
      } else {
        if (availW === 0) return;
        const next = Math.min(1, availW / PHONE_BASE_WIDTH);
        setScale(Math.max(MIN_SCALE, Number(next.toFixed(4))));
      }
    };

    updateScale();

    const observer = new ResizeObserver(updateScale);
    observer.observe(el);
    window.addEventListener('resize', updateScale);

    return () => {
      observer.disconnect();
      window.removeEventListener('resize', updateScale);
    };
  }, []);

  const isDark = simulatorTheme === 'dark';
  const scaledWidth = Math.round(PHONE_BASE_WIDTH * scale);
  const scaledHeight = Math.round(PHONE_BASE_HEIGHT * scale);

  return (
    <div
      ref={stageRef}
      className="relative flex w-full items-center justify-center lg:h-full lg:min-h-0"
    >
      <div
        style={{ width: scaledWidth, height: scaledHeight }}
        className="relative shrink-0 lg:absolute lg:left-1/2 lg:top-1/2 lg:-translate-x-1/2 lg:-translate-y-1/2"
      >
        {/* 严格按 375×812 比例呈现的仿真机身，随可视区域等比自适应缩放 */}
        <div
          style={{
            width: PHONE_BASE_WIDTH,
            height: PHONE_BASE_HEIGHT,
            transform: `scale(${scale})`,
            transformOrigin: 'top left',
          }}
          className="relative rounded-[48px] bg-[#111827] p-[11px] shadow-phone ring-1 ring-slate-900/20"
          aria-label="375×812 手机实时预览沙盒"
        >
        {/* 侧边物理按键细节 */}
        <span
          aria-hidden="true"
          className="absolute -left-[3px] top-28 h-8 w-[3px] rounded-l bg-slate-700"
        />
        <span
          aria-hidden="true"
          className="absolute -left-[3px] top-40 h-12 w-[3px] rounded-l bg-slate-700"
        />
        <span
          aria-hidden="true"
          className="absolute -right-[3px] top-36 h-14 w-[3px] rounded-r bg-slate-700"
        />

        {/* 屏幕内视口 */}
        <div
          className={`relative flex h-full w-full flex-col overflow-hidden rounded-[38px] transition-colors duration-300 ${
            isDark ? 'bg-[#0B1120] text-slate-100' : 'bg-[#F6F8FB] text-slate-900'
          }`}
        >
          {/* 顶部状态栏 + 动态灵动岛 */}
          <div className="relative z-30 flex h-12 shrink-0 items-center justify-between px-6 pt-2">
            <span
              className={`text-[11px] font-semibold tabular-nums ${
                isDark ? 'text-slate-200' : 'text-slate-900'
              }`}
            >
              10:08
            </span>

            {/* 动态灵动岛 */}
            <div className="pointer-events-none absolute left-1/2 top-2.5 z-40 -translate-x-1/2">
              <motion.div
                layout
                transition={{ type: 'spring', stiffness: 420, damping: 32 }}
                className={`flex items-center justify-center overflow-hidden bg-black text-white shadow-lg ring-1 ring-white/10 ${
                  dynamicIsland
                    ? 'min-w-[218px] rounded-[22px] px-3.5 py-2'
                    : 'h-[26px] w-[104px] rounded-full'
                }`}
              >
                <AnimatePresence mode="wait">
                  {dynamicIsland ? (
                    <motion.div
                      key={dynamicIsland.id}
                      initial={{ opacity: 0, scale: 0.92 }}
                      animate={{ opacity: 1, scale: 1 }}
                      exit={{ opacity: 0, scale: 0.92 }}
                      transition={{ duration: 0.18 }}
                      className="flex w-full items-center gap-2.5"
                    >
                      {dynamicIsland.mode === 'voice' ? (
                        <div className="flex h-6 w-6 shrink-0 items-end justify-center gap-[2px] rounded-full bg-white/10 p-1.5">
                          {[0.5, 1, 0.7, 0.9].map((h, i) => (
                            <motion.span
                              key={i}
                              animate={{ scaleY: [0.35, h, 0.3, h] }}
                              transition={{
                                repeat: Infinity,
                                duration: 0.65 + i * 0.1,
                              }}
                              style={{
                                backgroundColor: dynamicIsland.accentColor || '#38BDF8',
                                transformOrigin: 'bottom',
                              }}
                              className="h-full w-[2.5px] rounded-full"
                            />
                          ))}
                        </div>
                      ) : (
                        <span
                          className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full"
                          style={{
                            backgroundColor: `${dynamicIsland.accentColor || '#6366F1'}33`,
                            color: dynamicIsland.accentColor || '#A5B4FC',
                          }}
                        >
                          {dynamicIsland.mode === 'sound' ? (
                            <Volume2 className="h-3.5 w-3.5" aria-hidden="true" />
                          ) : (
                            <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
                          )}
                        </span>
                      )}

                      <div className="min-w-0 flex-1 text-left">
                        <p className="truncate text-[11px] font-semibold leading-tight text-white">
                          {dynamicIsland.title}
                        </p>
                        <p className="truncate text-[10px] leading-tight text-slate-300">
                          {dynamicIsland.subtitle}
                        </p>
                      </div>
                    </motion.div>
                  ) : (
                    <motion.div
                      key="idle-pill"
                      initial={{ opacity: 0 }}
                      animate={{ opacity: 1 }}
                      exit={{ opacity: 0 }}
                      className="flex items-center gap-2"
                    >
                      <span className="h-2 w-2 rounded-full bg-slate-800 ring-1 ring-slate-700" />
                    </motion.div>
                  )}
                </AnimatePresence>
              </motion.div>
            </div>

            {/* 状态栏右侧图标 */}
            <div
              className={`flex items-center gap-1.5 ${
                isDark ? 'text-slate-200' : 'text-slate-900'
              }`}
            >
              <Wifi className="h-3.5 w-3.5" aria-hidden="true" />
              <Battery className="h-4 w-4" aria-hidden="true" />
            </div>
          </div>

          {/* 双快照保护轻提示条（当左侧 JSON 非法时展示，保证右侧绝不白屏） */}
          <AnimatePresence>
            {!jsonValid && (
              <motion.div
                initial={{ opacity: 0, y: -8 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -8 }}
                className="mx-4 mt-1 flex items-center gap-1.5 rounded-xl bg-amber-500/15 px-3 py-1.5 text-[11px] font-medium text-amber-600 dark:text-amber-400"
              >
                <ShieldAlert className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                <span className="truncate">配置待修正，预览已保持上次有效版本</span>
              </motion.div>
            )}
          </AnimatePresence>

          {/* 手机主视口内容 */}
          <div className="min-h-0 flex-1 overflow-hidden">
            <CapabilityRenderer />
          </div>

          {/* 底部 Home Indicator */}
          <div className="flex h-6 shrink-0 items-center justify-center">
            <span
              className={`h-1 w-28 rounded-full ${
                isDark ? 'bg-white/25' : 'bg-slate-900/20'
              }`}
            />
          </div>
        </div>
        </div>
      </div>
    </div>
  );
}
