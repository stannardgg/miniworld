import type {
  CapabilityDraft,
  CapabilityIconId,
  CapabilityZone,
  EatWheelConfig,
  FocusTimerConfig,
  MoodCapsuleConfig,
  PresetTemplateId,
} from '../types/capability';

export interface ZoneMeta {
  id: CapabilityZone;
  name: string;
  tagline: string;
  badgeBg: string;
  badgeText: string;
}

export const CAPABILITY_ZONES: ZoneMeta[] = [
  {
    id: 'ability_hall',
    name: '能力馆',
    tagline: '日常工具与生活小助手',
    badgeBg: 'bg-sky-50',
    badgeText: 'text-sky-700',
  },
  {
    id: 'game_house',
    name: '游戏屋',
    tagline: '轻量随机互动与趣味小游戏',
    badgeBg: 'bg-amber-50',
    badgeText: 'text-amber-700',
  },
  {
    id: 'mini_theater',
    name: '小剧场',
    tagline: '情绪陪伴与情景语音互动',
    badgeBg: 'bg-violet-50',
    badgeText: 'text-violet-700',
  },
];

export interface ThemeSwatch {
  id: string;
  name: string;
  hex: string;
}

/** 8 套低饱和现代主题色板 */
export const THEME_SWATCHES: ThemeSwatch[] = [
  { id: 'coral', name: '暖橘珊瑚', hex: '#E06D53' },
  { id: 'indigo', name: '靛蓝暮色', hex: '#4F5BD5' },
  { id: 'sage', name: '鼠尾草绿', hex: '#2F8F6B' },
  { id: 'amber', name: '琥珀蜂蜜', hex: '#D9822B' },
  { id: 'violet', name: '雾霭紫罗兰', hex: '#7C5CDB' },
  { id: 'teal', name: '海盐青瓷', hex: '#1F8A9C' },
  { id: 'rose', name: '玫瑰莓果', hex: '#C84B76' },
  { id: 'slate', name: '静谧岩灰', hex: '#3B4D6B' },
];

export interface IconOption {
  id: CapabilityIconId;
  label: string;
}

export const ICON_OPTIONS: IconOption[] = [
  { id: 'utensils', label: '美食' },
  { id: 'disc', label: '转盘' },
  { id: 'headphones', label: '语音' },
  { id: 'sparkles', label: '灵感' },
  { id: 'heart', label: '治愈' },
  { id: 'coffee', label: '日常' },
  { id: 'gamepad', label: '互动' },
  { id: 'moon', label: '晚安' },
  { id: 'sun', label: '元气' },
  { id: 'music', label: '旋律' },
  { id: 'compass', label: '探索' },
  { id: 'gift', label: '惊喜' },
];

export const EAT_WHEEL_DEFAULT_CONFIG: EatWheelConfig = {
  subtitle: '选择困难症终结者，转一下决定今晚美味',
  spinDurationMs: 5200,
  celebrateText: '就决定是它了，快去犒劳自己吧',
  foods: [
    {
      id: 'hotpot',
      label: '川渝老火锅',
      tag: '热辣过瘾',
      color: '#E06D53',
      tip: '毛肚鸭肠配冰粉，微辣也能超满足',
    },
    {
      id: 'ramen',
      label: '豚骨拉面',
      tag: '暖胃治愈',
      color: '#D9822B',
      tip: '加一颗溏心蛋，热汤下肚瞬间回血',
    },
    {
      id: 'poke',
      label: '三文鱼波奇饭',
      tag: '轻盈无负担',
      color: '#2F8F6B',
      tip: '牛油果配芝麻酱，清爽又营养均衡',
    },
    {
      id: 'bbq',
      label: '炭火烤肉',
      tag: '氛围感满分',
      color: '#C84B76',
      tip: '滋滋冒油的五花肉，生菜一包绝了',
    },
    {
      id: 'bento',
      label: '滑蛋牛肉饭',
      tag: '快手满足',
      color: '#4F5BD5',
      tip: '嫩滑蛋液裹满米饭，简单却很踏实',
    },
    {
      id: 'thai',
      label: '冬阴功粉',
      tag: '酸辣开胃',
      color: '#1F8A9C',
      tip: '香茅柠檬清香扑鼻，一口打开味蕾',
    },
    {
      id: 'chaoshan',
      label: '潮汕牛肉锅',
      tag: '鲜嫩滋补',
      color: '#7C5CDB',
      tip: '吊龙匙柄涮八秒，蘸沙茶酱鲜掉眉毛',
    },
    {
      id: 'pasta',
      label: '意式肉酱面',
      tag: '浓郁拉丝',
      color: '#C96A4B',
      tip: '慢炖番茄牛肉酱配芝士粉，碳水快乐加倍',
    },
    {
      id: 'cantonese',
      label: '广式烧腊饭',
      tag: '焦香入味',
      color: '#B88428',
      tip: '蜜汁叉烧拼脆皮烧鸭，淋一勺葱油绝配',
    },
    {
      id: 'bibimbap',
      label: '韩式石锅拌饭',
      tag: '锅巴焦香',
      color: '#3D7A8A',
      tip: '溏心蛋拌开辣酱，每一口都有酥脆锅巴',
    },
    {
      id: 'malaxiangguo',
      label: '麻辣香锅',
      tag: '百搭下饭',
      color: '#5A7D56',
      tip: '莲藕肥牛午餐肉一锅炒，香辣过瘾超下饭',
    },
  ],
};

