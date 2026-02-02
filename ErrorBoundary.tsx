import React, { ErrorInfo, ReactNode } from 'react';

interface Props {
  children: ReactNode;
}

interface State {
  hasError: boolean;
  error: Error | null;
  errorInfo: ErrorInfo | null;
}

// Fix: Explicitly extending React.Component to ensure 'setState' and 'props' are correctly identified by the compiler.
class ErrorBoundary extends React.Component<Props, State> {
  public state: State = {
    hasError: false,
    error: null,
    errorInfo: null
  };

  public static getDerivedStateFromError(error: Error): State {
    return { hasError: true, error, errorInfo: null };
  }

  public componentDidCatch(error: Error, errorInfo: ErrorInfo) {
    console.error('Uncaught error:', error, errorInfo);
    // Fix: Property 'setState' is now available via React.Component inheritance.
    this.setState({ error, errorInfo });
  }

  public render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen bg-[#0f172a] flex items-center justify-center p-6 text-center font-sans">
          <div className="max-w-2xl w-full glass-panel p-10 rounded-[40px] border border-red-500/30 shadow-2xl bg-slate-900/90 backdrop-blur-xl">
            <div className="w-16 h-16 bg-red-500/20 text-red-500 rounded-2xl flex items-center justify-center text-3xl mx-auto mb-6">
              🛑
            </div>
            <h1 className="text-2xl font-bold text-white mb-4 luxury-font">توقف النظام مؤقتاً</h1>
            <p className="text-slate-400 text-sm mb-6 leading-relaxed">
              {/* Updated branding name to Nano Banana */}
              واجه تطبيق "نانو بنانو" خطأً أثناء التشغيل. قد يكون السبب مشكلة في الاتصال أو إعدادات المفتاح.
            </p>
            
            <div className="bg-black/40 border border-slate-800 p-4 rounded-xl mb-6 text-right overflow-auto max-h-48">
              <p className="text-red-400 text-[11px] font-bold mb-2">تفاصيل الخطأ التقني:</p>
              <code className="text-slate-300 text-[10px] block whitespace-pre-wrap font-mono">
                {this.state.error?.stack || this.state.error?.toString()}
              </code>
            </div>

            <div className="flex gap-4">
              <button
                onClick={() => window.location.reload()}
                className="flex-1 py-4 gold-gradient text-slate-950 font-bold rounded-2xl hover:scale-[1.02] active:scale-95 transition-all shadow-lg"
              >
                إعادة المحاولة
              </button>
              <button
                onClick={() => window.location.href = '/'}
                className="px-8 py-4 bg-slate-800 text-slate-300 font-bold rounded-2xl hover:bg-slate-700 transition-all"
              >
                الرئيسية
              </button>
            </div>
            
            {/* Updated branding footer to Nano Banana */}
            <p className="mt-8 text-[9px] text-slate-600 uppercase tracking-widest font-bold">Nano Banana AI Security System</p>
          </div>
        </div>
      );
    }

    // Fix: Property 'props' is now available via React.Component inheritance.
    return this.props.children;
  }
}

export default ErrorBoundary;