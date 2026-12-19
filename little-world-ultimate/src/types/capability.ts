/** 三大核心分区 */
export type CapabilityZone = 'ability_hall' | 'game_house' | 'mini_theater';

/** 预设模板类型 */
export type PresetTemplateId = 'eat_wheel' | 'mood_capsule' | 'focus_timer';

/** 右侧沙盒运行态（四态调试之一） */
export type SimulatorStatus = 'normal' | 'loading' | 'error';

/** 右侧沙盒主题氛围（四态调试之二） */
export type SimulatorTheme = 'light' | 'dark';

/** 手机内视图路由 */
export type SimulatorView = 'entry' | 'running';

/** 创作步骤 */
export type WizardStep = 1 | 2 | 3;

/** 图标标识（对应 Lucide 矢量图标） */
export type CapabilityIconId =
  | 'utensils'
  | 'disc'
  | 'sparkles'
  | 'headphones'
  | 'heart'
  | 'coffee'
  | 'gamepad'
  | 'moon'
  | 'sun'
  | 'music'
  | 'compass'
  | 'gift';

/** 转盘菜品项 */
export interface EatWheelOption {
  id: string;
  label: string;
  tag: string;
  color: string;
  tip: string;
}

/** 《今晚吃什么转盘》配置结构 */
export interface EatWheelConfig {
  subtitle: string;
  spinDurationMs: number;
  celebrateText: string;
  foods: EatWheelOption[];
}

/** 情绪胶囊条目 */
export interface MoodCapsuleItem {
  id: string;
  moodKey: string;
  label: string;
  shortDesc: string;
  quote: string;
  durationSec: number;
  accent: string;
}

/** 《AI 情绪语音胶囊》配置结构 */
export interface MoodCapsuleConfig {
  ambientTitle: string;
  voiceLabel: string;
  voiceId: string;
  moods: MoodCapsuleItem[];
}

/** 专注场景条目 */
export interface FocusSessionOption {
  id: string;
  label: string;
  tag: string;
  durationMin: number;
  accent: string;
  encourageTip: string;
}

/** 《轻专注番茄钟》配置结构 */
export interface FocusTimerConfig {
  subtitle: string;
  completeTitle: string;
  sessions: FocusSessionOption[];
}

/** 能力草稿核心数据结构 */
export interface CapabilityDraft {
  id: string;
  templateId: PresetTemplateId;
  name: string;
  summary: string;
  zone: CapabilityZone;
  icon: CapabilityIconId;
  themeColor: string;
  wakeWords: string[];
  rawConfigJson: string; // 编辑器内原始 JSON 文本
  committedConfig: Record<string, unknown>; // 最近一次合法解析的配置快照（防白屏核心）
}

/** JSON 解析诊断结果 */
export interface JsonParseResult {
  valid: boolean;
  data?: Record<string, unknown>;
  errorMessage?: string; // 友好中文错误说明
  errorLine?: number; // 粗略定位行号
  schemaWarning?: string; // 语法合法但业务字段缺失提示
}

/** 发布前门禁检查项 */
export interface GateCheckItem {
  id: string;
  label: string;
  passed: boolean;
  step: WizardStep;
  fieldId?: string; // 用于一键跳转并精准高亮的 DOM/字段标识
  reason?: string;
}

/** 宿主 SDK 上报事件日志 */
export interface SdkEventLog {
  id: string;
  timestamp: string; // HH:mm:ss.SSS
  eventName: string; // 如 'setMood' | 'playVoice' | 'playSound'
  payload: unknown;
}

/** 顶部灵动岛实时通知状态 */
export interface DynamicIslandBanner {
  id: string;
  mode: 'voice' | 'mood' | 'sound' | 'info';
  title: string;
  subtitle: string;
  accentColor?: string;
}

/** 轻量 Toast 通知 */
export interface ToastItem {
  id: string;
  variant: 'success' | 'info' | 'warning' | 'error';
  title: string;
  description?: string;
}

/** 温和二次确认弹窗配置 */
export interface ConfirmDialogConfig {
  title: string;
  description: string;
  confirmLabel: string;
  cancelLabel: string;
  tone?: 'default' | 'danger';
  onConfirm: () => void;
}
