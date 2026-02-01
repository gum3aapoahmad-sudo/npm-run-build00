import React, { Component, ErrorInfo, ReactNode } from 'react';

interface Props {
  children: ReactNode;
}

interface State {
  hasError: boolean;
  error: Error | null;
}

class ErrorBoundary extends Component<Props, State> {
  public state: State = {
    hasError: false,
    error: null
  };

  public static getDerivedStateFromError(error: Error): State {
    return { hasError: true, error };
  }

  public componentDidCatch(error: Error, errorInfo: ErrorInfo) {
    console.error('Uncaught error:', error, errorInfo);
  }

  public render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen bg-slate-950 flex items-center justify-center p-6 text-center">
          <div className="max-w-md w-full glass-panel p-12 rounded-[48px] border-red-500/20 shadow-2xl">
            <div className="w-20 h-20 bg-red-500/10 text-red-500 rounded-3xl flex items-center justify-center text-4xl mx-auto mb-8">
              ⚠️
            </div>
            <h1 className="text-2xl font-bold luxury-font text-white mb-4">حدث خطأ فني</h1>
            <p className="text-slate-400 text-sm mb-8 leading-relaxed">
              نعتذر عن هذا الخلل. واجهة "آمنة" واجهت مشكلة أثناء التحميل.
            </p>
            <div className="bg-black/50 p-4 rounded-2xl mb-8 text-left overflow-auto max-h-40">
              <code className="text-red-400 text-[10px] block whitespace-pre-wrap">
                {this.state.error?.toString()}
              </code>
            </div>
            <button
              onClick={() => window.location.reload()}
              className="w-full py-4 gold-gradient text-slate-950 font-bold rounded-2xl hover:scale-105 active:scale-95 transition-all"
            >
              إعادة تحميل التطبيق
            </button>
          </div>
        </div>
      );
    }

    // Corrected to access children from props.
    return this.props.children;
  }
}

export default ErrorBoundary;