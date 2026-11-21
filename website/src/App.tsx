import { BlobLogo } from './components/BlobLogo';
import { Navbar } from './components/Navbar';
import { DemoShowcase } from './demos/DemoShowcase';
import { DocsPage } from './pages/DocsPage';
import { GeneratorsPage } from './pages/GeneratorsPage';
import { HomePage } from './pages/HomePage';
import { StudioPage } from './pages/StudioPage';
import { useRoute } from './router';

export function App() {
  const { path, go } = useRoute();
  const isStudio = path.startsWith('/studio');
  const isDocs = path.startsWith('/docs');

  let content = <HomePage onNavigate={go} />;
  if (path.startsWith('/docs')) {
    const chapter = path.replace(/^\/docs\/?/, '') || 'getting-started';
    content = <DocsPage chapterId={chapter} onNavigate={go} />;
  } else if (path.startsWith('/generators')) {
    const genId = path.replace(/^\/generators\/?/, '') || undefined;
    content = <GeneratorsPage generatorId={genId} onNavigate={go} />;
  } else if (path.startsWith('/demos')) {
    content = <DemoShowcase />;
  } else if (isStudio) {
    content = <StudioPage />;
  }

  return (
    <div className="flex min-h-screen flex-col bg-[#F6F5F1] text-[#111111]">
      <Navbar path={path} onNavigate={go} />

      <main className="flex-1">{content}</main>

      {!isStudio && !isDocs && (
        <footer className="border-t border-black/15">
          <div className="mx-auto max-w-[1360px] px-6 py-12 sm:px-10">
            <div className="flex flex-col justify-between gap-6 sm:flex-row sm:items-center">
              <div className="flex items-center gap-2 text-xs font-semibold uppercase">
                <BlobLogo className="h-5 w-5 shrink-0" />
                <span>Blob Creator</span>
                <span className="font-mono-zine font-normal text-[#64635E]">
                  © 2026 Elie Annestay
                </span>
              </div>

              <div className="flex flex-wrap items-center gap-6 font-mono-zine text-[11px] text-[#64635E]">
                {[
                  ['Docs', '/docs/getting-started'],
                  ['Specimens', '/generators'],
                  ['Demos', '/demos'],
                  ['Studio', '/studio'],
                ].map(([label, to]) => (
                  <a
                    key={to}
                    href={`#${to}`}
                    onClick={(e) => {
                      e.preventDefault();
                      go(to);
                    }}
                    className="transition-colors hover:text-[#111111]"
                  >
                    {label}
                  </a>
                ))}
                <a
                  href="https://www.npmjs.com/package/blob-creator"
                  target="_blank"
                  rel="noreferrer"
                  className="transition-colors hover:text-[#E63218]"
                >
                  npm ↗
                </a>
                <span>MIT</span>
              </div>
            </div>
          </div>
        </footer>
      )}
    </div>
  );
}