export const MOOD_CAPSULE_DEFAULT_CONFIG: MoodCapsuleConfig = {
  ambientTitle: '此刻的你，值得被温柔接住',
  voiceLabel: '温暖女声 · 轻语版',
  voiceId: 'warm_female',
  moods: [
    {
      id: 'tired',
      moodKey: 'tired',
      label: '有点累',
      shortDesc: '电量告急，想歇一会',
      quote: '今天已经很努力了，不需要每时每刻都保持满分。把肩膀放下来，深呼吸三秒，剩下的事交给明天的自己吧。',
      durationSec: 14,
      accent: '#7C5CDB',
    },
    {
      id: 'happy',
      moodKey: 'happy',
      label: '小确幸',
      shortDesc: '遇到一件开心小事',
      quote: '太棒了，请把这份轻盈的快乐好好存进今天的记忆胶囊里！你值得所有不期而遇的好心情。',
      durationSec: 11,
      accent: '#E06D53',
    },
    {
      id: 'cheer',
      moodKey: 'encouraged',
      label: '需要打气',
      shortDesc: '面对挑战，求点勇气',
      quote: '你比想象中更有韧性。不必一次看清整条路，先迈出眼前这一小步，风会顺着你的方向吹过来。',
      durationSec: 12,
      accent: '#2F8F6B',
    },
    {
      id: 'blank',
      moodKey: 'calm',
      label: '想放空',
      shortDesc: '暂停思绪，听听白噪音',
      quote: '什么都不用想也没关系。听一听窗外缓缓流淌的风声，给自己留出五分钟不被打扰的留白时光。',
      durationSec: 13,
      accent: '#1F8A9C',
    },
  ],
};

export const FOCUS_TIMER_DEFAULT_CONFIG: FocusTimerConfig = {
  subtitle: '选一个当下节奏，开启不被打扰的心流时段',
  completeTitle: '专注达成，干得漂亮',
  sessions: [
    {
      id: 'deep',
      label: '深度冲刺',
      tag: '高效心流',
      durationMin: 25,
      accent: '#2F8F6B',
      encourageTip: '25 分钟高能心流达成！记得起身喝口水，让眼睛远眺放松一下。',
    },
    {
      id: 'reading',
      label: '沉浸阅读',
      tag: '静心充电',
      durationMin: 15,
      accent: '#1F8A9C',
      encourageTip: '又吸收了一段新灵感，知识的复利正在悄悄发生。',
    },
    {
      id: 'review',
      label: '快速复盘',
      tag: '理清思路',
      durationMin: 10,
      accent: '#4F5BD5',
      encourageTip: '思路已经梳理清楚，接下来每一步都会更从容。',
    },
    {
      id: 'breathe',
      label: '呼吸小憩',
      tag: '松弛回血',
      durationMin: 5,
      accent: '#D9822B',
      encourageTip: '短暂留白是为了更好出发，现在的你电量满满。',
    },
  ],
};

export interface PresetRecipe {
  id: PresetTemplateId;
  badge: string;
  shortTitle: string;
  recommendedWakeWords: string[];
  draft: Omit<CapabilityDraft, 'rawConfigJson'> & {
    config: Record<string, unknown>;
  };
}

