import type { ReactNode } from 'react';
import { Code2 } from 'lucide-react';
import type { GraphicSpec } from './CodeModal';

interface InspectableGraphicProps {
  spec: GraphicSpec;
  onInspect: (spec: GraphicSpec) => void;
  children: ReactNode;
  className?: string;
  buttonPosition?: 'top-right' | 'bottom-right' | 'top-left';
}

export function InspectableGraphic({
  spec,
  onInspect,
  children,
  className = '',
  buttonPosition = 'top-right',
}: InspectableGraphicProps) {
  const posClass =
    buttonPosition === 'bottom-right'
      ? 'right-3 bottom-3'
      : buttonPosition === 'top-left'
        ? 'top-3 left-3'
        : 'top-3 right-3';

  // Never override explicit absolute/fixed/sticky positioning passed by caller
  const hasExplicitPosition = /\b(absolute|fixed|sticky)\b/.test(className);

  return (
    <div
      className={`group/inspect ${hasExplicitPosition ? '' : 'relative'} ${className}`}
    >
      {children}
      <button
        type="button"
        onClick={(e) => {
          e.stopPropagation();
          onInspect(spec);
        }}
        title={`View code for ${spec.title}`}
        className={`pointer-events-auto absolute z-30 inline-flex items-center gap-1.5 bg-[#111111] px-2.5 py-1 font-mono-zine text-[10px] font-medium tracking-wider text-white uppercase opacity-0 transition-all duration-150 group-hover/inspect:opacity-100 focus-visible:opacity-100 hover:bg-[#E63218] ${posClass}`}
      >
        <Code2 className="h-3 w-3" aria-hidden="true" />
        <span>Code</span>
      </button>
    </div>
  );
}
