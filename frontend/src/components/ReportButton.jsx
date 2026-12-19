import { Flag } from 'lucide-react';

export default function ReportButton({ reported = false, reportCount = 0, onClick }) {
  const underReview = Number(reportCount) >= 3;

  return (
    <>
      <button
        type="button"
        onClick={onClick}
        disabled={reported}
        aria-label={reported ? 'Already flagged for review' : 'Report outdated or broken link'}
        title={reported ? 'Already flagged for review — thanks!' : 'Report outdated / broken link'}
        className={`p-2 rounded-xl border transition-all active:scale-95 ${
          reported
            ? 'bg-amber-500/15 text-amber-300 border-amber-500/40 cursor-default'
            : 'bg-[#262626] text-[#71717A] border-zinc-700 hover:text-amber-300 hover:border-amber-500/50'
        }`}
      >
        <Flag className={`w-3.5 h-3.5 ${reported ? 'fill-current' : ''}`} />
      </button>
      {underReview && (
        <span
          title="Multiple users flagged this swap as outdated or broken"
          className="px-2 py-0.5 rounded-full bg-amber-500/15 text-amber-300 border border-amber-500/30 text-[10px] font-bold whitespace-nowrap"
        >
          Under Review
        </span>
      )}
    </>
  );
}
