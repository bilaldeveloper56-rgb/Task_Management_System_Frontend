import React, { Component } from "react";
import { AlertCircle } from "lucide-react";
import Button from "./Button";

export class ErrorBoundary extends Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false, error: null };
  }

  static getDerivedStateFromError(error) {
    return { hasError: true, error };
  }

  componentDidCatch(error, errorInfo) {
    console.error("ErrorBoundary caught an error:", error, errorInfo);
  }

  handleReset = () => {
    this.setState({ hasError: false, error: null });
    window.location.href = "/";
  };

  render() {
    if (this.state.hasError) {
      return (
        <div className="flex min-h-screen w-screen flex-col items-center justify-center bg-slate-50 p-6 text-center">
          <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-rose-50 text-rose-600 mb-4 border border-rose-100">
            <AlertCircle className="h-7 w-7" />
          </div>
          <h2 className="text-xl font-bold text-slate-800 mb-2">Something went wrong</h2>
          <p className="text-sm font-medium text-slate-500 max-w-md mb-6 leading-normal">
            An unexpected error occurred in the application rendering tree. You can try reloading or returning to the dashboard.
          </p>
          <div className="flex gap-4">
            <Button variant="secondary" onClick={() => window.location.reload()}>
              Reload Page
            </Button>
            <Button variant="primary" onClick={this.handleReset}>
              Go to Dashboard
            </Button>
          </div>
          {process.env.NODE_ENV !== "production" && this.state.error && (
            <div className="mt-8 max-w-2xl rounded-xl border border-slate-200 bg-white p-4 text-left font-mono text-xs text-rose-700 overflow-x-auto shadow-inner">
              {this.state.error.toString()}
            </div>
          )}
        </div>
      );
    }

    return this.props.children;
  }
}

export default ErrorBoundary;
