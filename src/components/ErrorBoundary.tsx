import { Component, ErrorInfo, ReactNode } from 'react';

interface Props {
  children: ReactNode;
}

interface State {
  hasError: boolean;
  message: string;
}

export class ErrorBoundary extends Component<Props, State> {
  public state: State = {
    hasError: false,
    message: '',
  };

  public static getDerivedStateFromError(error: Error): State {
    return {
      hasError: true,
      message: error.message || 'Ocurrió un error inesperado.',
    };
  }

  public componentDidCatch(error: Error, errorInfo: ErrorInfo) {
    console.error('ErrorBoundary caught error:', error, errorInfo);
  }

  private handleReload = () => {
    window.location.reload();
  };

  public render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen bg-[#FAF9F6] text-[#1A2220] flex items-center justify-center px-6">
          <div className="max-w-md w-full bg-white border border-[#E2DED6] rounded-2xl p-8 text-center">
            <h2 className="font-display text-2xl font-semibold text-[#0E3D3A] mb-3">
              Algo no salió como esperábamos
            </h2>
            <p className="text-sm text-[#55635E] leading-relaxed mb-6">
              Tuvimos un problema al cargar esta sección. Puedes recargar la página para continuar explorando Cabalgatas Menque.
            </p>
            <button
              type="button"
              onClick={this.handleReload}
              className="px-5 py-2.5 text-sm font-semibold text-white bg-[#0E3D3A] rounded-lg hover:bg-[#092B29] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#C56F34] whitespace-nowrap"
            >
              Recargar página
            </button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
