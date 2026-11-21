import { ArrowUpRight } from 'lucide-react';
import { BlobLogo } from './BlobLogo';

interface NavbarProps {
  path: string;
  onNavigate: (to: string) => void;
}

const NAV_ITEMS = [
  { to: '/', num: '00', label: 'Index', match: (p: string) => p === '/' },
  {
    to: '/docs/getting-started',
    num: '01',
    label: 'Docs',
    match: (p: string) => p.startsWith('/docs'),
  },
  {
    to: '/generators',
    num: '02',
    label: 'Specimens',
    match: (p: string) => p.startsWith('/generators'),
  },
  {
    to: '/demos',
    num: '03',
    label: 'Demos',
    match: (p: string) => p.startsWith('/demos'),
  },
  {
    to: '/studio',
    num: '04',
    label: 'Studio',
    match: (p: string) => p.startsWith('/studio'),
  },
] as const;

export function Navbar({ path, onNavigate }: NavbarProps) {
  return (
    <header className="sticky top-0 z-40 border-b border-black/15 bg-[#F6F5F1]/92 backdrop-blur-md">
      <div className="mx-auto flex h-14 max-w-[1360px] items-center justify-between gap-6 px-6 sm:px-10">
        <a
          href="#/"
          onClick={(e) => {
            e.preventDefault();
            onNavigate('/');
          }}
          className="flex shrink-0 items-center gap-2.5 text-sm font-semibold tracking-tight text-[#111111]"
        >
          <BlobLogo className="h-6 w-6 shrink-0" />
          <span className="font-display uppercase">Blob Creator</span>
        </a>

        <nav
          aria-label="Primary navigation"
          className="flex items-center gap-5 sm:gap-8"
        >
          {NAV_ITEMS.map((item) => {
            const active = item.match(path);
            return (
              <a
                key={item.to}
                href={`#${item.to}`}
                onClick={(e) => {
                  e.preventDefault();
                  onNavigate(item.to);
                }}
                aria-current={active ? 'page' : undefined}
                className={`relative flex shrink-0 items-baseline gap-1.5 py-1 text-xs font-medium transition-colors ${
                  active
                    ? 'text-[#111111]'
                    : 'text-[#64635E] hover:text-[#111111]'
                }`}
              >
                <span
                  className={`font-mono-zine text-[10px] ${
                    active ? 'text-[#E63218]' : 'opacity-60'
                  }`}
                >
                  {item.num}
                </span>
                <span>{item.label}</span>
                {active && (
                  <span
                    aria-hidden="true"
                    className="absolute right-0 -bottom-[17px] left-0 h-[2px] bg-[#E63218]"
                  />
                )}
              </a>
            );
          })}
        </nav>

        <a
          href="https://www.npmjs.com/package/blob-creator"
          target="_blank"
          rel="noreferrer"
          className="hidden shrink-0 items-center gap-1 font-mono-zine text-[11px] font-medium text-[#111111] transition-colors hover:text-[#E63218] sm:inline-flex"
        >
          <span>npm</span>
          <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
        </a>
      </div>
    </header>
  );
}
