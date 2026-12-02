'use client';

import type { ReactNode } from 'react';

export function ContactLink({ href, children, className }: { href: string; children: ReactNode; className?: string }) {
  return (
    <a
      href={href}
      target="_blank"
      rel="noopener noreferrer"
      className={className}
      onClick={(event) => {
        const bridge = (window as Window & { ReactNativeWebView?: { postMessage: (message: string) => void } }).ReactNativeWebView;
        if (bridge?.postMessage) {
          event.preventDefault();
          bridge.postMessage(JSON.stringify({ type: 'OPEN_EXTERNAL_URL', url: href }));
        }
      }}
    >
      {children}
    </a>
  );
}
