import React from 'react';
import { APP_LOGO_URL } from '../store';

interface State {
  hasError: boolean;
  message: string;
}

export class ErrorBoundary extends React.Component<{ children: React.ReactNode }, State> {
  state: State = { hasError: false, message: '' };

  static getDerivedStateFromError(error: Error): State {
    return {
      hasError: true,
      message: error?.message || 'An unexpected error occurred.',
    };
  }

  componentDidCatch(error: Error) {
    console.error('VeloPulse boundary caught error:', error);
  }

  render() {
    if (this.state.hasError) {
      let friendly = 'Something went wrong while syncing your secure workspace.';
      try {
        const parsed = JSON.parse(this.state.message);
        if (parsed?.error) friendly = `Security/sync error: ${parsed.error}`;
      } catch {
        // Keep friendly default message
      }
      return (
        <div className="h-full w-full flex items-center justify-center chat-wallpaper-pattern p-6">
          <div className="max-w-md w-full rounded-3xl glass-card p-6 text-center space-y-4">
            <img
              src={APP_LOGO_URL}
              alt="VeloPulse"
              className="w-14 h-14 rounded-2xl object-cover logo-halo mx-auto"
            />
            <div>
              <h1 className="text-lg font-bold brand-text-glow">VeloPulse</h1>
              <p className="text-xs text-[var(--text-muted)] mt-2 leading-relaxed">{friendly}</p>
            </div>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="px-5 py-2.5 rounded-xl sheen-btn text-xs font-bold cursor-pointer"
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
