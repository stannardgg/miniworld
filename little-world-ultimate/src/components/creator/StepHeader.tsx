import { motion } from 'framer-motion';
import { AlertCircle, Check, RotateCcw } from 'lucide-react';
import { useWorkbenchStore } from '../../store/useWorkbenchStore';
import type { WizardStep } from '../../types/capability';
import { evaluatePublishGate, validateBasicInfo } from '../../utils/validator';

interface StepDef {
  step: WizardStep;
  label: string;
  shortDesc: string;
}

const STEPS: StepDef[] = [
  { step: 1, label: '基础信息', shortDesc: '名称、分区与外观' },
  { step: 2, label: '触发与玩法', shortDesc: '唤醒词与双模配置' },
  { step: 3, label: '发布前门禁', shortDesc: '体检与一键上线' },
];

export function StepHeader() {
  const currentStep = useWorkbenchStore((s) => s.currentStep);
  const setStep = useWorkbenchStore((s) => s.setStep);
  const draft = useWorkbenchStore((s) => s.draft);
  const jsonParseResult = useWorkbenchStore((s) => s.jsonParseResult);
  const sandboxHealthy = useWorkbenchStore((s) => s.sandboxHealthy);
  const isDirty = useWorkbenchStore((s) => s.isDirty);
  const requestResetDraft = useWorkbenchStore((s) => s.requestResetDraft);

  const basicErrors = validateBasicInfo(draft);
  const step1Valid = !basicErrors.name && !basicErrors.summary;
  const step2Valid = draft.wakeWords.length > 0 && jsonParseResult.valid;
  const gates = evaluatePublishGate(draft, jsonParseResult, sandboxHealthy);
  const step3Valid = gates.every((g) => g.passed);

  const validityMap: Record<WizardStep, boolean> = {
    1: step1Valid,
    2: step2Valid,
    3: step3Valid,
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <div
            className="flex h-8 w-8 items-center justify-center rounded-xl text-white shadow-sm"
            style={{ backgroundColor: draft.themeColor }}
          >
            <span className="text-sm font-bold tracking-tight">小</span>
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-base font-semibold tracking-tight text-ink">
                小小世界 · 创作工作台
              </h1>
              {isDirty && (
                <span className="inline-flex items-center gap-1 rounded-full bg-amber-50 px-2 py-0.5 text-[11px] font-medium text-amber-700 ring-1 ring-amber-200/80">
                  <span className="h-1.5 w-1.5 rounded-full bg-amber-500" />
                  未发布改动
                </span>
              )}
            </div>
            <p className="text-xs text-ink-muted">
              三步完成零代码能力创作，右侧手机沙盒毫秒级实时联动
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={requestResetDraft}
          className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200/90 bg-white px-3 py-1.5 text-xs font-medium text-slate-600 shadow-sm transition hover:border-slate-300 hover:bg-slate-50 hover:text-slate-900 focus:outline-none focus-visible:ring-2 focus-visible:ring-slate-900"
        >
          <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
          重置清空
        </button>
      </div>

      {/* 3 步进度条（带 Framer Motion layoutId 指示器） */}
      <nav
        aria-label="创作步骤"
        className="grid grid-cols-3 gap-1.5 rounded-2xl border border-slate-200/80 bg-slate-100/75 p-1.5"
      >
        {STEPS.map((item) => {
          const active = currentStep === item.step;
          const valid = validityMap[item.step];

          return (
            <button
              key={item.step}
              type="button"
              onClick={() => setStep(item.step)}
              aria-current={active ? 'step' : undefined}
              className={`relative flex items-center justify-between gap-2 rounded-xl px-3 py-2.5 text-left transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-slate-900 ${
                active ? 'text-ink' : 'text-ink-secondary hover:text-ink'
              }`}
            >
              {active && (
                <motion.div
                  layoutId="active-wizard-step-pill"
                  transition={{ type: 'spring', stiffness: 420, damping: 34 }}
                  className="absolute inset-0 rounded-xl bg-white shadow-sm ring-1 ring-slate-200/70"
                />
              )}

              <div className="relative z-10 flex min-w-0 items-center gap-2.5">
                <span
                  className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-xs font-semibold tabular-nums transition-colors ${
                    active
                      ? 'bg-slate-900 text-white'
                      : valid
                        ? 'bg-emerald-100 text-emerald-700'
                        : 'bg-amber-100 text-amber-700'
                  }`}
                >
                  {item.step}
                </span>
                <div className="min-w-0">
                  <div className="truncate text-xs font-semibold">{item.label}</div>
                  <div className="hidden truncate text-[11px] text-ink-muted sm:block">
                    {item.shortDesc}
                  </div>
                </div>
              </div>

              <span
                className={`relative z-10 flex h-5 w-5 shrink-0 items-center justify-center rounded-full ${
                  valid
                    ? 'bg-emerald-50 text-emerald-600'
                    : 'bg-amber-50 text-amber-600'
                }`}
                title={valid ? '该步骤校验已通过' : '存在待完善项'}
              >
                {valid ? (
                  <Check className="h-3 w-3 stroke-[2.5]" aria-hidden="true" />
                ) : (
                  <AlertCircle className="h-3 w-3" aria-hidden="true" />
                )}
              </span>
            </button>
          );
        })}
      </nav>
    </div>
  );
}
