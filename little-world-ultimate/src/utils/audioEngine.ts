import { MOOD_CAPSULE_DEFAULT_CONFIG } from '../data/presets';

export type SfxName =
  | 'wheel-spin'
  | 'wheel-win'
  | 'wheel-confirm'
  | 'wheel-tick'
  | 'capsule-collect';

const AUDIO_BASE = `${import.meta.env.BASE_URL}audio`;

const DEFAULT_MOOD_AUDIO_MAP: Record<string, { url: string; defaultQuote: string }> =
  MOOD_CAPSULE_DEFAULT_CONFIG.moods.reduce(
    (acc, item) => {
      acc[item.id] = {
        url: `${AUDIO_BASE}/mood-${item.id}.mp3?v=2`,
        defaultQuote: item.quote,
      };
      return acc;
    },
    {} as Record<string, { url: string; defaultQuote: string }>
  );

const SFX_VERSION = 'v=4';

let wheelAudioCtx: AudioContext | null = null;
let wheelTickBuffer: AudioBuffer | null = null;
let wheelTickLoading: Promise<void> | null = null;

function getAudioContext(): AudioContext | null {
  if (typeof window === 'undefined') return null;
  const AudioCtx =
    window.AudioContext ||
    (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!AudioCtx) return null;
  if (!wheelAudioCtx) {
    wheelAudioCtx = new AudioCtx();
  }
  if (wheelAudioCtx.state === 'suspended') {
    wheelAudioCtx.resume().catch(() => {});
  }
  return wheelAudioCtx;
}

/**
 * 预加载并解码转盘拨片音效到 Web Audio 缓冲区，确保每次过格零延迟同步发声
 */
export function preloadWheelTick(): void {
  const ctx = getAudioContext();
  if (!ctx || wheelTickBuffer || wheelTickLoading) return;
  wheelTickLoading = fetch(`${AUDIO_BASE}/wheel-tick.mp3?${SFX_VERSION}`)
    .then((res) => res.arrayBuffer())
    .then((buf) => ctx.decodeAudioData(buf))
    .then((decoded) => {
      wheelTickBuffer = decoded;
    })
    .catch(() => {
      wheelTickLoading = null;
    });
}

/**
 * 在转盘经过每个扇区分界线时即时触发一次拨片音
 * @param speedRatio 当前转速比例 (0 ~ 1)，转速越慢音调略微沉稳、音量自然收束
 */
export function playWheelTick(speedRatio = 0.5): void {
  const ctx = getAudioContext();
  if (ctx && wheelTickBuffer) {
    try {
      const source = ctx.createBufferSource();
      const gain = ctx.createGain();
      source.buffer = wheelTickBuffer;
      const clamped = Math.min(1, Math.max(0, speedRatio));
      source.playbackRate.value = 0.93 + clamped * 0.14;
      gain.gain.value = 0.62 + clamped * 0.24;
      source.connect(gain);
      gain.connect(ctx.destination);
      source.start(0);
      return;
    } catch {
      // fallback below
    }
  }
  playSfx('wheel-tick', { playbackRate: 0.95 + speedRatio * 0.12, volume: 0.72 });
}

/**
 * 播放短音效（转盘旋转、中奖庆祝、确认、收藏等）
 * 返回对应的 HTMLAudioElement 以便调用方按需提前停止
 */
export function playSfx(
  name: SfxName,
  options?: { playbackRate?: number; volume?: number }
): HTMLAudioElement | null {
  if (typeof window === 'undefined' || typeof Audio === 'undefined') {
    return null;
  }
  try {
    const audio = new Audio(`${AUDIO_BASE}/${name}.mp3?${SFX_VERSION}`);
    audio.preload = 'auto';
    audio.volume = options?.volume ?? 0.9;
    if (options?.playbackRate && Number.isFinite(options.playbackRate)) {
      audio.playbackRate = Math.min(2, Math.max(0.5, options.playbackRate));
    }
    const playPromise = audio.play();
    if (playPromise && typeof playPromise.catch === 'function') {
      playPromise.catch(() => {
        // 浏览器自动播放限制或快速切换时静默忽略
      });
    }
    return audio;
  } catch {
    return null;
  }
}

