import { useState } from 'react';
import { Code2 } from 'lucide-react';
import { CodeModal } from '../components/CodeModal';
import type { GraphicSpec } from '../components/CodeModal';
import { AiCyberDemo } from './AiCyberDemo';
import { BotanicalEditorialDemo } from './BotanicalEditorialDemo';
import { RetroCreativeDemo } from './RetroCreativeDemo';
import { SaasLandingDemo } from './SaasLandingDemo';

type DemoId = 'saas' | 'ai' | 'editorial' | 'retro';

const DEMOS: readonly { id: DemoId; num: string; label: string }[] = [
  { id: 'saas', num: '01', label: 'Vela · Fintech' },
  { id: 'ai', num: '02', label: 'Kestrel · GPU Cloud' },
  { id: 'editorial', num: '03', label: 'SŌL · Apothecary' },
  { id: 'retro', num: '04', label: 'Atelier Basel · Studio' },
];

export function DemoShowcase() {
  const [activeDemo, setActiveDemo] = useState<DemoId>('saas');
  const [activeSpec, setActiveSpec] = useState<GraphicSpec | null>(null);

  return (
    <div>
      {/* Minimal switcher bar */}
      <div className="border-b border-black/15 bg-[#F6F5F1]">
        <div className="mx-auto flex max-w-[1360px] flex-wrap items-baseline justify-between gap-6 px-6 py-4 sm:px-10">
          <div className="flex flex-wrap items-center gap-6">
            {DEMOS.map((demo) => {
              const active = demo.id === activeDemo;
              return (
                <button
                  key={demo.id}
                  type="button"
                  onClick={() => setActiveDemo(demo.id)}
                  className={`inline-flex items-baseline gap-1.5 font-mono-zine text-xs transition-colors ${
                    active
                      ? 'font-semibold text-[#E63218]'
                      : 'text-[#64635E] hover:text-[#111111]'
                  }`}
                >
                  <span className="text-[10px] opacity-60">{demo.num}</span>
                  <span>{demo.label}</span>
                </button>
              );
            })}
          </div>

          <span className="inline-flex items-center gap-1.5 font-mono-zine text-[11px] text-[#64635E]">
            <Code2 className="h-3.5 w-3.5 text-[#E63218]" aria-hidden="true" />
            Hover any graphic for code
          </span>
        </div>
      </div>

      {/* Full-bleed edge-to-edge demo viewport (no enclosing box!) */}
      <div className="w-full overflow-x-clip">
        {activeDemo === 'saas' && <SaasLandingDemo onInspect={setActiveSpec} />}
        {activeDemo === 'ai' && <AiCyberDemo onInspect={setActiveSpec} />}
        {activeDemo === 'editorial' && <BotanicalEditorialDemo onInspect={setActiveSpec} />}
        {activeDemo === 'retro' && <RetroCreativeDemo onInspect={setActiveSpec} />}
      </div>

      <CodeModal spec={activeSpec} onClose={() => setActiveSpec(null)} />
    </div>
  );
}
