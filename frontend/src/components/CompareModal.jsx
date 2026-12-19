import { useEffect } from 'react';
import {
  AlertCircle,
  Award,
  Check,
  Copy,
  Cpu,
  FileText,
  Scale,
  ShieldCheck,
  Star,
  Terminal,
  ThumbsUp,
  Trophy,
  X
} from 'lucide-react';
import ToolLogo from './ToolLogo';
import { inferSetupRequirement } from '../utils/compareSetup';

const SKIP_FALLBACK = 'You require cloud-managed accounts or zero local setup configuration.';

const scoreOf = (alt) => {
  const raw = alt?.qualityScore;
  if (raw === null || raw === undefined || raw === '') return null;
  const num = Number(raw);
  return Number.isNaN(num) ? null : num;
};

const formatStars = (alt) => {
  const raw = alt?.stars;
  if (raw === null || raw === undefined) return 'N/A';
  const text = String(raw).trim();
  return text || 'N/A';
};

const formatUpvotes = (alt) => {
  const num = Number(alt?.upvotes || 0);
  return Number.isFinite(num) ? num.toLocaleString() : '0';
};

function HeaderCard({ item }) {
  const { alt, tool } = item;
  return (
    <div className="bg-[#171717] border border-neutral-800 rounded-2xl p-4 flex items-center gap-3 min-w-0">
      <ToolLogo name={alt.name} className="w-11 h-11 rounded-xl text-base shadow-md" />
      <div className="min-w-0">
        <div className="flex flex-wrap items-center gap-2">
          <h3 className="text-sm sm:text-base font-black text-white truncate max-w-full">{alt.name}</h3>
          {alt.isTopQualityPick && (
            <span
              title="Highest-quality free alternative for this paid tool"
              className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded-md bg-gradient-to-r from-[#F59E0B]/25 via-[#F97316]/15 to-transparent text-[#FCD34D] border border-[#F59E0B]/50 text-[9px] font-black tracking-wide"
            >
              <Trophy className="w-2.5 h-2.5" />
              <span>Top Pick</span>
            </span>
          )}
        </div>
        <p className="text-[11px] text-[#A1A1AA] truncate mt-0.5">
          Free swap for <span className="font-semibold text-zinc-300">{tool?.name || 'paid AI tool'}</span>
        </p>
      </div>
    </div>
  );
}

function LabelCell({ icon: Icon, children }) {
  return (
    <div className="flex items-center gap-2 px-3 sm:px-4 py-3.5 bg-[#0D0D0D] border-b border-neutral-800 text-[10px] sm:text-[11px] font-bold uppercase tracking-wider text-[#71717A]">
      <Icon className="w-3.5 h-3.5 text-[#F97316] shrink-0" />
      <span>{children}</span>
    </div>
  );
}

function ValueCell({ children, highlight = false }) {
  return (
    <div
      className={`px-3 sm:px-4 py-3.5 border-b border-l border-neutral-800 text-sm text-zinc-200 min-w-0 ${
        highlight ? 'bg-[#10B981]/10' : 'bg-[#121212]'
      }`}
    >
      {children}
    </div>
  );
}

function ScoreValue({ score, higher }) {
  return (
    <div className="flex flex-wrap items-center gap-1.5">
      <span
        className={`font-black tabular-nums ${
          higher ? 'text-[#10B981] text-base sm:text-lg' : score === null ? 'text-[#71717A] text-sm' : 'text-white text-base sm:text-lg'
        }`}
      >
        {score === null ? 'N/A' : `★ ${score.toFixed(1)}/10`}
      </span>
      {higher && (
        <span className="px-1.5 py-0.5 rounded-md bg-[#10B981]/15 border border-[#10B981]/30 text-[#10B981] text-[10px] font-black tracking-wide">
          Higher
        </span>
      )}
    </div>
  );
}

function InstallCommand({ alt, onCopy, copiedId }) {
  const command = alt.installCommand || 'See repository README';
  const copyId = `compare-${alt.id}`;
  const copied = copiedId === copyId;
  return (
    <div className="flex items-start gap-2">
      <code className="flex-1 min-w-0 bg-[#0D0D0D] border border-neutral-800 rounded-lg px-2.5 py-2 font-mono text-[11px] leading-relaxed text-zinc-300 break-all select-all">
        {command}
      </code>
      <button
        type="button"
        onClick={() => onCopy(command, copyId)}
        title={copied ? 'Copied!' : 'Copy install command'}
        aria-label={copied ? 'Copied install command' : `Copy install command for ${alt.name}`}
        className={`shrink-0 p-2 rounded-lg border transition-all active:scale-95 ${
          copied
            ? 'bg-[#10B981]/15 border-[#10B981]/40 text-[#10B981]'
            : 'bg-[#171717] border-[#262626] text-[#A1A1AA] hover:text-white hover:border-[#F97316]'
        }`}
      >
        {copied ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
      </button>
    </div>
  );
}

function CompareModal({ items = [], onClose, onCopy, copiedId }) {
  useEffect(() => {
    const handleKeyDown = (event) => {
      if (event.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [onClose]);

  const [first, second] = items;
  if (!first || !second) return null;

  const firstScore = scoreOf(first.alt);
  const secondScore = scoreOf(second.alt);
  const firstHigher = firstScore !== null && secondScore !== null && firstScore > secondScore;
  const secondHigher = firstScore !== null && secondScore !== null && secondScore > firstScore;

  const firstSetup = inferSetupRequirement(first.alt);
  const secondSetup = inferSetupRequirement(second.alt);

  return (
    <div
      className="fixed inset-0 z-[100] bg-black/80 backdrop-blur-sm overflow-y-auto"
      role="dialog"
      aria-modal="true"
      aria-labelledby="compare-modal-title"
      onClick={onClose}
    >
      <div className="min-h-full flex items-start sm:items-center justify-center p-3 sm:p-6">
        <div
          className="w-full max-w-4xl bg-[#121212] border border-neutral-800 rounded-3xl shadow-2xl shadow-black/80 overflow-hidden my-4"
          onClick={(e) => e.stopPropagation()}
        >
          <div className="flex items-center justify-between gap-3 px-4 sm:px-7 py-4 border-b border-neutral-800 bg-[#0D0D0D]">
            <div className="flex items-center gap-3 min-w-0">
              <span className="w-9 h-9 sm:w-10 sm:h-10 rounded-xl bg-gradient-to-br from-[#F97316] to-[#EA580C] flex items-center justify-center shadow-lg shadow-[#F97316]/30 shrink-0">
                <Scale className="w-5 h-5 text-white" />
              </span>
              <div className="min-w-0">
                <span className="block text-[10px] font-black uppercase tracking-[0.22em] text-[#F97316]">VS Mode</span>
                <h2 id="compare-modal-title" className="text-base sm:text-lg font-black text-white leading-tight truncate">
                  Side-by-Side Swap Comparison
                </h2>
              </div>
            </div>
            <button
              type="button"
              onClick={onClose}
              autoFocus
              aria-label="Close comparison"
              className="p-2 rounded-xl bg-[#171717] border border-neutral-800 text-[#A1A1AA] hover:text-white hover:border-[#F97316] transition-all active:scale-95 shrink-0"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <div className="p-4 sm:p-7 space-y-5">
            <div className="grid grid-cols-1 sm:grid-cols-[1fr_auto_1fr] gap-3 sm:gap-4 items-stretch sm:items-center">
              <HeaderCard item={first} />
              <div
                aria-hidden="true"
                className="justify-self-center self-center w-9 h-9 rounded-full bg-[#F97316]/15 border border-[#F97316]/40 text-[#F97316] flex items-center justify-center text-[10px] font-black tracking-widest shadow-sm shadow-[#F97316]/20"
              >
                VS
              </div>
              <HeaderCard item={second} />
            </div>

            <div className="rounded-2xl border border-neutral-800 overflow-x-auto bg-[#121212]">
              <div className="grid grid-cols-[104px_minmax(0,1fr)_minmax(0,1fr)] sm:grid-cols-[150px_minmax(0,1fr)_minmax(0,1fr)] min-w-[520px] sm:min-w-0 [&>div:last-child>*]:border-b-0">
                <div className="contents">
                  <LabelCell icon={Award}>Quality Score</LabelCell>
                  <ValueCell highlight={firstHigher}>
                    <ScoreValue score={firstScore} higher={firstHigher} />
                  </ValueCell>
                  <ValueCell highlight={secondHigher}>
                    <ScoreValue score={secondScore} higher={secondHigher} />
                  </ValueCell>
                </div>

                <div className="contents">
                  <LabelCell icon={Star}>GitHub Stars</LabelCell>
                  <ValueCell>
                    <span className="inline-flex items-center gap-1.5 font-semibold text-white tabular-nums">
                      <Star className="w-3.5 h-3.5 text-[#F97316] fill-[#F97316] shrink-0" />
                      <span>{formatStars(first.alt)}</span>
                    </span>
                  </ValueCell>
                  <ValueCell>
                    <span className="inline-flex items-center gap-1.5 font-semibold text-white tabular-nums">
                      <Star className="w-3.5 h-3.5 text-[#F97316] fill-[#F97316] shrink-0" />
                      <span>{formatStars(second.alt)}</span>
                    </span>
                  </ValueCell>
                </div>

                <div className="contents">
                  <LabelCell icon={ThumbsUp}>Community Upvotes</LabelCell>
                  <ValueCell>
                    <span className="inline-flex items-center gap-1.5 font-semibold text-white tabular-nums">
                      <ThumbsUp className="w-3.5 h-3.5 text-[#F97316] shrink-0" />
                      <span>{formatUpvotes(first.alt)} upvotes</span>
                    </span>
                  </ValueCell>
                  <ValueCell>
                    <span className="inline-flex items-center gap-1.5 font-semibold text-white tabular-nums">
                      <ThumbsUp className="w-3.5 h-3.5 text-[#F97316] shrink-0" />
                      <span>{formatUpvotes(second.alt)} upvotes</span>
                    </span>
                  </ValueCell>
                </div>

                <div className="contents">
                  <LabelCell icon={FileText}>License</LabelCell>
                  <ValueCell>
                    <span className="inline-flex items-center gap-1.5 px-2 py-1 rounded-lg bg-[#262626] border border-zinc-700 text-xs font-bold text-zinc-200">
                      <ShieldCheck className="w-3.5 h-3.5 text-[#10B981] shrink-0" />
                      <span>{first.alt.license || 'Not specified'}</span>
                    </span>
                  </ValueCell>
                  <ValueCell>
                    <span className="inline-flex items-center gap-1.5 px-2 py-1 rounded-lg bg-[#262626] border border-zinc-700 text-xs font-bold text-zinc-200">
                      <ShieldCheck className="w-3.5 h-3.5 text-[#10B981] shrink-0" />
                      <span>{second.alt.license || 'Not specified'}</span>
                    </span>
                  </ValueCell>
                </div>

                <div className="contents">
                  <LabelCell icon={Cpu}>Hardware / Setup</LabelCell>
                  <ValueCell>
                    <div className="space-y-1.5">
                      <span className="inline-flex px-2 py-1 rounded-lg bg-[#F97316]/10 border border-[#F97316]/30 text-[#FDBA74] text-[11px] font-bold">
                        {firstSetup.label}
                      </span>
                      <p className="text-[11px] leading-relaxed text-[#A1A1AA]">{firstSetup.detail}</p>
                    </div>
                  </ValueCell>
                  <ValueCell>
                    <div className="space-y-1.5">
                      <span className="inline-flex px-2 py-1 rounded-lg bg-[#F97316]/10 border border-[#F97316]/30 text-[#FDBA74] text-[11px] font-bold">
                        {secondSetup.label}
                      </span>
                      <p className="text-[11px] leading-relaxed text-[#A1A1AA]">{secondSetup.detail}</p>
                    </div>
                  </ValueCell>
                </div>

                <div className="contents">
                  <LabelCell icon={AlertCircle}>Honest Trade-off</LabelCell>
                  <ValueCell>
                    <p className="flex items-start gap-2 text-xs leading-relaxed text-amber-200 bg-amber-500/10 border border-amber-500/20 rounded-lg px-2.5 py-2">
                      <AlertCircle className="w-3.5 h-3.5 text-amber-400 shrink-0 mt-0.5" />
                      <span className="min-w-0 break-words">
                        <strong className="font-bold text-amber-300">Skip it if:</strong> {first.alt.skipIf || SKIP_FALLBACK}
                      </span>
                    </p>
                  </ValueCell>
                  <ValueCell>
                    <p className="flex items-start gap-2 text-xs leading-relaxed text-amber-200 bg-amber-500/10 border border-amber-500/20 rounded-lg px-2.5 py-2">
                      <AlertCircle className="w-3.5 h-3.5 text-amber-400 shrink-0 mt-0.5" />
                      <span className="min-w-0 break-words">
                        <strong className="font-bold text-amber-300">Skip it if:</strong> {second.alt.skipIf || SKIP_FALLBACK}
                      </span>
                    </p>
                  </ValueCell>
                </div>

                <div className="contents">
                  <LabelCell icon={Terminal}>Install Command</LabelCell>
                  <ValueCell>
                    <InstallCommand alt={first.alt} onCopy={onCopy} copiedId={copiedId} />
                  </ValueCell>
                  <ValueCell>
                    <InstallCommand alt={second.alt} onCopy={onCopy} copiedId={copiedId} />
                  </ValueCell>
                </div>
              </div>
            </div>

            <p className="text-[10px] leading-relaxed text-[#71717A]">
              Hardware and setup requirements are inferred from each tool&apos;s install command and typical local deployment. Check the repository README before installing.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}

export default CompareModal;