export const PRESET_RECIPES: Record<PresetTemplateId, PresetRecipe> = {
  eat_wheel: {
    id: 'eat_wheel',
    badge: '游戏屋热门',
    shortTitle: '今晚吃什么转盘',
    recommendedWakeWords: ['今晚吃什么', '帮我选个晚饭', '转一下决定吃啥', '夜宵推荐'],
    draft: {
      id: 'cap-eat-wheel',
      templateId: 'eat_wheel',
      name: '今晚吃什么转盘',
      summary: '告别选择困难，轻轻一转决定今晚吃哪家美味',
      zone: 'game_house',
      icon: 'utensils',
      themeColor: '#E06D53',
      wakeWords: ['今晚吃什么', '帮我选个晚饭'],
      committedConfig: EAT_WHEEL_DEFAULT_CONFIG as unknown as Record<string, unknown>,
      config: EAT_WHEEL_DEFAULT_CONFIG as unknown as Record<string, unknown>,
    },
  },
  mood_capsule: {
    id: 'mood_capsule',
    badge: '小剧场精选',
    shortTitle: 'AI 情绪语音胶囊',
    recommendedWakeWords: ['打开情绪胶囊', '今天有点累', '给我一点鼓励', '想听治愈语音'],
    draft: {
      id: 'cap-mood-capsule',
      templateId: 'mood_capsule',
      name: 'AI 情绪语音胶囊',
      summary: '选下此刻心情，拆开专属治愈语录与温暖语音陪伴',
      zone: 'mini_theater',
      icon: 'headphones',
      themeColor: '#7C5CDB',
      wakeWords: ['打开情绪胶囊', '今天有点累'],
      committedConfig: MOOD_CAPSULE_DEFAULT_CONFIG as unknown as Record<string, unknown>,
      config: MOOD_CAPSULE_DEFAULT_CONFIG as unknown as Record<string, unknown>,
    },
  },
  focus_timer: {
    id: 'focus_timer',
    badge: '能力馆效率',
    shortTitle: '轻专注番茄钟',
    recommendedWakeWords: ['开始专注25分钟', '打开番茄钟', '陪我安静学习一会', '来一轮快速复盘'],
    draft: {
      id: 'cap-focus-timer',
      templateId: 'focus_timer',
      name: '轻专注番茄钟',
      summary: '一键开启心流倒计时，伴随柔和铃声完成今日专注打卡',
      zone: 'ability_hall',
      icon: 'coffee',
      themeColor: '#2F8F6B',
      wakeWords: ['开始专注25分钟', '打开番茄钟'],
      committedConfig: FOCUS_TIMER_DEFAULT_CONFIG as unknown as Record<string, unknown>,
      config: FOCUS_TIMER_DEFAULT_CONFIG as unknown as Record<string, unknown>,
    },
  },
};

export function createDraftFromPreset(templateId: PresetTemplateId): CapabilityDraft {
  const recipe = PRESET_RECIPES[templateId];
  const clonedConfig = JSON.parse(JSON.stringify(recipe.draft.config)) as Record<string, unknown>;
  return {
    id: recipe.draft.id,
    templateId: recipe.draft.templateId,
    name: recipe.draft.name,
    summary: recipe.draft.summary,
    zone: recipe.draft.zone,
    icon: recipe.draft.icon,
    themeColor: recipe.draft.themeColor,
    wakeWords: [...recipe.draft.wakeWords],
    rawConfigJson: JSON.stringify(clonedConfig, null, 2),
    committedConfig: clonedConfig,
  };
}

export function createEmptyDraft(templateId: PresetTemplateId): CapabilityDraft {
  const recipe = PRESET_RECIPES[templateId];
  const clonedConfig = JSON.parse(JSON.stringify(recipe.draft.config)) as Record<string, unknown>;
  return {
    id: `cap-custom-${Date.now()}`,
    templateId,
    name: '',
    summary: '',
    zone: recipe.draft.zone,
    icon: recipe.draft.icon,
    themeColor: recipe.draft.themeColor,
    wakeWords: [],
    rawConfigJson: JSON.stringify(clonedConfig, null, 2),
    committedConfig: clonedConfig,
  };
}
