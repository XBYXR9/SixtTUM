import React from 'react';
import './AppErrorBoundary.css';

class AppErrorBoundary extends React.Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false, error: null };
  }

  static getDerivedStateFromError(error) {
    return { hasError: true, error };
  }

  componentDidCatch(error, errorInfo) {
    console.error('Unhandled application error', error, errorInfo);
  }

  handleReload = () => {
    window.location.reload();
  };

  render() {
    if (this.state.hasError) {
      return (
        <div className="app-error-shell">
          <div className="app-error-card">
            <p className="eyebrow">SIXT SmartGuard</p>
            <h1>Something went wrong</h1>
            <p className="muted">
              The app hit an unexpected error and stopped rendering. Please refresh to try again or log in again if your session
              expired.
            </p>
            {this.state.error?.message && <pre className="error-message">{this.state.error.message}</pre>}
            <div className="actions">
              <button type="button" onClick={this.handleReload}>
                Reload app
              </button>
            </div>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}

export default AppErrorBoundary;
