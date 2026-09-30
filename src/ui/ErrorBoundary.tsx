import { Component, ErrorInfo, ReactNode } from 'react';
import { AlertOctagon, RotateCcw } from 'lucide-react';

interface Props {
  children: ReactNode;
}

interface State {
  hasError: boolean;
  errorMessage: string;
}

export class ErrorBoundary extends Component<Props, State> {
  public state: State = {
    hasError: false,
    errorMessage: '',
  };

  public static getDerivedStateFromError(error: Error): State {
    return { hasError: true, errorMessage: error.message || 'An unexpected rendering error occurred.' };
  }

  public componentDidCatch(error: Error, errorInfo: ErrorInfo): void {
    console.error('ErrorBoundary caught:', error, errorInfo);
  }

  public render(): ReactNode {
    if (this.state.hasError) {
      return (
        <div
          style={{
            position: 'absolute',
            inset: 0,
            backgroundColor: '#050811',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            padding: '24px',
            color: '#f8fafc',
            fontFamily: 'sans-serif',
          }}
        >
          <div
            className="glass-panel"
            style={{
              maxWidth: 440,
              padding: '24px',
              borderRadius: 8,
              textAlign: 'center',
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              gap: 14,
            }}
          >
            <AlertOctagon size={40} color="#ef4444" />
            <h3 style={{ margin: 0, fontSize: 18 }}>System Execution Interrupt</h3>
            <p style={{ margin: 0, fontSize: 13, color: '#94a3b8', lineHeight: 1.5 }}>
              {this.state.errorMessage}
            </p>
            <button
              className="tech-button"
              onClick={() => window.location.reload()}
              style={{ marginTop: 8 }}
            >
              <RotateCcw size={14} />
              <span>Reload Laboratory</span>
            </button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
