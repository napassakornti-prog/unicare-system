import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Check, ChevronDown, Search, X } from 'lucide-react';

export interface CustomSelectOption {
  value: string;
  label: string;
  group?: string;
  disabled?: boolean;
  badge?: string;
  badgeTone?: 'emerald' | 'rose' | 'amber' | 'slate';
  subLabel?: string;
}

const badgeCls = (tone?: CustomSelectOption['badgeTone']) => {
  if (tone === 'rose') return 'bg-rose-500/15 text-rose-600 dark:text-rose-400 border-rose-500/25';
  if (tone === 'amber') return 'bg-amber-500/15 text-amber-600 dark:text-amber-400 border-amber-500/25';
  if (tone === 'emerald') return 'bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 border-emerald-500/25';
  return 'bg-slate-500/10 text-slate-600 dark:text-slate-300 border-slate-500/20';
};

export default function CustomSelect({
  value,
  onChange,
  options,
  placeholder = '-- เลือกรายการ --',
  className = '',
  modalTitle,
  searchable = false,
  disabled = false,
}: {
  value: string;
  onChange: (val: string) => void;
  options: CustomSelectOption[];
  placeholder?: string;
  className?: string;
  modalTitle?: string;
  searchable?: boolean;
  disabled?: boolean;
}) {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState('');
  const [pos, setPos] = useState<{ top: number; left: number; width: number; maxH: number } | null>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);

  const selected = useMemo(() => options.find(o => o.value === value) || null, [options, value]);

  const filteredOptions = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return options;
    return options.filter(
      o =>
        o.label.toLowerCase().includes(q) ||
        (o.subLabel || '').toLowerCase().includes(q) ||
        (o.group || '').toLowerCase().includes(q)
    );
  }, [options, query]);

  const grouped = useMemo(() => {
    const sections: { group: string | null; items: CustomSelectOption[] }[] = [];
    const map = new Map<string, CustomSelectOption[]>();
    for (const o of filteredOptions) {
      const key = o.group || '';
      if (!map.has(key)) {
        const arr: CustomSelectOption[] = [];
        map.set(key, arr);
        sections.push({ group: o.group || null, items: arr });
      }
      map.get(key)!.push(o);
    }
    return sections;
  }, [filteredOptions]);

  const updateDesktopPos = () => {
    if (!triggerRef.current) return;
    const rect = triggerRef.current.getBoundingClientRect();
    const spaceBelow = window.innerHeight - rect.bottom - 16;
    const spaceAbove = rect.top - 16;
    const openUp = spaceBelow < 220 && spaceAbove > spaceBelow;
    const maxH = Math.min(340, Math.max(160, openUp ? spaceAbove : spaceBelow));
    const width = Math.max(rect.width, 240);
    const left = Math.min(rect.left, window.innerWidth - width - 12);
    const top = openUp ? Math.max(12, rect.top - maxH - 6) : rect.bottom + 6;
    setPos({ top, left: Math.max(12, left), width, maxH });
  };

  useEffect(() => {
    if (!open) {
      setQuery('');
      return;
    }
    updateDesktopPos();
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false);
    };
    const onResize = () => updateDesktopPos();
    window.addEventListener('keydown', onKey);
    window.addEventListener('resize', onResize);
    return () => {
      window.removeEventListener('keydown', onKey);
      window.removeEventListener('resize', onResize);
    };
  }, [open]);

  const renderList = () => (
    <div className="p-1.5 space-y-1">
      {filteredOptions.length === 0 ? (
        <p className="text-xs text-slate-400 text-center py-6">ไม่พบรายการที่ค้นหา</p>
      ) : (
        grouped.map((sec, idx) => (
          <div key={sec.group || `ungrouped-${idx}`} className={idx > 0 ? 'pt-1.5 border-t border-slate-200/70 dark:border-slate-800' : ''}>
            {sec.group && (
              <div className="px-3 py-1.5 text-[11px] font-bold text-slate-400 dark:text-slate-500">
                {sec.group}
              </div>
            )}
            <div className="space-y-0.5">
              {sec.items.map(o => {
                const isSelected = o.value === value;
                return (
                  <button
                    key={`${sec.group || ''}-${o.value}`}
                    type="button"
                    disabled={o.disabled}
                    onClick={() => {
                      onChange(o.value);
                      setOpen(false);
                    }}
                    className={`w-full px-3 py-2.5 rounded-xl text-left text-xs flex items-center gap-2.5 transition-all ${
                      o.disabled
                        ? 'opacity-45 cursor-not-allowed'
                        : isSelected
                          ? 'bg-teal-500/12 text-teal-700 dark:text-teal-300 font-bold'
                          : 'text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800/80'
                    }`}
                  >
                    <span className="w-4 shrink-0 flex items-center justify-center">
                      {isSelected && <Check size={14} className="text-teal-600 dark:text-teal-400" />}
                    </span>
                    <div className="flex-1 min-w-0">
                      <p className="leading-snug break-words">{o.label}</p>
                      {o.subLabel && (
                        <p className="text-[10px] text-slate-400 dark:text-slate-500 truncate mt-0.5">{o.subLabel}</p>
                      )}
                    </div>
                    {o.badge && (
                      <span className={`px-2 py-0.5 rounded-full border text-[10px] font-bold shrink-0 whitespace-nowrap ${badgeCls(o.badgeTone)}`}>
                        {o.badge}
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
          </div>
        ))
      )}
    </div>
  );

  return (
    <>
      <button
        ref={triggerRef}
        type="button"
        disabled={disabled}
        onClick={() => !disabled && setOpen(v => !v)}
        className={`w-full text-left flex items-center justify-between gap-2 transition-all outline-none focus:border-teal-500 focus:ring-2 focus:ring-teal-500/20 disabled:opacity-50 ${className}`}
      >
        <span className={`truncate ${selected && selected.value !== '' ? '' : 'text-slate-400'}`}>
          {selected ? selected.label : placeholder}
        </span>
        <ChevronDown size={15} className={`shrink-0 text-slate-400 transition-transform duration-150 ${open ? 'rotate-180' : ''}`} />
      </button>

      {open && (
        <div className="fixed inset-0 z-[100]">
          {/* Backdrop */}
          <div
            className="fixed inset-0 bg-black/30 sm:bg-black/10 backdrop-blur-[2px] sm:backdrop-blur-none"
            onClick={() => setOpen(false)}
          />

          {/* Mobile (< 640px): Floating iOS-style rounded card */}
          <div className="sm:hidden fixed inset-0 flex items-center justify-center p-5 pointer-events-none">
            <div
              className="pointer-events-auto w-full max-w-sm rounded-3xl bg-white/95 dark:bg-slate-900/95 backdrop-blur-xl border border-slate-200/80 dark:border-slate-700/80 shadow-2xl overflow-hidden flex flex-col max-h-[75vh]"
              onClick={e => e.stopPropagation()}
            >
              <div className="px-4 py-3 border-b border-slate-200/70 dark:border-slate-800 flex items-center justify-between gap-2">
                <span className="text-xs font-bold text-slate-700 dark:text-slate-200 truncate">
                  {modalTitle || placeholder}
                </span>
                <button
                  type="button"
                  onClick={() => setOpen(false)}
                  className="p-1.5 rounded-full hover:bg-slate-200/60 dark:hover:bg-slate-800 text-slate-400"
                >
                  <X size={16} />
                </button>
              </div>
              {searchable && (
                <div className="p-2.5 border-b border-slate-200/70 dark:border-slate-800">
                  <div className="relative">
                    <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
                    <input
                      autoFocus
                      value={query}
                      onChange={e => setQuery(e.target.value)}
                      placeholder="ค้นหา..."
                      className="w-full pl-8 pr-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs text-slate-800 dark:text-slate-100 outline-none focus:border-teal-500"
                    />
                  </div>
                </div>
              )}
              <div className="overflow-y-auto overscroll-contain">
                {renderList()}
              </div>
            </div>
          </div>

          {/* Desktop (>= 640px): Anchored floating iOS-style popover */}
          {pos && (
            <div
              style={{ top: pos.top, left: pos.left, width: pos.width, maxHeight: pos.maxH }}
              className="hidden sm:flex flex-col fixed rounded-2xl bg-white/98 dark:bg-slate-900/98 backdrop-blur-xl border border-slate-200 dark:border-slate-700 shadow-2xl overflow-hidden"
              onClick={e => e.stopPropagation()}
            >
              {searchable && (
                <div className="p-2 border-b border-slate-200/70 dark:border-slate-800">
                  <div className="relative">
                    <Search size={13} className="absolute left-2.5 top-1/2 -translate-y-1/2 text-slate-400" />
                    <input
                      autoFocus
                      value={query}
                      onChange={e => setQuery(e.target.value)}
                      placeholder="ค้นหา..."
                      className="w-full pl-8 pr-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs text-slate-800 dark:text-slate-100 outline-none focus:border-teal-500"
                    />
                  </div>
                </div>
              )}
              <div className="overflow-y-auto overscroll-contain custom-scrollbar">
                {renderList()}
              </div>
            </div>
          )}
        </div>
      )}
    </>
  );
}
