import { useCallback, useEffect, useImperativeHandle, useRef, useState, forwardRef } from 'react';
import { RefreshCw, Send, ShieldAlert, Sparkles, Square, Zap } from 'lucide-react';
import { mockHostSdk } from '../../bridge/mockHostSdk';
import { useWorkbenchStore } from '../../store/useWorkbenchStore';
import { isAbortError, streamMockAiReply } from '../../utils/mockAiStream';

export interface AiStreamPanelHandle {
  triggerPrompt: (prompt: string) => void;
}

type StreamStatus = 'idle' | 'streaming' | 'done' | 'aborted';

export const AiStreamPanel = forwardRef<AiStreamPanelHandle>(function AiStreamPanel(_props, ref) {
  const draft = useWorkbenchStore((s) => s.draft);
  const simulatorTheme = useWorkbenchStore((s) => s.simulatorTheme);
  const isDark = simulatorTheme === 'dark';

  const [status, setStatus] = useState<StreamStatus>('idle');
  const [activePrompt, setActivePrompt] = useState<string>('');
  const [output, setOutput] = useState<string>('');
  const [customInput, setCustomInput] = useState<string>('');
  const [activeRequestId, setActiveRequestId] = useState<number>(0);
  const [abortedCount, setAbortedCount] = useState<number>(0);
  const [lastAbortedId, setLastAbortedId] = useState<number | null>(null);

  const controllerRef = useRef<AbortController | null>(null);
  const requestSeqRef = useRef<number>(0);
  const activeRequestIdRef = useRef<number>(0);
  const outputRef = useRef<string>('');

  const abortInFlight = useCallback(
    (reason: 'superseded_by_new_request' | 'user_cancelled' | 'context_reset', nextRequestId?: number) => {
      const currentController = controllerRef.current;
      if (!currentController || currentController.signal.aborted) {
        return false;
      }

      const abortedId = activeRequestIdRef.current;
      const receivedChars = outputRef.current.length;
      currentController.abort(reason);
      controllerRef.current = null;

      if (reason !== 'context_reset') {
        setAbortedCount((count) => count + 1);
        setLastAbortedId(abortedId);
        mockHostSdk.emit('aiStreamAbort', {
          abortedRequestId: abortedId,
          nextRequestId: nextRequestId ?? null,
          reason,
          receivedChars,
        });
      }

      return true;
    },
    []
  );

  const triggerPrompt = useCallback(
    (rawPrompt: string) => {
      const prompt = rawPrompt.trim() || draft.wakeWords[0] || '帮我快速推荐一个玩法';
      const nextRequestId = requestSeqRef.current + 1;
      requestSeqRef.current = nextRequestId;

      // 快速连点时立即通过 AbortController 中断未完成的旧请求
      abortInFlight('superseded_by_new_request', nextRequestId);

      const controller = new AbortController();
      controllerRef.current = controller;
      activeRequestIdRef.current = nextRequestId;
      outputRef.current = '';

      setActiveRequestId(nextRequestId);
      setActivePrompt(prompt);
      setOutput('');
      setStatus('streaming');

      mockHostSdk.emit('aiStreamStart', {
        requestId: nextRequestId,
        prompt,
        capability: draft.name.trim() || '未命名能力',
      });

      streamMockAiReply({
        requestId: nextRequestId,
        prompt,
        capabilityName: draft.name,
        summary: draft.summary,
        templateId: draft.templateId,
        signal: controller.signal,
        onChunk: (_delta, accumulated) => {
          if (activeRequestIdRef.current !== nextRequestId || controller.signal.aborted) {
            return;
          }
          outputRef.current = accumulated;
          setOutput(accumulated);
        },
      })
        .then((result) => {
          if (activeRequestIdRef.current !== nextRequestId || controller.signal.aborted) {
            return;
          }
          controllerRef.current = null;
          setStatus('done');
          mockHostSdk.emit('aiStreamDone', {
            requestId: result.requestId,
            totalChars: result.text.length,
            durationMs: result.durationMs,
            chunkCount: result.chunkCount,
          });
        })
        .catch((error: unknown) => {
          if (isAbortError(error)) {
            if (activeRequestIdRef.current === nextRequestId) {
              setStatus('aborted');
            }
            return;
          }
          if (activeRequestIdRef.current === nextRequestId) {
            setStatus('aborted');
          }
        });
    },
    [abortInFlight, draft.name, draft.summary, draft.templateId, draft.wakeWords]
  );

  useImperativeHandle(
    ref,
    () => ({
      triggerPrompt,
    }),
    [triggerPrompt]
  );

  // 切换模板或卸载组件时主动中断旧流，防止内存泄漏与状态污染
  useEffect(() => {
    return () => {
      abortInFlight('context_reset');
    };
  }, [abortInFlight, draft.id, draft.templateId]);

  // 切换能力模板时重置展示状态
  useEffect(() => {
    setStatus('idle');
    setActivePrompt('');
    setOutput('');
    setLastAbortedId(null);
    outputRef.current = '';
  }, [draft.id, draft.templateId]);

  const handleManualStop = () => {
    if (abortInFlight('user_cancelled')) {
      setStatus('aborted');
    }
  };

  const handleQuickReplay = () => {
    const fallbackPrompts =
      draft.wakeWords.length > 0
        ? draft.wakeWords
        : ['帮我推荐一下', '换个灵感试试', '再来一条建议'];
    const nextPrompt = fallbackPrompts[requestSeqRef.current % fallbackPrompts.length];
    triggerPrompt(nextPrompt);
  };

  const handleSubmitCustom = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = customInput.trim();
    if (!trimmed) {
      handleQuickReplay();
      return;
    }
    triggerPrompt(trimmed);
    setCustomInput('');
  };

  return (
    <div
      className={`mt-3.5 rounded-[22px] border p-3.5 transition-colors ${
        isDark
          ? 'border-white/10 bg-slate-900/90 text-slate-100'
          : 'border-slate-200/80 bg-white text-slate-800 shadow-sm'
      }`}
    >
      {/* 顶栏：标题 + 请求状态 + 中断计数 */}
      <div className="flex items-center justify-between gap-2">
        <div className="flex min-w-0 items-center gap-1.5">
          <Sparkles className="h-3.5 w-3.5 shrink-0" style={{ color: draft.themeColor }} aria-hidden="true" />
          <span className={`truncate text-xs font-semibold ${isDark ? 'text-white' : 'text-slate-900'}`}>
            AI 模拟流式回复
          </span>
        </div>

        <div className="flex shrink-0 items-center gap-1.5">
          {abortedCount > 0 && (
            <span
              className={`inline-flex items-center gap-0.5 rounded-full px-2 py-0.5 font-mono text-[10px] font-semibold tabular-nums ${
                isDark
                  ? 'bg-amber-500/20 text-amber-300'
                  : 'bg-amber-50 text-amber-700 ring-1 ring-amber-200/80'
              }`}
              title="快速连点或手动停止时通过 AbortController 中断旧请求的累计次数"
            >
              <Zap className="h-2.5 w-2.5" aria-hidden="true" />
              中断 {abortedCount}
            </span>
          )}

          <span
            className={`rounded-full px-2 py-0.5 font-mono text-[10px] font-medium tabular-nums ${
              status === 'streaming'
                ? 'bg-sky-500/15 text-sky-500'
                : status === 'done'
                  ? 'bg-emerald-500/15 text-emerald-600 dark:text-emerald-400'
                  : status === 'aborted'
                    ? 'bg-rose-500/15 text-rose-500'
                    : isDark
                      ? 'bg-white/10 text-slate-400'
                      : 'bg-slate-100 text-slate-500'
            }`}
          >
            {status === 'streaming'
              ? `流式 #${activeRequestId}`
              : status === 'done'
                ? `完成 #${activeRequestId}`
                : status === 'aborted'
                  ? `已停 #${activeRequestId}`
                  : '待触发'}
          </span>
        </div>
      </div>

      {/* 中断旧请求提示条 */}
      {lastAbortedId !== null && status === 'streaming' && (
        <div
          className={`mt-2 flex items-center gap-1.5 rounded-xl px-2.5 py-1 text-[10px] font-medium ${
            isDark
              ? 'bg-amber-500/15 text-amber-300'
              : 'bg-amber-50 text-amber-700'
          }`}
        >
          <ShieldAlert className="h-3 w-3 shrink-0" aria-hidden="true" />
          <span className="truncate">
            AbortController 已中断旧请求 #{lastAbortedId}，正流式响应 #{activeRequestId}
          </span>
        </div>
      )}

      {/* 流式输出内容区 */}
      <div
        aria-live="polite"
        className={`mt-2.5 min-h-[68px] rounded-2xl p-2.5 text-[12px] leading-relaxed ${
          isDark ? 'bg-white/[0.04] text-slate-200' : 'bg-slate-50 text-slate-700'
        }`}
      >
        {status === 'idle' ? (
          <p className={`text-[11px] ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>
            点击上方任意唤醒词或下方「连点试流」，即可体验逐字流式回复；连续快速点击将自动调用{' '}
            <code className="rounded bg-black/5 px-1 py-0.5 font-mono text-[10px] dark:bg-white/10">
              AbortController.abort()
            </code>{' '}
            中断旧请求。
          </p>
        ) : (
          <div>
            {activePrompt && (
              <div
                className={`mb-1 flex items-center gap-1 text-[10px] font-medium ${
                  isDark ? 'text-slate-400' : 'text-slate-500'
                }`}
              >
                <span className="truncate">问：「{activePrompt}」</span>
              </div>
            )}
            <p className="whitespace-pre-wrap break-words">
              {output || (
                <span className={isDark ? 'text-slate-400' : 'text-slate-400'}>
                  正在建立流式连接...
                </span>
              )}
              {status === 'streaming' && (
                <span
                  aria-hidden="true"
                  className="ml-0.5 inline-block h-3.5 w-1.5 animate-pulse rounded-sm align-middle"
                  style={{ backgroundColor: draft.themeColor }}
                />
              )}
            </p>
          </div>
        )}
      </div>

      {/* 交互操作区：自定义输入 + 快速连点按钮 + 停止按钮 */}
      <form onSubmit={handleSubmitCustom} className="mt-2.5 flex items-center gap-1.5">
        <input
          type="text"
          value={customInput}
          onChange={(e) => setCustomInput(e.target.value)}
          placeholder="输入问题，或连点右侧按钮..."
          aria-label="输入模拟流式对话指令"
          className={`min-w-0 flex-1 rounded-xl border px-2.5 py-1.5 text-[11px] outline-none transition ${
            isDark
              ? 'border-white/10 bg-white/5 text-white placeholder:text-slate-500 focus:border-white/25'
              : 'border-slate-200 bg-slate-50 text-slate-900 placeholder:text-slate-400 focus:border-slate-400 focus:bg-white'
          }`}
        />

        <button
          type="button"
          onClick={handleQuickReplay}
          title="连续快速点击可验证 AbortController 立即中断旧请求"
          className={`inline-flex shrink-0 items-center gap-1 rounded-xl px-2.5 py-1.5 text-[11px] font-semibold transition active:scale-95 ${
            isDark
              ? 'bg-white/10 text-slate-100 hover:bg-white/15'
              : 'bg-slate-100 text-slate-700 hover:bg-slate-200/80'
          }`}
        >
          <RefreshCw className={`h-3 w-3 ${status === 'streaming' ? 'animate-spin' : ''}`} aria-hidden="true" />
          <span>连点试流</span>
        </button>

        {status === 'streaming' ? (
          <button
            type="button"
            onClick={handleManualStop}
            aria-label="中断当前流式请求"
            className="inline-flex shrink-0 items-center gap-1 rounded-xl bg-rose-500 px-2.5 py-1.5 text-[11px] font-semibold text-white shadow-sm transition hover:bg-rose-600 active:scale-95"
          >
            <Square className="h-3 w-3 fill-current" aria-hidden="true" />
            <span>中断</span>
          </button>
        ) : (
          <button
            type="submit"
            aria-label="发送流式请求"
            style={{ backgroundColor: draft.themeColor }}
            className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-xl text-white shadow-sm transition hover:brightness-95 active:scale-95"
          >
            <Send className="h-3.5 w-3.5" aria-hidden="true" />
          </button>
        )}
      </form>
    </div>
  );
});
