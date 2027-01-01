import { Component } from "react";
import type { ReactNode } from "react";

/** Shows a message instead of a blank page if a screen crashes. */
export class ErrorBoundary extends Component<{ children: ReactNode }, { failed: boolean }> {
  state = { failed: false };

  static getDerivedStateFromError() {
    return { failed: true };
  }

  render() {
    if (!this.state.failed) return this.props.children;
    return (
      <div role="alert" className="mx-auto max-w-md px-6 py-24 text-center">
        <h1 className="font-display text-xl font-medium">This page stopped working</h1>
        <p className="mt-2 text-ink-soft">Your saved data is safe. Reload to continue.</p>
        <button
          onClick={() => window.location.reload()}
          className="mt-5 rounded-full bg-brand px-5 py-2.5 text-sm font-semibold text-white"
        >
          Reload
        </button>
      </div>
    );
  }
}
