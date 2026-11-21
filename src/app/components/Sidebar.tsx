import { useMemo, useState } from 'react';
import { Bookmark, Search, Trash2 } from 'lucide-react';
import {
  DEFAULT_POLISH,
  GENERATORS,
  getPaletteById,
  renderElement,
} from '@core/index';
import type { AnyElementGenerator, ElementCategory } from '@core/index';
import { SvgSceneView } from '../preview/SvgSceneView';
import type { SavedCreation } from '../state/savedLibrary';

const CATEGORY_META: readonly { id: ElementCategory; label: string }[] = [
  { id: 'organic', label: 'Organic & Fluid' },
  { id: 'atmosphere', label: 'Atmosphere & Glow' },
  { id: 'editorial', label: 'Editorial & Linework' },
  { id: 'geometric', label: 'Geometric & Swiss' },
  { id: 'dimensional', label: '3D & Dimensional' },
  { id: 'botanical', label: 'Botanical & Nature' },
  { id: 'tech', label: 'Tech & Circuits' },
  { id: 'retro', label: 'Retro & Optical' },
  { id: 'ui-utility', label: 'UI Utility & Masks' },
];

interface SidebarProps {
  activeGeneratorId: string;
  savedItems: readonly SavedCreation[];
  onSelectGenerator: (id: string) => void;
  onLoadSaved: (item: SavedCreation) => void;
  onRemoveSaved: (id: string) => void;
}

