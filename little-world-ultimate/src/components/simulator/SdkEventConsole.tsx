import { useEffect, useRef, useState } from 'react';
import { ChevronDown, ChevronRight, Terminal, Trash2 } from 'lucide-react';
import { useWorkbenchStore } from '../../store/useWorkbenchStore';

const EVENT_COLOR_MAP: Record<string, string> = {
  setMood: 'text-violet-400',
  playVoice: 'text-sky-400',
  playSound: 'text-amber-400',
  confirmChoice: 'text-emerald-400',
  collectCapsule: 'text-rose-400',
  publishCapability: 'text-emerald-300',
  openCapability: 'text-cyan-300',
  aiStreamStart: 'text-sky-300',
  aiStreamAbort: 'text-amber-300',
  aiStreamDone: 'text-emerald-300',
};

function formatPayloadPreview(payload: unknown): string {
  if (payload === null || payload === undefined) return '';
  if (typeof payload === 'string') return `'${payload}'`;
  try {
    const str = JSON.stringify(payload);
    return str.length > 52 ? `${str.slice(0, 52)}…` : str;
  } catch {
    return String(payload);
  }
}

export function SdkEventConsole() {
  const sdkLogs = useWorkbenchStore((s) => s.sdkLogs);
  const clearSdkLogs = useWorkbenchStore((s) => s.clearSdkLogs);

  const [expanded, setExpanded] = useState(true);
  const [openLogId, setOpenLogId] = useState<string | null>(null);
  const [latestFlashId, setLatestFlashId] = useState<string | null>(null);
  const listRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (sdkLogs.length === 0) return;
    const latest = sdkLogs[sdkLogs.length - 1];
    setLatestFlashId(latest.id);
    if (listRef.current) {
      listRef.current.scrollTop = listRef.current.scrollHeight;
    }
    const timer = setTimeout(() => {
      setLatestFlashId((prev) => (prev === latest.id ? null : prev));
    }, 900);
    return () => clearTimeout(timer);
  }, [sdkLogs]);

  return (
    <section
      aria-label="宿主 SDK 事件监听台"
      className="w-full overflow-hidden rounded-2xl border border-slate-800 bg-[#0D1321] text-slate-200 shadow-lg"
    >
      {/* 顶栏 */}
      <div className="flex items-center justify-between border-b border-slate-800/90 px-3.5 py-2">
        <button
          type="button"
          onClick={() => setExpanded((prev) => !prev)}
          className="inline-flex items-center gap-2 text-xs font-medium text-slate-200 transition hover:text-white focus:outline-none"
        >
          {expanded ? (
            <ChevronDown className="h-3.5 w-3.5 text-slate-400" aria-hidden="true" />
          ) : (
            <ChevronRight className="h-3.5 w-3.5 text-slate-400" aria-hidden="true" />
          )}
          <Terminal className="h-3.5 w-3.5 text-emerald-400" aria-hidden="true" />
          <span>Host SDK Actions</span>
          <span className="rounded-full bg-slate-800 px-2 py-0.5 font-mono text-[10px] tabular-nums text-slate-300">
            {sdkLogs.length}
          </span>
        </button>

        <button
          type="button"
          disabled={sdkLogs.length === 0}
          onClick={() => {
            clearSdkLogs();
            setOpenLogId(null);
          }}
          className="inline-flex items-center gap-1 rounded-lg px-2 py-1 text-[11px] font-medium text-slate-400 transition hover:bg-slate-800 hover:text-slate-200 disabled:cursor-not-allowed disabled:opacity-40"
        >
          <Trash2 className="h-3 w-3" aria-hidden="true" />
          一键清空
        </button>
      </div>

      {/* 事件流列表 */}
      {expanded && (
        <div
          ref={listRef}
          className="max-h-[112px] min-h-[56px] overflow-y-auto px-2.5 py-1.5 font-mono text-[11px] xl:max-h-[136px]"
        >
          {sdkLogs.length === 0 ? (
            <div className="flex h-[44px] items-center justify-center text-slate-500">
              点击手机框内任意互动按钮，实时监听 mockHostSdk.emit(...) 事件流
            </div>
          ) : (
            <ul className="space-y-1" role="list">
              {sdkLogs.map((log) => {
                const isOpen = openLogId === log.id;
                const isFlashing = latestFlashId === log.id;
                const colorClass = EVENT_COLOR_MAP[log.eventName] ?? 'text-sky-300';

                return (
                  <li
                    key={log.id}
                    className={`rounded-lg border transition-colors duration-300 ${
                      isFlashing
                        ? 'border-emerald-500/40 bg-emerald-500/10'
                        : 'border-transparent hover:bg-white/[0.04]'
                    }`}
                  >
                    <button
                      type="button"
                      onClick={() => setOpenLogId(isOpen ? null : log.id)}
                      className="flex w-full items-center gap-2 px-2 py-1 text-left focus:outline-none"
                    >
                      <span className="shrink-0 tabular-nums text-slate-500">
                        [{log.timestamp}]
                      </span>
                      <span className="truncate">
                        <span className="text-slate-400">emit(</span>
                        <span className={`font-semibold ${colorClass}`}>
                          &apos;{log.eventName}&apos;
                        </span>
                        {log.payload !== null && (
                          <>
                            <span className="text-slate-500">, </span>
                            <span className="text-slate-300">
                              {formatPayloadPreview(log.payload)}
                            </span>
                          </>
                        )}
                        <span className="text-slate-400">)</span>
                      </span>
                    </button>

                    {isOpen && log.payload !== null && (
                      <pre className="mx-2 mb-1.5 overflow-x-auto rounded-md bg-slate-950/80 p-2 text-[10px] leading-relaxed text-slate-300">
                        {JSON.stringify(log.payload, null, 2)}
                      </pre>
                    )}
                  </li>
                );
              })}
            </ul>
          )}
        </div>
      )}
    </section>
  );
}
