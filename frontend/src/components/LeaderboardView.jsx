import { useMemo, useState } from 'react';
import {
  Trophy,
  Flame,
  Clock,
  Star,
  ThumbsUp,
  ChevronRight,
  Loader2,
  Cpu,
  Sparkles,
  RefreshCw,
  Award
} from 'lucide-react';
import TrendingReleases from './TrendingReleases';
import ToolLogo from './ToolLogo';
import CompareButton from './CompareButton';
import ReportButton from './ReportButton';
import { categoryLabel } from '../utils/categories';

const CATEGORIES = [
  { id: 'All', label: 'All' },
  { id: 'Coding', label: 'Coding' },
  { id: 'Voice', label: 'Audio & Voice' },
  { id: 'Music', label: 'Music & Song' },
  { id: 'Video', label: 'Video' },
  { id: 'Image & Design', label: 'Image & Design' },
  { id: 'Research & Agents', label: 'Research & Agents' }
];

const SORT_OPTIONS = [
  { id: 'top', label: 'Top', icon: Flame },
  { id: 'quality', label: 'Top Quality', icon: Award },
  { id: 'new', label: 'New', icon: Clock }
];

const formatSyncTime = (iso) => {
  if (!iso) return null;
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return null;
  return date.toLocaleString(undefined, {
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit'
  });
};

const formatQuality = (score) => {
  if (score === null || score === undefined || Number.isNaN(Number(score))) return null;
  return Number(score).toFixed(1);
};

const parseStars = (value) => {
  if (value === null || value === undefined) return 0;
  if (typeof value === 'number') return value;
  const str = String(value).trim().toLowerCase();
  if (!str || str === 'n/a') return 0;
  const num = parseFloat(str.replace(/[^0-9.]/g, ''));
  if (Number.isNaN(num)) return 0;
  if (str.includes('m')) return Math.round(num * 1_000_000);
  if (str.includes('k')) return Math.round(num * 1_000);
  return Math.round(num);
};

const matchesCategory = (tool, alt, category) => {
  if (category === 'All') return true;
  const toolCategory = (tool.category || '').toLowerCase();
  const text = `${alt.name} ${alt.description}`.toLowerCase();
  switch (category) {
    case 'Coding':
      return toolCategory === 'coding';
    case 'Voice':
      return toolCategory === 'voice'
        || tool.slug === 'otter-ai'
        || (toolCategory !== 'music' && /audio|transcri|speech|voice|sound/.test(text));
    case 'Music':
      return toolCategory === 'music';
    case 'Video':
      return toolCategory === 'video';
    case 'Image & Design':
      return toolCategory === 'image' || toolCategory === 'presentation';
    case 'Research & Agents':
      return toolCategory === 'research'
        || toolCategory === 'assistant'
        || (toolCategory === 'productivity' && tool.slug !== 'otter-ai');
    default:
      return true;
  }
};

const rankBadgeClass = (index) => {
  if (index === 0) return 'bg-gradient-to-br from-[#F97316] to-[#EA580C] text-white border-transparent shadow-lg shadow-[#F97316]/25';
  if (index === 1) return 'bg-gradient-to-br from-zinc-200 to-zinc-400 text-zinc-900 border-transparent shadow-lg shadow-zinc-500/20';
  if (index === 2) return 'bg-gradient-to-br from-amber-500 to-amber-700 text-white border-transparent shadow-lg shadow-amber-700/20';
  return 'bg-[#141414] text-[#A1A1AA] border-[#262626]';
};

