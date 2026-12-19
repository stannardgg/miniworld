import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { Bookmark, Check, Headphones, Pause, Play, RotateCcw, Sparkles } from 'lucide-react';
import { mockHostSdk } from '../../../bridge/mockHostSdk';
import { MOOD_CAPSULE_DEFAULT_CONFIG } from '../../../data/presets';
import {
  playSfx,
  resolveMoodAudioUrl,
  speakCustomQuote,
  stopAudio,
  stopSpeechSynthesis,
} from '../../../utils/audioEngine';
import type { MoodCapsuleConfig, MoodCapsuleItem, SimulatorTheme } from '../../../types/capability';

interface MoodCapsuleAppProps {
  config: Record<string, unknown>;
  themeColor: string;
  theme: SimulatorTheme;
}

const WAVE_BARS = [0.45, 0.85, 0.6, 1, 0.5, 0.9, 0.65, 0.8, 0.4, 0.95, 0.55, 0.75];

export function MoodCapsuleApp({ config, themeColor, theme }: MoodCapsuleAppProps) {
  const isDark = theme === 'dark';

  const parsed = useMemo(() => {
    const raw = config as Partial<MoodCapsuleConfig>;
    const moods: MoodCapsuleItem[] =
      Array.isArray(raw.moods) && raw.moods.length >= 2
        ? raw.moods.map((m, idx) => ({
            id: m?.id || `mood-${idx}`,
            moodKey: m?.moodKey || 'calm',
            label: m?.label || `心情 ${idx + 1}`,
            shortDesc: m?.shortDesc || '点开拆封今日语录',
            quote: m?.quote || '你已经做得很好了，记得温柔对待自己。',
            durationSec: typeof m?.durationSec === 'number' && m.durationSec > 0 ? m.durationSec : 16,
            accent:
              m?.accent ||
              MOOD_CAPSULE_DEFAULT_CONFIG.moods[idx % MOOD_CAPSULE_DEFAULT_CONFIG.moods.length].accent,
          }))
        : MOOD_CAPSULE_DEFAULT_CONFIG.moods;

    return {
      ambientTitle: raw.ambientTitle || MOOD_CAPSULE_DEFAULT_CONFIG.ambientTitle,
      voiceLabel: raw.voiceLabel || MOOD_CAPSULE_DEFAULT_CONFIG.voiceLabel,
      voiceId: raw.voiceId || MOOD_CAPSULE_DEFAULT_CONFIG.voiceId,
      moods,
    };
  }, [config]);

  const [selectedMoodId, setSelectedMoodId] = useState<string | null>(null);
  const [isPlaying, setIsPlaying] = useState(false);
  const [progress, setProgress] = useState(0);
  const [audioDurationSec, setAudioDurationSec] = useState<number | null>(null);
  const [collectedIds, setCollectedIds] = useState<string[]>([]);

  const audioRef = useRef<HTMLAudioElement | null>(null);
  const loadedUrlRef = useRef<string | null>(null);
  const isTtsModeRef = useRef(false);

  const activeMood = useMemo(
    () => parsed.moods.find((m) => m.id === selectedMoodId) ?? null,
    [parsed.moods, selectedMoodId]
  );

  const stopPlayback = useCallback(() => {
    stopAudio(audioRef.current);
    audioRef.current = null;
    loadedUrlRef.current = null;
    isTtsModeRef.current = false;
    stopSpeechSynthesis();
    setIsPlaying(false);
  }, []);

  // 组件卸载时停止所有语音播放
  useEffect(() => {
    return () => {
      stopAudio(audioRef.current);
      audioRef.current = null;
      stopSpeechSynthesis();
    };
  }, []);

  // 当使用浏览器 Web Speech TTS 朗读自定义修改后的文案时，用定时器同步进度条
  useEffect(() => {
    if (!isPlaying || !activeMood || !isTtsModeRef.current) return;
    const stepMs = 100;
    const totalMs = Math.max(4, activeMood.durationSec) * 1000;
    const timer = setInterval(() => {
      setProgress((prev) => {
        const next = prev + (stepMs / totalMs) * 100;
        if (next >= 99) {
          return 99;
        }
        return next;
      });
    }, stepMs);
    return () => clearInterval(timer);
  }, [isPlaying, activeMood]);

  const handleSelectMood = (mood: MoodCapsuleItem) => {
    stopPlayback();
    setSelectedMoodId(mood.id);
    setProgress(0);
    setAudioDurationSec(null);
    mockHostSdk.emit('setMood', mood.moodKey);
  };

  const handleTogglePlay = () => {
    if (!activeMood) return;

    // 暂停当前播放
    if (isPlaying) {
      if (audioRef.current && !isTtsModeRef.current) {
        audioRef.current.pause();
      } else {
        stopSpeechSynthesis();
      }
      setIsPlaying(false);
      return;
    }

    const mp3Url = resolveMoodAudioUrl(activeMood.id, activeMood.quote);

    if (mp3Url) {
      isTtsModeRef.current = false;
      stopSpeechSynthesis();

      // 复用当前音频实例以支持暂停后断点续播；若已播完或切换了音频则重新创建
      let audio = audioRef.current;
      if (!audio || loadedUrlRef.current !== mp3Url) {
        stopAudio(audio);
        audio = new Audio(mp3Url);
        audio.preload = 'auto';
        audioRef.current = audio;
        loadedUrlRef.current = mp3Url;

        audio.addEventListener('loadedmetadata', () => {
          if (audio && Number.isFinite(audio.duration) && audio.duration > 0) {
            setAudioDurationSec(Math.round(audio.duration));
          }
        });
        audio.addEventListener('timeupdate', () => {
          if (audio && Number.isFinite(audio.duration) && audio.duration > 0) {
            setProgress(Math.min(100, (audio.currentTime / audio.duration) * 100));
          }
        });
        audio.addEventListener('ended', () => {
          setProgress(100);
          setIsPlaying(false);
        });
        audio.addEventListener('error', () => {
          setIsPlaying(false);
        });
      }

      if (progress >= 100 || (audio.duration > 0 && audio.currentTime >= audio.duration - 0.05)) {
        audio.currentTime = 0;
        setProgress(0);
      }

      setIsPlaying(true);
      const playPromise = audio.play();
      if (playPromise && typeof playPromise.catch === 'function') {
        playPromise.catch(() => {
          setIsPlaying(false);
        });
      }
    } else {
      // 用户编辑了文案或新增了自定义心情：走浏览器内置中文语音朗读
      stopAudio(audioRef.current);
      audioRef.current = null;
      loadedUrlRef.current = null;
      isTtsModeRef.current = true;
      setProgress(0);
      setIsPlaying(true);
      const started = speakCustomQuote(activeMood.quote, {
        onEnd: () => {
          setProgress(100);
          setIsPlaying(false);
        },
        onError: () => {
          setIsPlaying(false);
        },
      });
      if (!started) {
        setIsPlaying(false);
      }
    }

    mockHostSdk.emit('playVoice', {
      mood: activeMood.moodKey,
      voice: parsed.voiceId,
      text: activeMood.quote,
    });
  };

  const handleCollect = () => {
    if (!activeMood || collectedIds.includes(activeMood.id)) return;
    setCollectedIds((prev) => [...prev, activeMood.id]);
    playSfx('capsule-collect', { volume: 0.75 });
    mockHostSdk.emit('collectCapsule', {
      id: activeMood.id,
      label: activeMood.label,
    });
  };

  const totalSec = audioDurationSec ?? activeMood?.durationSec ?? 0;
  const currentSec = activeMood
    ? Math.min(totalSec, Math.round((progress / 100) * totalSec))
    : 0;

  return (
    <div className="flex h-full flex-col px-5 pb-5 pt-2">
      {/* 顶部氛围引导与音色徽标 */}
      <div className="flex items-center justify-between gap-2">
        <p className={`text-xs font-medium ${isDark ? 'text-slate-300' : 'text-slate-600'}`}>
          {parsed.ambientTitle}
        </p>
        <span
          className={`inline-flex shrink-0 items-center gap-1 rounded-full px-2.5 py-0.5 text-[10px] font-medium ${
            isDark ? 'bg-white/10 text-slate-200' : 'bg-slate-100 text-slate-600'
          }`}
        >
          <Headphones className="h-3 w-3" aria-hidden="true" />
          {parsed.voiceLabel}
        </span>
      </div>

      {/* 心情选择器 2x2 Bento 宫格 */}
      <div className="mt-3.5 grid grid-cols-2 gap-2.5">
        {parsed.moods.map((mood) => {
          const selected = mood.id === selectedMoodId;
          return (
            <motion.button
              key={mood.id}
              type="button"
              whileTap={{ scale: 0.97 }}
              onClick={() => handleSelectMood(mood)}
              style={
                selected
                  ? {
                      borderColor: mood.accent,
                      backgroundColor: isDark ? `${mood.accent}24` : `${mood.accent}12`,
                    }
                  : undefined
              }
              className={`flex flex-col items-start rounded-2xl border p-3 text-left transition ${
                selected
                  ? 'shadow-sm'
                  : isDark
                    ? 'border-white/10 bg-white/5 hover:bg-white/10'
                    : 'border-slate-200/80 bg-white hover:border-slate-300'
              }`}
            >
              <div className="flex w-full items-center justify-between">
                <span
                  className="h-2.5 w-2.5 rounded-full"
                  style={{ backgroundColor: mood.accent }}
                />
                <span className="text-[10px] tabular-nums opacity-60">
                  {mood.durationSec}s
                </span>
              </div>
              <span
                className={`mt-2 text-sm font-semibold ${
                  isDark ? 'text-white' : 'text-slate-900'
                }`}
              >
                {mood.label}
              </span>
              <span
                className={`mt-0.5 line-clamp-1 text-[11px] ${
                  isDark ? 'text-slate-400' : 'text-slate-500'
                }`}
              >
                {mood.shortDesc}
              </span>
            </motion.button>
          );
        })}
      </div>

      {/* 翻转展开的专属治愈胶囊 */}
      <div className="mt-4 flex-1">
        <AnimatePresence mode="wait">
          {activeMood ? (
            <motion.div
              key={activeMood.id}
              initial={{ opacity: 0, rotateX: -18, y: 12 }}
              animate={{ opacity: 1, rotateX: 0, y: 0 }}
              exit={{ opacity: 0, rotateX: 16, y: -8 }}
              transition={{ duration: 0.34, ease: [0.16, 1, 0.3, 1] }}
              style={{
                borderColor: `${activeMood.accent}55`,
              }}
              className={`flex h-full flex-col justify-between rounded-[24px] border p-4 ${
                isDark
                  ? 'bg-gradient-to-b from-slate-900 to-slate-900/80'
                  : 'bg-white shadow-card'
              }`}
            >
              <div>
                <div className="flex items-center justify-between">
                  <span
                    className="inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[11px] font-semibold text-white"
                    style={{ backgroundColor: activeMood.accent }}
                  >
                    <Sparkles className="h-3 w-3" aria-hidden="true" />
                    {activeMood.label} · 专属胶囊
                  </span>

                  <button
                    type="button"
                    onClick={handleCollect}
                    className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[11px] font-medium transition ${
                      collectedIds.includes(activeMood.id)
                        ? 'bg-emerald-500/15 text-emerald-600'
                        : isDark
                          ? 'bg-white/10 text-slate-200 hover:bg-white/15'
                          : 'bg-slate-100 text-slate-600 hover:bg-slate-200/80'
                    }`}
                  >
                    {collectedIds.includes(activeMood.id) ? (
                      <>
                        <Check className="h-3 w-3" aria-hidden="true" />
                        已收藏
                      </>
                    ) : (
                      <>
                        <Bookmark className="h-3 w-3" aria-hidden="true" />
                        收藏
                      </>
                    )}
                  </button>
                </div>

                <p
                  className={`mt-3 text-[13px] leading-relaxed ${
                    isDark ? 'text-slate-100' : 'text-slate-700'
                  }`}
                >
                  “{activeMood.quote}”
                </p>
              </div>

              {/* 音频声波律动与进度条 */}
              <div className="mt-4 space-y-2.5">
                <div
                  className={`flex items-center gap-3 rounded-2xl p-2.5 ${
                    isDark ? 'bg-white/5' : 'bg-slate-50'
                  }`}
                >
                  <button
                    type="button"
                    onClick={handleTogglePlay}
                    aria-label={isPlaying ? '暂停语音胶囊' : '播放语音胶囊'}
                    style={{ backgroundColor: activeMood.accent || themeColor }}
                    className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-white shadow-sm transition active:scale-95"
                  >
                    {isPlaying ? (
                      <Pause className="h-4 w-4" aria-hidden="true" />
                    ) : progress >= 100 ? (
                      <RotateCcw className="h-4 w-4" aria-hidden="true" />
                    ) : (
                      <Play className="ml-0.5 h-4 w-4" aria-hidden="true" />
                    )}
                  </button>

                  <div className="min-w-0 flex-1">
                    {/* 动态声波柱 */}
                    <div className="flex h-6 items-end gap-1">
                      {WAVE_BARS.map((heightRatio, idx) => (
                        <motion.span
                          key={idx}
                          animate={
                            isPlaying
                              ? {
                                  scaleY: [0.35, heightRatio, 0.25, heightRatio * 0.9, 0.4],
                                }
                              : { scaleY: 0.3 }
                          }
                          transition={
                            isPlaying
                              ? {
                                  repeat: Infinity,
                                  duration: 0.75 + (idx % 4) * 0.14,
                                  ease: 'easeInOut',
                                }
                              : { duration: 0.2 }
                          }
                          style={{
                            backgroundColor: activeMood.accent,
                            transformOrigin: 'bottom',
                          }}
                          className="h-full w-1 rounded-full opacity-85"
                        />
                      ))}
                    </div>

                    {/* 进度条 */}
                    <div className="mt-1.5 flex items-center gap-2">
                      <div
                        className={`h-1 flex-1 overflow-hidden rounded-full ${
                          isDark ? 'bg-white/10' : 'bg-slate-200'
                        }`}
                      >
                        <div
                          className="h-full rounded-full transition-all duration-100"
                          style={{
                            width: `${progress}%`,
                            backgroundColor: activeMood.accent,
                          }}
                        />
                      </div>
                      <span
                        className={`text-[10px] tabular-nums ${
                          isDark ? 'text-slate-400' : 'text-slate-500'
                        }`}
                      >
                        0:{String(currentSec).padStart(2, '0')} / 0:
                        {String(totalSec).padStart(2, '0')}
                      </span>
                    </div>
                  </div>
                </div>
              </div>
            </motion.div>
          ) : (
            <motion.div
              key="empty-capsule"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              className={`flex h-full flex-col items-center justify-center rounded-[24px] border border-dashed p-5 text-center ${
                isDark
                  ? 'border-white/15 bg-white/[0.02] text-slate-400'
                  : 'border-slate-200 bg-white/70 text-slate-500'
              }`}
            >
              <Headphones className="mb-2 h-6 w-6 opacity-60" aria-hidden="true" />
              <p className="text-xs font-medium">点选上方任意一种心情</p>
              <p className="mt-1 text-[11px] opacity-75">
                拆开你的专属治愈语录，并试听语音胶囊
              </p>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
}
