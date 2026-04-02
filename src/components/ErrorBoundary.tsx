import React, { Component, ErrorInfo, ReactNode } from 'react';
import { AlertTriangle, RefreshCw } from 'lucide-react';

interface Props {
  children: ReactNode;
}

interface State {
  hasError: boolean;
  error: Error | null;
}

export class ErrorBoundary extends React.Component<React.PropsWithChildren<Props>, State> {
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
        <div className="min-h-screen bg-slate-50 flex items-center justify-center p-4">
          <div className="max-w-md w-full bg-white rounded-3xl shadow-2xl overflow-hidden">
            <div className="p-6 bg-red-500 text-white flex items-center gap-3">
              <AlertTriangle className="w-8 h-8" />
              <div>
                <h2 className="text-xl font-bold uppercase tracking-widest">Error Inesperado</h2>
                <p className="text-red-100 text-sm">La aplicación se ha detenido</p>
              </div>
            </div>
            <div className="p-8">
              <p className="text-slate-600 mb-6">
                Ha ocurrido un error en la interfaz. Por favor, recarga la página para continuar.
              </p>
              <div className="bg-slate-100 p-4 rounded-xl mb-8 overflow-auto max-h-32">
                <code className="text-xs text-slate-800 font-mono">
                  {this.state.error?.message || 'Error desconocido'}
                </code>
              </div>
              <button
                onClick={() => window.location.reload()}
                className="w-full flex items-center justify-center gap-2 py-4 bg-slate-900 text-white rounded-xl font-bold uppercase tracking-widest hover:bg-slate-800 transition-colors"
              >
                <RefreshCw className="w-5 h-5" />
                Recargar Página
              </button>
            </div>
          </div>
        </div>
      );
    }

    return (this as any).props.children;
  }
}
