import { create } from 'zustand';
import { mockHostSdk } from '../bridge/mockHostSdk';
import { createDraftFromPreset, createEmptyDraft, PRESET_RECIPES } from '../data/presets';
import type {
  CapabilityDraft,
  CapabilityIconId,
  CapabilityZone,
  ConfirmDialogConfig,
  DynamicIslandBanner,
  JsonParseResult,
  PresetTemplateId,
  SdkEventLog,
  SimulatorStatus,
  SimulatorTheme,
  SimulatorView,
  ToastItem,
  WizardStep,
} from '../types/capability';
import { safeParseConfigJson } from '../utils/validator';

let islandTimer: ReturnType<typeof setTimeout> | null = null;
let highlightTimer: ReturnType<typeof setTimeout> | null = null;

interface WorkbenchState {
  draft: CapabilityDraft;
  jsonParseResult: JsonParseResult;
  isDirty: boolean;
  currentStep: WizardStep;
  publishedCount: number;
  lastPublishedAt: string | null;

  // Step 2 editor mode
  configEditorMode: 'visual' | 'json';

  // Highlight & focus navigation from Step 3 gate
  highlightedFieldId: string | null;

  // Right simulator controls (四态调试 + 视图路由)
  simulatorStatus: SimulatorStatus;
  simulatorTheme: SimulatorTheme;
  simulatorView: SimulatorView;
  sandboxHealthy: boolean;

  // Dynamic Island & SDK Logs
  dynamicIsland: DynamicIslandBanner | null;
  sdkLogs: SdkEventLog[];

  // Common UI feedback (zero native alert/confirm)
  toasts: ToastItem[];
  confirmDialog: ConfirmDialogConfig | null;

  // Actions
  setStep: (step: WizardStep) => void;
  setConfigEditorMode: (mode: 'visual' | 'json') => void;
  updateBasicField: (
    patch: Partial<Pick<CapabilityDraft, 'name' | 'summary' | 'zone' | 'icon' | 'themeColor'>>
  ) => void;
  addWakeWord: (word: string) => void;
  removeWakeWord: (word: string) => void;
  updateRawConfigJson: (raw: string) => void;
  updateStructuredConfig: (nextConfig: Record<string, unknown>) => void;
  formatRawJson: () => void;

  // Preset & reset with dirty protection
  requestLoadPreset: (templateId: PresetTemplateId) => void;
  requestResetDraft: () => void;

  // Publish & jump to fix
  jumpToField: (step: WizardStep, fieldId?: string) => void;
  publishCapability: () => void;

  // Simulator controls
  setSimulatorStatus: (status: SimulatorStatus) => void;
  retrySimulatorFromError: () => void;
  setSimulatorTheme: (theme: SimulatorTheme) => void;
  setSimulatorView: (view: SimulatorView) => void;
  setSandboxHealthy: (healthy: boolean) => void;

  // Dynamic Island & SDK
  triggerIsland: (banner: Omit<DynamicIslandBanner, 'id'>, durationMs?: number) => void;
  appendSdkLog: (log: SdkEventLog) => void;
  clearSdkLogs: () => void;

  // Toast & Confirm
  pushToast: (toast: Omit<ToastItem, 'id'>) => void;
  dismissToast: (id: string) => void;
  openConfirm: (config: ConfirmDialogConfig) => void;
  closeConfirm: () => void;
}

const initialDraft = createDraftFromPreset('eat_wheel');
const initialJsonParse = safeParseConfigJson(initialDraft.rawConfigJson, initialDraft.templateId);

