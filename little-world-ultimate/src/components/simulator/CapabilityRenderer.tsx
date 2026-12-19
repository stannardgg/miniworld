import { AnimatePresence, motion } from 'framer-motion';
import { ChevronLeft, CloudOff, RefreshCw } from 'lucide-react';
import { useWorkbenchStore } from '../../store/useWorkbenchStore';
import { ErrorBoundary } from '../common/ErrorBoundary';
import { EntryCardView } from './EntryCardView';
import { EatWheelApp } from './presets/EatWheelApp';
import { FocusTimerApp } from './presets/FocusTimerApp';
import { MoodCapsuleApp } from './presets/MoodCapsuleApp';

function MobileSkeleton({ isDark }: { isDark: boolean }) {
  const shimmer = isDark ? 'skeleton-shimmer-dark' : 'skeleton-shimmer';

  return (
    <div className="flex h-full flex-col px-5 pb-6 pt-3" aria-busy="true" aria-label="正在加载能力预览">
      <div className="flex items-center justify-between">
        <div className="space-y-2">
          <div className={`h-3 w-20 rounded-full ${shimmer}`} />
          <div className={`h-5 w-28 rounded-lg ${shimmer}`} />
        </div>
        <div className={`h-6 w-16 rounded-full ${shimmer}`} />
      </div>

      <div
        className={`mt-5 rounded-[28px] border p-5 ${
          isDark ? 'border-white/10 bg-slate-900/70' : 'border-slate-200/70 bg-white'
        }`}
      >
        <div className="flex items-center justify-between">
          <div className={`h-14 w-14 rounded-2xl ${shimmer}`} />
          <div className={`h-6 w-16 rounded-full ${shimmer}`} />
        </div>
        <div className={`mt-5 h-6 w-3/4 rounded-lg ${shimmer}`} />
        <div className={`mt-2.5 h-4 w-full rounded-lg ${shimmer}`} />
        <div className={`mt-1.5 h-4 w-2/3 rounded-lg ${shimmer}`} />

        <div className={`mt-5 h-20 w-full rounded-2xl ${shimmer}`} />
        <div className={`mt-5 h-11 w-full rounded-2xl ${shimmer}`} />
      </div>

      <div className={`mt-auto h-12 w-full rounded-2xl ${shimmer}`} />
    </div>
  );
}

function MobileErrorState({ isDark, onRetry }: { isDark: boolean; onRetry: () => void }) {
  return (
    <div className="flex h-full flex-col items-center justify-center px-7 text-center">
      <div
        className={`flex h-16 w-16 items-center justify-center rounded-3xl ${
          isDark ? 'bg-rose-500/15 text-rose-400' : 'bg-rose-50 text-rose-500'
        }`}
      >
        <CloudOff className="h-8 w-8" aria-hidden="true" />
      </div>

      <h3 className={`mt-5 text-base font-bold ${isDark ? 'text-white' : 'text-slate-900'}`}>
        能力加载开小差了
      </h3>
      <p
        className={`mt-2 text-xs leading-relaxed ${
          isDark ? 'text-slate-400' : 'text-slate-500'
        }`}
      >
        当前模拟处于接口超时或弱网异常状态，点击下方按钮可重新发起请求并平滑恢复。
      </p>

      <button
        type="button"
        onClick={onRetry}
        className="mt-6 inline-flex items-center gap-2 rounded-full bg-slate-900 px-5 py-2.5 text-xs font-semibold text-white shadow-sm transition hover:bg-slate-800 active:scale-95 dark:bg-white dark:text-slate-900"
      >
        <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
        重新加载
      </button>
    </div>
  );
}

export function CapabilityRenderer() {
  const draft = useWorkbenchStore((s) => s.draft);
  const simulatorStatus = useWorkbenchStore((s) => s.simulatorStatus);
  const simulatorTheme = useWorkbenchStore((s) => s.simulatorTheme);
  const simulatorView = useWorkbenchStore((s) => s.simulatorView);
  const setSimulatorView = useWorkbenchStore((s) => s.setSimulatorView);
  const retrySimulatorFromError = useWorkbenchStore((s) => s.retrySimulatorFromError);
  const setSandboxHealthy = useWorkbenchStore((s) => s.setSandboxHealthy);

  const isDark = simulatorTheme === 'dark';

  if (simulatorStatus === 'loading') {
    return <MobileSkeleton isDark={isDark} />;
  }

  if (simulatorStatus === 'error') {
    return <MobileErrorState isDark={isDark} onRetry={retrySimulatorFromError} />;
  }

  return (
    <ErrorBoundary
      scope="sandbox"
      resetKey={`${draft.templateId}-${draft.id}-${JSON.stringify(draft.committedConfig).length}`}
      onErrorChange={(hasError) => setSandboxHealthy(!hasError)}
    >
      <AnimatePresence mode="wait">
        {simulatorView === 'entry' ? (
          <motion.div
            key="view-entry"
            initial={{ opacity: 0, x: -12 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: -12 }}
            transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
            className="h-full"
          >
            <EntryCardView />
          </motion.div>
        ) : (
          <motion.div
            key="view-running"
            initial={{ opacity: 0, x: 14 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: 14 }}
            transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
            className="flex h-full flex-col"
          >
            {/* 能力运行态顶栏 */}
            <div className="flex items-center justify-between px-4 pb-2 pt-1">
              <button
                type="button"
                onClick={() => setSimulatorView('entry')}
                className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-xs font-medium transition ${
                  isDark
                    ? 'bg-white/10 text-slate-200 hover:bg-white/15'
                    : 'bg-white text-slate-700 shadow-sm ring-1 ring-slate-200/70 hover:bg-slate-50'
                }`}
              >
                <ChevronLeft className="h-3.5 w-3.5" aria-hidden="true" />
                返回卡片
              </button>

              <span
                className={`max-w-[175px] truncate text-xs font-semibold ${
                  isDark ? 'text-white' : 'text-slate-900'
                }`}
              >
                {draft.name.trim() || '未命名能力'}
              </span>

              <span className="w-14" aria-hidden="true" />
            </div>

            {/* Schema 驱动分发对应预设能力 */}
            <div className="min-h-0 flex-1 overflow-y-auto">
              {draft.templateId === 'eat_wheel' ? (
                <EatWheelApp
                  config={draft.committedConfig}
                  themeColor={draft.themeColor}
                  theme={simulatorTheme}
                />
              ) : draft.templateId === 'mood_capsule' ? (
                <MoodCapsuleApp
                  config={draft.committedConfig}
                  themeColor={draft.themeColor}
                  theme={simulatorTheme}
                />
              ) : (
                <FocusTimerApp
                  config={draft.committedConfig}
                  themeColor={draft.themeColor}
                  theme={simulatorTheme}
                />
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </ErrorBoundary>
  );
}