export function Sidebar({
  activeGeneratorId,
  savedItems,
  onSelectGenerator,
  onLoadSaved,
  onRemoveSaved,
}: SidebarProps) {
  const [query, setQuery] = useState('');

  const thumbnails = useMemo(() => {
    const map = new Map<string, ReturnType<typeof renderElement>>();
    for (const gen of GENERATORS) {
      const p = gen.presets[0];
      const pal = getPaletteById(p?.paletteId ?? 'saas-indigo');
      map.set(
        gen.id,
        renderElement({
          generatorId: gen.id,
          seed: `${p?.seed ?? 'thumb'}-nav`,
          params: p?.params,
          palette: pal,
          width:
            gen.id === 'waves' || gen.id === 'squiggle' || gen.id === 'ribbon'
              ? 180
              : 120,
          height: 120,
          polish: {
            ...DEFAULT_POLISH,
            ...p?.polish,
            grain: 0,
            shadow: false,
            motion: 'none',
          },
        }),
      );
    }
    return map;
  }, []);

  const grouped = useMemo(() => {
    const q = query.trim().toLowerCase();
    return CATEGORY_META.map((cat) => ({
      ...cat,
      items: GENERATORS.filter((g): g is AnyElementGenerator => {
        if (g.category !== cat.id) return false;
        if (!q) return true;
        return (
          g.name.toLowerCase().includes(q) ||
          g.shortName.toLowerCase().includes(q) ||
          g.description.toLowerCase().includes(q)
        );
      }),
    })).filter((g) => g.items.length > 0);
  }, [query]);

  return (
    <nav aria-label="Element generators" className="flex flex-col gap-4 p-3">
      {/* Quick Generator Search */}
      <div className="relative">
        <Search
          className="pointer-events-none absolute top-1/2 left-2.5 h-3.5 w-3.5 -translate-y-1/2 text-zinc-400"
          aria-hidden="true"
        />
        <label htmlFor="catalog-search" className="visually-hidden">
          Filter element generators
        </label>
        <input
          id="catalog-search"
          type="search"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder={`Search ${GENERATORS.length} elements…`}
          className="min-h-[32px] w-full rounded-lg border border-zinc-200 bg-white pr-2.5 pl-8 text-xs text-zinc-800 placeholder:text-zinc-400 hover:border-zinc-300"
        />
      </div>

      {/* Saved Brand Kit Bookmarks */}
      {savedItems.length > 0 && !query.trim() && (
        <div>
          <h2 className="flex items-center gap-1.5 px-2 pb-1 text-[10px] font-semibold tracking-wider text-indigo-600 uppercase">
            <Bookmark className="h-3 w-3" aria-hidden="true" />
            Saved Kit ({savedItems.length})
          </h2>
          <ul className="flex flex-col gap-1" role="list">
            {savedItems.slice(0, 8).map((item) => (
              <li
                key={item.id}
                className="flex items-center gap-1 rounded-lg border border-zinc-200/80 bg-white pr-1"
              >
                <button
                  type="button"
                  onClick={() => onLoadSaved(item)}
                  className="flex min-h-[34px] min-w-0 flex-1 items-center gap-2 px-2 py-1 text-left text-xs text-zinc-800 hover:text-zinc-950"
                >
                  <span
                    aria-hidden="true"
                    className="h-3 w-3 shrink-0 rounded-full border border-black/10"
                    style={{ backgroundColor: item.palette.colors[0] ?? '#4f46e5' }}
                  />
                  <span className="truncate font-medium">{item.label}</span>
                  {item.setCount > 1 && (
                    <span className="rounded bg-zinc-100 px-1 font-mono text-[10px] text-zinc-600">
                      ×{item.setCount}
                    </span>
                  )}
                </button>
                <button
                  type="button"
                  onClick={() => onRemoveSaved(item.id)}
                  aria-label={`Remove ${item.label} from saved kit`}
                  className="inline-flex min-h-[24px] min-w-[24px] items-center justify-center rounded-md text-zinc-400 hover:bg-zinc-100 hover:text-rose-600"
                >
                  <Trash2 className="h-3 w-3" aria-hidden="true" />
                </button>
              </li>
            ))}
          </ul>
        </div>
      )}

      {/* Categorized Generators */}
      {grouped.map((group) => (
        <div key={group.id}>
          <h2 className="px-2 pb-1 text-[10px] font-semibold tracking-wider text-zinc-500 uppercase">
            {group.label}
          </h2>
          <ul className="flex flex-col gap-0.5" role="list">
            {group.items.map((gen) => {
              const active = gen.id === activeGeneratorId;
              const thumbScene = thumbnails.get(gen.id);
              const thumbPal = getPaletteById(gen.presets[0]?.paletteId ?? 'saas-indigo');
              const darkThumb = thumbPal.theme === 'dark';
              return (
                <li key={gen.id}>
                  <button
                    type="button"
                    onClick={() => onSelectGenerator(gen.id)}
                    aria-current={active ? 'page' : undefined}
                    className={`group flex w-full min-h-[44px] items-center gap-2.5 rounded-lg border px-2 py-1.5 text-left transition-colors ${
                      active
                        ? 'border-zinc-900 bg-zinc-900 text-white shadow-xs'
                        : 'border-transparent bg-transparent text-zinc-800 hover:border-zinc-200 hover:bg-white'
                    }`}
                  >
                    <span
                      aria-hidden="true"
                      className={`h-8 w-8 shrink-0 overflow-hidden rounded-md border ${
                        active ? 'border-white/20' : 'border-zinc-200'
                      }`}
                      style={{
                        backgroundColor: darkThumb ? '#09090b' : '#ffffff',
                      }}
                    >
                      {thumbScene && (
                        <SvgSceneView
                          scene={thumbScene}
                          decorative
                          className="h-full w-full object-contain"
                        />
                      )}
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-[12.5px] font-medium leading-tight">
                        {gen.name}
                      </span>
                      <span
                        className={`mt-0.5 block truncate text-[10.5px] leading-tight ${
                          active ? 'text-zinc-300' : 'text-zinc-500'
                        }`}
                      >
                        {gen.controls.length} controls • {gen.presets.length} presets
                      </span>
                    </span>
                  </button>
                </li>
              );
            })}
          </ul>
        </div>
      ))}

      {grouped.length === 0 && (
        <p className="px-2 text-xs text-zinc-500">No generators match "{query}".</p>
      )}
    </nav>
  );
}
