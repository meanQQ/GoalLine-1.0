import React from 'react';
import { RotateCcw } from 'lucide-react';

interface ErrorBoundaryProps {
  children: React.ReactNode;
  onResetView?: () => void;
}

interface ErrorBoundaryState {
  hasError: boolean;
}

export class ErrorBoundary extends React.Component<
  ErrorBoundaryProps,
  ErrorBoundaryState
> {
  constructor(props: ErrorBoundaryProps) {
    super(props);
    this.state = { hasError: false };
  }

  static getDerivedStateFromError(): ErrorBoundaryState {
    return { hasError: true };
  }

  componentDidCatch(error: Error, info: React.ErrorInfo): void {
    console.error('GoalLine boundary caught error:', error, info.componentStack);
  }

  handleReload = (): void => {
    if (typeof window !== 'undefined') {
      window.location.reload();
    }
  };

  handleRecoverView = (): void => {
    this.setState({ hasError: false });
    this.props.onResetView?.();
  };

  render(): React.ReactNode {
    if (!this.state.hasError) {
      return this.props.children;
    }

    return (
      <div className="flex min-h-screen w-full items-center justify-center bg-[#0B0F17] px-5 py-12 text-[#F1F5F9]">
        <div className="w-full max-w-md rounded-xl border border-[rgba(148,163,184,0.22)] bg-[#131A26] p-6 sm:p-7 space-y-4 text-center shadow-[0_24px_64px_-16px_rgba(0,0,0,0.85)]">
          <div className="mx-auto inline-flex h-11 w-11 items-center justify-center rounded-xl border border-[#A3E635]/35 bg-[#A3E635]/10 text-[#A3E635]">
            <RotateCcw className="h-5 w-5" />
          </div>
          <div className="space-y-1.5">
            <h1 className="font-display text-xl font-bold text-[#F8FAFC]">
              Display Interrupted
            </h1>
            <p className="text-sm leading-relaxed text-[#94A3B8]">
              Something went wrong while rendering this screen. Reload GoalLine to continue cleanly.
            </p>
          </div>
          <div className="flex flex-wrap items-center justify-center gap-3 pt-1">
            {this.props.onResetView && (
              <button
                type="button"
                onClick={this.handleRecoverView}
                className="inline-flex items-center justify-center rounded-lg border border-[rgba(148,163,184,0.25)] bg-[#0B0F17] px-4 py-2.5 text-sm font-semibold text-[#F8FAFC] hover:border-[#A3E635]/60 transition-colors cursor-pointer min-h-[44px]"
              >
                Return to Hub
              </button>
            )}
            <button
              type="button"
              onClick={this.handleReload}
              className="inline-flex items-center justify-center gap-2 rounded-lg bg-[#A3E635] px-5 py-2.5 text-sm font-bold text-[#0B0F17] hover:bg-[#84CC16] transition-colors cursor-pointer min-h-[44px]"
            >
              <RotateCcw className="h-4 w-4" />
              <span>Reload GoalLine</span>
            </button>
          </div>
        </div>
      </div>
    );
  }
}
