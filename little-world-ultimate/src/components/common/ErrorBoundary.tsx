import { Component, type ErrorInfo, type ReactNode } from 'react';
import { AlertTriangle, RotateCcw } from 'lucide-react';

interface ErrorBoundaryProps {
  children: ReactNode;
  scope?: 'global' | 'sandbox';
  onErrorChange?: (hasError: boolean) => void;
  resetKey?: string | number;
}

interface ErrorBoundaryState {
  hasError: boolean;
  errorMessage: string;
}

export class ErrorBoundary extends Component<ErrorBoundaryProps, ErrorBoundaryState> {
  constructor(props: ErrorBoundaryProps) {
    super(props);
    this.state = { hasError: false, errorMessage: '' };
  }

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return {
      hasError: true,
      errorMessage: error.message || '组件渲染出现未知异常',
    };
  }

  componentDidCatch(error: Error, info: ErrorInfo): void {
    console.error(`[ErrorBoundary:${this.props.scope ?? 'global'}]`, error, info.componentStack);
    this.props.onErrorChange?.(true);
  }

  componentDidUpdate(prevProps: ErrorBoundaryProps): void {
    if (this.state.hasError && prevProps.resetKey !== this.props.resetKey) {
      this.setState({ hasError: false, errorMessage: '' });
      this.props.onErrorChange?.(false);
    }
  }

  handleRecover = (): void => {
    this.setState({ hasError: false, errorMessage: '' });
    this.props.onErrorChange?.(false);
  };

  render(): ReactNode {
    if (!this.state.hasError) {
      return this.props.children;
    }

    const isSandbox = this.props.scope === 'sandbox';

    if (isSandbox) {
      return (
        <div
          role="alert"
          className="flex h-full flex-col items-center justify-center px-6 text-center"
        >
          <div className="mb-4 flex h-12 w-12 items-center justify-center rounded-2xl bg-amber-500/15 text-amber-500">
            <AlertTriangle className="h-6 w-6" aria-hidden="true" />
          </div>
          <h3 className="text-base font-semibold text-current">预览沙盒已自动隔离异常</h3>
          <p className="mt-1.5 max-w-[240px] text-xs leading-relaxed opacity-75">
            {this.state.errorMessage}
          </p>
          <button
            type="button"
            onClick={this.handleRecover}
            className="mt-5 inline-flex items-center gap-1.5 rounded-full bg-slate-900 px-4 py-2 text-xs font-medium text-white shadow-sm transition hover:bg-slate-800 focus:outline-none focus-visible:ring-2 focus-visible:ring-slate-900 focus-visible:ring-offset-2"
          >
            <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
            恢复沙盒预览
          </button>
        </div>
      );
    }

    return (
      <div
        role="alert"
        className="flex min-h-screen items-center justify-center bg-canvas p-6"
      >
        <div className="w-full max-w-md rounded-3xl border border-slate-200/80 bg-white p-8 text-center shadow-card">
          <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-2xl bg-rose-50 text-rose-600">
            <AlertTriangle className="h-6 w-6" aria-hidden="true" />
          </div>
          <h2 className="text-lg font-semibold text-ink">工作台遇到了一个小插曲</h2>
          <p className="mt-2 text-sm leading-relaxed text-ink-secondary">
            错误已被安全捕获，不会影响你的浏览器。你可以点击下方按钮立即恢复工作台。
          </p>
          <p className="mt-3 rounded-xl bg-slate-50 px-3 py-2 font-mono text-xs text-slate-600">
            {this.state.errorMessage}
          </p>
          <button
            type="button"
            onClick={this.handleRecover}
            className="mt-6 inline-flex items-center gap-2 rounded-xl bg-slate-900 px-5 py-2.5 text-sm font-medium text-white transition hover:bg-slate-800 focus:outline-none focus-visible:ring-2 focus-visible:ring-slate-900 focus-visible:ring-offset-2"
          >
            <RotateCcw className="h-4 w-4" aria-hidden="true" />
            重新载入工作台
          </button>
        </div>
      </div>
    );
  }
}
