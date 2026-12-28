import React from 'react';

interface State {
  hasError: boolean;
}

export default class ErrorBoundary extends React.Component<{ children: React.ReactNode }, State> {
  state: State = { hasError: false };

  static getDerivedStateFromError(): State {
    return { hasError: true };
  }

  componentDidCatch(error: Error, info: React.ErrorInfo) {
    console.error('[LearnQuest ErrorBoundary]', error, info.componentStack);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div
          style={{
            minHeight: '100vh',
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            justifyContent: 'center',
            padding: '24px',
            textAlign: 'center',
            background: '#0e4f78',
            color: '#fff',
            fontFamily: 'system-ui, -apple-system, sans-serif',
          }}
        >
          <div style={{ fontSize: '48px', marginBottom: '12px' }}>🦉</div>
          <h1 style={{ fontSize: '24px', marginBottom: '8px' }}>Oops! Something hiccupped</h1>
          <p style={{ maxWidth: '420px', opacity: 0.9, marginBottom: '20px' }}>
            Your learning progress is saved safely on this device. Tap below to reload the adventure.
          </p>
          <button
            type="button"
            onClick={() => window.location.reload()}
            style={{
              padding: '12px 24px',
              borderRadius: '999px',
              border: 'none',
              background: '#ffd543',
              color: '#3f2204',
              fontWeight: 700,
              fontSize: '16px',
              cursor: 'pointer',
            }}
          >
            Reload LearnQuest
          </button>
        </div>
      );
    }
    return this.props.children;
  }
}
