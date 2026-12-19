import { Plus, Scale, X } from 'lucide-react';
import ToolLogo from './ToolLogo';

function SelectedChip({ item, onRemove }) {
  if (!item) return null;
  const { alt } = item;
  return (
    <div className="inline-flex items-center gap-1.5 pl-1.5 pr-1 py-1 rounded-xl bg-[#171717] border border-[#262626] min-w-0">
      <ToolLogo name={alt.name} className="w-6 h-6 rounded-md text-[10px]" />
      <span className="text-xs font-bold text-white truncate max-w-[3.25rem] min-[360px]:max-w-[4.5rem] min-[400px]:max-w-[6rem] sm:max-w-[9.5rem]">{alt.name}</span>
      <button
        type="button"
        onClick={() => onRemove(alt.id)}
        aria-label={`Remove ${alt.name} from comparison`}
        title={`Remove ${alt.name}`}
        className="p-1 rounded-lg text-[#71717A] hover:text-white hover:bg-[#262626] transition-colors"
      >
        <X className="w-3 h-3" />
      </button>
    </div>
  );
}

function CompareTray({ items = [], onRemove, onClear, onCompare }) {
  if (!items.length) return null;
  const ready = items.length === 2;

  return (
    <div className="fixed bottom-4 left-1/2 -translate-x-1/2 z-[80] w-[calc(100%-1.5rem)] max-w-3xl">
      <div
        role="region"
        aria-label="Comparison tray"
        className="bg-[#121212] border border-neutral-800 rounded-2xl shadow-2xl shadow-black/80 px-3 py-3 sm:px-4 flex flex-col sm:flex-row sm:items-center gap-2.5"
      >
        <div className="flex items-center gap-2 min-w-0 flex-1">
          <span className="hidden sm:flex items-center justify-center w-8 h-8 rounded-xl bg-[#F97316]/15 border border-[#F97316]/40 text-[#F97316] shrink-0">
            <Scale className="w-4 h-4" />
          </span>
          <div className="flex items-center gap-1.5 sm:gap-2 min-w-0 flex-1">
            <SelectedChip item={items[0]} onRemove={onRemove} />
            <span className="text-[10px] font-black uppercase tracking-widest text-[#F97316] shrink-0">vs</span>
            {items[1] ? (
              <SelectedChip item={items[1]} onRemove={onRemove} />
            ) : (
              <span className="inline-flex items-center gap-1.5 px-2.5 sm:px-3 py-1.5 rounded-xl border border-dashed border-zinc-700 bg-[#151515] text-[11px] font-semibold text-[#A1A1AA] whitespace-nowrap">
                <Plus className="w-3 h-3" />
                <span>Select 2nd tool...</span>
              </span>
            )}
          </div>
        </div>

        <div className="flex items-center justify-end gap-2 shrink-0">
          <button
            type="button"
            onClick={onClear}
            className="px-3 py-2 rounded-xl text-xs font-bold text-[#A1A1AA] bg-[#171717] border border-[#262626] hover:text-white hover:border-zinc-600 transition-all active:scale-95"
          >
            Clear
          </button>
          <button
            type="button"
            onClick={onCompare}
            disabled={!ready}
            title={ready ? 'Open side-by-side VS Mode comparison' : 'Select 2 swaps to compare'}
            className={`inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-black tracking-tight transition-all ${
              ready
                ? 'bg-gradient-to-r from-[#F97316] to-[#EA580C] text-white shadow-lg shadow-[#F97316]/50 ring-2 ring-[#F97316]/30 hover:brightness-110 hover:shadow-[#F97316]/70 active:scale-95'
                : 'bg-[#1A1A1A] text-[#71717A] border border-[#262626] cursor-not-allowed'
            }`}
          >
            <span>Compare Now ({items.length}/2)</span>{' '}
            <span aria-hidden="true">→</span>
          </button>
        </div>
      </div>
    </div>
  );
}

export default CompareTray;
