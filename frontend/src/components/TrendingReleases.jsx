import { RefreshCw, Star, ExternalLink } from 'lucide-react';
import { categoryLabel } from '../utils/categories';

const formatDiscovered = (value) => {
  if (!value) return 'recently';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return 'recently';
  const diffMinutes = Math.max(0, Math.round((Date.now() - date.getTime()) / 60000));
  if (diffMinutes < 1) return 'just now';
  if (diffMinutes < 60) return `${diffMinutes}m ago`;
  const hours = Math.round(diffMinutes / 60);
  if (hours < 24) return `${hours}h ago`;
  return date.toLocaleDateString(undefined, { month: 'short', day: 'numeric' });
};

function TickerCard({ release, compact }) {
  return (
    <a
      href={release.repoUrl}
      target="_blank"
      rel="noreferrer"
      title={release.name}
      className={`group shrink-0 ${
        compact ? 'w-[250px]' : 'w-[290px]'
      } bg-[#0D0D0D]/80 hover:bg-[#171717] border border-[#262626] hover:border-[#F97316]/60 rounded-2xl p-4 transition-all`}
    >
      <div className="flex items-center justify-between gap-2">
        <span className="text-[10px] font-black uppercase tracking-wider text-[#F97316] bg-[#F97316]/10 border border-[#F97316]/25 rounded-md px-2 py-0.5">
          {categoryLabel(release.category) || 'AI'}
        </span>
        <span className="inline-flex items-center gap-1 text-[11px] font-bold text-white tabular-nums">
          <Star className="w-3 h-3 text-[#F97316] fill-[#F97316]" />
          {release.stars || '—'}
        </span>
      </div>
      <h3 className="mt-2.5 text-sm font-bold text-white truncate group-hover:text-[#F97316] transition-colors">
        {release.name}
      </h3>
      <p className="mt-1 text-[11px] text-[#A1A1AA] leading-relaxed line-clamp-2">
        {release.description || 'Fresh open-source AI project discovered on GitHub.'}
      </p>
      <div className="mt-2.5 flex items-center justify-between text-[10px] text-[#71717A]">
        <span>Discovered {formatDiscovered(release.discoveredDate)}</span>
        <ExternalLink className="w-3 h-3 text-[#52525B] group-hover:text-[#F97316] transition-colors" />
      </div>
    </a>
  );
}

function TrendingReleases({
  releases = [],
  loading = false,
  onDiscover,
  discovering = false,
  discoverInfo,
  compact = false
}) {
  const items = Array.isArray(releases) ? releases : [];
  const tickerItems = items.length > 1 ? [...items, ...items] : items;
  const marquee = tickerItems.length > items.length;

  return (
    <section className={compact ? '' : 'max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pb-12'}>
      <div className="relative overflow-hidden rounded-3xl border border-[#262626] bg-gradient-to-br from-[#171717] via-[#121212] to-[#0D0D0D] p-5 sm:p-6">
        <div className="pointer-events-none absolute -top-16 right-10 w-56 h-56 bg-[#F97316]/10 blur-3xl rounded-full" />

        <div className="relative flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-4">
          <div>
            <h2 className="flex flex-wrap items-center gap-2 text-lg sm:text-xl font-black text-white">
              <span aria-hidden="true">🔥</span>
              <span>Live Auto-Discovered Releases</span>
              <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-md bg-[#10B981]/10 border border-[#10B981]/25 text-[10px] font-bold text-[#10B981]">
                <span className="relative flex h-1.5 w-1.5">
                  <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-[#10B981] opacity-75" />
                  <span className="relative inline-flex rounded-full h-1.5 w-1.5 bg-[#10B981]" />
                </span>
                AUTO
              </span>
            </h2>
            <p className="text-[11px] sm:text-xs text-[#A1A1AA] mt-1">
              Fresh open-source AI repos with 2,000+ GitHub stars, discovered automatically every 12 hours.
            </p>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <span className="hidden md:inline text-[10px] font-semibold uppercase tracking-wider text-[#71717A]">
              {items.length} live {items.length === 1 ? 'release' : 'releases'}
            </span>
            {onDiscover && (
              <button
                type="button"
                onClick={onDiscover}
                disabled={discovering}
                title="Run GitHub trending discovery now"
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-[11px] font-bold bg-[#0D0D0D] border border-[#262626] hover:border-[#F97316] text-white transition-all disabled:opacity-60 disabled:cursor-wait"
              >
                <RefreshCw className={`w-3 h-3 text-[#F97316] ${discovering ? 'animate-spin' : ''}`} />
                <span>{discovering ? 'Discovering…' : 'Discover New'}</span>
              </button>
            )}
          </div>
        </div>

        {discoverInfo?.message && (
          <p className={`relative mb-3 text-[10px] ${discoverInfo.rateLimited ? 'text-amber-400/90' : 'text-[#71717A]'}`}>
            {discoverInfo.message}
          </p>
        )}

        {loading && items.length === 0 ? (
          <div className="flex gap-3 overflow-hidden">
            {[1, 2, 3].map((n) => (
              <div
                key={n}
                className={`${compact ? 'w-[250px]' : 'w-[290px]'} h-[118px] rounded-2xl bg-[#141414] border border-[#262626] animate-pulse shrink-0`}
              />
            ))}
          </div>
        ) : items.length === 0 ? (
          <div className="relative rounded-2xl border border-dashed border-[#2A2A2A] bg-[#0D0D0D]/60 px-4 py-5 text-center">
            <p className="text-xs text-[#A1A1AA]">
              No live discoveries yet — the autopilot scans GitHub shortly after startup.
            </p>
          </div>
        ) : (
          <div
            className="relative -mx-1 overflow-hidden motion-reduce:overflow-x-auto scrollbar-none"
            style={{
              maskImage: 'linear-gradient(to right, transparent, black 3%, black 97%, transparent)',
              WebkitMaskImage: 'linear-gradient(to right, transparent, black 3%, black 97%, transparent)'
            }}
          >
            <div
              className={`flex gap-3 w-max px-1 ${
                marquee
                  ? 'animate-[trending-ticker_48s_linear_infinite] hover:[animation-play-state:paused] motion-reduce:animate-none motion-reduce:flex-wrap motion-reduce:w-auto'
                  : ''
              }`}
            >
              {tickerItems.map((release, idx) => (
                <TickerCard key={`${release.id || release.repoUrl}-${idx}`} release={release} compact={compact} />
              ))}
            </div>
          </div>
        )}
      </div>
    </section>
  );
}

export default TrendingReleases;
