import React from 'react';
import { AlertTriangle, RefreshCw, Home } from 'lucide-react';

export default class ErrorBoundary extends React.Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false, error: null, errorInfo: null };
  }

  static getDerivedStateFromError(error) {
    return { hasError: true, error };
  }

  componentDidCatch(error, errorInfo) {
    console.error('SmartQ ErrorBoundary caught an error:', error, errorInfo);
    this.setState({ errorInfo });
  }

  handleReload = () => {
    window.location.reload();
  };

  handleReset = () => {
    this.setState({ hasError: false, error: null, errorInfo: null });
    window.location.href = '/';
  };

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen bg-surface-ivory flex items-center justify-center p-4">
          <div className="max-w-md w-full bg-surface-white rounded-2xl shadow-xl border border-outline p-6 sm:p-8 text-center">
            <div className="w-16 h-16 bg-warning-tint text-warning rounded-2xl flex items-center justify-center mx-auto mb-4 border border-warning/30">
              <AlertTriangle className="w-8 h-8" />
            </div>
            <h2 className="text-xl font-bold text-on-surface tracking-tight mb-2">
              Something went wrong
            </h2>
            <p className="text-sm text-on-surface-muted mb-6">
              SmartQ encountered an unexpected issue while rendering this page. You can reload the page or return to the home screen.
            </p>
            {this.state.error?.message && (
              <div className="mb-6 p-3 bg-surface-ivory rounded-lg text-left text-xs font-mono text-on-surface overflow-x-auto border border-outline">
                {this.state.error.message}
              </div>
            )}
            <div className="flex flex-col sm:flex-row gap-3 justify-center">
              <button
                onClick={this.handleReload}
                className="inline-flex items-center justify-center gap-2 h-11 px-5 rounded-xl bg-primary hover:bg-primary-hover text-on-primary text-sm font-semibold shadow-sm transition cursor-pointer"
              >
                <RefreshCw className="w-4 h-4" />
                <span>Reload Page</span>
              </button>
              <button
                onClick={this.handleReset}
                className="inline-flex items-center justify-center gap-2 h-11 px-5 rounded-xl border border-outline bg-surface-white hover:bg-surface-ivory text-on-surface text-sm font-semibold transition cursor-pointer"
              >
                <Home className="w-4 h-4" />
                <span>Return to Home</span>
              </button>
            </div>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