function LeaderboardView({
  tools,
  loading,
  votedAltIds,
  onUpvote,
  reportedAltIds = [],
  onReport,
  onOpenTool,
  compareAltIds = [],
  onToggleCompare,
  syncInfo,
  syncingGithub,
  onSyncGithub,
  trendingReleases,
  trendingLoading,
  onDiscoverTrending,
  discoveringTrending,
  discoverInfo
}) {
  const [sortMode, setSortMode] = useState('top');
  const [category, setCategory] = useState('All');

  const allEntries = useMemo(() => {
    const entries = [];
    (tools || []).forEach((tool) => {
      (tool.freeAlternatives || []).forEach((alt) => {
        entries.push({
          alt,
          tool,
          stars: parseStars(alt.stars),
          upvotes: alt.upvotes || 0,
          qualityScore: alt.qualityScore ?? 0,
          isTopQualityPick: Boolean(alt.isTopQualityPick)
        });
      });
    });
    return entries;
  }, [tools]);

  const topQualityCount = useMemo(
    () => allEntries.filter((entry) => entry.isTopQualityPick).length,
    [allEntries]
  );

  const maxStars = useMemo(
    () => allEntries.reduce((max, entry) => Math.max(max, entry.stars), 0),
    [allEntries]
  );

  const totalStars = useMemo(
    () => allEntries.reduce((sum, entry) => sum + entry.stars, 0),
    [allEntries]
  );

  const filteredEntries = useMemo(() => {
    const filtered = allEntries.filter((entry) => matchesCategory(entry.tool, entry.alt, category));
    const sorted = [...filtered];
    if (sortMode === 'new') {
      sorted.sort((a, b) => (b.alt.id || 0) - (a.alt.id || 0));
    } else if (sortMode === 'quality') {
      sorted.sort((a, b) =>
        b.qualityScore - a.qualityScore
        || Number(b.isTopQualityPick) - Number(a.isTopQualityPick)
        || b.stars - a.stars
        || b.upvotes - a.upvotes
      );
    } else {
      sorted.sort((a, b) => b.stars - a.stars || b.upvotes - a.upvotes);
    }
    return sorted;
  }, [allEntries, category, sortMode]);

  const totalStarsLabel = totalStars >= 1_000_000
    ? `${(totalStars / 1_000_000).toFixed(1)}M`
    : `${Math.round(totalStars / 1_000)}k`;

  const activeCategoryLabel = CATEGORIES.find((cat) => cat.id === category)?.label || category;

  const syncedLabel = formatSyncTime(syncInfo?.lastSyncedAt);
  const isSyncing = Boolean(syncingGithub || syncInfo?.inProgress);
  const sortLabel = sortMode === 'quality'
    ? 'benchmark quality score'
    : sortMode === 'new'
      ? 'newest additions'
      : 'GitHub stars & upvotes';

  return (
    <main className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-7">
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6">
        <div>
          <span className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-[#171717] border border-[#262626] text-xs font-semibold text-[#F97316] mb-4">
            <Trophy className="w-3.5 h-3.5" />
            <span>Leaderboard · Ranked Open-Source Directory</span>
          </span>
          <h1 className="text-3xl sm:text-5xl font-extrabold tracking-tight text-white leading-tight">
            The most-loved free AI swaps,{' '}
            <span className="bg-gradient-to-r from-[#F97316] via-[#FB923C] to-[#10B981] bg-clip-text text-transparent">ranked.</span>
          </h1>
          <p className="text-sm sm:text-base text-[#A1A1AA] mt-3 max-w-2xl leading-relaxed">
            Every free, open-source alternative in the OpenSwap AI database — ranked by GitHub popularity and community upvotes.
          </p>
          <div className="flex flex-wrap items-center gap-2 mt-4 text-[11px] font-semibold text-[#A1A1AA]">
            <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-[#171717] border border-[#262626]">
              <Sparkles className="w-3 h-3 text-[#10B981]" />
              {loading ? '...' : `${allEntries.length} open-source tools`}
            </span>
            <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-[#171717] border border-[#262626]">
              <Star className="w-3 h-3 text-[#F97316]" />
              {loading ? '...' : `${totalStarsLabel} combined stars`}
            </span>
            <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-[#171717] border border-[#262626]">
              <Trophy className="w-3 h-3 text-[#F59E0B]" />
              {loading ? '...' : `${topQualityCount} Top Quality Outputs`}
            </span>
          </div>
        </div>

        <div className="inline-flex items-center gap-1 p-1 rounded-2xl bg-[#171717] border border-[#262626] self-start lg:self-auto shrink-0">
          {SORT_OPTIONS.map(({ id, label, icon: Icon }) => (
            <button
              key={id}
              onClick={() => setSortMode(id)}
              title={`Sort by: ${label}`}
              aria-pressed={sortMode === id}
              className={`inline-flex items-center gap-1.5 px-3.5 sm:px-4 py-2 rounded-xl text-xs font-bold transition-all whitespace-nowrap ${
                sortMode === id
                  ? 'bg-[#F97316] text-white shadow-md shadow-[#F97316]/25'
                  : 'text-[#A1A1AA] hover:text-white'
              }`}
            >
              <Icon className="w-3.5 h-3.5" />
              <span>{label}</span>
            </button>
          ))}
        </div>
      </div>

      <TrendingReleases
        compact
        releases={trendingReleases}
        loading={trendingLoading}
        onDiscover={onDiscoverTrending}
        discovering={discoveringTrending}
        discoverInfo={discoverInfo}
      />

      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          {CATEGORIES.map(({ id, label }) => (
            <button
              key={id}
              onClick={() => setCategory(id)}
              className={`px-3.5 py-2 rounded-xl text-xs font-semibold whitespace-nowrap transition-all border ${
                category === id
                  ? 'bg-[#F97316] text-white border-[#F97316] shadow-lg shadow-[#F97316]/25'
                  : 'bg-[#171717] text-[#A1A1AA] border-[#262626] hover:text-white hover:border-zinc-600'
              }`}
            >
              {label}
            </button>
          ))}
        </div>

        <div className="flex flex-wrap items-center gap-2 ml-auto">
          <span
            title={syncInfo?.message || 'Live GitHub stats sync status'}
            className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border text-[11px] font-bold whitespace-nowrap ${
              syncedLabel
                ? 'bg-[#10B981]/10 border-[#10B981]/25 text-[#10B981]'
                : 'bg-[#171717] border-[#262626] text-[#A1A1AA]'
            }`}
          >
            <span className="relative flex h-1.5 w-1.5">
              {syncedLabel && (
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-[#10B981] opacity-75" />
              )}
              <span className={`relative inline-flex rounded-full h-1.5 w-1.5 ${syncedLabel ? 'bg-[#10B981]' : 'bg-[#71717A]'}`} />
            </span>
            <span>{syncedLabel ? `Live Synced · ${syncedLabel}` : 'Awaiting Live Sync'}</span>
          </span>
          <button
            type="button"
            onClick={onSyncGithub}
            disabled={isSyncing || !onSyncGithub}
            title="Fetch the latest GitHub star counts and update dates"
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold bg-[#171717] border border-[#262626] hover:border-[#F97316] text-white transition-all disabled:opacity-60 disabled:cursor-wait"
          >
            <RefreshCw className={`w-3.5 h-3.5 text-[#F97316] ${isSyncing ? 'animate-spin' : ''}`} />
            <span>{isSyncing ? 'Syncing…' : 'Sync Latest Stats'}</span>
          </button>
        </div>
      </div>

      {syncInfo?.message && (
        <p
          className={`-mt-3 text-[11px] leading-relaxed ${
            syncInfo.rateLimited ? 'text-amber-400/90' : 'text-[#71717A]'
          }`}
        >
          {syncInfo.message}
        </p>
      )}

      <div className="flex items-center justify-between text-xs text-[#A1A1AA]">
        <span>
          Showing <strong className="text-white">{filteredEntries.length}</strong>{' '}
          {category === 'All' ? 'open-source swaps' : `${activeCategoryLabel} swaps`} · sorted by {sortLabel}
        </span>
      </div>

      {loading ? (
        <div className="space-y-3">
          {[1, 2, 3, 4, 5, 6].map((n) => (
            <div key={n} className="h-[92px] rounded-2xl bg-[#171717] border border-[#262626] animate-pulse flex items-center px-5 gap-4">
              <div className="w-9 h-9 rounded-xl bg-zinc-800"></div>
              <div className="w-11 h-11 rounded-2xl bg-zinc-800"></div>
              <div className="flex-1 space-y-2">
                <div className="h-4 w-40 bg-zinc-800 rounded"></div>
                <div className="h-3 w-64 bg-zinc-800 rounded"></div>
              </div>
              <Loader2 className="w-4 h-4 animate-spin text-[#F97316]" />
            </div>
          ))}
        </div>
      ) : filteredEntries.length === 0 ? (
        <div className="text-center py-20 bg-[#171717] border border-[#262626] rounded-3xl p-12">
          <Cpu className="w-12 h-12 text-[#A1A1AA] mx-auto mb-4" />
          <h2 className="text-xl font-bold text-white mb-2">No swaps in this category yet</h2>
          <p className="text-sm text-[#A1A1AA] mb-6">Try another category or switch the ranking toggle.</p>
          <button
            onClick={() => setCategory('All')}
            className="bg-[#F97316] hover:bg-[#EA580C] text-white px-5 py-2.5 rounded-xl text-sm font-semibold transition-all"
          >
            Show all swaps
          </button>
        </div>
      ) : (
        <div className="space-y-3">
          {filteredEntries.map(({ alt, tool, stars, upvotes, qualityScore, isTopQualityPick }, index) => {
            const hasVoted = votedAltIds.includes(alt.id);
            const widthPct = maxStars > 0 && stars > 0
              ? Math.max(4, Math.round((stars / maxStars) * 100))
              : 0;
            const hasStars = alt.stars && alt.stars !== 'N/A';
            const qualityLabel = formatQuality(qualityScore);
            return (
              <div
                key={alt.id}
                role="button"
                tabIndex={0}
                onClick={() => onOpenTool(tool.slug)}
                onKeyDown={(e) => {
                  if (e.target !== e.currentTarget) return;
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    onOpenTool(tool.slug);
                  }
                }}
                className={`group relative flex flex-col sm:flex-row sm:items-center gap-4 sm:gap-5 border rounded-2xl px-4 sm:px-5 py-4 transition-all cursor-pointer shadow-sm outline-none focus-visible:ring-2 focus-visible:ring-[#F97316] ${
                  isTopQualityPick
                    ? 'bg-gradient-to-r from-[#F59E0B]/[0.08] via-[#171717] to-[#171717] border-[#F59E0B]/50 hover:border-[#F59E0B] hover:shadow-xl hover:shadow-[#F59E0B]/15'
                    : 'bg-[#171717] hover:bg-[#1A1A1A] border-[#262626] hover:border-[#F97316]/60 hover:shadow-xl hover:shadow-[#F97316]/10'
                }`}
              >
                <span className={`w-9 h-9 shrink-0 rounded-xl border flex items-center justify-center text-sm font-black tabular-nums ${rankBadgeClass(index)}`}>
                  {index + 1}
                </span>

                <ToolLogo name={alt.name} className="w-11 h-11 rounded-2xl text-sm shadow-lg tracking-tight" />

                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <h2 className="text-sm sm:text-base font-bold text-white group-hover:text-[#F97316] transition-colors truncate">
                      {alt.name}
                    </h2>
                    <span className="px-1.5 py-0.5 rounded-md bg-[#10B981]/15 text-[#10B981] border border-[#10B981]/30 text-[10px] font-black tracking-wider">FREE</span>
                    <span className="px-1.5 py-0.5 rounded-md bg-[#10B981]/10 text-[#10B981] border border-[#10B981]/20 text-[10px] font-black tracking-wider">OSS</span>
                    <span className="px-2 py-0.5 rounded-md bg-[#262626] text-zinc-300 border border-zinc-700 text-[10px] font-semibold">
                      {categoryLabel(tool.category)}
                    </span>
                    {qualityLabel && (
                      <span
                        title="Model Quality Score (benchmark output quality out of 10)"
                        className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-[#F97316]/10 text-[#FDBA74] border border-[#F97316]/30 text-[10px] font-bold tabular-nums"
                      >
                        <span className="text-[#F97316]">★</span>
                        <span>{qualityLabel}/10 Quality</span>
                      </span>
                    )}
                    {isTopQualityPick && (
                      <span
                        title="Highest-quality free alternative for this paid tool"
                        className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-gradient-to-r from-[#F59E0B]/25 via-[#F97316]/15 to-transparent text-[#FCD34D] border border-[#F59E0B]/50 text-[10px] font-black tracking-wide shadow-sm shadow-[#F59E0B]/20"
                      >
                        <span aria-hidden="true">🏆</span>
                        <span>Top Quality Output</span>
                      </span>
                    )}
                  </div>
                  <p className="text-xs text-[#A1A1AA] mt-1 line-clamp-1">{alt.description}</p>
                  <p className="text-[11px] text-[#71717A] mt-1 flex items-center gap-1.5">
                    <ToolLogo name={tool.name} logoUrl={tool.logoUrl} className="w-4 h-4 rounded text-[8px]" />
                    <span>
                      Free swap for {tool.name} · {alt.license}
                      {alt.lastUpdated ? ` · Updated ${alt.lastUpdated}` : ''}
                    </span>
                  </p>
                </div>

                <div className="flex flex-col items-stretch sm:items-end gap-2 sm:gap-1.5 shrink-0 sm:w-52">
                  <div className="w-full flex items-center gap-2">
                    <div className="flex-1 h-2 rounded-full bg-[#262626] overflow-hidden">
                      <div
                        className="h-full rounded-full bg-gradient-to-r from-[#F97316] to-[#10B981] transition-all duration-500"
                        style={{ width: `${widthPct}%` }}
                      />
                    </div>
                    <span className="inline-flex items-center gap-1 text-xs font-bold text-white tabular-nums shrink-0">
                      <Star className="w-3.5 h-3.5 text-[#F97316] fill-[#F97316]" />
                      <span>{hasStars ? alt.stars : 'N/A'}</span>
                    </span>
                  </div>
                  <div className="flex items-center justify-between sm:justify-end sm:flex-col sm:items-end gap-2 sm:gap-1.5">
                    <button
                      type="button"
                      onClick={(e) => onUpvote(alt.id, e)}
                      disabled={hasVoted}
                      title={hasVoted ? 'Upvoted!' : 'Upvote this swap'}
                      className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-[11px] font-bold border transition-all ${
                        hasVoted
                          ? 'bg-[#10B981]/15 text-[#10B981] border-[#10B981]/30 cursor-default'
                          : 'bg-[#262626] text-white border-zinc-700 hover:bg-[#F97316] hover:border-[#F97316] active:scale-95'
                      }`}
                    >
                      <ThumbsUp className={`w-3 h-3 ${hasVoted ? 'fill-[#10B981]' : ''}`} />
                      <span>{upvotes} upvotes</span>
                    </button>
                    <div className="flex items-center gap-1.5">
                      <ReportButton
                        reported={reportedAltIds.includes(alt.id)}
                        reportCount={alt.reportCount}
                        onClick={(e) => onReport?.(alt.id, e)}
                      />
                      <CompareButton
                        active={compareAltIds.includes(alt.id)}
                        onClick={(e) => onToggleCompare?.(alt.id, e)}
                      />
                    </div>
                  </div>
                </div>

                <ChevronRight className="hidden sm:block w-4 h-4 text-[#52525B] group-hover:text-[#F97316] group-hover:translate-x-0.5 transition-all shrink-0" />
              </div>
            );
          })}
        </div>
      )}
    </main>
  );
}

export default LeaderboardView;
