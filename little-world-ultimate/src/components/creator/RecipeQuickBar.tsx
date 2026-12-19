import { Sparkles } from 'lucide-react';
import { PRESET_RECIPES } from '../../data/presets';
import { useWorkbenchStore } from '../../store/useWorkbenchStore';
import type { PresetTemplateId } from '../../types/capability';
import { CapabilityIcon } from '../common/CapabilityIcon';

const RECIPE_ORDER: PresetTemplateId[] = ['eat_wheel', 'mood_capsule', 'focus_timer'];

export function RecipeQuickBar() {
  const activeTemplateId = useWorkbenchStore((s) => s.draft.templateId);
  const requestLoadPreset = useWorkbenchStore((s) => s.requestLoadPreset);

  return (
    <div className="flex flex-wrap items-center justify-between gap-2.5 rounded-2xl border border-slate-200/80 bg-white px-3.5 py-2.5 shadow-card">
      <div className="flex items-center gap-2 text-xs font-medium text-ink-secondary">
        <Sparkles className="h-3.5 w-3.5 text-amber-500" aria-hidden="true" />
        <span>一键灵感配方</span>
      </div>

      <div className="flex flex-wrap items-center gap-2">
        {RECIPE_ORDER.map((id) => {
          const recipe = PRESET_RECIPES[id];
          const isSelected = activeTemplateId === id;

          return (
            <button
              key={id}
              type="button"
              onClick={() => requestLoadPreset(id)}
              className={`group inline-flex items-center gap-2 rounded-xl border px-3 py-1.5 text-xs font-medium transition focus:outline-none focus-visible:ring-2 focus-visible:ring-slate-900 ${
                isSelected
                  ? 'border-slate-900/15 bg-slate-900 text-white shadow-sm'
                  : 'border-slate-200 bg-slate-50/70 text-slate-700 hover:border-slate-300 hover:bg-white'
              }`}
            >
              <span
                className="flex h-5 w-5 items-center justify-center rounded-md text-white"
                style={{ backgroundColor: recipe.draft.themeColor }}
              >
                <CapabilityIcon icon={recipe.draft.icon} className="h-3 w-3" />
              </span>
              <span>{recipe.shortTitle}</span>
              <span
                className={`rounded-md px-1.5 py-0.5 text-[10px] ${
                  isSelected
                    ? 'bg-white/15 text-white/90'
                    : 'bg-slate-200/70 text-slate-500'
                }`}
              >
                {recipe.badge}
              </span>
            </button>
          );
        })}
      </div>
    </div>
  );
}
