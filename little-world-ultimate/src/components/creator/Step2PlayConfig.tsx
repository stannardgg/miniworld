import { useState, type KeyboardEvent } from 'react';
import {
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  Code2,
  Plus,
  ShieldCheck,
  SlidersHorizontal,
  Sparkles,
  Trash2,
  Wand2,
  X,
} from 'lucide-react';
import { PRESET_RECIPES, THEME_SWATCHES } from '../../data/presets';
import { useWorkbenchStore } from '../../store/useWorkbenchStore';
import type {
  EatWheelConfig,
  FocusTimerConfig,
  MoodCapsuleConfig,
} from '../../types/capability';

export function Step2PlayConfig() {
  const draft = useWorkbenchStore((s) => s.draft);
  const jsonParseResult = useWorkbenchStore((s) => s.jsonParseResult);
  const configEditorMode = useWorkbenchStore((s) => s.configEditorMode);
  const setConfigEditorMode = useWorkbenchStore((s) => s.setConfigEditorMode);
  const addWakeWord = useWorkbenchStore((s) => s.addWakeWord);
  const removeWakeWord = useWorkbenchStore((s) => s.removeWakeWord);
  const updateRawConfigJson = useWorkbenchStore((s) => s.updateRawConfigJson);
  const updateStructuredConfig = useWorkbenchStore((s) => s.updateStructuredConfig);
  const formatRawJson = useWorkbenchStore((s) => s.formatRawJson);
  const highlightedFieldId = useWorkbenchStore((s) => s.highlightedFieldId);
  const setStep = useWorkbenchStore((s) => s.setStep);

  const [wakeInput, setWakeInput] = useState('');

  const recipe = PRESET_RECIPES[draft.templateId];
  const recommendedWords = recipe.recommendedWakeWords.filter(
    (w) => !draft.wakeWords.includes(w)
  );

  const handleWakeKeyDown = (e: KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter') {
      e.preventDefault();
      if (wakeInput.trim()) {
        addWakeWord(wakeInput);
        setWakeInput('');
      }
    }
  };

  // Visual editor helpers for eat_wheel / mood_capsule / focus_timer
  const eatConfig = draft.committedConfig as unknown as EatWheelConfig;
  const moodConfig = draft.committedConfig as unknown as MoodCapsuleConfig;
  const focusConfig = draft.committedConfig as unknown as FocusTimerConfig;

  const updateFoodItem = (index: number, patch: Partial<EatWheelConfig['foods'][number]>) => {
    const nextFoods = (eatConfig.foods ?? []).map((item, idx) =>
      idx === index ? { ...item, ...patch } : item
    );
    updateStructuredConfig({ ...eatConfig, foods: nextFoods });
  };

  const addFoodItem = () => {
    const palette = THEME_SWATCHES[(eatConfig.foods?.length ?? 0) % THEME_SWATCHES.length];
    const nextFoods = [
      ...(eatConfig.foods ?? []),
      {
        id: `food-${Date.now()}`,
        label: '新美食选项',
        tag: '人气推荐',
        color: palette.hex,
        tip: '今天也可以换换新口味',
      },
    ];
    updateStructuredConfig({ ...eatConfig, foods: nextFoods });
  };

  const removeFoodItem = (index: number) => {
    const current = eatConfig.foods ?? [];
    if (current.length <= 2) return;
    updateStructuredConfig({
      ...eatConfig,
      foods: current.filter((_, idx) => idx !== index),
    });
  };

  // Visual editor helpers for mood_capsule
  const updateMoodItem = (index: number, patch: Partial<MoodCapsuleConfig['moods'][number]>) => {
    const nextMoods = (moodConfig.moods ?? []).map((item, idx) =>
      idx === index ? { ...item, ...patch } : item
    );
    updateStructuredConfig({ ...moodConfig, moods: nextMoods });
  };

  const addMoodItem = () => {
    const palette = THEME_SWATCHES[(moodConfig.moods?.length ?? 0) % THEME_SWATCHES.length];
    const nextMoods = [
      ...(moodConfig.moods ?? []),
      {
        id: `mood-${Date.now()}`,
        moodKey: 'calm',
        label: '新心情标签',
        shortDesc: '此刻的微小感受',
        quote: '慢一点也没有关系，给自己一点呼吸和停顿的空间。',
        durationSec: 16,
        accent: palette.hex,
      },
    ];
    updateStructuredConfig({ ...moodConfig, moods: nextMoods });
  };

  const removeMoodItem = (index: number) => {
    const current = moodConfig.moods ?? [];
    if (current.length <= 2) return;
    updateStructuredConfig({
      ...moodConfig,
      moods: current.filter((_, idx) => idx !== index),
    });
  };

  // Visual editor helpers for focus_timer
  const updateFocusSession = (
    index: number,
    patch: Partial<FocusTimerConfig['sessions'][number]>
  ) => {
    const nextSessions = (focusConfig.sessions ?? []).map((item, idx) =>
      idx === index ? { ...item, ...patch } : item
    );
    updateStructuredConfig({ ...focusConfig, sessions: nextSessions });
  };

  const addFocusSession = () => {
    const palette = THEME_SWATCHES[(focusConfig.sessions?.length ?? 0) % THEME_SWATCHES.length];
    const nextSessions = [
      ...(focusConfig.sessions ?? []),
      {
        id: `session-${Date.now()}`,
        label: '新专注场景',
        tag: '节奏专注',
        durationMin: 20,
        accent: palette.hex,
        encourageTip: '又完成了一轮专注，继续保持好状态！',
      },
    ];
    updateStructuredConfig({ ...focusConfig, sessions: nextSessions });
  };

  const removeFocusSession = (index: number) => {
    const current = focusConfig.sessions ?? [];
    if (current.length <= 2) return;
    updateStructuredConfig({
      ...focusConfig,
      sessions: current.filter((_, idx) => idx !== index),
    });
  };

  const jsonLines = draft.rawConfigJson.split('\n');

  return (
    <div className="space-y-5">
      {/* 卡片 1：自然语言唤醒词 */}
      <section
        id="field-wake-words"
        className={`rounded-3xl border bg-white p-5 shadow-card transition ${
          highlightedFieldId === 'field-wake-words'
            ? 'field-pulse-highlight'
            : 'border-slate-200/80'
        }`}
      >
        <div className="flex items-center justify-between gap-2">
          <div>
            <h2 className="text-sm font-semibold text-ink">自然语言唤醒词</h2>
            <p className="mt-0.5 text-xs text-ink-muted">
              输入后按回车生成胶囊标签，实时显示在右侧卡片的「试试这样唤醒我」气泡条
            </p>
          </div>
          <span className="text-xs tabular-nums text-ink-muted">
            {draft.wakeWords.length} / 6
          </span>
        </div>

        {/* 已添加的 Tag 列表 */}
        <div className="mt-3.5 flex flex-wrap items-center gap-2">
          {draft.wakeWords.length === 0 ? (
            <span className="text-xs text-amber-600">
              暂未添加唤醒词，请至少添加 1 个以便用户自然唤起
            </span>
          ) : (
            draft.wakeWords.map((word) => (
              <span
                key={word}
                className="inline-flex items-center gap-1.5 rounded-full border border-slate-200 bg-slate-50 px-3 py-1 text-xs font-medium text-ink"
              >
                <span>“{word}”</span>
                <button
                  type="button"
                  onClick={() => removeWakeWord(word)}
                  aria-label={`移除唤醒词 ${word}`}
                  className="flex h-4 w-4 items-center justify-center rounded-full text-slate-400 transition hover:bg-slate-200 hover:text-slate-700"
                >
                  <X className="h-3 w-3" aria-hidden="true" />
                </button>
              </span>
            ))
          )}
        </div>

        {/* 输入框 + 添加按钮 */}
        <div className="mt-3 flex gap-2">
          <input
            type="text"
            value={wakeInput}
            onChange={(e) => setWakeInput(e.target.value)}
            onKeyDown={handleWakeKeyDown}
            placeholder="输入一句自然口语，例如：帮我决定今晚吃什么，回车添加"
            className="flex-1 rounded-xl border border-slate-200 bg-slate-50/60 px-3.5 py-2 text-sm text-ink placeholder:text-slate-400 transition focus:border-slate-400 focus:bg-white focus:outline-none focus:ring-2 focus:ring-slate-900/10"
          />
          <button
            type="button"
            onClick={() => {
              if (wakeInput.trim()) {
                addWakeWord(wakeInput);
                setWakeInput('');
              }
            }}
            className="inline-flex items-center gap-1.5 rounded-xl bg-slate-900 px-3.5 py-2 text-xs font-medium text-white transition hover:bg-slate-800 focus:outline-none focus-visible:ring-2 focus-visible:ring-slate-900"
          >
            <Plus className="h-3.5 w-3.5" aria-hidden="true" />
            添加
          </button>
        </div>

        {/* 快捷推荐词 */}
        {recommendedWords.length > 0 && (
          <div className="mt-3 flex flex-wrap items-center gap-1.5">
            <span className="inline-flex items-center gap-1 text-[11px] text-ink-muted">
              <Sparkles className="h-3 w-3 text-amber-500" aria-hidden="true" />
              快捷推荐：
            </span>
            {recommendedWords.map((word) => (
              <button
                key={word}
                type="button"
                onClick={() => addWakeWord(word)}
                className="rounded-full border border-dashed border-slate-300 bg-white px-2.5 py-0.5 text-[11px] text-slate-600 transition hover:border-slate-400 hover:bg-slate-50 hover:text-ink"
              >
                + {word}
              </button>
            ))}
          </div>
        )}
      </section>

      {/* 卡片 2：可视化 / JSON 双模式实时配置 */}
      <section
        id="field-play-config"
        className={`rounded-3xl border bg-white p-5 shadow-card transition ${
          highlightedFieldId === 'field-play-config'
            ? 'field-pulse-highlight'
            : 'border-slate-200/80'
        }`}
      >
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-sm font-semibold text-ink">玩法配置（双视图实时同步）</h2>
            <p className="mt-0.5 text-xs text-ink-muted">
              修改菜品、情绪语录或专注场景，右侧手机内的可玩能力将即时重绘
            </p>
          </div>

          {/* 视图切换胶囊 */}
          <div
            role="tablist"
            aria-label="配置编辑模式"
            className="inline-flex rounded-xl border border-slate-200 bg-slate-100/80 p-1"
          >
            <button
              type="button"
              role="tab"
              aria-selected={configEditorMode === 'visual'}
              onClick={() => setConfigEditorMode('visual')}
              className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-medium transition ${
                configEditorMode === 'visual'
                  ? 'bg-white text-ink shadow-sm'
                  : 'text-ink-secondary hover:text-ink'
              }`}
            >
              <SlidersHorizontal className="h-3.5 w-3.5" aria-hidden="true" />
              可视化微调
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={configEditorMode === 'json'}
              onClick={() => setConfigEditorMode('json')}
              className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-medium transition ${
                configEditorMode === 'json'
                  ? 'bg-white text-ink shadow-sm'
                  : 'text-ink-secondary hover:text-ink'
              }`}
            >
              <Code2 className="h-3.5 w-3.5" aria-hidden="true" />
              JSON 代码
              {!jsonParseResult.valid && (
                <span className="h-1.5 w-1.5 rounded-full bg-rose-500" />
              )}
            </button>
          </div>
        </div>

        {/* 双快照保护提示（当 JSON 非法时，即使在可视化视图也提醒） */}
        {!jsonParseResult.valid && configEditorMode === 'visual' && (
          <div className="mt-3.5 flex items-center justify-between gap-3 rounded-2xl border border-amber-200 bg-amber-50/80 px-3.5 py-2.5 text-xs text-amber-800">
            <div className="flex items-center gap-2">
              <AlertTriangle className="h-4 w-4 shrink-0 text-amber-600" aria-hidden="true" />
              <span>当前 JSON 代码存在语法错误，以下展示的是最近一次合法快照。编辑任意项将自动覆盖修复。</span>
            </div>
            <button
              type="button"
              onClick={() => setConfigEditorMode('json')}
              className="shrink-0 rounded-lg bg-amber-600 px-2.5 py-1 text-[11px] font-medium text-white hover:bg-amber-700"
            >
              去修 JSON
            </button>
          </div>
        )}

        {/* 模式 A：可视化微调 */}
        {configEditorMode === 'visual' ? (
          <div className="mt-4 space-y-3">
            {draft.templateId === 'eat_wheel' ? (
              <>
                <div className="flex items-center justify-between">
                  <span className="text-xs font-medium text-slate-600">
                    转盘菜品列表（共 {eatConfig.foods?.length ?? 0} 项，至少保留 2 项）
                  </span>
                  <button
                    type="button"
                    onClick={addFoodItem}
                    className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-xs font-medium text-slate-700 transition hover:bg-slate-50"
                  >
                    <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                    新增菜品
                  </button>
                </div>

                <div className="max-h-[300px] space-y-2.5 overflow-y-auto pr-1">
                  {(eatConfig.foods ?? []).map((food, idx) => (
                    <div
                      key={food.id || idx}
                      className="grid grid-cols-1 gap-2 rounded-2xl border border-slate-200/80 bg-slate-50/60 p-3 sm:grid-cols-12 sm:items-center"
                    >
                      <div className="flex items-center gap-2 sm:col-span-4">
                        <span
                          className="h-3.5 w-3.5 shrink-0 rounded-full ring-2 ring-white shadow-sm"
                          style={{ backgroundColor: food.color }}
                        />
                        <input
                          type="text"
                          value={food.label}
                          aria-label={`菜品 ${idx + 1} 名称`}
                          onChange={(e) => updateFoodItem(idx, { label: e.target.value })}
                          className="w-full rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-medium text-ink focus:border-slate-400 focus:outline-none"
                          placeholder="菜品名"
                        />
                      </div>

                      <div className="sm:col-span-3">
                        <input
                          type="text"
                          value={food.tag}
                          aria-label={`菜品 ${idx + 1} 标签`}
                          onChange={(e) => updateFoodItem(idx, { tag: e.target.value })}
                          className="w-full rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs text-ink-secondary focus:border-slate-400 focus:outline-none"
                          placeholder="风味标签"
                        />
                      </div>

                      <div className="sm:col-span-4">
                        <input
                          type="text"
                          value={food.tip}
                          aria-label={`菜品 ${idx + 1} 推荐理由`}
                          onChange={(e) => updateFoodItem(idx, { tip: e.target.value })}
                          className="w-full rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs text-ink-secondary focus:border-slate-400 focus:outline-none"
                          placeholder="推荐理由"
                        />
                      </div>

                      <div className="flex justify-end sm:col-span-1">
                        <button
                          type="button"
                          disabled={(eatConfig.foods?.length ?? 0) <= 2}
                          onClick={() => removeFoodItem(idx)}
                          aria-label={`删除 ${food.label}`}
                          className="flex h-7 w-7 items-center justify-center rounded-lg text-slate-400 transition hover:bg-rose-50 hover:text-rose-600 disabled:cursor-not-allowed disabled:opacity-35"
                        >
                          <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              </>
            ) : draft.templateId === 'mood_capsule' ? (
              <>
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <label htmlFor="voice-label-input" className="text-xs font-medium text-slate-600">
                      音色标签
                    </label>
                    <input
                      id="voice-label-input"
                      type="text"
                      value={moodConfig.voiceLabel ?? ''}
                      onChange={(e) =>
                        updateStructuredConfig({ ...moodConfig, voiceLabel: e.target.value })
                      }
                      className="rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1 text-xs text-ink focus:border-slate-400 focus:bg-white focus:outline-none"
                    />
                  </div>
                  <button
                    type="button"
                    onClick={addMoodItem}
                    className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-xs font-medium text-slate-700 transition hover:bg-slate-50"
                  >
                    <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                    新增情绪胶囊
                  </button>
                </div>

                <div className="max-h-[300px] space-y-2.5 overflow-y-auto pr-1">
                  {(moodConfig.moods ?? []).map((mood, idx) => (
                    <div
                      key={mood.id || idx}
                      className="space-y-2 rounded-2xl border border-slate-200/80 bg-slate-50/60 p-3"
                    >
                      <div className="flex items-center gap-2">
                        <span
                          className="h-3.5 w-3.5 shrink-0 rounded-full ring-2 ring-white shadow-sm"
                          style={{ backgroundColor: mood.accent }}
                        />
                        <input
                          type="text"
                          value={mood.label}
                          aria-label={`情绪 ${idx + 1} 名称`}
                          onChange={(e) => updateMoodItem(idx, { label: e.target.value })}
                          className="w-28 rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-xs font-medium text-ink focus:border-slate-400 focus:outline-none"
                          placeholder="情绪名"
                        />
                        <input
                          type="text"
                          value={mood.shortDesc}
                          aria-label={`情绪 ${idx + 1} 描述`}
                          onChange={(e) => updateMoodItem(idx, { shortDesc: e.target.value })}
                          className="flex-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-xs text-ink-secondary focus:border-slate-400 focus:outline-none"
                          placeholder="简短描述"
                        />
                        <button
                          type="button"
                          disabled={(moodConfig.moods?.length ?? 0) <= 2}
                          onClick={() => removeMoodItem(idx)}
                          aria-label={`删除 ${mood.label}`}
                          className="flex h-7 w-7 items-center justify-center rounded-lg text-slate-400 transition hover:bg-rose-50 hover:text-rose-600 disabled:cursor-not-allowed disabled:opacity-35"
                        >
                          <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                        </button>
                      </div>
                      <textarea
                        rows={2}
                        value={mood.quote}
                        aria-label={`情绪 ${idx + 1} 治愈文案`}
                        onChange={(e) => updateMoodItem(idx, { quote: e.target.value })}
                        className="w-full resize-none rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs leading-relaxed text-ink-secondary focus:border-slate-400 focus:outline-none"
                        placeholder="翻转胶囊后展示的专属治愈文案"
                      />
                    </div>
                  ))}
                </div>
              </>
            ) : (
              <>
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <label htmlFor="complete-title-input" className="text-xs font-medium text-slate-600">
                      完成庆祝语
                    </label>
                    <input
                      id="complete-title-input"
                      type="text"
                      value={focusConfig.completeTitle ?? ''}
                      onChange={(e) =>
                        updateStructuredConfig({ ...focusConfig, completeTitle: e.target.value })
                      }
                      className="rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1 text-xs text-ink focus:border-slate-400 focus:bg-white focus:outline-none"
                    />
                  </div>
                  <button
                    type="button"
                    onClick={addFocusSession}
                    className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-xs font-medium text-slate-700 transition hover:bg-slate-50"
                  >
                    <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                    新增专注场景
                  </button>
                </div>

                <div className="max-h-[300px] space-y-2.5 overflow-y-auto pr-1">
                  {(focusConfig.sessions ?? []).map((session, idx) => (
                    <div
                      key={session.id || idx}
                      className="space-y-2 rounded-2xl border border-slate-200/80 bg-slate-50/60 p-3"
                    >
                      <div className="flex flex-wrap items-center gap-2">
                        <span
                          className="h-3.5 w-3.5 shrink-0 rounded-full ring-2 ring-white shadow-sm"
                          style={{ backgroundColor: session.accent }}
                        />
                        <input
                          type="text"
                          value={session.label}
                          aria-label={`专注场景 ${idx + 1} 名称`}
                          onChange={(e) => updateFocusSession(idx, { label: e.target.value })}
                          className="w-28 rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-xs font-medium text-ink focus:border-slate-400 focus:outline-none"
                          placeholder="场景名称"
                        />
                        <input
                          type="text"
                          value={session.tag}
                          aria-label={`专注场景 ${idx + 1} 标签`}
                          onChange={(e) => updateFocusSession(idx, { tag: e.target.value })}
                          className="flex-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-xs text-ink-secondary focus:border-slate-400 focus:outline-none"
                          placeholder="场景标签"
                        />
                        <div className="flex items-center gap-1">
                          <input
                            type="number"
                            min={1}
                            max={180}
                            value={session.durationMin}
                            aria-label={`专注场景 ${idx + 1} 时长（分钟）`}
                            onChange={(e) => {
                              const parsedNum = Number(e.target.value);
                              updateFocusSession(idx, {
                                durationMin: Number.isFinite(parsedNum) ? parsedNum : 1,
                              });
                            }}
                            className="w-16 rounded-lg border border-slate-200 bg-white px-2 py-1 text-right text-xs font-medium tabular-nums text-ink focus:border-slate-400 focus:outline-none"
                          />
                          <span className="text-[11px] text-slate-500">分钟</span>
                        </div>
                        <button
                          type="button"
                          disabled={(focusConfig.sessions?.length ?? 0) <= 2}
                          onClick={() => removeFocusSession(idx)}
                          aria-label={`删除 ${session.label}`}
                          className="flex h-7 w-7 items-center justify-center rounded-lg text-slate-400 transition hover:bg-rose-50 hover:text-rose-600 disabled:cursor-not-allowed disabled:opacity-35"
                        >
                          <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                        </button>
                      </div>
                      <input
                        type="text"
                        value={session.encourageTip}
                        aria-label={`专注场景 ${idx + 1} 完成鼓励语`}
                        onChange={(e) => updateFocusSession(idx, { encourageTip: e.target.value })}
                        className="w-full rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs text-ink-secondary focus:border-slate-400 focus:outline-none"
                        placeholder="计时结束后展示的专属鼓励语"
                      />
                    </div>
                  ))}
                </div>
              </>
            )}
          </div>
        ) : (
          /* 模式 B：结构化 JSON 代码模式 */
          <div className="mt-4 space-y-3">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2 text-xs">
                {jsonParseResult.valid ? (
                  <span className="inline-flex items-center gap-1.5 font-medium text-emerald-700">
                    <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                    JSON 语法合法，已实时同步至右侧沙盒
                  </span>
                ) : (
                  <span className="inline-flex items-center gap-1.5 font-medium text-rose-600">
                    <AlertTriangle className="h-3.5 w-3.5" aria-hidden="true" />
                    配置待修正 · 双快照保护生效中
                  </span>
                )}
              </div>

              <button
                type="button"
                onClick={formatRawJson}
                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-xs font-medium text-slate-700 transition hover:bg-slate-50"
              >
                <Wand2 className="h-3 w-3" aria-hidden="true" />
                格式化 JSON
              </button>
            </div>

            {/* 带行号的等宽代码编辑器 */}
            <div
              className={`relative flex max-h-[320px] overflow-hidden rounded-2xl border bg-[#0F172A] font-mono text-xs leading-6 text-slate-100 ${
                jsonParseResult.valid ? 'border-slate-800' : 'border-rose-400 ring-2 ring-rose-500/20'
              }`}
            >
              <div
                aria-hidden="true"
                className="select-none overflow-hidden border-r border-slate-800 bg-slate-900/80 px-3 py-3 text-right tabular-nums text-slate-500"
              >
                {jsonLines.map((_, i) => (
                  <div
                    key={i}
                    className={
                      !jsonParseResult.valid && jsonParseResult.errorLine === i + 1
                        ? 'font-semibold text-rose-400'
                        : ''
                    }
                  >
                    {i + 1}
                  </div>
                ))}
              </div>
              <textarea
                spellCheck={false}
                aria-label="玩法配置 JSON 代码编辑器"
                value={draft.rawConfigJson}
                onChange={(e) => updateRawConfigJson(e.target.value)}
                rows={Math.min(16, Math.max(10, jsonLines.length))}
                className="w-full resize-none overflow-auto bg-transparent p-3 font-mono text-xs leading-6 text-slate-100 focus:outline-none"
              />
            </div>

            {/* 非法 JSON 友好中文诊断卡片 */}
            {!jsonParseResult.valid && (
              <div
                role="alert"
                className="rounded-2xl border border-rose-200 bg-rose-50/90 p-3.5 text-xs text-rose-800"
              >
                <div className="flex items-start gap-2.5">
                  <AlertTriangle
                    className="mt-0.5 h-4 w-4 shrink-0 text-rose-600"
                    aria-hidden="true"
                  />
                  <div className="space-y-1">
                    <p className="font-semibold text-rose-900">
                      {jsonParseResult.errorMessage}
                    </p>
                    <p className="flex items-center gap-1.5 text-rose-700/90">
                      <ShieldCheck className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                      双快照容错已生效：右侧手机预览已安全保持上一次有效版本，修正后自动恢复同步。
                    </p>
                  </div>
                </div>
              </div>
            )}
          </div>
        )}
      </section>

      {/* 上一步 / 下一步 */}
      <div className="flex items-center justify-between">
        <button
          type="button"
          onClick={() => setStep(1)}
          className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-medium text-slate-700 transition hover:bg-slate-50"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          上一步
        </button>

        <button
          type="button"
          onClick={() => setStep(3)}
          className="inline-flex items-center gap-2 rounded-xl bg-slate-900 px-5 py-2.5 text-sm font-medium text-white shadow-sm transition hover:bg-slate-800 focus:outline-none focus-visible:ring-2 focus-visible:ring-slate-900 focus-visible:ring-offset-2"
        >
          下一步：发布前门禁体检
          <ArrowRight className="h-4 w-4" aria-hidden="true" />
        </button>
      </div>
    </div>
  );
}