export function stopAudio(audio: HTMLAudioElement | null | undefined): void {
  if (!audio) return;
  try {
    audio.pause();
    audio.currentTime = 0;
  } catch {
    // ignore
  }
}

/**
 * 判断某个心情胶囊是否可以直接使用预生成的 MP3 语音素材
 * 当用户未修改默认文案时返回对应音频 URL；修改过文案或新增心情时返回 null（走 Web Speech 实时朗读）
 */
export function resolveMoodAudioUrl(moodId: string, quote: string): string | null {
  const entry = DEFAULT_MOOD_AUDIO_MAP[moodId];
  if (!entry) return null;
  if (quote.trim() !== entry.defaultQuote.trim()) return null;
  return entry.url;
}

/**
 * 使用浏览器内置 Web Speech API 朗读用户自定义/修改后的中文语录
 */
export function speakCustomQuote(
  text: string,
  callbacks?: { onEnd?: () => void; onError?: () => void }
): boolean {
  if (typeof window === 'undefined' || !('speechSynthesis' in window)) {
    return false;
  }
  try {
    window.speechSynthesis.cancel();
    const utterance = new SpeechSynthesisUtterance(text);
    utterance.lang = 'zh-CN';
    utterance.rate = 0.95;
    utterance.pitch = 1.02;

    const voices = window.speechSynthesis.getVoices();
    const zhVoice =
      voices.find((v) => /tingting|meijia|sinji|xiaoxiao|zh[-_]cn/i.test(`${v.name} ${v.lang}`)) ??
      voices.find((v) => v.lang.toLowerCase().startsWith('zh'));
    if (zhVoice) {
      utterance.voice = zhVoice;
    }

    utterance.onend = () => callbacks?.onEnd?.();
    utterance.onerror = () => callbacks?.onError?.();

    window.speechSynthesis.speak(utterance);
    return true;
  } catch {
    return false;
  }
}

export function stopSpeechSynthesis(): void {
  if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
    try {
      window.speechSynthesis.cancel();
    } catch {
      // ignore
    }
  }
}

/**
 * 使用 Web Audio API 合成柔和的专注钟提示音（零外置音频依赖）
 */
export function playFocusChime(kind: 'start' | 'pause' | 'complete'): void {
  const ctx = getAudioContext();
  if (!ctx) return;

  try {
    const now = ctx.currentTime;
    const notes: Array<{ freq: number; offset: number; duration: number; gain: number }> =
      kind === 'start'
        ? [
            { freq: 523.25, offset: 0, duration: 0.22, gain: 0.14 },
            { freq: 659.25, offset: 0.1, duration: 0.34, gain: 0.14 },
          ]
        : kind === 'pause'
          ? [{ freq: 440, offset: 0, duration: 0.18, gain: 0.1 }]
          : [
              { freq: 523.25, offset: 0, duration: 0.35, gain: 0.15 },
              { freq: 659.25, offset: 0.11, duration: 0.38, gain: 0.14 },
              { freq: 783.99, offset: 0.22, duration: 0.42, gain: 0.14 },
              { freq: 1046.5, offset: 0.34, duration: 0.65, gain: 0.16 },
            ];

    notes.forEach(({ freq, offset, duration, gain }) => {
      const osc = ctx.createOscillator();
      const gainNode = ctx.createGain();
      osc.type = kind === 'complete' ? 'sine' : 'triangle';
      osc.frequency.setValueAtTime(freq, now + offset);

      gainNode.gain.setValueAtTime(0.0001, now + offset);
      gainNode.gain.exponentialRampToValueAtTime(gain, now + offset + 0.02);
      gainNode.gain.exponentialRampToValueAtTime(0.0001, now + offset + duration);

      osc.connect(gainNode);
      gainNode.connect(ctx.destination);
      osc.start(now + offset);
      osc.stop(now + offset + duration + 0.03);
    });
  } catch {
    // ignore audio synth errors
  }
}
