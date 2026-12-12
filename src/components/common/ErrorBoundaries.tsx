import React from 'react';
import { AlertTriangle, RotateCcw } from 'lucide-react';

interface AppErrorBoundaryState {
  hasError: boolean;
  errorMessage: string;
}

/**
 * Top-level safety net around <App /> so uncaught render errors never leave #root blank.
 */
export class AppErrorBoundary extends React.Component<
  { children: React.ReactNode },
  AppErrorBoundaryState
> {
  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = { hasError: false, errorMessage: '' };
  }

  static getDerivedStateFromError(error: Error): AppErrorBoundaryState {
    return {
      hasError: true,
      errorMessage: error?.message || 'An unexpected rendering error occurred.',
    };
  }

  componentDidCatch(error: Error, info: React.ErrorInfo): void {
    console.error('[AppErrorBoundary] Caught rendering error:', error, info.componentStack);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div
          className="flex h-screen w-screen items-center justify-center bg-[#0b0d11] p-6 text-zinc-100"
          data-testid="app-error-fallback"
        >
          <div className="max-w-md rounded-2xl border border-studio-border bg-studio-panel p-6 shadow-2xl space-y-4">
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl border border-amber-500/40 bg-amber-500/15 text-amber-300">
                <AlertTriangle className="h-5 w-5" />
              </div>
              <div>
                <h1 className="text-sm font-semibold text-zinc-100">
                  LumiLash Studio Recovery Mode
                </h1>
                <p className="text-xs text-studio-muted">
                  The studio encountered a rendering error.
                </p>
              </div>
            </div>

            <div className="rounded-lg border border-studio-border bg-studio-bg p-3 font-mono text-[11px] text-zinc-300 break-words">
              {this.state.errorMessage}
            </div>

            <button
              type="button"
              onClick={() => window.location.reload()}
              className="flex w-full items-center justify-center gap-2 rounded-lg border border-studio-accent/60 bg-studio-accent/20 px-4 py-2 text-xs font-semibold text-amber-100 transition hover:bg-studio-accent/30"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              Reload Studio
            </button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}

interface CanvasErrorBoundaryProps {
  viewportName: string;
  fallback: (errorMessage?: string) => React.ReactNode;
  children: React.ReactNode;
}

interface CanvasErrorBoundaryState {
  hasError: boolean;
  errorMessage: string;
}

/**
 * Per-viewport ErrorBoundary around each Three.js <Canvas> so a WebGL context failure
 * degrades gracefully inside that pane while PresetBar, ControlSidebar, 2D Floorplan,
 * and JSON Export remain 100% interactive.
 */
export class CanvasErrorBoundary extends React.Component<
  CanvasErrorBoundaryProps,
  CanvasErrorBoundaryState
> {
  constructor(props: CanvasErrorBoundaryProps) {
    super(props);
    this.state = { hasError: false, errorMessage: '' };
  }

  static getDerivedStateFromError(error: Error): CanvasErrorBoundaryState {
    return {
      hasError: true,
      errorMessage: error?.message || 'WebGL context could not be initialized.',
    };
  }

  componentDidCatch(error: Error): void {
    console.warn(`[CanvasErrorBoundary:${this.props.viewportName}] Fallback activated:`, error);
  }

  render() {
    if (this.state.hasError) {
      return this.props.fallback(this.state.errorMessage);
    }
    return this.props.children;
  }
}
