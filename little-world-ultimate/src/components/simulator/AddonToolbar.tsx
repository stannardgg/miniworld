import { AlertTriangle, CheckCircle2, Loader2, Moon, Sun } from 'lucide-react';
import { useWorkbenchStore } from '../../store/useWorkbenchStore';
import type { SimulatorStatus } from '../../types/capability';

const STATUS_OPTIONS: {
  id: SimulatorStatus;
  label: string;
  icon: typeof CheckCircle2;
}[] = [
  { id: 'normal', label: '正常态', icon: CheckCircle2 },
  { id: 'loading', label: '弱网骨架', icon: Loader2 },
  { id: 'error', label: '报错重试', icon: AlertTriangle },
];

export function AddonToolbar() {
  const simulatorStatus = useWorkbenchStore((s) => s.simulatorStatus);
  const setSimulatorStatus = useWorkbenchStore((s) => s.setSimulatorStatus);
  const simulatorTheme = useWorkbenchStore((s) => s.simulatorTheme);
  const setSimulatorTheme = useWorkbenchStore((s) => s.setSimulatorTheme);

  return (
    <div
      role="toolbar"
      aria-label="手机沙盒四态调试工具栏"
      className="flex flex-wrap items-center justify-center gap-2 rounded-2xl border border-slate-200/80 bg-white/90 px-2.5 py-1.5 shadow-card backdrop-blur-md"
    >
      {/* 三态分段胶囊 */}
      <div className="inline-flex items-center rounded-xl bg-slate-100/90 p-0.5">
        {STATUS_OPTIONS.map((opt) => {
          const active = simulatorStatus === opt.id;
          const Icon = opt.icon;
          return (
            <button
              key={opt.id}
              type="button"
              onClick={() => setSimulatorStatus(opt.id)}
              aria-pressed={active}
              className={`inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-medium transition focus:outline-none focus-visible:ring-2 focus-visible:ring-slate-900 ${
                active
                  ? 'bg-white text-ink shadow-sm'
                  : 'text-ink-secondary hover:text-ink'
              }`}
            >
              <Icon
                className={`h-3.5 w-3.5 ${
                  opt.id === 'loading' && active ? 'animate-spin text-sky-600' : ''
                } ${opt.id === 'error' && active ? 'text-rose-600' : ''} ${
                  opt.id === 'normal' && active ? 'text-emerald-600' : ''
                }`}
                aria-hidden="true"
              />
              <span>{opt.label}</span>
            </button>
          );
        })}
      </div>

      <div className="h-4 w-px bg-slate-200" aria-hidden="true" />

      {/* 浅色 / 暗黑独立切换 */}
      <div className="inline-flex items-center rounded-xl bg-slate-100/90 p-0.5">
        <button
          type="button"
          onClick={() => setSimulatorTheme('light')}
          aria-pressed={simulatorTheme === 'light'}
          aria-label="切换为浅色主题"
          className={`inline-flex items-center gap-1 rounded-lg px-2.5 py-1.5 text-xs font-medium transition ${
            simulatorTheme === 'light'
              ? 'bg-white text-amber-600 shadow-sm'
              : 'text-ink-secondary hover:text-ink'
          }`}
        >
          <Sun className="h-3.5 w-3.5" aria-hidden="true" />
          <span>浅色</span>
        </button>
        <button
          type="button"
          onClick={() => setSimulatorTheme('dark')}
          aria-pressed={simulatorTheme === 'dark'}
          aria-label="切换为暗黑主题"
          className={`inline-flex items-center gap-1 rounded-lg px-2.5 py-1.5 text-xs font-medium transition ${
            simulatorTheme === 'dark'
              ? 'bg-slate-900 text-indigo-300 shadow-sm'
              : 'text-ink-secondary hover:text-ink'
          }`}
        >
          <Moon className="h-3.5 w-3.5" aria-hidden="true" />
          <span>暗黑</span>
        </button>
      </div>
    </div>
  );
}
