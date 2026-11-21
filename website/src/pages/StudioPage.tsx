import type React from 'react';
import { App as StudioApp } from '@studio/App';

/**
 * Full interactive Blob Creator Studio embedded cleanly beneath the site navbar,
 * isolated to preserve the exact original `npx blob-creator` Studio styling.
 */
export function StudioPage() {
  return (
    <div
      className="h-[calc(100vh-56px)] w-full overflow-hidden [&>div]:!h-full"
      style={
        {
          fontFamily:
            "'Inter', -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif",
          backgroundColor: '#f6f6f7',
          color: '#09090b',
          '--studio-bg': '#f6f6f7',
          '--studio-surface': '#ffffff',
          '--studio-border': '#e4e4e7',
          '--studio-ink': '#09090b',
          '--studio-muted': '#52525b',
          '--studio-accent': '#4f46e5',
          '--studio-focus': '#4f46e5',
        } as React.CSSProperties
      }
    >
      <StudioApp />
    </div>
  );
}
