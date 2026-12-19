import type { SdkEventLog } from '../types/capability';

type SdkListener = (event: SdkEventLog) => void;
type ClearListener = () => void;

function formatTimestamp(date: Date): string {
  const hh = String(date.getHours()).padStart(2, '0');
  const mm = String(date.getMinutes()).padStart(2, '0');
  const ss = String(date.getSeconds()).padStart(2, '0');
  const ms = String(date.getMilliseconds()).padStart(3, '0');
  return `${hh}:${mm}:${ss}.${ms}`;
}

let eventCounter = 0;

class MockHostSdk {
  private listeners = new Set<SdkListener>();
  private clearListeners = new Set<ClearListener>();
  private history: SdkEventLog[] = [];

  emit(eventName: string, payload?: unknown): SdkEventLog {
    eventCounter += 1;
    const entry: SdkEventLog = {
      id: `sdk-${Date.now()}-${eventCounter}`,
      timestamp: formatTimestamp(new Date()),
      eventName,
      payload: payload === undefined ? null : payload,
    };
    this.history = [...this.history.slice(-99), entry];
    this.listeners.forEach((listener) => listener(entry));
    return entry;
  }

  subscribe(listener: SdkListener): () => void {
    this.listeners.add(listener);
    return () => {
      this.listeners.delete(listener);
    };
  }

  onClear(listener: ClearListener): () => void {
    this.clearListeners.add(listener);
    return () => {
      this.clearListeners.delete(listener);
    };
  }

  clear(): void {
    this.history = [];
    this.clearListeners.forEach((listener) => listener());
  }

  getHistory(): SdkEventLog[] {
    return this.history;
  }
}

export const mockHostSdk = new MockHostSdk();
