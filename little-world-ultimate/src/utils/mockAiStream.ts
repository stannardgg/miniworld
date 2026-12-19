import type { PresetTemplateId } from '../types/capability';

export interface MockStreamOptions {
  requestId: number;
  prompt: string;
  capabilityName: string;
  summary: string;
  templateId: PresetTemplateId;
  signal: AbortSignal;
  onChunk: (delta: string, accumulated: string) => void;
}

export interface MockStreamResult {
  requestId: number;
  text: string;
  durationMs: number;
  chunkCount: number;
}

function createAbortError(reason?: unknown): Error {
  const message =
    typeof reason === 'string' && reason
      ? `Stream aborted: ${reason}`
      : 'The stream request was aborted.';
  const err = new Error(message);
  err.name = 'AbortError';
  return err;
}

export function isAbortError(error: unknown): boolean {
  return error instanceof Error && error.name === 'AbortError';
}

function waitWithSignal(ms: number, signal: AbortSignal): Promise<void> {
  if (signal.aborted) {
    return Promise.reject(createAbortError(signal.reason));
  }

  return new Promise((resolve, reject) => {
    const onAbort = () => {
      clearTimeout(timer);
      reject(createAbortError(signal.reason));
    };

    const timer = setTimeout(() => {
      signal.removeEventListener('abort', onAbort);
      resolve();
    }, ms);

    signal.addEventListener('abort', onAbort, { once: true });
  });
}

function buildContextualReply(
  prompt: string,
  capabilityName: string,
  summary: string,
  templateId: PresetTemplateId,
  requestId: number
): string {
  const cleanPrompt = prompt.trim() || '给我一点灵感';
  const cleanName = capabilityName.trim() || '当前能力';

  if (templateId === 'eat_wheel') {
    const variants = [
      `收到「${cleanPrompt}」！已为你唤醒「${cleanName}」饮食决策助手：今晚推荐优先考虑热气腾腾的川味火锅或暖胃寿喜烧，如果偏好轻负担也可以试试牛油果能量碗，点开上方卡片转一转直接锁定菜单吧。`,
      `关于「${cleanPrompt}」，根据「${cleanName}」的当前菜品池分析：今天最适合犒劳自己的 TOP3 是椒麻鸡拌面、厚切三文鱼盖饭和炭烤小串。不想纠结？立即进入转盘交给命运决定！`,
      `听到你问「${cleanPrompt}」啦～「${cleanName}」建议先按当下心情二选一：想吃重口解压选重庆小面，想清淡回血选番茄肥牛锅，点击「点开立即体验」马上开转！`,
    ];
    return variants[(requestId - 1) % variants.length];
  }

  if (templateId === 'mood_capsule') {
    const variants = [
      `收到你的心声「${cleanPrompt}」。「${cleanName}」已为你调暗背景灯光并准备好了温暖女声胶囊：不必急着把所有事都一次做完，先深呼吸三次，给自己 15 秒放空的时间，你已经做得很棒了。`,
      `关于「${cleanPrompt}」，「${cleanName}」想轻轻抱抱你：情绪有起伏是很自然的事，点开上方卡片挑选此刻对应的心情胶囊，让轻柔语音陪你把紧绷的肩膀松下来。`,
      `听到「${cleanPrompt}」啦～「${cleanName}」为你生成了一条即时治愈语录：哪怕今天只完成了一件小事，也值得被温柔肯定。今晚早点休息，明天又是轻盈的新开始。`,
    ];
    return variants[(requestId - 1) % variants.length];
  }

  if (templateId === 'focus_timer') {
    const variants = [
      `收到「${cleanPrompt}」！「${cleanName}」已为你规划好轻负担心流节奏：先开启一段 25 分钟深度专注，手机调成勿扰，完成后再用 5 分钟呼吸放松回血，点开卡片即可一键计时。`,
      `关于「${cleanPrompt}」，「${cleanName}」建议采用「微启动法」：先从 15 分钟冲刺模式开始，只攻克当前最核心的一个小目标，进入状态后再顺势延续，效率会翻倍哦。`,
      `听到「${cleanPrompt}」啦～「${cleanName}」已就绪：把桌面多余标签页收起，喝一口温水，点击上方进入专注表盘（支持 60x 演示倍速快速体验打卡联动）。`,
    ];
    return variants[(requestId - 1) % variants.length];
  }

  return `收到「${cleanPrompt}」！已为你接入「${cleanName}」：${summary || '随时准备响应你的创意指令，点开上方卡片即可体验完整交互。'}`;
}

/**
 * 模拟大模型 SSE / ReadableStream 流式输出，原生支持 AbortController 中断。
 * 一旦 signal.abort() 被触发，立即清理定时器并抛出 AbortError，彻底杜绝竞态覆盖。
 */
export async function streamMockAiReply(options: MockStreamOptions): Promise<MockStreamResult> {
  const { requestId, prompt, capabilityName, summary, templateId, signal, onChunk } = options;

  if (signal.aborted) {
    throw createAbortError(signal.reason);
  }

  const startedAt = performance.now();
  const fullText = buildContextualReply(prompt, capabilityName, summary, templateId, requestId);

  // 1. 模拟首字延迟 (TTFT: 180~260ms)
  await waitWithSignal(190 + (requestId % 3) * 30, signal);

  // 2. 逐块流式吐字（每次 2~3 个字符，间隔 42~58ms，便于肉眼观察流式输出与快速连点中断）
  const chars = Array.from(fullText);
  let cursor = 0;
  let accumulated = '';
  let chunkCount = 0;

  while (cursor < chars.length) {
    if (signal.aborted) {
      throw createAbortError(signal.reason);
    }

    const step = cursor % 3 === 0 ? 3 : 2;
    const delta = chars.slice(cursor, cursor + step).join('');
    cursor += step;
    accumulated += delta;
    chunkCount += 1;

    onChunk(delta, accumulated);

    if (cursor < chars.length) {
      const delay = /[，。！？～：]/.test(delta) ? 75 : 42;
      await waitWithSignal(delay, signal);
    }
  }

  return {
    requestId,
    text: accumulated,
    durationMs: Math.round(performance.now() - startedAt),
    chunkCount,
  };
}
