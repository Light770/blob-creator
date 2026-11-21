import { useCallback, useEffect, useState } from 'react';

function readHashPath(): string {
  if (typeof window === 'undefined') return '/';
  const raw = window.location.hash.replace(/^#/, '');
  if (!raw || raw === '') return '/';
  return raw.startsWith('/') ? raw : `/${raw}`;
}

export function navigate(path: string): void {
  const normalized = path.startsWith('/') ? path : `/${path}`;
  if (typeof window !== 'undefined') {
    window.location.hash = `#${normalized}`;
    window.scrollTo({ top: 0, behavior: 'instant' });
  }
}

export function useRoute(): { path: string; go: (to: string) => void } {
  const [path, setPath] = useState<string>(() => readHashPath());

  useEffect(() => {
    const onHashChange = () => {
      setPath(readHashPath());
      window.scrollTo({ top: 0, behavior: 'instant' });
    };
    window.addEventListener('hashchange', onHashChange);
    return () => window.removeEventListener('hashchange', onHashChange);
  }, []);

  const go = useCallback((to: string) => {
    navigate(to);
  }, []);

  return { path, go };
}

