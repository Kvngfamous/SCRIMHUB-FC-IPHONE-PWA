import React from 'react';
import { getReadableErrorMessage } from '@/src/lib/firebase';

interface ErrorBoundaryState {
  hasError: boolean;
  message: string;
}

export class ErrorBoundary extends React.Component<
  { children: React.ReactNode },
  ErrorBoundaryState
> {
  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = { hasError: false, message: '' };
  }

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return {
      hasError: true,
      message: getReadableErrorMessage(error, 'Unexpected app error occurred.'),
    };
  }

  componentDidCatch(error: Error) {
    console.error('ScrimHub ErrorBoundary:', error);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen bg-[#0A0D10] text-[#F3F6F9] flex items-center justify-center p-6">
          <div className="w-full max-w-sm rounded-2xl bg-[#12171D] border border-white/[0.08] p-6 text-center">
            <h1 className="font-display text-2xl font-bold tracking-tight">Something went wrong</h1>
            <p className="mt-2 text-sm text-[#96A3B3] leading-relaxed">{this.state.message}</p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="mt-5 w-full min-h-[44px] rounded-xl bg-[#00E676] text-[#04140B] font-semibold text-sm hover:bg-[#26EC8B] active:scale-[0.98] transition"
            >
              Reload App
            </button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
