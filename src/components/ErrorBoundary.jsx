import React from 'react';
import { AlertCircle, RotateCcw } from 'lucide-react';

class ErrorBoundary extends React.Component {
  constructor(props) {
    super(props);
    this.state = {
      hasError: false,
      errorMessage: '',
    };
  }

  static getDerivedStateFromError(error) {
    return {
      hasError: true,
      errorMessage: error?.message || 'An unexpected error occurred while rendering this page.',
    };
  }

  componentDidCatch(error, info) {
    console.error('GLOZZO storefront render error:', error, info.componentStack);
  }

  handleReset = () => {
    this.setState({ hasError: false, errorMessage: '' });
  };

  handleGoHome = () => {
    this.setState({ hasError: false, errorMessage: '' });
    window.history.pushState({}, '', '/');
    window.dispatchEvent(new PopStateEvent('popstate'));
  };

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen bg-[#F7F6F3] text-[#111111] flex items-center justify-center p-6">
          <div className="max-w-md w-full bg-white border border-[#E6E4DF] p-8 space-y-5">
            <div className="flex items-center gap-2 text-[#B89348]">
              <AlertCircle className="w-5 h-5 shrink-0" />
              <span className="text-xs font-semibold tracking-wide">GLOZZO Wholesale Portal</span>
            </div>

            <div className="space-y-2">
              <h1 className="font-display text-3xl font-semibold text-[#111111]">Something went wrong</h1>
              <p className="text-sm text-[#5C5B57] leading-relaxed">{this.state.errorMessage}</p>
            </div>

            <div className="flex flex-wrap items-center gap-3 pt-2">
              <button
                type="button"
                onClick={this.handleReset}
                className="bg-[#111111] hover:bg-[#B89348] text-white px-5 py-2.5 text-xs font-semibold tracking-wide transition-colors inline-flex items-center gap-2"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>Try Again</span>
              </button>
              <button
                type="button"
                onClick={this.handleGoHome}
                className="border border-[#E6E4DF] hover:border-[#111111] text-[#111111] px-5 py-2.5 text-xs font-semibold tracking-wide transition-colors"
              >
                Return to Storefront
              </button>
            </div>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}

export default ErrorBoundary;
