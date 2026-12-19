import { Check, Scale } from 'lucide-react';

function CompareButton({ active = false, onClick, className = '' }) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={active}
      aria-label={active ? 'Remove from comparison' : 'Add to comparison'}
      title={active ? 'Remove from comparison' : 'Add to 2-swap comparison'}
      className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-[11px] font-bold border transition-all active:scale-95 ${
        active
          ? 'bg-[#F97316]/20 text-[#F97316] border-[#F97316]/50 shadow-sm shadow-[#F97316]/20'
          : 'bg-[#262626] text-zinc-200 border-zinc-700 hover:text-white hover:border-[#F97316] hover:bg-[#F97316]/10'
      } ${className}`}
    >
      {active ? <Check className="w-3.5 h-3.5" /> : <Scale className="w-3.5 h-3.5" />}
      <span>+ Compare</span>
    </button>
  );
}

export default CompareButton;
