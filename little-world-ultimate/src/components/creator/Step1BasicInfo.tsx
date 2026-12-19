import { motion } from 'framer-motion';
import { ArrowRight, Check, Clapperboard, Gamepad2, Wand2 } from 'lucide-react';
import { CAPABILITY_ZONES, ICON_OPTIONS, PRESET_RECIPES, THEME_SWATCHES } from '../../data/presets';
import { useWorkbenchStore } from '../../store/useWorkbenchStore';
import type { CapabilityZone } from '../../types/capability';
import { validateBasicInfo } from '../../utils/validator';
import { CapabilityIcon } from '../common/CapabilityIcon';

const ZONE_ICONS: Record<CapabilityZone, typeof Wand2> = {
  ability_hall: Wand2,
  game_house: Gamepad2,
  mini_theater: Clapperboard,
};

export function Step1BasicInfo() {
  const draft = useWorkbenchStore((s) => s.draft);
  const updateBasicField = useWorkbenchStore((s) => s.updateBasicField);
  const highlightedFieldId = useWorkbenchStore((s) => s.highlightedFieldId);
  const setStep = useWorkbenchStore((s) => s.setStep);

  const errors = validateBasicInfo(draft);
  const recipe = PRESET_RECIPES[draft.templateId];

  const handleFillSample = () => {
    updateBasicField({
      name: recipe.draft.name,
      summary: recipe.draft.summary,
    });
  };

  return (
    <div className="space-y-5">
      {/* 卡片 1：名称与简介 */}
      <section className="rounded-3xl border border-slate-200/80 bg-white p-5 shadow-card">
        <div className="mb-4 flex items-center justify-between gap-2">
          <div>
            <h2 className="text-sm font-semibold text-ink">身份卡片信息</h2>
            <p className="mt-0.5 text-xs text-ink-muted">
              输入后立即同步至右侧「小小世界」入口卡片
            </p>
          </div>
          {(!draft.name.trim() || !draft.summary.trim()) && (
            <button
              type="button"
              onClick={handleFillSample}
              className="rounded-lg bg-slate-100 px-2.5 py-1 text-xs font-medium text-slate-700 transition hover:bg-slate-200/80"
            >
              填入示例文案
            </button>
          )}
        </div>

        <div className="space-y-4">
          {/* 能力名称 */}
          <div id="field-name">
            <div className="mb-1.5 flex items-center justify-between">
              <label htmlFor="input-cap-name" className="text-xs font-medium text-slate-700">
                能力名称 <span className="text-rose-500">*</span>
              </label>
              <span
                className={`text-[11px] tabular-nums ${
                  draft.name.trim().length > 16 || (draft.name.trim().length > 0 && draft.name.trim().length < 2)
                    ? 'font-medium text-rose-600'
                    : 'text-ink-muted'
                }`}
              >
                {draft.name.trim().length} / 16 字
              </span>
            </div>
            <input
              id="input-cap-name"
              type="text"
              maxLength={20}
              value={draft.name}
              onChange={(e) => updateBasicField({ name: e.target.value })}
              placeholder="例如：今晚吃什么转盘"
              aria-invalid={Boolean(errors.name)}
              className={`w-full rounded-xl border bg-slate-50/60 px-3.5 py-2.5 text-sm text-ink placeholder:text-slate-400 transition focus:bg-white focus:outline-none focus:ring-2 focus:ring-slate-900/15 ${
                highlightedFieldId === 'field-name'
                  ? 'field-pulse-highlight'
                  : errors.name
                    ? 'border-rose-300 focus:border-rose-400'
                    : 'border-slate-200 focus:border-slate-400'
              }`}
            />
            {errors.name && (
              <p className="mt-1.5 text-xs text-rose-600">{errors.name}</p>
            )}
          </div>

          {/* 一句话简介 */}
          <div id="field-summary">
            <div className="mb-1.5 flex items-center justify-between">
              <label htmlFor="input-cap-summary" className="text-xs font-medium text-slate-700">
                一句话简介 <span className="text-rose-500">*</span>
              </label>
              <span
                className={`text-[11px] tabular-nums ${
                  draft.summary.trim().length > 40 || (draft.summary.trim().length > 0 && draft.summary.trim().length < 4)
                    ? 'font-medium text-rose-600'
                    : 'text-ink-muted'
                }`}
              >
                {draft.summary.trim().length} / 40 字
              </span>
            </div>
            <textarea
              id="input-cap-summary"
              rows={2}
              maxLength={48}
              value={draft.summary}
              onChange={(e) => updateBasicField({ summary: e.target.value })}
              placeholder="用一句话告诉大家这个小能力能带来什么乐趣或帮助"
              aria-invalid={Boolean(errors.summary)}
              className={`w-full resize-none rounded-xl border bg-slate-50/60 px-3.5 py-2.5 text-sm leading-relaxed text-ink placeholder:text-slate-400 transition focus:bg-white focus:outline-none focus:ring-2 focus:ring-slate-900/15 ${
                highlightedFieldId === 'field-summary'
                  ? 'field-pulse-highlight'
                  : errors.summary
                    ? 'border-rose-300 focus:border-rose-400'
                    : 'border-slate-200 focus:border-slate-400'
              }`}
            />
            {errors.summary && (
              <p className="mt-1.5 text-xs text-rose-600">{errors.summary}</p>
            )}
          </div>
        </div>
      </section>

      {/* 卡片 2：Bento 三分区卡片 */}
      <section className="rounded-3xl border border-slate-200/80 bg-white p-5 shadow-card">
        <div className="mb-3.5">
          <h2 className="text-sm font-semibold text-ink">所属分区</h2>
          <p className="mt-0.5 text-xs text-ink-muted">
            决定能力在「小小世界」中的发现入口与场景氛围
          </p>
        </div>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
          {CAPABILITY_ZONES.map((zone) => {
            const selected = draft.zone === zone.id;
            const ZoneIcon = ZONE_ICONS[zone.id];

            return (
              <motion.button
                key={zone.id}
                type="button"
                whileHover={{ y: -2 }}
                whileTap={{ scale: 0.985 }}
                onClick={() => updateBasicField({ zone: zone.id })}
                aria-pressed={selected}
                style={
                  selected
                    ? {
                        borderColor: draft.themeColor,
                        boxShadow: `0 10px 24px -12px ${draft.themeColor}55`,
                      }
                    : undefined
                }
                className={`relative flex flex-col items-start rounded-2xl border-2 p-4 text-left transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-slate-900 ${
                  selected
                    ? 'bg-white'
                    : 'border-slate-200/80 bg-slate-50/50 hover:border-slate-300 hover:bg-white'
                }`}
              >
                <div className="flex w-full items-center justify-between">
                  <span
                    className={`flex h-9 w-9 items-center justify-center rounded-xl transition-colors ${
                      selected ? 'text-white' : 'bg-white text-slate-600 shadow-sm'
                    }`}
                    style={selected ? { backgroundColor: draft.themeColor } : undefined}
                  >
                    <ZoneIcon className="h-4 w-4" aria-hidden="true" />
                  </span>
                  {selected && (
                    <span
                      className="flex h-5 w-5 items-center justify-center rounded-full text-white"
                      style={{ backgroundColor: draft.themeColor }}
                    >
                      <Check className="h-3 w-3 stroke-[2.5]" aria-hidden="true" />
                    </span>
                  )}
                </div>

                <span className="mt-3 text-sm font-semibold text-ink">{zone.name}</span>
                <span className="mt-1 text-xs leading-relaxed text-ink-muted">
                  {zone.tagline}
                </span>
              </motion.button>
            );
          })}
        </div>
      </section>

      {/* 卡片 3：图标与 8 套现代主题色板 */}
      <section className="rounded-3xl border border-slate-200/80 bg-white p-5 shadow-card">
        <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
          {/* 图标宫格 */}
          <div>
            <h2 className="text-sm font-semibold text-ink">能力图标</h2>
            <p className="mt-0.5 text-xs text-ink-muted">点选即时更新入口徽标</p>
            <div className="mt-3 grid grid-cols-6 gap-2">
              {ICON_OPTIONS.map((opt) => {
                const selected = draft.icon === opt.id;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    title={opt.label}
                    aria-label={`图标：${opt.label}`}
                    aria-pressed={selected}
                    onClick={() => updateBasicField({ icon: opt.id })}
                    style={
                      selected
                        ? { backgroundColor: draft.themeColor, borderColor: draft.themeColor }
                        : undefined
                    }
                    className={`flex h-10 w-full items-center justify-center rounded-xl border transition focus:outline-none focus-visible:ring-2 focus-visible:ring-slate-900 ${
                      selected
                        ? 'text-white shadow-sm'
                        : 'border-slate-200 bg-slate-50/70 text-slate-600 hover:border-slate-300 hover:bg-white hover:text-ink'
                    }`}
                  >
                    <CapabilityIcon icon={opt.id} className="h-4 w-4" />
                  </button>
                );
              })}
            </div>
          </div>

          {/* 主题色板 */}
          <div>
            <h2 className="text-sm font-semibold text-ink">主题色板</h2>
            <p className="mt-0.5 text-xs text-ink-muted">8 套低饱和现代色，实时染色手机主按钮</p>
            <div className="mt-3 grid grid-cols-4 gap-2">
              {THEME_SWATCHES.map((swatch) => {
                const selected = draft.themeColor === swatch.hex;
                return (
                  <button
                    key={swatch.id}
                    type="button"
                    onClick={() => updateBasicField({ themeColor: swatch.hex })}
                    aria-label={`主题色：${swatch.name}`}
                    aria-pressed={selected}
                    className={`flex flex-col items-center gap-1.5 rounded-xl border p-2 transition focus:outline-none focus-visible:ring-2 focus-visible:ring-slate-900 ${
                      selected
                        ? 'border-slate-900 bg-slate-50 shadow-sm'
                        : 'border-slate-200/80 bg-white hover:border-slate-300'
                    }`}
                  >
                    <span
                      className="flex h-6 w-6 items-center justify-center rounded-full shadow-inner"
                      style={{ backgroundColor: swatch.hex }}
                    >
                      {selected && <Check className="h-3.5 w-3.5 text-white stroke-[2.5]" />}
                    </span>
                    <span className="truncate text-[10px] font-medium text-ink-secondary">
                      {swatch.name}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      </section>

      {/* 下一步引导 */}
      <div className="flex justify-end">
        <button
          type="button"
          onClick={() => setStep(2)}
          className="inline-flex items-center gap-2 rounded-xl bg-slate-900 px-5 py-2.5 text-sm font-medium text-white shadow-sm transition hover:bg-slate-800 focus:outline-none focus-visible:ring-2 focus-visible:ring-slate-900 focus-visible:ring-offset-2"
        >
          下一步：触发与玩法配置
          <ArrowRight className="h-4 w-4" aria-hidden="true" />
        </button>
      </div>
    </div>
  );
}
