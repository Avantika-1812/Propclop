import React from 'react';

interface State {
  error: Error | null;
}

// Last line of defence: an uncaught render error shows a recoverable screen instead of a blank page.
export class ErrorBoundary extends React.Component<{ children: React.ReactNode }, State> {
  state: State = { error: null };

  static getDerivedStateFromError(error: Error): State {
    return { error };
  }

  componentDidCatch(error: Error, info: React.ErrorInfo) {
    console.error('Unhandled UI error', error, info.componentStack);
  }

  render() {
    if (!this.state.error) return this.props.children;
    return (
      <div className="min-h-screen flex items-center justify-center bg-white px-6">
        <div className="max-w-md text-center">
          <p className="font-serif text-3xl text-gray-900 mb-3">Something went wrong</p>
          <p className="text-gray-500 mb-6">
            This page hit an unexpected error. Reloading usually fixes it — if it keeps happening, please let us know.
          </p>
          <div className="flex items-center justify-center gap-3">
            <button
              onClick={() => window.location.reload()}
              className="bg-brand-900 text-white px-5 py-2.5 rounded-md font-semibold text-sm hover:bg-brand-800 transition-colors"
            >
              Reload page
            </button>
            <a href="/" className="text-sm font-medium text-gray-600 hover:text-gray-900">Go to homepage</a>
          </div>
        </div>
      </div>
    );
  }
}
