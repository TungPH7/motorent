'use client';

import { Component, type ReactNode } from 'react';

interface QuietBoundaryProps {
  children: ReactNode;
}

interface QuietBoundaryState {
  failed: boolean;
}

/**
 * Renders its children, or nothing once one of them throws: for a part of a page the page can do
 * without, such as the home story, whose chunk can fail to load after a deploy mid-session. The
 * error stops here instead of reaching the route's error page; React still reports it.
 */
export class QuietBoundary extends Component<QuietBoundaryProps, QuietBoundaryState> {
  override state: QuietBoundaryState = { failed: false };

  static getDerivedStateFromError(): QuietBoundaryState {
    return { failed: true };
  }

  override render() {
    return this.state.failed ? null : this.props.children;
  }
}
