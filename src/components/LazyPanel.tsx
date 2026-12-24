import React, { Suspense } from 'react';

const Notice: React.FC<{ children: React.ReactNode }> = ({ children }) => (
  <div
    role="status"
    className="pointer-events-auto fixed top-1/2 left-1/2 z-[70] flex -translate-x-1/2 -translate-y-1/2 items-center gap-3 rounded-xl border border-white/15 bg-[#080E1A]/95 px-4 py-2.5 text-xs font-semibold text-[#E8DFCA] shadow-2xl"
  >
    {children}
  </div>
);

/**
 * Suspense boundary for code-split panels. A failed download, such as a lost connection or
 * a new deployment, shows a notice instead of unmounting the whole atlas.
 */
export class LazyPanel extends React.Component<
  { children: React.ReactNode },
  { status: 'ok' | 'failed' | 'dismissed' }
> {
  state: { status: 'ok' | 'failed' | 'dismissed' } = { status: 'ok' };

  static getDerivedStateFromError() {
    return { status: 'failed' };
  }

  render() {
    if (this.state.status === 'dismissed') return null;
    if (this.state.status === 'failed') {
      return (
        <Notice>
          This panel didn’t load.
          <button
            type="button"
            onClick={() => window.location.reload()}
            className="cursor-pointer rounded-lg border border-[#F4C430]/50 bg-[#F4C430]/15 px-2.5 py-1 text-[#F4C430] hover:bg-[#F4C430]/30"
          >
            Reload the atlas
          </button>
          <button
            type="button"
            aria-label="Dismiss"
            onClick={() => this.setState({ status: 'dismissed' })}
            className="cursor-pointer text-white/60 hover:text-white"
          >
            ✕
          </button>
        </Notice>
      );
    }
    return <Suspense fallback={<Notice>Loading…</Notice>}>{this.props.children}</Suspense>;
  }
}
