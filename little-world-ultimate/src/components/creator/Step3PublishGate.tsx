import { motion } from 'framer-motion';
import {
  AlertCircle,
  ArrowLeft,
  ArrowUpRight,
  CheckCircle2,
  Rocket,
  ShieldCheck,
  Sparkles,
} from 'lucide-react';
import { useWorkbenchStore } from '../../store/useWorkbenchStore';
import { evaluatePublishGate } from '../../utils/validator';

export function Step3PublishGate() {
  const draft = useWorkbenchStore((s) => s.draft);
  const jsonParseResult = useWorkbenchStore((s) => s.jsonParseResult);
  const sandboxHealthy = useWorkbenchStore((s) => s.sandboxHealthy);
  const publishedCount = useWorkbenchStore((s) => s.publishedCount);
  const lastPublishedAt = useWorkbenchStore((s) => s.lastPublishedAt);
  const isDirty = useWorkbenchStore((s) => s.isDirty);
  const jumpToField = useWorkbenchStore((s) => s.jumpToField);
  const publishCapability = useWorkbenchStore((s) => s.publishCapability);
  const setStep = useWorkbenchStore((s) => s.setStep);

  const checks = evaluatePublishGate(draft, jsonParseResult, sandboxHealthy);
  const failedChecks = checks.filter((c) => !c.passed);
  const allPassed = failedChecks.length === 0;

  return (
    <div className="space-y-5">
      <section className="rounded-3xl border border-slate-200/80 bg-white p-5 shadow-card">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="flex items-start gap-3">
            <div
              className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl ${
                allPassed
                  ? 'bg-emerald-50 text-emerald-600'
                  : 'bg-amber-50 text-amber-600'
              }`}
            >
              <ShieldCheck className="h-5 w-5" aria-hidden="true" />
            </div>
            <div>
              <h2 className="text-sm font-semibold text-ink">上线前门禁体检清单</h2>
              <p className="mt-0.5 text-xs text-ink-muted">
                {allPassed
                  ? '4 项门禁全部绿灯通过，随时可以发布到「小小世界」'
                  : `还有 ${failedChecks.length} 项待修复，点击「去修复」可自动定位到对应输入框`}
              </p>
            </div>
          </div>

          <span
            className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-semibold tabular-nums ${
              allPassed
                ? 'bg-emerald-50 text-emerald-700 ring-1 ring-emerald-200/80'
                : 'bg-amber-50 text-amber-700 ring-1 ring-amber-200/80'
            }`}
          >
            {checks.length - failedChecks.length} / {checks.length} 通过
          </span>
        </div>

        {/* 4 项检查列表 */}
        <ul className="mt-5 space-y-2.5" role="list">
          {checks.map((item) => (
            <li
              key={item.id}
              className={`flex flex-wrap items-center justify-between gap-3 rounded-2xl border px-4 py-3 transition ${
                item.passed
                  ? 'border-emerald-200/70 bg-emerald-50/35'
                  : 'border-rose-200/80 bg-rose-50/50'
              }`}
            >
              <div className="flex items-start gap-3">
                {item.passed ? (
                  <CheckCircle2
                    className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600"
                    aria-hidden="true"
                  />
                ) : (
                  <AlertCircle
                    className="mt-0.5 h-4 w-4 shrink-0 text-rose-600"
                    aria-hidden="true"
                  />
                )}
                <div>
                  <div className="text-xs font-semibold text-ink">{item.label}</div>
                  {item.reason && (
                    <div
                      className={`mt-0.5 text-xs ${
                        item.passed ? 'text-ink-secondary' : 'text-rose-700'
                      }`}
                    >
                      {item.reason}
                    </div>
                  )}
                </div>
              </div>

              {!item.passed && item.fieldId && (
                <button
                  type="button"
                  onClick={() => jumpToField(item.step, item.fieldId)}
                  className="inline-flex items-center gap-1 rounded-xl bg-rose-600 px-3 py-1.5 text-xs font-medium text-white shadow-sm transition hover:bg-rose-700 focus:outline-none focus-visible:ring-2 focus-visible:ring-rose-600 focus-visible:ring-offset-1"
                >
                  去修复
                  <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
                </button>
              )}
            </li>
          ))}
        </ul>

        {/* 发布完成态卡片 */}
        {publishedCount > 0 && !isDirty && allPassed && (
          <motion.div
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            className="mt-5 flex items-center justify-between gap-3 rounded-2xl border border-emerald-200 bg-gradient-to-r from-emerald-50 to-teal-50/70 p-4"
          >
            <div className="flex items-center gap-3">
              <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-emerald-600 text-white shadow-sm">
                <Sparkles className="h-4 w-4" aria-hidden="true" />
              </div>
              <div>
                <p className="text-sm font-semibold text-emerald-950">
                  「{draft.name}」已成功发布
                </p>
                <p className="mt-0.5 text-xs text-emerald-800/80 tabular-nums">
                  最近发布时间 {lastPublishedAt} · 已累计发布 {publishedCount} 次
                </p>
              </div>
            </div>
          </motion.div>
        )}

        {/* 底部操作区 */}
        <div className="mt-6 flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 pt-4">
          <button
            type="button"
            onClick={() => setStep(2)}
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-medium text-slate-700 transition hover:bg-slate-50"
          >
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            返回调整配置
          </button>

          <motion.button
            type="button"
            disabled={!allPassed}
            whileHover={allPassed ? { scale: 1.015 } : undefined}
            whileTap={allPassed ? { scale: 0.985 } : undefined}
            onClick={publishCapability}
            style={allPassed ? { backgroundColor: draft.themeColor } : undefined}
            className={`inline-flex items-center gap-2 rounded-xl px-6 py-2.5 text-sm font-semibold shadow-sm transition focus:outline-none focus-visible:ring-2 focus-visible:ring-slate-900 focus-visible:ring-offset-2 ${
              allPassed
                ? 'text-white hover:brightness-95'
                : 'cursor-not-allowed bg-slate-200 text-slate-500 shadow-none'
            }`}
          >
            <Rocket className="h-4 w-4" aria-hidden="true" />
            {allPassed
              ? '发布到小小世界'
              : `请先修复 ${failedChecks.length} 项门禁异常`}
          </motion.button>
        </div>
      </section>
    </div>
  );
}