export const useWorkbenchStore = create<WorkbenchState>((set, get) => ({
  draft: initialDraft,
  jsonParseResult: initialJsonParse,
  isDirty: false,
  currentStep: 1,
  publishedCount: 0,
  lastPublishedAt: null,

  configEditorMode: 'visual',
  highlightedFieldId: null,

  simulatorStatus: 'normal',
  simulatorTheme: 'light',
  simulatorView: 'entry',
  sandboxHealthy: true,

  dynamicIsland: null,
  sdkLogs: [],

  toasts: [],
  confirmDialog: null,

  setStep: (step) => set({ currentStep: step }),

  setConfigEditorMode: (mode) => set({ configEditorMode: mode }),

  updateBasicField: (patch) =>
    set((state) => ({
      draft: { ...state.draft, ...patch },
      isDirty: true,
    })),

  addWakeWord: (word) => {
    const trimmed = word.trim();
    if (!trimmed) return;
    const { draft, pushToast } = get();
    if (draft.wakeWords.includes(trimmed)) {
      pushToast({ variant: 'info', title: '该唤醒词已存在', description: `“${trimmed}”已在列表中` });
      return;
    }
    if (draft.wakeWords.length >= 6) {
      pushToast({ variant: 'warning', title: '最多支持 6 个唤醒词', description: '可先删除不需要的词条再添加' });
      return;
    }
    set({
      draft: { ...draft, wakeWords: [...draft.wakeWords, trimmed] },
      isDirty: true,
    });
  },

  removeWakeWord: (word) =>
    set((state) => ({
      draft: {
        ...state.draft,
        wakeWords: state.draft.wakeWords.filter((w) => w !== word),
      },
      isDirty: true,
    })),

  updateRawConfigJson: (raw) => {
    const { draft } = get();
    const result = safeParseConfigJson(raw, draft.templateId);
    set({
      draft: {
        ...draft,
        rawConfigJson: raw,
        // 双快照隔离：仅当解析完全合法时更新 committedConfig，非法时保留上一次合法快照
        committedConfig: result.valid && result.data ? result.data : draft.committedConfig,
      },
      jsonParseResult: result,
      isDirty: true,
    });
  },

  updateStructuredConfig: (nextConfig) => {
    const { draft } = get();
    const formatted = JSON.stringify(nextConfig, null, 2);
    const result = safeParseConfigJson(formatted, draft.templateId);
    set({
      draft: {
        ...draft,
        rawConfigJson: formatted,
        committedConfig: result.valid && result.data ? result.data : draft.committedConfig,
      },
      jsonParseResult: result,
      isDirty: true,
    });
  },

  formatRawJson: () => {
    const { draft, jsonParseResult, pushToast } = get();
    if (!jsonParseResult.valid || !jsonParseResult.data) {
      pushToast({
        variant: 'warning',
        title: '无法格式化',
        description: '请先修复下方提示的 JSON 语法错误',
      });
      return;
    }
    const formatted = JSON.stringify(jsonParseResult.data, null, 2);
    set({
      draft: { ...draft, rawConfigJson: formatted },
    });
    pushToast({ variant: 'success', title: 'JSON 已格式化' });
  },

  requestLoadPreset: (templateId) => {
    const { isDirty, draft, openConfirm, pushToast } = get();
    const targetName = PRESET_RECIPES[templateId].shortTitle;

    const applyPreset = () => {
      const nextDraft = createDraftFromPreset(templateId);
      const parsed = safeParseConfigJson(nextDraft.rawConfigJson, templateId);
      set({
        draft: nextDraft,
        jsonParseResult: parsed,
        isDirty: false,
        simulatorView: 'entry',
        sandboxHealthy: true,
      });
      pushToast({
        variant: 'success',
        title: `已填入「${targetName}」配方`,
        description: '基础信息、唤醒词与玩法配置已同步就绪',
      });
      mockHostSdk.emit('loadPreset', { templateId, name: targetName });
    };

    if (isDirty) {
      openConfirm({
        title: `切换为「${targetName}」？`,
        description: `当前「${draft.name || '未命名能力'}」有尚未发布的修改，切换模板将覆盖当前草稿内容。`,
        confirmLabel: '确认覆盖',
        cancelLabel: '继续编辑',
        tone: 'default',
        onConfirm: applyPreset,
      });
      return;
    }

    applyPreset();
  },

  requestResetDraft: () => {
    const { isDirty, draft, openConfirm, pushToast } = get();

    const performReset = () => {
      const emptyDraft = createEmptyDraft(draft.templateId);
      const parsed = safeParseConfigJson(emptyDraft.rawConfigJson, emptyDraft.templateId);
      set({
        draft: emptyDraft,
        jsonParseResult: parsed,
        isDirty: false,
        currentStep: 1,
        simulatorView: 'entry',
        sandboxHealthy: true,
      });
      pushToast({
        variant: 'info',
        title: '草稿已重置清空',
        description: '你可以从头填写，或点击上方一键灵感配方快速开始',
      });
    };

    if (isDirty) {
      openConfirm({
        title: '确认重置当前草稿？',
        description: '你有尚未发布的编辑内容，重置后名称、简介和唤醒词将被清空且无法撤销。',
        confirmLabel: '确认重置',
        cancelLabel: '继续编辑',
        tone: 'danger',
        onConfirm: performReset,
      });
      return;
    }

    performReset();
  },

  jumpToField: (step, fieldId) => {
    set({
      currentStep: step,
      highlightedFieldId: fieldId ?? null,
    });

    if (step === 2 && fieldId === 'field-play-config') {
      // 如果 JSON 出错，自动切到 JSON 模式方便直接修复
      if (!get().jsonParseResult.valid) {
        set({ configEditorMode: 'json' });
      }
    }

    if (fieldId) {
      requestAnimationFrame(() => {
        setTimeout(() => {
          const el = document.getElementById(fieldId);
          if (el) {
            el.scrollIntoView({ behavior: 'smooth', block: 'center' });
            const focusable = el.matches('input, textarea')
              ? el
              : el.querySelector<HTMLElement>('input, textarea, button');
            focusable?.focus({ preventScroll: true });
          }
        }, 80);
      });

      if (highlightTimer) clearTimeout(highlightTimer);
      highlightTimer = setTimeout(() => {
        set({ highlightedFieldId: null });
      }, 2200);
    }
  },

  publishCapability: () => {
    const { draft, pushToast } = get();
    const now = new Date();
    const timeLabel = `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}:${String(now.getSeconds()).padStart(2, '0')}`;
    set((state) => ({
      isDirty: false,
      publishedCount: state.publishedCount + 1,
      lastPublishedAt: timeLabel,
    }));
    mockHostSdk.emit('publishCapability', {
      id: draft.id,
      name: draft.name,
      zone: draft.zone,
      templateId: draft.templateId,
    });
    pushToast({
      variant: 'success',
      title: `「${draft.name}」已发布到小小世界`,
      description: '配置快照已生效，可直接在右侧手机沙盒体验最终效果',
    });
  },

  setSimulatorStatus: (status) => set({ simulatorStatus: status }),

  retrySimulatorFromError: () => {
    set({ simulatorStatus: 'loading' });
    mockHostSdk.emit('retryRequest', { reason: 'user_triggered' });
    setTimeout(() => {
      set({ simulatorStatus: 'normal', sandboxHealthy: true });
      get().pushToast({
        variant: 'success',
        title: '已重新连接并恢复预览',
      });
    }, 620);
  },

  setSimulatorTheme: (theme) => set({ simulatorTheme: theme }),

  setSimulatorView: (view) => set({ simulatorView: view }),

  setSandboxHealthy: (healthy) => set({ sandboxHealthy: healthy }),

  triggerIsland: (banner, durationMs = 2600) => {
    if (islandTimer) clearTimeout(islandTimer);
    set({
      dynamicIsland: {
        ...banner,
        id: `island-${Date.now()}`,
      },
    });
    islandTimer = setTimeout(() => {
      set({ dynamicIsland: null });
    }, durationMs);
  },

  appendSdkLog: (log) =>
    set((state) => ({
      sdkLogs: [...state.sdkLogs.slice(-79), log],
    })),

  clearSdkLogs: () => {
    mockHostSdk.clear();
    set({ sdkLogs: [] });
  },

  pushToast: (toast) => {
    const id = `toast-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
    set((state) => ({
      toasts: [...state.toasts.slice(-3), { ...toast, id }],
    }));
    setTimeout(() => {
      set((state) => ({
        toasts: state.toasts.filter((t) => t.id !== id),
      }));
    }, 3200);
  },

  dismissToast: (id) =>
    set((state) => ({
      toasts: state.toasts.filter((t) => t.id !== id),
    })),

  openConfirm: (config) => set({ confirmDialog: config }),

  closeConfirm: () => set({ confirmDialog: null }),
}));

// Bridge subscription: sync mockHostSdk events to store logs & Dynamic Island feedback
mockHostSdk.subscribe((event) => {
  const store = useWorkbenchStore.getState();
  store.appendSdkLog(event);

  const accent = store.draft.themeColor;
  if (event.eventName === 'playVoice') {
    const payload = (event.payload ?? {}) as { mood?: string; voice?: string };
    store.triggerIsland(
      {
        mode: 'voice',
        title: '正在播放语音胶囊',
        subtitle: payload.voice === 'warm_female' ? '温暖女声 · 轻语中' : 'AI 语音播报中',
        accentColor: accent,
      },
      3000
    );
  } else if (event.eventName === 'setMood') {
    const moodText = typeof event.payload === 'string' ? event.payload : 'updated';
    const moodMap: Record<string, string> = {
      excited: '期待值拉满',
      happy: '记录一份小确幸',
      tired: '已开启温柔模式',
      encouraged: '为你加油打气',
      calm: '进入放空频道',
      focused: '已进入专注心流',
    };
    store.triggerIsland(
      {
        mode: 'mood',
        title: '宿主氛围已同步',
        subtitle: moodMap[moodText] ?? `情绪状态：${moodText}`,
        accentColor: accent,
      },
      2400
    );
  } else if (event.eventName === 'playSound') {
    store.triggerIsland(
      {
        mode: 'sound',
        title: '转盘动效音效',
        subtitle: '物理惯性减速中...',
        accentColor: accent,
      },
      2200
    );
  } else if (event.eventName === 'confirmChoice') {
    const payload = (event.payload ?? {}) as { food?: string };
    store.triggerIsland(
      {
        mode: 'info',
        title: '已选定今晚美味',
        subtitle: payload.food ? `就吃 ${payload.food}` : '选择已同步',
        accentColor: accent,
      },
      2800
    );
  } else if (event.eventName === 'collectCapsule') {
    store.triggerIsland(
      {
        mode: 'info',
        title: '已收藏至情绪手账',
        subtitle: '随时可回来重温这句话',
        accentColor: accent,
      },
      2400
    );
  } else if (event.eventName === 'startFocus') {
    const payload = (event.payload ?? {}) as { session?: string; durationMin?: number };
    store.triggerIsland(
      {
        mode: 'sound',
        title: '专注心流已开启',
        subtitle: payload.session
          ? `${payload.session} · ${payload.durationMin ?? 25} 分钟`
          : '保持节奏，不被打扰',
        accentColor: accent,
      },
      2600
    );
  } else if (event.eventName === 'pauseFocus') {
    store.triggerIsland(
      {
        mode: 'info',
        title: '专注已暂停',
        subtitle: '稍作歇息，随时继续',
        accentColor: accent,
      },
      2200
    );
  } else if (event.eventName === 'completeFocus') {
    const payload = (event.payload ?? {}) as { session?: string; completedCount?: number };
    store.triggerIsland(
      {
        mode: 'mood',
        title: '专注打卡完成',
        subtitle: payload.session
          ? `已完成「${payload.session}」· 今日第 ${payload.completedCount ?? 1} 次`
          : '干得漂亮，休息一下吧',
        accentColor: accent,
      },
      3200
    );
  } else if (event.eventName === 'aiStreamStart') {
    const payload = (event.payload ?? {}) as { requestId?: number; prompt?: string };
    store.triggerIsland(
      {
        mode: 'voice',
        title: `AI 流式回复中 #${payload.requestId ?? ''}`,
        subtitle: payload.prompt ? `响应「${payload.prompt}」` : '正在建立流式响应...',
        accentColor: accent,
      },
      2600
    );
  } else if (event.eventName === 'aiStreamAbort') {
    const payload = (event.payload ?? {}) as {
      abortedRequestId?: number;
      nextRequestId?: number | null;
      reason?: string;
    };
    store.triggerIsland(
      {
        mode: 'info',
        title: `已中断旧请求 #${payload.abortedRequestId ?? ''}`,
        subtitle:
          payload.reason === 'superseded_by_new_request' && payload.nextRequestId
            ? `AbortController 切换至 #${payload.nextRequestId}`
            : 'AbortController 已终止流式输出',
        accentColor: '#F59E0B',
      },
      2400
    );
  } else if (event.eventName === 'aiStreamDone') {
    const payload = (event.payload ?? {}) as { requestId?: number; totalChars?: number };
    store.triggerIsland(
      {
        mode: 'mood',
        title: `流式回复完成 #${payload.requestId ?? ''}`,
        subtitle: payload.totalChars ? `共输出 ${payload.totalChars} 字` : '本次回复已结束',
        accentColor: accent,
      },
      2000
    );
  }
});

// Helper type exports for components
export type { CapabilityZone, CapabilityIconId };
