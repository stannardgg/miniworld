import type {
  CapabilityDraft,
  EatWheelConfig,
  FocusTimerConfig,
  GateCheckItem,
  JsonParseResult,
  MoodCapsuleConfig,
  PresetTemplateId,
} from '../types/capability';

/**
 * 根据字符偏移量计算行号（1-based）
 */
function offsetToLine(text: string, offset: number): number {
  const safeOffset = Math.max(0, Math.min(offset, text.length));
  return text.slice(0, safeOffset).split('\n').length;
}

/**
 * 尝试从不同浏览器引擎的 JSON SyntaxError 提取大致行号
 */
function extractLineNumber(raw: string, message: string): number | undefined {
  const lineMatch = message.match(/line\s+(\d+)/i);
  if (lineMatch) {
    return Number(lineMatch[1]);
  }
  const posMatch = message.match(/position\s+(\d+)/i);
  if (posMatch) {
    return offsetToLine(raw, Number(posMatch[1]));
  }
  return undefined;
}

/**
 * 将原生 JSON SyntaxError 转化为面向普通创作者的友好中文诊断
 */
function toFriendlyJsonError(raw: string, err: unknown): { message: string; line?: number } {
  const rawMessage = err instanceof Error ? err.message : String(err);
  const line = extractLineNumber(raw, rawMessage);
  const lineHint = line ? `第 ${line} 行附近` : '配置文本中';

  if (/Unexpected end of JSON/i.test(rawMessage) || /end of data/i.test(rawMessage)) {
    return {
      line: raw.split('\n').length,
      message: `JSON 结构未完整闭合：${lineHint}可能缺少右花括号 "}" 或右中括号 "]"`,
    };
  }

  if (/Expected property name|double-quoted property name/i.test(rawMessage)) {
    return {
      line,
      message: `JSON 语法错误：${lineHint}存在多余逗号，或属性名未使用英文双引号包裹`,
    };
  }

  if (/Expected ',' or '}'|Expected ',' or ']'/i.test(rawMessage)) {
    return {
      line,
      message: `JSON 语法错误：${lineHint}可能缺少逗号 "," 或存在未闭合的引号`,
    };
  }

  if (/Unexpected token/i.test(rawMessage)) {
    return {
      line,
      message: `JSON 语法错误：${lineHint}包含非法字符、多余逗号或引号格式不正确`,
    };
  }

  if (/Unterminated string|bad control character/i.test(rawMessage)) {
    return {
      line,
      message: `JSON 字符串未闭合：${lineHint}请检查英文双引号是否成对出现`,
    };
  }

  return {
    line,
    message: `JSON 解析失败：${lineHint}存在格式问题，请检查引号、逗号与括号配对`,
  };
}

/**
 * 校验解析后的 JSON 是否包含当前玩法模板的必要字段
 */
export function validateTemplatePayload(
  templateId: PresetTemplateId,
  data: Record<string, unknown>
): string | undefined {
  if (templateId === 'eat_wheel') {
    const foods = (data as Partial<EatWheelConfig>).foods;
    if (!Array.isArray(foods) || foods.length < 2) {
      return '转盘配置中的 foods 数组至少需要包含 2 个菜品选项';
    }
    const invalidItem = foods.find(
      (item) => !item || typeof item !== 'object' || typeof item.label !== 'string' || !item.label.trim()
    );
    if (invalidItem) {
      return 'foods 列表中存在缺少菜品名称（label）的条目，请补全';
    }
    return undefined;
  }

  if (templateId === 'mood_capsule') {
    const moods = (data as Partial<MoodCapsuleConfig>).moods;
    if (!Array.isArray(moods) || moods.length < 2) {
      return '情绪胶囊配置中的 moods 数组至少需要包含 2 种心情选项';
    }
    const invalidItem = moods.find(
      (item) =>
        !item ||
        typeof item !== 'object' ||
        typeof item.label !== 'string' ||
        !item.label.trim() ||
        typeof item.quote !== 'string' ||
        !item.quote.trim()
    );
    if (invalidItem) {
      return 'moods 列表中存在缺少心情名称（label）或治愈文案（quote）的条目';
    }
    return undefined;
  }

  if (templateId === 'focus_timer') {
    const sessions = (data as Partial<FocusTimerConfig>).sessions;
    if (!Array.isArray(sessions) || sessions.length < 2) {
      return '番茄钟配置中的 sessions 数组至少需要包含 2 个专注场景';
    }
    const invalidItem = sessions.find(
      (item) =>
        !item ||
        typeof item !== 'object' ||
        typeof item.label !== 'string' ||
        !item.label.trim() ||
        typeof item.durationMin !== 'number' ||
        !Number.isFinite(item.durationMin) ||
        item.durationMin < 1 ||
        item.durationMin > 180
    );
    if (invalidItem) {
      return 'sessions 列表中存在缺少场景名称（label）或时长（durationMin 需在 1–180 分钟之间）的条目';
    }
    return undefined;
  }

  return undefined;
}

