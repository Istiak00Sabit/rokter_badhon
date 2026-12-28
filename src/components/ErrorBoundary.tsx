import React from 'react';
import { AlertCircle, RotateCcw } from 'lucide-react';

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
      message: error.message || 'An unexpected error occurred.',
    };
  }

  componentDidCatch(error: Error) {
    console.error('Unhandled application error:', error);
  }

  handleReload = () => {
    this.setState({ hasError: false, message: '' });
    window.location.reload();
  };

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen bg-[#FAFAFA] flex items-center justify-center p-6">
          <div className="bg-white rounded-2xl border border-[#FFCDD2] shadow-sm max-w-md w-full p-6 text-center space-y-4">
            <div className="h-12 w-12 rounded-full bg-[#FFEBEE] text-[#E53935] flex items-center justify-center mx-auto">
              <AlertCircle className="h-6 w-6" />
            </div>
            <h1 className="text-lg font-bold text-[#212121]">
              একটি ত্রুটি ঘটেছে / Something went wrong
            </h1>
            <p className="text-sm text-[#757575] break-words line-clamp-4">
              {this.state.message}
            </p>
            <button
              type="button"
              onClick={this.handleReload}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#E53935] hover:bg-[#B71C1C] text-white text-sm font-bold cursor-pointer"
            >
              <RotateCcw className="h-4 w-4" />
              <span>আবার চেষ্টা করুন / Reload</span>
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}
