import { Component, type ErrorInfo, type ReactNode } from 'react';
import { Coffee } from 'lucide-react';

interface Props {
  children: ReactNode;
}

interface State {
  hasError: boolean;
}

export class ErrorBoundary extends Component<Props, State> {
  state: State = { hasError: false };

  static getDerivedStateFromError(): State {
    return { hasError: true };
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    console.error('Application error:', error, info);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen bg-canvas text-ink flex items-center justify-center px-5">
          <div className="max-w-md text-center bg-surface border border-line rounded-2xl p-8">
            <div className="w-11 h-11 rounded-full bg-surface-beige text-coffee flex items-center justify-center mx-auto mb-5">
              <Coffee className="w-5 h-5 stroke-[1.75]" aria-hidden="true" />
            </div>
            <h1 className="font-display text-2xl font-medium text-ink">Something went wrong</h1>
            <p className="mt-2 text-sm text-ink-muted leading-relaxed">
              We hit an unexpected issue while loading this view. Please refresh the page to continue.
            </p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="mt-6 px-5 py-2.5 text-sm font-medium text-cream bg-coffee hover:bg-coffee-hover rounded-lg transition-colors cursor-pointer"
            >
              Reload page
            </button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