/**
 * 安全解析配置 JSON（绝不抛出异常）
 */
export function safeParseConfigJson(
  raw: string,
  templateId: PresetTemplateId
): JsonParseResult {
  if (!raw.trim()) {
    return {
      valid: false,
      errorLine: 1,
      errorMessage: '配置 JSON 不能为空，请输入合法的 JSON 对象（如 {"foods": [...]}）',
    };
  }

  try {
    const parsed: unknown = JSON.parse(raw);
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
      return {
        valid: false,
        errorLine: 1,
        errorMessage: '根节点必须是 JSON 对象（以 "{" 开头、"}" 结尾），不能是数组或纯文本',
      };
    }

    const record = parsed as Record<string, unknown>;
    const schemaWarning = validateTemplatePayload(templateId, record);
    if (schemaWarning) {
      return {
        valid: false,
        data: record,
        errorMessage: schemaWarning,
        schemaWarning,
      };
    }

    return {
      valid: true,
      data: record,
    };
  } catch (err) {
    const friendly = toFriendlyJsonError(raw, err);
    return {
      valid: false,
      errorMessage: friendly.message,
      errorLine: friendly.line,
    };
  }
}

export interface BasicInfoErrors {
  name?: string;
  summary?: string;
}

export function validateBasicInfo(draft: CapabilityDraft): BasicInfoErrors {
  const errors: BasicInfoErrors = {};
  const trimmedName = draft.name.trim();
  const trimmedSummary = draft.summary.trim();

  if (!trimmedName) {
    errors.name = '请输入能力名称（2–16 字）';
  } else if (trimmedName.length < 2 || trimmedName.length > 16) {
    errors.name = `名称需为 2–16 字，当前 ${trimmedName.length} 字`;
  }

  if (!trimmedSummary) {
    errors.summary = '请输入一句话简介（4–40 字）';
  } else if (trimmedSummary.length < 4 || trimmedSummary.length > 40) {
    errors.summary = `简介需为 4–40 字，当前 ${trimmedSummary.length} 字`;
  }

  return errors;
}

/**
 * 发布前 4 项门禁体检
 */
export function evaluatePublishGate(
  draft: CapabilityDraft,
  jsonResult: JsonParseResult,
  sandboxHealthy: boolean
): GateCheckItem[] {
  const basicErrors = validateBasicInfo(draft);
  const hasBasicErrors = Boolean(basicErrors.name || basicErrors.summary || !draft.zone || !draft.themeColor);
  const firstBasicField = basicErrors.name ? 'field-name' : 'field-summary';
  const basicReason = basicErrors.name || basicErrors.summary || '请完善分区与主题色';

  const validWakeWords = draft.wakeWords.filter((w) => w.trim().length > 0);
  const wakeWordsPassed = validWakeWords.length >= 1;

  return [
    {
      id: 'gate-basic',
      label: '基础信息完整',
      passed: !hasBasicErrors,
      step: 1,
      fieldId: firstBasicField,
      reason: hasBasicErrors ? basicReason : '名称、简介、分区与主题色已就绪',
    },
    {
      id: 'gate-wake-words',
      label: '自然语言唤醒词已配置',
      passed: wakeWordsPassed,
      step: 2,
      fieldId: 'field-wake-words',
      reason: wakeWordsPassed
        ? `已配置 ${validWakeWords.length} 个唤醒词`
        : '至少需要添加 1 个自然语言唤醒词',
    },
    {
      id: 'gate-json',
      label: '玩法配置 JSON 合法且结构完整',
      passed: jsonResult.valid,
      step: 2,
      fieldId: 'field-play-config',
      reason: jsonResult.valid
        ? 'JSON 语法与玩法字段校验通过'
        : jsonResult.errorMessage || '请修正配置 JSON 语法错误',
    },
    {
      id: 'gate-sandbox',
      label: '右侧沙盒运行健康',
      passed: sandboxHealthy,
      step: 3,
      reason: sandboxHealthy ? '沙盒渲染正常，无运行时异常' : '沙盒发生渲染异常，请点击恢复后重试',
    },
  ];
}
