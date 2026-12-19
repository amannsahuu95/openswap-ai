import { useState, useEffect, useRef } from 'react';
import { 
  Search, 
  Copy, 
  Check, 
  ExternalLink, 
  Sparkles, 
  Plus, 
  Terminal, 
  Star, 
  X, 
  Cpu,
  ArrowLeft,
  ChevronRight,
  ShieldCheck,
  HelpCircle,
  Calculator,
  DollarSign,
  AlertCircle,
  ThumbsUp,
  Table,
  CheckCircle2,
  XCircle,
  Loader2,
  Bot,
  Share2,
  Bookmark,
  BookmarkCheck,
  Mic,
  MicOff,
  Music2,
  MessageSquare,
  Tags,
  Sun,
  Moon
} from 'lucide-react';
import { GithubIcon } from './components/Icons';
import ToolLogo from './components/ToolLogo';
import CompareButton from './components/CompareButton';
import ReportButton from './components/ReportButton';
import CompareTray from './components/CompareTray';
import CompareModal from './components/CompareModal';
import LeaderboardView from './components/LeaderboardView';
import AgentStackView from './components/AgentStackView';
import TrendingReleases from './components/TrendingReleases';
import useSpeechRecognition from './hooks/useSpeechRecognition';
import { categoryLabel } from './utils/categories';
import { getMusicTagSummary } from './utils/musicTags';
import { apiUrl } from './utils/api';

const parseAppRoute = (loc = window.location) => {
  const path = loc.pathname.replace(/\/+$/, '') || '/';
  const params = new URLSearchParams(loc.search);
  const detailMatch = path.match(/^\/alternatives\/([^/]+)$/);
  if (detailMatch) {
    return { view: 'detail', slug: decodeURIComponent(detailMatch[1]), category: 'All' };
  }
  if (path === '/directory') {
    return { view: 'directory', slug: null, category: params.get('category') || 'All' };
  }
  if (path === '/leaderboard') {
    return { view: 'leaderboard', slug: null, category: 'All' };
  }
  if (path === '/agent-stack') {
    return { view: 'agent-stack', slug: null, category: 'All' };
  }
  if (path === '/saved') {
    return { view: 'saved', slug: null, category: 'All' };
  }
  return { view: 'home', slug: null, category: 'All' };
};

const buildAppUrl = (view, { slug = null, category = 'All' } = {}) => {
  if (view === 'detail' && slug) return `/alternatives/${encodeURIComponent(slug)}`;
  if (view === 'directory') {
    return category && category !== 'All'
      ? `/directory?category=${encodeURIComponent(category)}`
      : '/directory';
  }
  if (view === 'leaderboard') return '/leaderboard';
  if (view === 'agent-stack') return '/agent-stack';
  if (view === 'saved') return '/saved';
  return '/';
};

const navPillClass = (active) => `px-3.5 py-2 rounded-xl text-xs font-bold transition-all whitespace-nowrap ${
  active
    ? 'bg-[#F97316] text-white shadow-md shadow-[#F97316]/25'
    : 'text-[#A1A1AA] hover:text-white hover:bg-[#1F1F1F]'
}`;

const mobileNavPillClass = (active) => `px-3 py-1.5 rounded-xl text-[11px] font-bold transition-all whitespace-nowrap border ${
  active
    ? 'bg-[#F97316] text-white border-[#F97316] shadow-md shadow-[#F97316]/25'
    : 'bg-[#141414] text-[#A1A1AA] border-[#262626] hover:text-white hover:border-[#F97316]'
}`;

const cleanVoiceTranscript = (transcript) => String(transcript || '').trim().replace(/[.,!?;:।…]+$/u, '');

const formatReviewDate = (iso) => {
  if (!iso) return '';
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return '';
  const diffMinutes = Math.floor((Date.now() - date.getTime()) / 60000);
  if (diffMinutes < 1) return 'Just now';
  if (diffMinutes < 60) return `${diffMinutes}m ago`;
  const diffHours = Math.floor(diffMinutes / 60);
  if (diffHours < 24) return `${diffHours}h ago`;
  const diffDays = Math.floor(diffHours / 24);
  if (diffDays < 30) return `${diffDays}d ago`;
  return date.toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' });
};

const reviewInitials = (name) => {
  const parts = String(name || '').trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return '?';
  return parts.slice(0, 2).map((part) => part[0]).join('').toUpperCase();
};

function VoiceMicButton({ listening, transcribing = false, onClick, label = 'Voice search', className = '' }) {
  return (
    <div className="relative shrink-0">
      {(listening || transcribing) && (
        <span
          role="status"
          className={`absolute -top-9 left-1/2 -translate-x-1/2 z-40 pointer-events-none whitespace-nowrap px-2.5 py-1 rounded-lg text-white text-[10px] font-bold shadow-lg ${
            transcribing
              ? 'bg-[#F97316] shadow-[#F97316]/30'
              : 'bg-gradient-to-r from-[#EF4444] to-[#F97316] shadow-[#EF4444]/30'
          }`}
        >
          {transcribing ? 'Transcribing...' : 'Listening...'}
        </span>
      )}
      <button
        type="button"
        onClick={onClick}
        disabled={transcribing}
        title={
          transcribing
            ? 'Transcribing audio...'
            : listening
              ? 'Listening... Tap to stop'
              : `${label} (English / हिंदी)`
        }
        aria-label={transcribing ? 'Transcribing audio' : listening ? 'Stop listening' : label}
        aria-pressed={listening}
        className={`p-2 rounded-xl border transition-all ${
          transcribing
            ? 'border-[#F97316] bg-[#F97316]/15 text-[#FDBA74] cursor-wait'
            : listening
              ? 'border-[#EF4444] bg-[#EF4444]/20 text-red-300 animate-[mic-listening-pulse_1.2s_ease-in-out_infinite]'
              : 'border-transparent text-[#A1A1AA] hover:text-white hover:bg-[#262626]'
        } ${className}`}
      >
        {transcribing ? (
          <Loader2 className="w-4 h-4 animate-spin" />
        ) : listening ? (
          <MicOff className="w-4 h-4" />
        ) : (
          <Mic className="w-4 h-4" />
        )}
      </button>
    </div>
  );
}

const COMPARE_LIMIT_MESSAGE = 'You can compare 2 swaps at a time — remove one from the tray first.';

function App() {
  const [tools, setTools] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState(() => parseAppRoute().category);
  const [view, setView] = useState(() => parseAppRoute().view);
  const [activeToolSlug, setActiveToolSlug] = useState(() => parseAppRoute().slug);
  const [pendingScroll, setPendingScroll] = useState(() => (parseAppRoute().view === 'directory' ? 'directory' : null));
  const [openFaq, setOpenFaq] = useState(0);
  const [copiedId, setCopiedId] = useState(null);
  const [isSubmitModalOpen, setIsSubmitModalOpen] = useState(false);
  const [isSearchDropdownOpen, setIsSearchDropdownOpen] = useState(false);
  const [theme, setTheme] = useState(() => {
    try {
      return localStorage.getItem('openswap-theme') === 'light' ? 'light' : 'dark';
    } catch {
      return 'dark';
    }
  });

  // Ask AI assistant state
  const [searchMode, setSearchMode] = useState('search'); // 'search' | 'ask'
  const [askQuery, setAskQuery] = useState('');
  const [askLoading, setAskLoading] = useState(false);
  const [askResult, setAskResult] = useState(null);
  
  // Track upvoted alternative IDs locally to prevent duplicate upvotes in session
  const [votedAltIds, setVotedAltIds] = useState(() => {
    try {
      const saved = localStorage.getItem('openswap_voted_alts');
      return saved ? JSON.parse(saved) : [];
    } catch {
      return [];
    }
  });

  // Bookmarked ('Saved Swaps') alternative IDs, persisted in localStorage
  const [savedAltIds, setSavedAltIds] = useState(() => {
    try {
      const saved = localStorage.getItem('openswap_saved_alts');
      const parsed = saved ? JSON.parse(saved) : [];
      return Array.isArray(parsed) ? parsed : [];
    } catch {
      return [];
    }
  });
  // Alternative IDs flagged as outdated or broken in this browser (localStorage dedupe)
  const [reportedAltIds, setReportedAltIds] = useState(() => {
    try {
      const saved = localStorage.getItem('openswap_reported_alts');
      const parsed = saved ? JSON.parse(saved) : [];
      return Array.isArray(parsed) ? parsed : [];
    } catch {
      return [];
    }
  });

  // Community tips for the currently open tool detail page
  const [reviews, setReviews] = useState([]);
  const [reviewsLoading, setReviewsLoading] = useState(false);
  const [reviewForm, setReviewForm] = useState({ authorName: '', hardwareTag: '', tipText: '' });
  const [submittingReview, setSubmittingReview] = useState(false);

  const [showLinkToast, setShowLinkToast] = useState(false);
  const [toast, setToast] = useState(null);

  // "Compare Any 2 Swaps" (VS Mode) selection + modal state
  const [compareAltIds, setCompareAltIds] = useState([]);
  const [compareOpen, setCompareOpen] = useState(false);

  // Live GitHub repo sync state (stars + last-updated dates)
  const [syncInfo, setSyncInfo] = useState(null);
  const [syncingGithub, setSyncingGithub] = useState(false);

  // Auto-discovered trending releases (GitHub search autopilot)
  const [trendingReleases, setTrendingReleases] = useState([]);
  const [trendingLoading, setTrendingLoading] = useState(true);
  const [discoveringTrending, setDiscoveringTrending] = useState(false);
  const [discoverInfo, setDiscoverInfo] = useState(null);

  // Stack Calculator state: Starts with 0 tools selected ($0/mo)
  const [selectedStack, setSelectedStack] = useState({});

  // Form state for Submit Tool modal
  const [formData, setFormData] = useState({
    paidToolName: '',
    category: 'Coding',
    altName: '',
    license: 'MIT',
    description: '',
    installCommand: '',
    repoUrl: ''
  });
  const [submitStatus, setSubmitStatus] = useState('');

  const searchInputRef = useRef(null);
  const searchBlurTimerRef = useRef(null);
  const linkToastTimerRef = useRef(null);
  const toastTimerRef = useRef(null);
  const themeTimerRef = useRef(null);
  const lastSyncedRef = useRef(undefined);

  useEffect(() => {
    fetchTools();
  }, []);

  useEffect(() => {
    return () => {
      if (searchBlurTimerRef.current) clearTimeout(searchBlurTimerRef.current);
      if (linkToastTimerRef.current) clearTimeout(linkToastTimerRef.current);
      if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
      if (themeTimerRef.current) clearTimeout(themeTimerRef.current);
    };
  }, []);

  useEffect(() => {
    const root = document.documentElement;
    root.classList.toggle('light', theme === 'light');
    root.style.colorScheme = theme;
    root.dataset.theme = theme;
    try {
      localStorage.setItem('openswap-theme', theme);
    } catch {
      return;
    }
  }, [theme]);

  const toggleTheme = () => {
    const next = theme === 'light' ? 'dark' : 'light';
    const root = document.documentElement;
    root.classList.toggle('light', next === 'light');
    root.style.colorScheme = next;
    root.dataset.theme = next;
    root.classList.add('theme-switching');
    if (themeTimerRef.current) clearTimeout(themeTimerRef.current);
    themeTimerRef.current = setTimeout(() => {
      root.classList.remove('theme-switching');
    }, 400);
    setTheme(next);
  };

  useEffect(() => {
    if (view !== 'detail' || !activeToolSlug) {
      setReviews([]);
      return;
    }
    let cancelled = false;
    setReviewsLoading(true);
    setReviews([]);
    setReviewForm({ authorName: '', hardwareTag: '', tipText: '' });
    (async () => {
      try {
        const res = await fetch(apiUrl(`/api/tools/${encodeURIComponent(activeToolSlug)}/reviews`));
        if (res.ok) {
          const data = await res.json();
          if (!cancelled) setReviews(Array.isArray(data) ? data : []);
        }
      } catch (err) {
        console.error('Failed to load community tips:', err);
      } finally {
        if (!cancelled) setReviewsLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [view, activeToolSlug]);

  const fetchTools = async (query = '', { silent = false } = {}) => {
    if (!silent) setLoading(true);
    try {
      const endpoint = query 
        ? apiUrl(`/api/tools/search?q=${encodeURIComponent(query)}`) 
        : apiUrl('/api/tools');
      const res = await fetch(endpoint);
      const data = await res.json();
      setTools(data);
    } catch (err) {
      console.error('Failed to fetch tools:', err);
    } finally {
      if (!silent) setLoading(false);
    }
  };

  const fetchSyncStatus = async () => {
    try {
      const res = await fetch(apiUrl('/api/tools/sync-status'));
      if (!res.ok) return;
      const data = await res.json();
      const previous = lastSyncedRef.current;
      lastSyncedRef.current = data.lastSyncedAt || null;
      setSyncInfo(data);
      // A scheduled/background sync just finished — quietly refresh star counts
      if (previous !== undefined && data.lastSyncedAt && data.lastSyncedAt !== previous) {
        fetchTools(searchQuery, { silent: true });
      }
    } catch (err) {
      console.warn('Failed to fetch GitHub sync status:', err);
    }
  };

  const handleSyncGithub = async () => {
    if (syncingGithub) return;
    setSyncingGithub(true);
    try {
      const res = await fetch(apiUrl('/api/tools/sync-github'), { method: 'POST' });
      const data = await res.json();
      if (res.ok) {
        lastSyncedRef.current = data.lastSyncedAt || lastSyncedRef.current || null;
        setSyncInfo(data);
        if (data.synced > 0 || data.lastSyncedAt) {
          await fetchTools(searchQuery, { silent: true });
        }
      } else {
        setSyncInfo(prev => ({ ...(prev || {}), message: data.message || 'GitHub sync failed. Please try again.' }));
      }
    } catch (err) {
      console.error('Failed to sync GitHub stats:', err);
      setSyncInfo(prev => ({ ...(prev || {}), message: 'Could not reach the sync service. Please try again.' }));
    } finally {
      setSyncingGithub(false);
    }
  };

  useEffect(() => {
    if (view !== 'leaderboard') return undefined;
    fetchSyncStatus();
    const interval = setInterval(fetchSyncStatus, 12000);
    return () => clearInterval(interval);
  }, [view]);

  const fetchTrending = async () => {
    try {
      const res = await fetch(apiUrl('/api/tools/trending'));
      if (!res.ok) return;
      const data = await res.json();
      setTrendingReleases(Array.isArray(data) ? data : []);
    } catch (err) {
      console.warn('Failed to fetch trending releases:', err);
    } finally {
      setTrendingLoading(false);
    }
  };

  const handleDiscoverTrending = async () => {
    if (discoveringTrending) return;
    setDiscoveringTrending(true);
    try {
      const res = await fetch(apiUrl('/api/tools/discover'), { method: 'POST' });
      const data = await res.json();
      if (res.ok) {
        setDiscoverInfo(data);
        await fetchTrending();
      } else {
        setDiscoverInfo({ message: data.message || 'Trending discovery failed. Please try again.' });
      }
    } catch (err) {
      console.error('Failed to run trending discovery:', err);
      setDiscoverInfo({ message: 'Could not reach the discovery service. Make sure the backend is running.' });
    } finally {
      setDiscoveringTrending(false);
    }
  };

  useEffect(() => {
    fetchTrending();
    const interval = setInterval(fetchTrending, 60000);
    return () => clearInterval(interval);
  }, []);

  useEffect(() => {
    const timer = setTimeout(() => {
      fetchTools(searchQuery);
    }, 200);
    return () => clearTimeout(timer);
  }, [searchQuery]);

  useEffect(() => {
    const handlePopState = () => {
      const route = parseAppRoute();
      setView(route.view);
      setActiveToolSlug(route.slug);
      setSelectedCategory(route.category);
      setPendingScroll(route.view === 'directory' ? 'directory' : 'top');
    };
    window.addEventListener('popstate', handlePopState);
    return () => window.removeEventListener('popstate', handlePopState);
  }, []);

  useEffect(() => {
    if (!pendingScroll) return;
    if (pendingScroll === 'directory') {
      document.getElementById('swaps-directory')?.scrollIntoView({ behavior: 'smooth' });
    } else {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
    setPendingScroll(null);
  }, [pendingScroll]);

  useEffect(() => {
    const tool = tools.find(t => t.slug === activeToolSlug);
    if (view === 'detail' && tool) {
      document.title = `Free ${tool.name} Alternatives — ${tool.freeAlternatives?.length || 0} Open-Source Swaps | OpenSwap AI`;
    } else if (view === 'leaderboard') {
      document.title = 'Leaderboard — Ranked Open-Source AI Alternatives | OpenSwap AI';
    } else if (view === 'agent-stack') {
      document.title = 'Agent Stack — What AI Agents Actually Use | OpenSwap AI';
    } else if (view === 'saved') {
      document.title = 'Saved Swaps — Your Bookmarked Free AI Alternatives | OpenSwap AI';
    } else if (view === 'directory') {
      document.title = 'Free Open-Source AI Swaps Directory | OpenSwap AI';
    } else {
      document.title = 'OpenSwap AI — Free Open-Source Alternatives to Paid AI Tools';
    }
  }, [view, activeToolSlug, tools]);

  useEffect(() => {
    setOpenFaq(0);
  }, [activeToolSlug]);

  const pushRoute = (nextView, options = {}) => {
    const { slug = null, category = 'All', scroll = true } = options;
    const url = buildAppUrl(nextView, { slug, category });
    if (window.location.pathname + window.location.search !== url) {
      window.history.pushState({ view: nextView, slug, category }, '', url);
    }
    setView(nextView);
    setActiveToolSlug(nextView === 'detail' ? slug : null);
    setSelectedCategory(nextView === 'directory' ? category : 'All');
    if (scroll) {
      setPendingScroll(nextView === 'directory' ? 'directory' : 'top');
    }
  };

  const resetHome = () => {
    setSearchQuery('');
    setSearchMode('search');
    setAskResult(null);
    pushRoute('home');
  };

  const openToolDetail = (slug) => {
    pushRoute('detail', { slug });
  };

  const openAskAI = () => {
    pushRoute('home', { scroll: false });
    setSearchMode('ask');
    setTimeout(() => {
      document.getElementById('hero-search')?.scrollIntoView({ behavior: 'smooth', block: 'center' });
      searchInputRef.current?.focus();
    }, 80);
  };

  const handleCopy = (text, id) => {
    navigator.clipboard.writeText(text);
    setCopiedId(id);
    setTimeout(() => setCopiedId(null), 2000);
  };

  const toggleSavedAlt = (altId, e) => {
    if (e) e.stopPropagation();
    setSavedAltIds(prev => {
      const next = prev.includes(altId)
        ? prev.filter(id => id !== altId)
        : [...prev, altId];
      try {
        localStorage.setItem('openswap_saved_alts', JSON.stringify(next));
      } catch (err) {
        console.error('Failed to persist saved swaps:', err);
      }
      return next;
    });
  };

  const copyToClipboard = async (text) => {
    try {
      if (navigator.clipboard && navigator.clipboard.writeText) {
        await navigator.clipboard.writeText(text);
        return true;
      }
    } catch (err) {
      console.warn('Clipboard API failed, trying fallback:', err);
    }
    try {
      const textarea = document.createElement('textarea');
      textarea.value = text;
      textarea.style.position = 'fixed';
      textarea.style.opacity = '0';
      document.body.appendChild(textarea);
      textarea.focus();
      textarea.select();
      document.execCommand('copy');
      document.body.removeChild(textarea);
      return true;
    } catch (err) {
      console.error('Copy failed:', err);
      return false;
    }
  };

  const handleShare = async () => {
    await copyToClipboard(window.location.href);
    setShowLinkToast(true);
    if (linkToastTimerRef.current) clearTimeout(linkToastTimerRef.current);
    linkToastTimerRef.current = setTimeout(() => setShowLinkToast(false), 2400);
  };

  const handleUpvote = async (altId, e) => {
    e.stopPropagation();
    if (votedAltIds.includes(altId)) return;

    try {
      const res = await fetch(apiUrl(`/api/alternatives/${altId}/upvote`), {
        method: 'POST'
      });
      if (res.ok) {
        const data = await res.json();
        setTools(prevTools => prevTools.map(tool => ({
          ...tool,
          freeAlternatives: tool.freeAlternatives ? tool.freeAlternatives.map(alt => 
            alt.id === altId ? { ...alt, upvotes: data.upvotes } : alt
          ) : []
        })));

        const newVoted = [...votedAltIds, altId];
        setVotedAltIds(newVoted);
        localStorage.setItem('openswap_voted_alts', JSON.stringify(newVoted));
      }
    } catch (err) {
      console.error('Failed to upvote:', err);
    }
  };

  const handleReportAlt = async (altId, e) => {
    if (e) e.stopPropagation();
    if (reportedAltIds.includes(altId)) return;

    try {
      const res = await fetch(apiUrl(`/api/alternatives/${altId}/report`), {
        method: 'POST'
      });
      if (res.ok) {
        const data = await res.json();
        setTools(prevTools => prevTools.map(tool => ({
          ...tool,
          freeAlternatives: tool.freeAlternatives ? tool.freeAlternatives.map(alt =>
            alt.id === altId ? { ...alt, reportCount: data.reportCount } : alt
          ) : []
        })));
        const nextReported = [...reportedAltIds, altId];
        setReportedAltIds(nextReported);
        localStorage.setItem('openswap_reported_alts', JSON.stringify(nextReported));
        showToast('Flagged for review — thanks!', 'success');
      } else {
        showToast('Could not flag this swap. Please try again.');
      }
    } catch (err) {
      console.error('Failed to report alternative:', err);
      showToast('Could not reach the server. Make sure the backend is running.');
    }
  };

  const handleSubmitReview = async (e) => {
    e.preventDefault();
    if (!activeToolSlug || submittingReview) return;
    const authorName = reviewForm.authorName.trim();
    const hardwareTag = reviewForm.hardwareTag.trim();
    const tipText = reviewForm.tipText.trim();
    if (!authorName || !tipText) return;

    setSubmittingReview(true);
    try {
      const res = await fetch(apiUrl(`/api/tools/${encodeURIComponent(activeToolSlug)}/reviews`), {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ authorName, hardwareTag, tipText })
      });
      if (res.ok) {
        const created = await res.json();
        setReviews(prev => [created, ...prev]);
        setReviewForm({ authorName: '', hardwareTag: '', tipText: '' });
        showToast('Thanks! Your tip is live.', 'success');
      } else {
        showToast('Could not post your tip. Please try again.');
      }
    } catch (err) {
      console.error('Failed to post community tip:', err);
      showToast('Could not reach the server. Make sure the backend is running.');
    } finally {
      setSubmittingReview(false);
    }
  };

  const showToast = (message, variant = 'error') => {
    setToast({ message, variant });
    if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
    toastTimerRef.current = setTimeout(() => setToast(null), 3600);
  };

  const resolveCompareItem = (altId) => {
    for (const tool of tools) {
      const alt = (tool.freeAlternatives || []).find(a => a.id === altId);
      if (alt) return { alt, tool };
    }
    const match = (askResult?.matches || []).find(m => m.id === altId);
    if (!match) return null;
    const matchedTool = tools.find(t => t.slug === match.paidToolSlug) || {
      id: match.paidToolSlug,
      slug: match.paidToolSlug,
      name: match.paidToolName,
      category: match.category
    };
    return {
      alt: {
        id: match.id,
        name: match.altName,
        license: match.license,
        description: match.description,
        installCommand: match.installCommand,
        repoUrl: match.repoUrl,
        websiteUrl: match.websiteUrl,
        stars: match.stars,
        upvotes: match.upvotes,
        qualityScore: null,
        skipIf: null
      },
      tool: matchedTool
    };
  };

  const compareItems = compareAltIds.map(resolveCompareItem).filter(Boolean);
  const trayVisible = compareItems.length > 0;

  const toggleCompareAlt = (altId, e) => {
    if (e) e.stopPropagation();
    if (compareAltIds.includes(altId)) {
      setCompareAltIds(compareAltIds.filter(id => id !== altId));
      if (compareOpen) setCompareOpen(false);
      return;
    }
    if (compareAltIds.length >= 2) {
      showToast(COMPARE_LIMIT_MESSAGE, 'compare');
      return;
    }
    setCompareAltIds([...compareAltIds, altId]);
  };

  const removeCompareAlt = (altId) => {
    setCompareAltIds(prev => prev.filter(id => id !== altId));
    if (compareOpen) setCompareOpen(false);
  };

  const clearCompare = () => {
    setCompareAltIds([]);
    setCompareOpen(false);
  };

  const openCompare = () => {
    if (compareItems.length === 2) setCompareOpen(true);
  };

  const runAskAI = async (rawQuery) => {
    const q = (rawQuery ?? '').trim();
    if (!q || askLoading) return;
    setAskLoading(true);
    setAskResult(null);
    try {
      const res = await fetch(apiUrl('/api/ai/recommend'), {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ query: q })
      });
      if (res.ok) {
        const data = await res.json();
        setAskResult(data);
      } else {
        setAskResult({ answer: 'Something went wrong while asking AI. Please try again.', source: 'error', matches: [] });
      }
    } catch (err) {
      setAskResult({ answer: 'Could not reach the AI assistant. Make sure the backend is running.', source: 'error', matches: [] });
    } finally {
      setAskLoading(false);
    }
  };

  const handleAskAI = (e) => {
    if (e) e.preventDefault();
    runAskAI(askQuery);
  };

  const handleVoiceError = (errorCode, detail) => {
    if (errorCode === 'aborted') return;
    const messages = {
      unsupported: 'Voice input is not supported in this browser. Try Brave, Chrome, Edge, or Safari.',
      'not-allowed': 'Microphone access was denied. Allow mic permissions in your browser and try again.',
      'service-not-allowed': 'Microphone access is blocked by your browser. Allow mic permissions and try again.',
      'audio-capture': 'No microphone was found. Connect a mic and try again.',
      'language-not-supported': 'Voice recognition does not support English (India) on this device.',
      network: 'Voice recognition needs an internet connection. Check your network and try again.',
      'no-speech': 'No speech detected. Tap the mic and try again.',
      'start-failed': 'Could not start the microphone. Please try again.',
      'recorder-failed': 'Could not start audio recording. Please try again.',
      'transcribe-network': 'Could not reach the voice transcription service. Make sure the backend is running.',
      'transcription-failed': 'Voice transcription failed. Please try again.'
    };
    showToast(detail || messages[errorCode] || 'Voice input is unavailable right now. Please try again.');
  };

  const clearSearchBlurTimer = () => {
    if (searchBlurTimerRef.current) {
      clearTimeout(searchBlurTimerRef.current);
      searchBlurTimerRef.current = null;
    }
  };

  // Shared search/filter handler used by manual typing and voice updates alike.
  const handleSearchInputChange = (value) => {
    setSearchQuery(value);
    setIsSearchDropdownOpen(true);
  };

  const applyVoiceSearchTranscript = (rawTranscript) => {
    const cleaned = cleanVoiceTranscript(rawTranscript);
    if (!cleaned) return;
    // Cancel any pending input-blur close so the dropdown stays open while speaking.
    clearSearchBlurTimer();
    handleSearchInputChange(cleaned);
    setIsSearchDropdownOpen(true);
  };

  const handleSearchInputFocus = () => {
    clearSearchBlurTimer();
    setIsSearchDropdownOpen(true);
  };

  const handleSearchInputBlur = () => {
    clearSearchBlurTimer();
    searchBlurTimerRef.current = setTimeout(() => setIsSearchDropdownOpen(false), 200);
  };

  const searchSpeech = useSpeechRecognition({
    lang: 'en-IN',
    onInterim: (text) => applyVoiceSearchTranscript(text),
    onFinal: (text) => applyVoiceSearchTranscript(text),
    onError: handleVoiceError
  });

  const askSpeech = useSpeechRecognition({
    lang: 'en-IN',
    onInterim: (text) => setAskQuery(cleanVoiceTranscript(text)),
    onFinal: (text) => {
      const cleaned = cleanVoiceTranscript(text);
      if (!cleaned) return;
      setAskQuery(cleaned);
      runAskAI(cleaned);
    },
    onError: handleVoiceError
  });

  useEffect(() => {
    if (view !== 'home' || searchMode !== 'search') searchSpeech.cancel();
    if (view !== 'home' || searchMode !== 'ask') askSpeech.cancel();
  }, [view, searchMode, searchSpeech.cancel, askSpeech.cancel]);

  const toggleSearchVoice = () => {
    if (searchSpeech.transcribing) return;
    if (searchSpeech.listening) {
      searchSpeech.stop();
      return;
    }
    askSpeech.cancel();
    searchSpeech.start('en-IN');
  };

  const toggleAskVoice = () => {
    if (askSpeech.transcribing) return;
    if (askSpeech.listening) {
      askSpeech.stop();
      return;
    }
    searchSpeech.cancel();
    askSpeech.start('en-IN');
  };

  const categories = ['All', 'Coding', 'Voice', 'Music', 'Image', 'Video', 'Assistant', 'Research', 'Presentation', 'Productivity'];

  const featuredPaidSlugs = ['suno-ai', 'udio'];
  const popularTools = [...tools].sort((a, b) => {
    const aIdx = featuredPaidSlugs.indexOf(a.slug);
    const bIdx = featuredPaidSlugs.indexOf(b.slug);
    if (aIdx !== -1 || bIdx !== -1) {
      if (aIdx === -1) return 1;
      if (bIdx === -1) return -1;
      return aIdx - bIdx;
    }
    return 0;
  });
  const isMusicTool = (tool) => (tool?.category || '').toLowerCase() === 'music';
  const musicAltCount = tools.filter(isMusicTool).reduce((sum, tool) => sum + (tool.freeAlternatives?.length || 0), 0);

  const filteredTools = tools.filter(tool => {
    if (selectedCategory === 'All') return true;
    return tool.category && tool.category.toLowerCase() === selectedCategory.toLowerCase();
  });

  const totalAlternatives = tools.reduce((sum, tool) => sum + (tool.freeAlternatives?.length || 0), 0);

  const searchTerm = searchQuery.trim().toLowerCase();

  const matchingDropdownTools = searchTerm
    ? tools.filter(t =>
        t.name.toLowerCase().includes(searchTerm)
        || (t.category || '').toLowerCase().includes(searchTerm)
        || (t.description || '').toLowerCase().includes(searchTerm))
    : [];

  const matchingDropdownAlternatives = searchTerm
    ? tools.flatMap(tool => (tool.freeAlternatives || [])
        .filter(alt =>
          (alt.name || '').toLowerCase().includes(searchTerm)
          || (alt.description || '').toLowerCase().includes(searchTerm)
          || (alt.license || '').toLowerCase().includes(searchTerm)
          || (alt.installCommand || '').toLowerCase().includes(searchTerm))
        .map(alt => ({ alt, tool })))
    : [];

  const hasDropdownResults = matchingDropdownTools.length > 0 || matchingDropdownAlternatives.length > 0;

  const activeTool = tools.find(t => t.slug === activeToolSlug);

  const savedAlternatives = [];
  tools.forEach(tool => {
    (tool.freeAlternatives || []).forEach(alt => {
      if (savedAltIds.includes(alt.id)) {
        savedAlternatives.push({ alt, tool });
      }
    });
  });

  const detailFaqs = activeTool ? [
    {
      q: `Is ${activeTool.name} free?`,
      a: `No — ${activeTool.name} is a paid subscription tool (typically ${activeTool.pricing || '$20/mo'}). It may offer a limited free tier, but that usually comes with daily message caps, trial-only credits, restricted features, or watermarks. Regular daily use quickly pushes you onto a paid plan. Switching to any of the free open-source alternatives above removes those limits with $0 recurring fees.`
    },
    {
      q: 'Are these open-source alternatives safe to run locally?',
      a: 'Yes. Every alternative listed here is released under a recognized open-source license (MIT, Apache 2.0, GPL, etc.), so its source code is publicly auditable on GitHub. Running tools locally keeps your prompts, files, and data on your own machine instead of a third-party cloud. For best security, download only from the official repository or website linked on each card, review the license and setup instructions, and run the tool inside a virtual environment or Docker container.'
    },
    {
      q: 'How do I install and run these alternatives?',
      a: 'Each free swap card includes a one-click copy install command (such as pip install, npm install, or docker run). Paste it into your terminal, follow the repository README for any model or API setup, and launch the app locally — no signup, credit card, or subscription required.'
    },
    {
      q: 'Are these open-source alternatives truly free?',
      a: 'Yes. The software itself is 100% free under its open-source license with zero recurring SaaS fees. You only supply your own hardware, or optionally pay for cloud GPU/API credits if you choose to connect an external model provider.'
    }
  ] : [];

  const faqJsonLd = activeTool ? {
    '@context': 'https://schema.org',
    '@type': 'FAQPage',
    mainEntity: detailFaqs.map(faq => ({
      '@type': 'Question',
      name: faq.q,
      acceptedAnswer: { '@type': 'Answer', text: faq.a }
    }))
  } : null;

  const toggleStackItem = (toolName, price) => {
    setSelectedStack(prev => {
      const copy = { ...prev };
      if (copy[toolName] !== undefined) {
        delete copy[toolName];
      } else {
        copy[toolName] = price;
      }
      return copy;
    });
  };

  const totalMonthlySavings = Object.values(selectedStack).reduce((acc, val) => acc + val, 0);

  const handleSubmitTool = async (e) => {
    e.preventDefault();
    try {
      const res = await fetch(apiUrl('/api/submissions'), {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(formData)
      });
      if (res.ok) {
        const data = await res.json();
        const enrichmentNote = data.aiEnriched
          ? ' Gemini auto-enriched the description and quality estimate.'
          : (data.qualityEstimate != null ? ` Quality estimate: ${data.qualityEstimate}/10.` : '');
        setSubmitStatus(`Success! Tool submission received.${enrichmentNote}`);
        setTimeout(() => {
          setIsSubmitModalOpen(false);
          setSubmitStatus('');
          setFormData({
            paidToolName: '',
            category: 'Coding',
            altName: '',
            license: 'MIT',
            description: '',
            installCommand: '',
            repoUrl: ''
          });
          fetchTools();
        }, 1500);
      } else {
        setSubmitStatus('Submission failed. Please check fields.');
      }
    } catch (err) {
      setSubmitStatus('Error submitting tool.');
    }
  };

  return (
    <div className="min-h-screen bg-[#0D0D0D] text-white selection:bg-[#F97316] selection:text-white relative overflow-hidden">
      
      {/* Top Radial Orange Glow */}
      <div className="absolute top-0 left-1/2 -translate-x-1/2 w-[900px] h-[400px] bg-gradient-to-b from-[#F97316]/20 via-[#F97316]/5 to-transparent rounded-full blur-3xl pointer-events-none -z-10" />

      {/* Sticky Glassmorphism Header */}
      <header className="sticky top-0 z-40 backdrop-blur-xl bg-[#0D0D0D]/85 border-b border-[#262626]">
        <div className="max-w-7xl mx-auto px-3 sm:px-6 lg:px-8 h-16 sm:h-20 flex items-center justify-between gap-2 sm:gap-3">
          <div className="flex items-center gap-2 sm:gap-3 cursor-pointer shrink-0" onClick={resetHome} title="Back to Home">
            <div className="w-9 h-9 sm:w-10 sm:h-10 rounded-xl bg-gradient-to-br from-[#F97316] to-[#EA580C] flex items-center justify-center shadow-lg shadow-[#F97316]/30 shrink-0">
              <Sparkles className="w-4 h-4 sm:w-5 sm:h-5 text-white animate-pulse" />
            </div>
            <div>
              <span className="text-base min-[380px]:text-lg sm:text-xl font-black tracking-tight logo-gradient-text bg-clip-text text-transparent whitespace-nowrap">
                OpenSwap <span className="text-[#F97316]">AI</span>
              </span>
              <span className="hidden min-[400px]:block text-[9px] sm:text-[10px] uppercase tracking-wider sm:tracking-widest text-[#A1A1AA] font-semibold whitespace-nowrap">
                Free Open-Source Directory
              </span>
            </div>
          </div>

          <nav className="hidden md:flex items-center gap-1 p-1 rounded-2xl bg-[#141414]/80 border border-[#262626]" aria-label="Primary navigation">
            <button
              onClick={resetHome}
              className={navPillClass(view === 'home' || view === 'directory')}
            >
              Swaps
            </button>
            <button
              onClick={() => pushRoute('leaderboard')}
              className={navPillClass(view === 'leaderboard')}
            >
              Leaderboard
            </button>
            <button
              onClick={() => pushRoute('agent-stack')}
              className={navPillClass(view === 'agent-stack')}
            >
              Agent Stack
            </button>
            <button
              onClick={() => pushRoute('saved')}
              title="View your bookmarked free swaps"
              className={`${navPillClass(view === 'saved')} inline-flex items-center gap-1.5`}
            >
              <Bookmark className={`w-3.5 h-3.5 ${view === 'saved' ? 'fill-white' : ''}`} />
              <span>Saved Swaps</span>
              <span className={`px-1.5 py-0.5 rounded-md text-[10px] font-black ${
                view === 'saved' ? 'bg-black/20 text-white' : 'bg-[#262626] text-[#F97316]'
              }`}>
                {savedAltIds.length}
              </span>
            </button>
          </nav>

          <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
            <button
              onClick={openAskAI}
              title="Ask AI"
              className="hidden sm:inline-flex items-center gap-1.5 text-xs font-bold text-[#F97316] hover:text-white transition-colors px-3 py-2 rounded-xl bg-[#F97316]/10 border border-[#F97316]/30 hover:bg-[#F97316]"
            >
              <Bot className="w-4 h-4" />
              <span className="hidden lg:inline">Ask AI</span>
            </button>
            <a
              href="https://github.com"
              target="_blank"
              rel="noreferrer"
              title="Star on GitHub"
              aria-label="Star on GitHub"
              className="hidden sm:inline-flex items-center justify-center p-2.5 text-[#A1A1AA] hover:text-white transition-colors bg-[#171717] rounded-xl border border-[#262626] hover:border-zinc-600"
            >
              <GithubIcon className="w-4 h-4" />
            </a>
            <button
              type="button"
              onClick={toggleTheme}
              title={theme === 'light' ? 'Switch to dark mode' : 'Switch to light mode'}
              aria-label={theme === 'light' ? 'Switch to dark mode' : 'Switch to light mode'}
              aria-pressed={theme === 'light'}
              className="inline-flex items-center justify-center p-2.5 rounded-xl bg-[#171717] text-[#A1A1AA] border border-[#262626] hover:text-white hover:border-[#F97316] transition-colors active:scale-95"
            >
              {theme === 'light' ? <Moon className="w-4 h-4" /> : <Sun className="w-4 h-4" />}
            </button>
            <button
              onClick={() => setIsSubmitModalOpen(true)}
              className="flex items-center gap-1.5 sm:gap-2 bg-[#F97316] hover:bg-[#EA580C] text-white px-2.5 sm:px-4 py-2.5 rounded-xl font-semibold text-[11px] min-[380px]:text-xs sm:text-sm whitespace-nowrap transition-all shadow-lg shadow-[#F97316]/20 hover:shadow-[#F97316]/40 active:scale-95"
            >
              <Plus className="w-4 h-4 shrink-0" />
              <span>Submit<span className="hidden min-[380px]:inline"> Tool</span></span>
            </button>
          </div>
        </div>

        {/* Mobile primary nav */}
        <nav className="md:hidden border-t border-[#262626] overflow-x-auto scrollbar-none" aria-label="Mobile navigation">
          <div className="flex items-center gap-1.5 px-4 py-2 w-max">
            <button onClick={resetHome} className={mobileNavPillClass(view === 'home' || view === 'directory')}>
              Swaps
            </button>
            <button onClick={() => pushRoute('leaderboard')} className={mobileNavPillClass(view === 'leaderboard')}>
              Leaderboard
            </button>
            <button onClick={() => pushRoute('agent-stack')} className={mobileNavPillClass(view === 'agent-stack')}>
              Agent Stack
            </button>
            <button
              onClick={() => pushRoute('saved')}
              className={`${mobileNavPillClass(view === 'saved')} inline-flex items-center gap-1.5`}
            >
              <Bookmark className={`w-3 h-3 ${view === 'saved' ? 'fill-white' : ''}`} />
              <span>Saved Swaps</span>
              <span className={`px-1.5 py-0.5 rounded-md text-[10px] font-black ${
                view === 'saved' ? 'bg-black/20 text-white' : 'bg-[#262626] text-[#F97316]'
              }`}>
                {savedAltIds.length}
              </span>
            </button>
            <button onClick={openAskAI} className={`${mobileNavPillClass(false)} inline-flex items-center gap-1.5`}>
              <Bot className="w-3 h-3" />
              <span>Ask AI</span>
            </button>
          </div>
        </nav>
      </header>

      {/* RENDER DETAIL VIEW IF activeToolSlug IS SET */}
      {view === 'detail' ? (
        activeTool ? (
        <main className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-10">
          
          {/* Clickable Breadcrumb Navigation & Back Button */}
          <div className="flex flex-wrap items-center justify-between gap-4">
            <button
              onClick={() => pushRoute('directory')}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-[#171717] border border-[#262626] hover:border-[#F97316] text-xs font-semibold text-white transition-all shadow-sm"
            >
              <ArrowLeft className="w-4 h-4" />
              <span>Back to Directory</span>
            </button>

            <div className="flex flex-wrap items-center gap-3">
              <nav className="flex items-center gap-2 text-xs text-[#A1A1AA]" aria-label="Breadcrumb">
                <button
                  onClick={resetHome}
                  className="hover:text-white hover:underline underline-offset-4 cursor-pointer transition-colors"
                >
                  Home
                </button>
                <ChevronRight className="w-3.5 h-3.5" />
                <button
                  onClick={() => pushRoute('directory', { category: activeTool.category })}
                  className="hover:text-white hover:underline underline-offset-4 cursor-pointer transition-colors"
                >
                  {categoryLabel(activeTool.category)}
                </button>
                <ChevronRight className="w-3.5 h-3.5" />
                <span className="text-[#F97316] font-semibold">{activeTool.name}</span>
              </nav>
              <button
                onClick={handleShare}
                title="Copy a direct link to this page"
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#171717] border border-[#262626] hover:border-[#F97316] hover:text-white text-xs font-semibold text-[#A1A1AA] transition-all shadow-sm"
              >
                <Share2 className="w-3.5 h-3.5 text-[#F97316]" />
                <span>Share Link</span>
              </button>
            </div>
          </div>

          {/* Tool Header & Verified Badge */}
          <div className="bg-gradient-to-r from-[#171717] to-[#121212] border border-[#262626] rounded-3xl p-8 shadow-2xl relative overflow-hidden">
            <div className="absolute top-0 right-0 w-64 h-64 bg-[#F97316]/10 rounded-full blur-3xl pointer-events-none" />
            <div className="flex flex-col sm:flex-row sm:items-center gap-6 relative z-10">
              <ToolLogo
                name={activeTool.name}
                logoUrl={activeTool.logoUrl}
                className="w-20 h-20 rounded-2xl border border-[#262626] shadow-lg text-2xl"
              />
              <div className="space-y-2">
                <div className="flex flex-wrap items-center gap-3">
                  <h1 className="text-3xl sm:text-4xl font-black text-white tracking-tight">
                    Free {activeTool.name} Alternatives
                  </h1>
                  <span className="inline-flex items-center gap-1 px-3 py-1 rounded-full bg-[#10B981]/10 text-[#10B981] border border-[#10B981]/20 text-xs font-bold">
                    <ShieldCheck className="w-4 h-4" />
                    <span>Verified Open-Source</span>
                  </span>
                </div>
                <p className="text-sm sm:text-base text-[#A1A1AA] max-w-2xl leading-relaxed">
                  {activeTool.description} Paid pricing is currently <span className="text-red-400 font-semibold">{activeTool.pricing || '$20/mo'}</span>. Here are the best free & open-source alternatives.
                </p>
              </div>
            </div>
          </div>

          {/* Music & Song Popular Tags */}
          {isMusicTool(activeTool) && (
            <div className="bg-[#171717] border border-[#262626] rounded-3xl p-6 sm:p-8 shadow-xl space-y-5">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-2.5">
                  <span className="w-9 h-9 rounded-xl bg-[#F97316]/10 border border-[#F97316]/25 flex items-center justify-center text-[#F97316]">
                    <Tags className="w-4 h-4" />
                  </span>
                  <div>
                    <h2 className="text-lg font-bold text-white">Popular Music Tags</h2>
                    <p className="text-xs text-[#A1A1AA]">What you can generate with these free {activeTool.name} swaps.</p>
                  </div>
                </div>
                <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-[#10B981]/10 border border-[#10B981]/20 text-[#10B981] text-[11px] font-bold">
                  <Music2 className="w-3.5 h-3.5" />
                  <span>Music &amp; Song</span>
                </span>
              </div>
              <div className="flex flex-wrap gap-2.5">
                {getMusicTagSummary(activeTool.freeAlternatives).map((tag) => (
                  <span
                    key={tag.id}
                    title={`${tag.description}${tag.names.length ? ` Matching swaps: ${tag.names.join(', ')}.` : ''}`}
                    className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl bg-[#0D0D0D] border border-[#262626] hover:border-[#F97316]/60 transition-colors"
                  >
                    <span className="text-xs font-bold text-white">{tag.label}</span>
                    <span className="px-1.5 py-0.5 rounded-md bg-[#10B981]/15 text-[#10B981] border border-[#10B981]/25 text-[10px] font-black tabular-nums">
                      {tag.count} {tag.count === 1 ? 'swap' : 'swaps'}
                    </span>
                  </span>
                ))}
              </div>
            </div>
          )}

          {/* 'Short Answer' Highlight Box with 3 Distinct Horizontal Quick-Pick Cards */}
          <div className="bg-[#171717] border border-[#262626] rounded-3xl p-6 sm:p-8 shadow-xl space-y-6">
            <div className="flex items-center gap-2 text-[#F97316]">
              <Sparkles className="w-5 h-5" />
              <h2 className="text-lg font-bold text-white">Short Answer / Top Picks</h2>
            </div>
            <p className="text-sm text-[#A1A1AA] leading-relaxed">
              If you want an instant replacement for <span className="text-white font-semibold">{activeTool.name}</span> without subscription fees, choose from our top 3 curated picks below:
            </p>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              {[
                { 
                  badge: 'Best for no account', 
                  tool: activeTool.freeAlternatives?.[0]?.name || 'Top Pick 1', 
                  desc: 'Zero signup, immediate local usage.' 
                },
                { 
                  badge: 'Best for IDE / Editor', 
                  tool: activeTool.freeAlternatives?.[1]?.name || activeTool.freeAlternatives?.[0]?.name || 'Top Pick 2', 
                  desc: 'Seamless code extension integration.' 
                },
                { 
                  badge: 'Best open-source CLI', 
                  tool: activeTool.freeAlternatives?.[2]?.name || activeTool.freeAlternatives?.[0]?.name || 'Top Pick 3', 
                  desc: 'Full local control & customization.' 
                }
              ].map((pick, i) => (
                <div 
                  key={i}
                  onClick={() => {
                    const el = document.getElementById(`alt-card-${i}`);
                    if (el) el.scrollIntoView({ behavior: 'smooth' });
                  }}
                  className="bg-[#0D0D0D] border border-[#262626] hover:border-[#F97316] rounded-2xl p-5 cursor-pointer transition-all hover:scale-[1.02] shadow-sm group"
                >
                  <span className="inline-block px-2.5 py-1 rounded-lg bg-[#F97316]/10 text-[#F97316] text-[11px] font-bold mb-3 border border-[#F97316]/20">
                    {pick.badge}
                  </span>
                  <h4 className="text-base font-bold text-white group-hover:text-[#F97316] transition-colors">{pick.tool}</h4>
                  <p className="text-xs text-[#A1A1AA] mt-1">{pick.desc}</p>
                </div>
              ))}
            </div>
          </div>

          {/* Paid vs Free Comparison Table */}
          {activeTool.freeAlternatives && activeTool.freeAlternatives.length > 0 && (
            <div className="bg-[#171717] border border-[#262626] rounded-3xl p-6 sm:p-8 shadow-xl space-y-6">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-[#0D0D0D] border border-[#262626] flex items-center justify-center text-[#F97316]">
                  <Table className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-xl font-bold text-white">Paid vs. Free Comparison</h3>
                  <p className="text-xs text-[#A1A1AA] mt-0.5">Comparing {activeTool.name} vs #1 swap ({activeTool.freeAlternatives[0].name})</p>
                </div>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs sm:text-sm border-collapse">
                  <thead>
                    <tr className="border-b border-[#262626] text-[#A1A1AA]">
                      <th className="py-3 px-4 uppercase tracking-wider font-semibold">Feature / Metric</th>
                      <th className="py-3 px-4 uppercase tracking-wider font-semibold text-red-400">{activeTool.name} (Paid)</th>
                      <th className="py-3 px-4 uppercase tracking-wider font-semibold text-[#10B981]">{activeTool.freeAlternatives[0].name} (Free Swap)</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#262626] text-white">
                    <tr>
                      <td className="py-3.5 px-4 font-semibold text-zinc-300">Monthly Pricing</td>
                      <td className="py-3.5 px-4 text-red-400 font-bold">{activeTool.pricing || '$20/mo'}</td>
                      <td className="py-3.5 px-4 text-[#10B981] font-bold">$0 / 100% Free</td>
                    </tr>
                    <tr>
                      <td className="py-3.5 px-4 font-semibold text-zinc-300">License / Code Access</td>
                      <td className="py-3.5 px-4 text-zinc-400">Proprietary Closed SaaS</td>
                      <td className="py-3.5 px-4 text-[#10B981] font-semibold">{activeTool.freeAlternatives[0].license} (Open Source)</td>
                    </tr>
                    <tr>
                      <td className="py-3.5 px-4 font-semibold text-zinc-300">Offline / Local Privacy</td>
                      <td className="py-3.5 px-4 text-zinc-400">
                        <span className="inline-flex items-center gap-1.5">
                          <XCircle className="w-4 h-4 text-red-400" /> Cloud Server Dependent
                        </span>
                      </td>
                      <td className="py-3.5 px-4 text-[#10B981] font-semibold">
                        <span className="inline-flex items-center gap-1.5">
                          <CheckCircle2 className="w-4 h-4 text-[#10B981]" /> 100% Local / Self-Hosted
                        </span>
                      </td>
                    </tr>
                    <tr>
                      <td className="py-3.5 px-4 font-semibold text-zinc-300">Account & Billing</td>
                      <td className="py-3.5 px-4 text-zinc-400">SaaS Signup + Credit Card</td>
                      <td className="py-3.5 px-4 text-[#10B981] font-semibold">No Subscription Needed</td>
                    </tr>
                    <tr>
                      <td className="py-3.5 px-4 font-semibold text-zinc-300">Setup Time</td>
                      <td className="py-3.5 px-4 text-zinc-400">Instant Web Login</td>
                      <td className="py-3.5 px-4">
                        <span className="font-mono text-xs bg-[#0D0D0D] px-2 py-1 rounded border border-[#262626] text-white">
                          {activeTool.freeAlternatives[0].installCommand?.split(' ').slice(0, 2).join(' ')} ... (~1 min)
                        </span>
                      </td>
                    </tr>
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* Ranked List (Free swaps for [Paid Tool Name]) */}
          <div className="space-y-6">
            <div className="flex items-center justify-between">
              <h2 className="text-2xl font-bold text-white tracking-tight">
                Free swaps for {activeTool.name} ({activeTool.freeAlternatives?.length || 0})
              </h2>
              <span className="text-xs text-[#A1A1AA] font-semibold uppercase tracking-wider">Sorted by Upvotes & Stars</span>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {activeTool.freeAlternatives && activeTool.freeAlternatives.map((alt, index) => {
                const uniqueId = `${activeTool.id}-${alt.id}`;
                const hasVoted = votedAltIds.includes(alt.id);
                const isSaved = savedAltIds.includes(alt.id);
                return (
                  <div 
                    key={alt.id}
                    id={`alt-card-${index}`}
                    className={`group bg-[#171717] border ${
                      alt.isTopQualityPick
                        ? 'border-[#F59E0B]/60 hover:border-[#F59E0B] shadow-lg shadow-[#F59E0B]/10 hover:shadow-2xl hover:shadow-[#F59E0B]/20'
                        : 'border-[#262626] hover:border-[#F97316] hover:shadow-2xl hover:shadow-[#F97316]/15'
                    } rounded-2xl p-6 transition-all duration-300 flex flex-col justify-between relative overflow-hidden`}
                  >
                    <div className="absolute top-0 right-0 w-32 h-32 bg-[#F97316]/5 rounded-full blur-2xl opacity-0 group-hover:opacity-100 transition-opacity pointer-events-none" />

                    <div className="space-y-4 relative z-10">
                      <div className="flex items-start justify-between gap-4">
                        <div className="flex items-start gap-3">
                          <span className="w-7 h-7 rounded-xl bg-[#262626] flex items-center justify-center text-xs font-black text-[#F97316] shrink-0 border border-zinc-700">
                            #{index + 1}
                          </span>
                          <div>
                            <h3 className="text-lg font-bold text-white group-hover:text-[#F97316] transition-colors">
                              {alt.name}
                            </h3>
                            <div className="flex flex-wrap items-center gap-1.5 mt-1.5">
                              {alt.isTopQualityPick && (
                                <span
                                  title="Highest-quality free alternative for this paid tool"
                                  className="inline-flex items-center gap-1 px-2 py-0.5 rounded-lg bg-gradient-to-r from-[#F59E0B]/25 via-[#F97316]/15 to-transparent border border-[#F59E0B]/50 text-[#FCD34D] text-[10px] font-black tracking-wide shadow-sm shadow-[#F59E0B]/20"
                                >
                                  <span aria-hidden="true">🏆</span>
                                  <span>Top Quality Output</span>
                                </span>
                              )}
                              {alt.qualityScore !== null && alt.qualityScore !== undefined && (
                                <span
                                  title="Model Quality Score (benchmark output quality out of 10)"
                                  className="inline-flex items-center gap-1 px-2 py-0.5 rounded-lg bg-[#F97316]/10 border border-[#F97316]/30 text-[#FDBA74] text-[10px] font-bold tabular-nums"
                                >
                                  <span className="text-[#F97316]">★</span>
                                  <span>{Number(alt.qualityScore).toFixed(1)}/10 Quality</span>
                                </span>
                              )}
                            </div>
                            <p className="text-xs text-[#A1A1AA] mt-1.5 line-clamp-3 leading-relaxed">
                              {alt.description}
                            </p>
                          </div>
                        </div>

                        <div className="flex flex-col items-end gap-1.5 shrink-0">
                          {/* Bookmark / Save Button */}
                          <button
                            onClick={(e) => toggleSavedAlt(alt.id, e)}
                            aria-label={isSaved ? `Remove ${alt.name} from saved swaps` : `Save ${alt.name} to saved swaps`}
                            aria-pressed={isSaved}
                            title={isSaved ? 'Remove from Saved Swaps' : 'Save to Saved Swaps'}
                            className={`p-2 rounded-xl border transition-all active:scale-95 ${
                              isSaved
                                ? 'bg-[#F97316]/20 text-[#F97316] border-[#F97316]/40'
                                : 'bg-[#262626] text-[#A1A1AA] border-zinc-700 hover:text-white hover:border-[#F97316]'
                            }`}
                          >
                            {isSaved ? <BookmarkCheck className="w-4 h-4" /> : <Bookmark className="w-4 h-4" />}
                          </button>

                          {/* Upvote Button */}
                          <button
                            onClick={(e) => handleUpvote(alt.id, e)}
                            disabled={hasVoted}
                            className={`flex items-center gap-1.5 px-3 py-1 rounded-xl text-xs font-bold transition-all border ${
                              hasVoted 
                                ? 'bg-[#10B981]/20 text-[#10B981] border-[#10B981]/30 cursor-default' 
                                : 'bg-[#262626] hover:bg-[#F97316] text-white border-zinc-700 hover:border-[#F97316] active:scale-95'
                            }`}
                            title={hasVoted ? 'Upvoted!' : 'Click to upvote'}
                          >
                            <ThumbsUp className={`w-3.5 h-3.5 ${hasVoted ? 'fill-[#10B981]' : ''}`} />
                            <span>▲ {alt.upvotes || 0}</span>
                          </button>

                          <ReportButton
                            reported={reportedAltIds.includes(alt.id)}
                            reportCount={alt.reportCount}
                            onClick={(e) => handleReportAlt(alt.id, e)}
                          />

                          <CompareButton
                            active={compareAltIds.includes(alt.id)}
                            onClick={(e) => toggleCompareAlt(alt.id, e)}
                          />

                          <span className="px-2.5 py-0.5 rounded-lg bg-[#262626] text-zinc-300 text-[11px] font-bold border border-zinc-700">
                            {alt.license}
                          </span>
                          {alt.stars && alt.stars !== 'N/A' && (
                            <span className="flex items-center gap-1 text-[11px] font-semibold text-[#A1A1AA]">
                              <Star className="w-3 h-3 text-[#F97316] fill-[#F97316]" />
                              <span>{alt.stars}</span>
                            </span>
                          )}
                          {alt.lastUpdated && (
                            <span className="text-[10px] font-medium text-[#71717A]" title="Latest GitHub repository update">
                              Updated {alt.lastUpdated}
                            </span>
                          )}
                        </div>
                      </div>

                      {/* Highlighted 'Skip it if' honest trade-off line */}
                      <div className="flex items-center gap-2 px-3 py-2 rounded-xl bg-amber-500/10 border border-amber-500/20 text-amber-300 text-xs font-medium">
                        <AlertCircle className="w-4 h-4 shrink-0 text-amber-400" />
                        <span><strong>Skip it if:</strong> {alt.skipIf || 'You require cloud-managed accounts or zero local setup configuration.'}</span>
                      </div>

                      {/* Dark Terminal Code Box */}
                      <div className="bg-[#0D0D0D] border border-[#262626] rounded-xl p-3 flex items-center justify-between gap-3 font-mono text-xs text-zinc-300 shadow-inner group/box">
                        <div className="flex items-center gap-2.5 overflow-x-auto scrollbar-none">
                          <Terminal className="w-4 h-4 text-[#F97316] shrink-0" />
                          <span className="truncate select-all">{alt.installCommand}</span>
                        </div>
                        <button
                          onClick={() => handleCopy(alt.installCommand, uniqueId)}
                          className="shrink-0 p-2 rounded-lg bg-[#171717] hover:bg-[#262626] text-[#A1A1AA] hover:text-white transition-colors border border-[#262626]"
                          title="Copy install command"
                        >
                          {copiedId === uniqueId ? (
                            <Check className="w-4 h-4 text-[#10B981]" />
                          ) : (
                            <Copy className="w-4 h-4" />
                          )}
                        </button>
                      </div>
                    </div>

                    <div className="pt-5 mt-5 border-t border-[#262626] flex items-center justify-between relative z-10">
                      <a
                        href={alt.repoUrl || 'https://github.com'}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#A1A1AA] hover:text-white transition-colors"
                      >
                        <GithubIcon className="w-4 h-4" />
                        <span>Repository</span>
                      </a>
                      
                      <a
                        href={alt.websiteUrl || alt.repoUrl || 'https://github.com'}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#262626] hover:bg-[#F97316] text-white text-xs font-semibold transition-all shadow-sm"
                      >
                        <span>Visit / GitHub</span>
                        <ExternalLink className="w-3.5 h-3.5" />
                      </a>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Community Tips & Real-World Reviews */}
          <section aria-labelledby="community-tips-heading" className="bg-[#171717] border border-[#262626] rounded-3xl p-6 sm:p-8 space-y-6 shadow-xl">
            <div className="flex items-start gap-3">
              <div className="w-10 h-10 rounded-xl bg-[#0D0D0D] border border-[#262626] flex items-center justify-center text-[#F97316] shrink-0">
                <MessageSquare className="w-5 h-5" />
              </div>
              <div>
                <h2 id="community-tips-heading" className="text-xl font-bold text-white">Community Tips &amp; Real-World Reviews</h2>
                <p className="text-xs text-[#A1A1AA] mt-1">
                  Honest notes from people running these free swaps on real hardware. No signup needed — share yours below.
                </p>
              </div>
            </div>

            {reviewsLoading ? (
              <div className="flex items-center gap-2 text-sm text-[#A1A1AA]">
                <Loader2 className="w-4 h-4 animate-spin" />
                <span>Loading community tips…</span>
              </div>
            ) : reviews.length === 0 ? (
              <div className="bg-[#0D0D0D] border border-[#262626] rounded-2xl px-5 py-6 text-sm text-[#A1A1AA]">
                No tips yet for {activeTool.name}. Be the first to share what worked (or did not).
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {reviews.map((review) => (
                  <article key={review.id} className="bg-[#0D0D0D] border border-[#262626] rounded-2xl p-5">
                    <div className="flex items-center gap-3">
                      <div className="w-9 h-9 rounded-full bg-gradient-to-br from-[#F97316] to-[#EA580C] flex items-center justify-center text-[11px] font-black text-white shrink-0">
                        {reviewInitials(review.authorName)}
                      </div>
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="text-sm font-bold text-white">{review.authorName}</span>
                          {review.hardwareTag && (
                            <span className="px-2 py-0.5 rounded-full bg-[#171717] border border-zinc-700 text-[10px] font-semibold text-zinc-300">
                              {review.hardwareTag}
                            </span>
                          )}
                        </div>
                        <span className="text-[11px] text-[#71717A]">{formatReviewDate(review.createdAt)}</span>
                      </div>
                    </div>
                    <p className="mt-3 text-sm text-[#D4D4D8] leading-relaxed">{review.tipText}</p>
                  </article>
                ))}
              </div>
            )}

            <form onSubmit={handleSubmitReview} className="bg-[#0D0D0D] border border-[#262626] rounded-2xl p-5 space-y-3">
              <h3 className="text-sm font-bold text-white">Share your tip</h3>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <input
                  type="text"
                  value={reviewForm.authorName}
                  onChange={(e) => setReviewForm({ ...reviewForm, authorName: e.target.value })}
                  maxLength={80}
                  required
                  placeholder="Your name"
                  aria-label="Your name"
                  className="w-full bg-[#171717] border border-[#262626] rounded-xl px-4 py-2.5 text-sm text-white placeholder-[#71717A] focus:outline-none focus:border-[#F97316] transition-colors"
                />
                <input
                  type="text"
                  value={reviewForm.hardwareTag}
                  onChange={(e) => setReviewForm({ ...reviewForm, hardwareTag: e.target.value })}
                  maxLength={80}
                  placeholder="Hardware tag (optional) — e.g. RTX 3060 · 12GB VRAM"
                  aria-label="Hardware tag (optional)"
                  className="w-full bg-[#171717] border border-[#262626] rounded-xl px-4 py-2.5 text-sm text-white placeholder-[#71717A] focus:outline-none focus:border-[#F97316] transition-colors"
                />
              </div>
              <textarea
                value={reviewForm.tipText}
                onChange={(e) => setReviewForm({ ...reviewForm, tipText: e.target.value })}
                rows={3}
                maxLength={2000}
                required
                placeholder={`What did you learn running ${activeTool.name} swaps?`}
                aria-label="Your tip"
                className="w-full bg-[#171717] border border-[#262626] rounded-xl px-4 py-3 text-sm text-white placeholder-[#71717A] focus:outline-none focus:border-[#F97316] transition-colors resize-y"
              />
              <div className="flex justify-end">
                <button
                  type="submit"
                  disabled={submittingReview || !reviewForm.authorName.trim() || !reviewForm.tipText.trim()}
                  className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#F97316] hover:bg-[#EA580C] disabled:opacity-50 disabled:cursor-not-allowed text-white text-sm font-semibold transition-all shadow-lg shadow-[#F97316]/20"
                >
                  {submittingReview ? <Loader2 className="w-4 h-4 animate-spin" /> : <Plus className="w-4 h-4" />}
                  <span>{submittingReview ? 'Posting…' : 'Post Tip'}</span>
                </button>
              </div>
            </form>
          </section>

          {/* FAQ Section */}
          <section aria-labelledby="detail-faq-heading" className="bg-[#171717] border border-[#262626] rounded-3xl p-6 sm:p-8 space-y-6 shadow-xl">
            <div className="flex items-start gap-3">
              <div className="w-10 h-10 rounded-xl bg-[#0D0D0D] border border-[#262626] flex items-center justify-center text-[#F97316] shrink-0">
                <HelpCircle className="w-5 h-5" />
              </div>
              <div>
                <h2 id="detail-faq-heading" className="text-xl font-bold text-white">Frequently Asked Questions</h2>
                <p className="text-xs text-[#A1A1AA] mt-1">
                  Common questions about pricing, safety, and running {activeTool.name} alternatives locally.
                </p>
              </div>
            </div>

            <div className="space-y-3">
              {detailFaqs.map((faq, idx) => {
                const isOpen = openFaq === idx;
                return (
                  <div key={faq.q} className="bg-[#0D0D0D] border border-[#262626] rounded-2xl overflow-hidden">
                    <h3>
                      <button
                        type="button"
                        onClick={() => setOpenFaq(isOpen ? -1 : idx)}
                        aria-expanded={isOpen}
                        aria-controls={`faq-answer-${idx}`}
                        className="w-full flex items-center justify-between gap-4 px-5 py-4 text-left hover:bg-[#141414] transition-colors"
                      >
                        <span className="text-sm sm:text-base font-bold text-white">{faq.q}</span>
                        <ChevronRight className={`w-4 h-4 text-[#F97316] shrink-0 transition-transform duration-200 ${isOpen ? 'rotate-90' : ''}`} />
                      </button>
                    </h3>
                    {isOpen && (
                      <p id={`faq-answer-${idx}`} className="px-5 pb-5 text-sm text-[#A1A1AA] leading-relaxed">
                        {faq.a}
                      </p>
                    )}
                  </div>
                );
              })}
            </div>
          </section>

          {faqJsonLd && (
            <script
              type="application/ld+json"
              dangerouslySetInnerHTML={{ __html: JSON.stringify(faqJsonLd) }}
            />
          )}

        </main>
        ) : (
          <main className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8 py-24 text-center">
            {loading ? (
              <div className="flex flex-col items-center gap-4 text-[#A1A1AA]">
                <Loader2 className="w-9 h-9 animate-spin text-[#F97316]" />
                <p className="text-sm font-semibold">Loading free swaps...</p>
              </div>
            ) : (
              <div className="bg-[#171717] border border-[#262626] rounded-3xl p-10 space-y-5">
                <Cpu className="w-12 h-12 text-[#A1A1AA] mx-auto" />
                <h1 className="text-2xl font-black text-white">Tool not found</h1>
                <p className="text-sm text-[#A1A1AA] leading-relaxed">
                  We couldn't find "<span className="text-white font-semibold">{activeToolSlug}</span>" in our directory. Browse all paid tools and their free open-source swaps instead.
                </p>
                <button
                  onClick={() => pushRoute('directory')}
                  className="inline-flex items-center gap-2 bg-[#F97316] hover:bg-[#EA580C] text-white px-5 py-2.5 rounded-xl text-sm font-bold transition-all shadow-lg shadow-[#F97316]/20"
                >
                  <span>Browse Directory</span>
                  <ChevronRight className="w-4 h-4" />
                </button>
              </div>
            )}
          </main>
        )
      ) : view === 'saved' ? (
        <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-8">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div>
              <span className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[#F97316]/10 border border-[#F97316]/30 text-[#F97316] text-xs font-bold mb-3">
                <Bookmark className="w-3.5 h-3.5 fill-[#F97316]" />
                <span>Saved Swaps</span>
              </span>
              <h1 className="text-3xl sm:text-4xl font-black text-white tracking-tight">Your Bookmarked Free Alternatives</h1>
              <p className="text-sm text-[#A1A1AA] mt-2">
                {savedAlternatives.length > 0
                  ? `${savedAlternatives.length} bookmarked swap${savedAlternatives.length === 1 ? '' : 's'} stored locally in your browser.`
                  : 'Bookmark any free alternative card with the bookmark icon to keep it here.'}
              </p>
            </div>
            <button
              onClick={() => pushRoute('directory')}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#171717] border border-[#262626] hover:border-[#F97316] text-xs font-semibold text-white transition-all shadow-sm"
            >
              <span>Browse Directory</span>
              <ChevronRight className="w-4 h-4 text-[#F97316]" />
            </button>
          </div>

          {loading ? (
            <div className="text-center py-20 bg-[#171717] border border-[#262626] rounded-3xl p-12">
              <Loader2 className="w-9 h-9 animate-spin text-[#F97316] mx-auto mb-4" />
              <p className="text-sm font-semibold text-[#A1A1AA]">Loading your saved swaps...</p>
            </div>
          ) : savedAlternatives.length === 0 ? (
            <div className="text-center py-20 bg-[#171717] border border-[#262626] rounded-3xl p-12">
              <Bookmark className="w-12 h-12 text-[#A1A1AA] mx-auto mb-4" />
              <h2 className="text-xl font-bold text-white mb-2">No saved swaps yet</h2>
              <p className="text-sm text-[#A1A1AA] max-w-md mx-auto mb-6">
                Tap the bookmark icon on any free alternative card to save it here for quick access later. Your saved swaps are stored only in this browser.
              </p>
              <button
                onClick={() => pushRoute('home')}
                className="bg-[#F97316] hover:bg-[#EA580C] text-white px-5 py-2.5 rounded-xl text-sm font-semibold transition-all shadow-lg shadow-[#F97316]/20"
              >
                Explore Free Swaps
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {savedAlternatives.map(({ alt, tool }) => {
                const uniqueId = `saved-${alt.id}`;
                const hasVoted = votedAltIds.includes(alt.id);
                return (
                  <div
                    key={alt.id}
                    className="group bg-[#171717] border border-[#262626] hover:border-[#F97316] rounded-2xl p-6 transition-all duration-300 hover:shadow-2xl hover:shadow-[#F97316]/10 flex flex-col justify-between relative overflow-hidden"
                  >
                    <div className="space-y-4 relative z-10">
                      <div className="flex items-start justify-between gap-4">
                        <div>
                          <button
                            onClick={() => openToolDetail(tool.slug)}
                            className="text-left text-[11px] font-semibold uppercase tracking-wider text-[#10B981] hover:underline"
                          >
                            Free swap for {tool.name}
                          </button>
                          <h3 className="text-lg font-bold text-white group-hover:text-[#F97316] transition-colors mt-1">
                            {alt.name}
                          </h3>
                          <p className="text-xs text-[#A1A1AA] mt-1 line-clamp-3 leading-relaxed">
                            {alt.description}
                          </p>
                        </div>
                        <div className="flex flex-col items-end gap-2 shrink-0">
                          <button
                            onClick={(e) => toggleSavedAlt(alt.id, e)}
                            aria-label={`Remove ${alt.name} from saved swaps`}
                            title="Remove from Saved Swaps"
                            className="p-2 rounded-xl border transition-all active:scale-95 bg-[#F97316]/20 text-[#F97316] border-[#F97316]/40"
                          >
                            <BookmarkCheck className="w-4 h-4" />
                          </button>
                          <button
                            onClick={(e) => handleUpvote(alt.id, e)}
                            disabled={hasVoted}
                            className={`flex items-center gap-1.5 px-3 py-1 rounded-xl text-xs font-bold transition-all border ${
                              hasVoted
                                ? 'bg-[#10B981]/20 text-[#10B981] border-[#10B981]/30 cursor-default'
                                : 'bg-[#262626] hover:bg-[#F97316] text-white border-zinc-700 hover:border-[#F97316] active:scale-95'
                            }`}
                            title={hasVoted ? 'Upvoted!' : 'Click to upvote'}
                          >
                            <ThumbsUp className={`w-3.5 h-3.5 ${hasVoted ? 'fill-[#10B981]' : ''}`} />
                            <span>▲ {alt.upvotes || 0}</span>
                          </button>
                          <ReportButton
                            reported={reportedAltIds.includes(alt.id)}
                            reportCount={alt.reportCount}
                            onClick={(e) => handleReportAlt(alt.id, e)}
                          />

                          <CompareButton
                            active={compareAltIds.includes(alt.id)}
                            onClick={(e) => toggleCompareAlt(alt.id, e)}
                          />
                          <span className="px-2.5 py-0.5 rounded-lg bg-[#262626] text-zinc-300 text-[11px] font-bold border border-zinc-700">
                            {alt.license}
                          </span>
                        </div>
                      </div>

                      <div className="flex items-center gap-2 px-3 py-2 rounded-xl bg-amber-500/10 border border-amber-500/20 text-amber-300 text-xs font-medium">
                        <AlertCircle className="w-4 h-4 shrink-0 text-amber-400" />
                        <span><strong>Skip it if:</strong> {alt.skipIf || 'You require cloud-managed accounts or zero local setup configuration.'}</span>
                      </div>

                      <div className="bg-[#0D0D0D] border border-[#262626] rounded-xl p-3 flex items-center justify-between gap-3 font-mono text-xs text-zinc-300 shadow-inner">
                        <div className="flex items-center gap-2.5 overflow-x-auto scrollbar-none">
                          <Terminal className="w-4 h-4 text-[#F97316] shrink-0" />
                          <span className="truncate select-all">{alt.installCommand}</span>
                        </div>
                        <button
                          onClick={() => handleCopy(alt.installCommand, uniqueId)}
                          className="shrink-0 p-2 rounded-lg bg-[#171717] hover:bg-[#262626] text-[#A1A1AA] hover:text-white transition-colors border border-[#262626]"
                          title="Copy install command"
                        >
                          {copiedId === uniqueId ? (
                            <Check className="w-4 h-4 text-[#10B981]" />
                          ) : (
                            <Copy className="w-4 h-4" />
                          )}
                        </button>
                      </div>
                    </div>

                    <div className="pt-5 mt-5 border-t border-[#262626] flex items-center justify-between relative z-10">
                      <a
                        href={alt.repoUrl || 'https://github.com'}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#A1A1AA] hover:text-white transition-colors"
                      >
                        <GithubIcon className="w-4 h-4" />
                        <span>Repository</span>
                      </a>
                      <button
                        onClick={() => openToolDetail(tool.slug)}
                        className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#262626] hover:bg-[#F97316] text-white text-xs font-semibold transition-all shadow-sm"
                      >
                        <span>View all swaps</span>
                        <ExternalLink className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </main>
      ) : view === 'leaderboard' ? (
        <LeaderboardView
          tools={tools}
          loading={loading}
          votedAltIds={votedAltIds}
          onUpvote={handleUpvote}
          reportedAltIds={reportedAltIds}
          onReport={handleReportAlt}
          onOpenTool={openToolDetail}
          compareAltIds={compareAltIds}
          onToggleCompare={toggleCompareAlt}
          syncInfo={syncInfo}
          syncingGithub={syncingGithub}
          onSyncGithub={handleSyncGithub}
          trendingReleases={trendingReleases}
          trendingLoading={trendingLoading}
          onDiscoverTrending={handleDiscoverTrending}
          discoveringTrending={discoveringTrending}
          discoverInfo={discoverInfo}
        />
      ) : view === 'agent-stack' ? (
        <AgentStackView />
      ) : (
        /* HOMEPAGE DIRECTORY VIEW */
        <>
          {/* Hero Section */}
          <section className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 pt-16 pb-12 text-center relative z-10">
            <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-[#171717] border border-[#262626] text-xs font-medium text-[#F97316] mb-6 shadow-sm">
              <Sparkles className="w-3.5 h-3.5" />
              <span>{totalAlternatives || 60}+ Curated Open-Source Alternatives to Paid SaaS AI</span>
            </div>

            <h1 className="text-4xl sm:text-6xl lg:text-7xl font-extrabold tracking-tight text-white mb-6 leading-[1.1]">
              Paying for an AI tool? <br className="hidden sm:inline" />
              <span className="bg-gradient-to-r from-[#F97316] via-[#FB923C] to-[#10B981] bg-clip-text text-transparent">
                Run a free one.
              </span>
            </h1>

            <p className="text-base sm:text-xl text-[#A1A1AA] max-w-2xl mx-auto mb-8 leading-relaxed">
              Stop bleeding money on monthly SaaS subscriptions. Discover production-ready, open-source, and self-hosted alternatives with zero recurring fees.
            </p>

            {/* Search Mode Toggle: Search Directory / Ask AI */}
            <div className="inline-flex items-center gap-1 p-1 rounded-2xl bg-[#171717] border border-[#262626] mb-6 shadow-lg">
              <button
                onClick={() => setSearchMode('search')}
                className={`inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-bold transition-all ${
                  searchMode === 'search' 
                    ? 'bg-[#262626] text-white shadow-sm' 
                    : 'text-[#A1A1AA] hover:text-white'
                }`}
              >
                <Search className="w-3.5 h-3.5" />
                <span>Search Directory</span>
              </button>
              <button
                onClick={() => setSearchMode('ask')}
                className={`inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-bold transition-all ${
                  searchMode === 'ask' 
                    ? 'bg-[#F97316] text-white shadow-md shadow-[#F97316]/30' 
                    : 'text-[#F97316] hover:text-white'
                }`}
              >
                <Bot className="w-3.5 h-3.5" />
                <span>Ask AI</span>
              </button>
            </div>

            {/* Search Bar OR Ask AI Bar */}
            <div id="hero-search" className="max-w-2xl mx-auto relative group">
              <div className={`absolute -inset-1 bg-gradient-to-r ${searchMode === 'ask' ? 'from-[#F97316] via-[#10B981] to-[#F97316]' : 'from-[#F97316] to-[#10B981]'} rounded-2xl blur opacity-30 group-hover:opacity-60 transition duration-500`}></div>

              {searchMode === 'search' ? (
                <>
                  <div className="relative flex items-center bg-[#171717] border border-[#262626] rounded-2xl px-4 py-3 shadow-2xl z-20">
                    <Search className="w-5 h-5 text-[#A1A1AA] mr-3 shrink-0" />
                    <input
                      ref={searchInputRef}
                      type="text"
                      value={searchQuery}
                      onChange={(e) => handleSearchInputChange(e.target.value)}
                      onFocus={handleSearchInputFocus}
                      onBlur={handleSearchInputBlur}
                      placeholder={
                        searchSpeech.transcribing
                          ? 'Transcribing voice...'
                          : searchSpeech.listening
                            ? 'Listening... speak in English or Hindi'
                            : 'What do you pay for? (e.g. Claude, Midjourney, Cursor...)'
                      }
                      className="w-full bg-transparent text-white placeholder-[#A1A1AA] focus:outline-none text-base font-medium"
                    />
                    {searchQuery && (
                      <button 
                        type="button"
                        onClick={() => setSearchQuery('')}
                        className="text-[#A1A1AA] hover:text-white p-1 rounded-lg"
                      >
                        <X className="w-4 h-4" />
                      </button>
                    )}
                    <VoiceMicButton
                      listening={searchSpeech.listening}
                      transcribing={searchSpeech.transcribing}
                      onClick={toggleSearchVoice}
                      label="Search by voice"
                      className="ml-1"
                    />
                  </div>

                  {/* Instant Live Search Dropdown Results */}
                  {isSearchDropdownOpen && hasDropdownResults && (
                    <div className="absolute top-full left-0 right-0 mt-2 bg-[#121212] backdrop-blur-none border border-neutral-800 rounded-2xl shadow-2xl overflow-hidden z-50 max-h-96 overflow-y-auto">
                      {matchingDropdownTools.length > 0 && (
                        <div>
                          <p className="px-5 pt-3 pb-1 text-[10px] font-bold uppercase tracking-wider text-[#71717A]">Paid tools</p>
                          {matchingDropdownTools.slice(0, 6).map(tool => (
                            <div
                              key={tool.id}
                              onMouseDown={() => {
                                openToolDetail(tool.slug);
                                setSearchQuery('');
                              }}
                              className="flex items-center justify-between px-5 py-3 hover:bg-[#262626] cursor-pointer border-b border-[#262626] last:border-none transition-colors text-left"
                            >
                              <div className="flex items-center gap-3">
                                <ToolLogo name={tool.name} logoUrl={tool.logoUrl} className="w-8 h-8 rounded-lg text-xs" />
                                <div>
                                  <h4 className="text-sm font-bold text-white">{tool.name}</h4>
                                  <span className="text-[11px] text-[#A1A1AA]">{categoryLabel(tool.category)} · {tool.freeAlternatives?.length || 0} free alternatives</span>
                                </div>
                              </div>
                              <span className="text-xs font-semibold text-[#F97316] bg-[#F97316]/10 px-2.5 py-1 rounded-lg border border-[#F97316]/20">
                                View Swaps →
                              </span>
                            </div>
                          ))}
                        </div>
                      )}
                      {matchingDropdownAlternatives.length > 0 && (
                        <div className={matchingDropdownTools.length > 0 ? 'border-t border-[#262626]' : ''}>
                          <p className="px-5 pt-3 pb-1 text-[10px] font-bold uppercase tracking-wider text-[#71717A]">Free alternatives</p>
                          {matchingDropdownAlternatives.slice(0, 8).map(({ alt, tool }) => (
                            <div
                              key={`${tool.id}-${alt.id}`}
                              onMouseDown={() => {
                                openToolDetail(tool.slug);
                                setSearchQuery('');
                              }}
                              className="flex items-center justify-between px-5 py-3 hover:bg-[#262626] cursor-pointer border-b border-[#262626] last:border-none transition-colors text-left"
                            >
                              <div className="flex items-center gap-3 min-w-0">
                                <span className="w-8 h-8 rounded-lg bg-[#262626] border border-zinc-700 flex items-center justify-center text-[#F97316] text-xs font-black shrink-0">
                                  {(alt.name || '?').charAt(0).toUpperCase()}
                                </span>
                                <div className="min-w-0">
                                  <h4 className="text-sm font-bold text-white truncate">{alt.name}</h4>
                                  <span className="text-[11px] text-[#A1A1AA] truncate block">Free swap for {tool.name} · {alt.license}</span>
                                </div>
                              </div>
                              <span className="text-xs font-semibold text-[#10B981] bg-[#10B981]/10 px-2.5 py-1 rounded-lg border border-[#10B981]/20 shrink-0 ml-3">
                                Open →
                              </span>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  )}
                </>
              ) : (
                <form onSubmit={handleAskAI} className="relative flex items-center bg-[#171717] border border-[#F97316]/40 rounded-2xl px-4 py-3 shadow-2xl z-20">
                  <Bot className="w-5 h-5 text-[#F97316] mr-3 shrink-0" />
                  <input
                    ref={searchInputRef}
                    type="text"
                    value={askQuery}
                    onChange={(e) => setAskQuery(e.target.value)}
                    placeholder={
                      askSpeech.transcribing
                        ? 'Transcribing voice...'
                        : askSpeech.listening
                          ? 'Listening... describe what you need'
                          : "Describe what you need... e.g. 'free offline video generator for my laptop'"
                    }
                    className="w-full bg-transparent text-white placeholder-[#A1A1AA] focus:outline-none text-base font-medium"
                  />
                  {askQuery && (
                    <button 
                      type="button"
                      onClick={() => setAskQuery('')}
                      className="text-[#A1A1AA] hover:text-white p-1 rounded-lg mr-1"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  )}
                  <VoiceMicButton
                    listening={askSpeech.listening}
                    transcribing={askSpeech.transcribing}
                    onClick={toggleAskVoice}
                    label="Ask AI by voice"
                    className="mr-1.5"
                  />
                  <button
                    type="submit"
                    disabled={askLoading || !askQuery.trim()}
                    className="shrink-0 inline-flex items-center gap-1.5 bg-[#F97316] hover:bg-[#EA580C] disabled:opacity-50 disabled:cursor-not-allowed text-white px-4 py-2 rounded-xl text-xs font-bold transition-all shadow-md shadow-[#F97316]/25"
                  >
                    {askLoading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Sparkles className="w-4 h-4" />}
                    <span>{askLoading ? 'Thinking...' : 'Ask AI'}</span>
                  </button>
                </form>
              )}
            </div>

            {/* Ask AI Quick Example Chips */}
            {searchMode === 'ask' && !askResult && !askLoading && (
              <div className="mt-4 flex flex-wrap items-center justify-center gap-2">
                <span className="text-[11px] text-[#A1A1AA] font-semibold uppercase tracking-wider">Try:</span>
                {[
                  'I want a free offline video generator for my laptop',
                  'Free alternative to Perplexity with web search',
                  'Free voice cloning like ElevenLabs',
                  'Free Suno AI alternative for full songs with vocals'
                ].map((example, i) => (
                  <button
                    key={i}
                    onClick={() => setAskQuery(example)}
                    className="px-3 py-1.5 rounded-full bg-[#171717] border border-[#262626] hover:border-[#F97316] text-[11px] text-[#A1A1AA] hover:text-white transition-all"
                  >
                    "{example}"
                  </button>
                ))}
              </div>
            )}

            {/* Ask AI Loading Skeleton */}
            {searchMode === 'ask' && askLoading && (
              <div className="max-w-3xl mx-auto mt-6 text-left bg-[#171717] border border-[#262626] rounded-2xl p-6 shadow-2xl animate-pulse">
                <div className="flex items-center gap-2 mb-4">
                  <div className="w-6 h-6 rounded-lg bg-zinc-800"></div>
                  <div className="h-4 bg-zinc-800 rounded w-40"></div>
                </div>
                <div className="space-y-2 mb-5">
                  <div className="h-3 bg-zinc-800 rounded w-full"></div>
                  <div className="h-3 bg-zinc-800 rounded w-4/5"></div>
                </div>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                  {[1, 2, 3].map(n => (
                    <div key={n} className="h-36 bg-[#0D0D0D] border border-[#262626] rounded-xl"></div>
                  ))}
                </div>
              </div>
            )}

            {/* Ask AI Recommendation Card */}
            {searchMode === 'ask' && askResult && (
              <div className="max-w-3xl mx-auto mt-6 text-left bg-gradient-to-br from-[#171717] to-[#121212] border border-[#F97316]/40 rounded-2xl p-6 shadow-2xl relative overflow-hidden">
                <div className="absolute top-0 right-0 w-48 h-48 bg-[#F97316]/10 rounded-full blur-3xl pointer-events-none" />
                <div className="flex items-center justify-between gap-3 mb-3 relative z-10">
                  <div className="flex items-center gap-2">
                    <div className="w-8 h-8 rounded-xl bg-[#F97316]/15 border border-[#F97316]/30 flex items-center justify-center">
                      <Bot className="w-4 h-4 text-[#F97316]" />
                    </div>
                    <h3 className="text-base font-black text-white">AI Swap Recommendation</h3>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="px-2 py-0.5 rounded-full bg-[#10B981]/10 text-[#10B981] border border-[#10B981]/20 text-[10px] font-bold uppercase tracking-wider">
                      {askResult.source === 'gemini' ? 'Gemini AI' : 'Smart Match'}
                    </span>
                    <button
                      onClick={() => { setAskResult(null); setAskQuery(''); }}
                      className="p-1.5 rounded-lg bg-[#0D0D0D] border border-[#262626] text-[#A1A1AA] hover:text-white"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>

                <p className="text-sm text-zinc-200 leading-relaxed mb-5 relative z-10">
                  {askResult.answer}
                </p>

                {askResult.matches && askResult.matches.length > 0 && (
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-3 relative z-10">
                    {askResult.matches.map((m, idx) => {
                      const copyKey = `ai-${idx}-${m.id}`;
                      return (
                        <div key={m.id || idx} className="bg-[#0D0D0D] border border-[#262626] hover:border-[#F97316] rounded-xl p-4 flex flex-col justify-between gap-3 transition-all">
                          <div className="space-y-2">
                            <div className="flex items-start justify-between gap-2">
                              <h4 className="text-sm font-bold text-white leading-tight">{m.altName}</h4>
                              <span className="px-2 py-0.5 rounded-md bg-[#262626] text-zinc-300 text-[10px] font-bold border border-zinc-700 shrink-0">
                                {m.license}
                              </span>
                            </div>
                            <span className="inline-block text-[10px] font-semibold text-[#10B981] uppercase tracking-wider">
                              Free swap for {m.paidToolName}
                            </span>
                            <p className="text-[11px] text-[#A1A1AA] leading-relaxed">
                              {m.reason}
                            </p>
                            <div className="bg-[#171717] border border-[#262626] rounded-lg p-2 flex items-center justify-between gap-2 font-mono text-[10px] text-zinc-300">
                              <span className="truncate">{m.installCommand}</span>
                              <button
                                onClick={() => handleCopy(m.installCommand, copyKey)}
                                className="shrink-0 text-[#A1A1AA] hover:text-white"
                                title="Copy install command"
                              >
                                {copiedId === copyKey ? <Check className="w-3.5 h-3.5 text-[#10B981]" /> : <Copy className="w-3.5 h-3.5" />}
                              </button>
                            </div>
                          </div>
                          <div className="space-y-2">
                            <CompareButton
                              active={compareAltIds.includes(m.id)}
                              onClick={(e) => toggleCompareAlt(m.id, e)}
                              className="w-full justify-center !py-2"
                            />
                            <button
                              onClick={() => openToolDetail(m.paidToolSlug)}
                              className="w-full inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg bg-[#262626] hover:bg-[#F97316] text-white text-[11px] font-bold transition-all"
                            >
                              <span>View all swaps</span>
                              <ExternalLink className="w-3 h-3" />
                            </button>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            )}

            {/* Clickable Rounded Badges Below Search Bar */}
            <div className="mt-8 flex flex-wrap items-center justify-center gap-2.5">
              <button
                type="button"
                onClick={() => pushRoute('directory', { category: 'Music' })}
                className="group inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-gradient-to-r from-[#F97316] to-[#EA580C] border border-[#F97316] text-xs font-bold text-white shadow-lg shadow-[#F97316]/25 hover:scale-105 active:scale-95 transition-all"
              >
                <Music2 className="w-3.5 h-3.5" />
                <span>Music &amp; Song</span>
                {musicAltCount > 0 && (
                  <span className="px-1.5 py-0.5 rounded-md bg-black/20 text-white font-bold text-[10px]">
                    {musicAltCount} free
                  </span>
                )}
              </button>
              <span className="text-xs text-[#A1A1AA] font-semibold uppercase tracking-wider mr-1">Popular Paid:</span>
              {popularTools.map((tool) => (
                <button
                  key={tool.id}
                  onClick={() => openToolDetail(tool.slug)}
                  className={`group flex items-center gap-2 px-3.5 py-1.5 rounded-full border text-xs font-medium text-white transition-all hover:scale-105 active:scale-95 shadow-sm ${
                    featuredPaidSlugs.includes(tool.slug)
                      ? 'bg-[#F97316]/10 border-[#F97316]/50 hover:border-[#F97316] shadow-[#F97316]/10'
                      : 'bg-[#171717] border-[#262626] hover:border-[#F97316]'
                  }`}
                >
                  <ToolLogo name={tool.name} logoUrl={tool.logoUrl} className="w-6 h-6 rounded-md text-[10px]" />
                  <span>{tool.name}</span>
                  <span className="text-[#71717A] font-bold" aria-hidden="true">·</span>
                  <span className="px-1.5 py-0.5 rounded-md bg-[#10B981]/20 text-[#10B981] font-bold text-[10px]">
                    {tool.freeAlternatives?.length || 0} free
                  </span>
                </button>
              ))}
            </div>
          </section>

          {/* Swap My Stack Calculator Section (Starts with 0 tools selected / $0/mo) */}
          <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 mb-14">
            <div className="bg-gradient-to-r from-[#171717] via-[#141414] to-[#171717] border border-[#262626] rounded-3xl p-6 sm:p-8 shadow-2xl relative overflow-hidden">
              <div className="absolute top-0 right-0 w-80 h-80 bg-[#10B981]/10 rounded-full blur-3xl pointer-events-none" />
              
              <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6 relative z-10 mb-6">
                <div>
                  <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[#10B981]/10 text-[#10B981] border border-[#10B981]/20 text-xs font-bold mb-2">
                    <Calculator className="w-3.5 h-3.5" />
                    <span>Stack Savings Calculator</span>
                  </div>
                  <h2 className="text-2xl font-black text-white">Swap My Stack</h2>
                  <p className="text-xs sm:text-sm text-[#A1A1AA] mt-1">
                    Select the AI tools you currently pay for below to calculate your total monthly savings by switching to open-source alternatives.
                  </p>
                </div>

                <div className="bg-[#0D0D0D] border border-[#262626] rounded-2xl px-6 py-4 flex items-center gap-4 shrink-0 shadow-inner">
                  <div>
                    <span className="block text-[11px] uppercase tracking-wider text-[#A1A1AA] font-semibold">Total Monthly Savings</span>
                    <span className="text-3xl font-black text-[#10B981]">
                      ${totalMonthlySavings}<span className="text-sm font-semibold text-[#A1A1AA]">/month</span>
                    </span>
                  </div>
                  <div className="w-12 h-12 rounded-2xl bg-[#10B981]/10 border border-[#10B981]/20 flex items-center justify-center text-[#10B981]">
                    <DollarSign className="w-6 h-6" />
                  </div>
                </div>
              </div>

              {/* Stack Selector Badges Grid - Highlights in orange when selected */}
              <div className="flex flex-wrap gap-2.5 pt-2 border-t border-[#262626]">
                {[
                  { name: 'Claude Code', price: 20 },
                  { name: 'Cursor', price: 20 },
                  { name: 'ElevenLabs', price: 22 },
                  { name: 'Suno AI', price: 10 },
                  { name: 'Udio', price: 10 },
                  { name: 'Midjourney', price: 30 },
                  { name: 'GitHub Copilot', price: 10 },
                  { name: 'ChatGPT Plus', price: 20 },
                  { name: 'Runway Gen-2', price: 15 },
                  { name: 'Perplexity Pro', price: 20 },
                  { name: 'Gamma App', price: 10 },
                  { name: 'Synthesia', price: 30 },
                  { name: 'Otter.ai', price: 17 },
                  { name: 'Notion AI', price: 10 }
                ].map((item) => {
                  const isSelected = selectedStack[item.name] !== undefined;
                  return (
                    <button
                      key={item.name}
                      onClick={() => toggleStackItem(item.name, item.price)}
                      className={`px-3.5 py-2 rounded-xl text-xs font-semibold transition-all flex items-center gap-2 border ${
                        isSelected 
                          ? 'bg-[#F97316] border-[#F97316] text-white shadow-md shadow-[#F97316]/30' 
                          : 'bg-[#0D0D0D] border-[#262626] text-[#A1A1AA] hover:text-white'
                      }`}
                    >
                      <span className={`w-3.5 h-3.5 rounded-md flex items-center justify-center border text-[9px] ${
                        isSelected ? 'bg-white border-white text-[#F97316] font-extrabold' : 'border-zinc-700 bg-[#171717]'
                      }`}>
                        {isSelected ? '✓' : ''}
                      </span>
                      <span>{item.name}</span>
                      <span className={`text-[10px] font-bold ${isSelected ? 'text-white' : 'text-[#10B981]'}`}>${item.price}</span>
                    </button>
                  );
                })}
              </div>

              {/* Show selected stack free swaps preview if any selected */}
              {Object.keys(selectedStack).length > 0 && (
                <div className="mt-6 pt-6 border-t border-[#262626] space-y-3">
                  <span className="text-xs font-bold uppercase tracking-wider text-[#F97316]">Recommended Free Swaps for Your Stack:</span>
                  <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3">
                    {Object.keys(selectedStack).map(toolName => {
                      const found = tools.find(t => t.name.toLowerCase() === toolName.toLowerCase());
                      const topAlt = found?.freeAlternatives?.[0];
                      return (
                        <div key={toolName} className="bg-[#0D0D0D] border border-[#262626] rounded-xl p-3 flex items-center justify-between">
                          <div>
                            <span className="block text-xs font-bold text-white">{toolName}</span>
                            <span className="text-[11px] text-[#10B981]">Swap → {topAlt?.name || 'Open Source'}</span>
                          </div>
                          {found && (
                            <button 
                              onClick={() => openToolDetail(found.slug)}
                              className="text-[11px] text-[#F97316] hover:underline font-semibold"
                            >
                              View all
                            </button>
                          )}
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>
          </section>

          {/* 🔥 Live Auto-Discovered Releases ticker */}
          <TrendingReleases
            releases={trendingReleases}
            loading={trendingLoading}
            onDiscover={handleDiscoverTrending}
            discovering={discoveringTrending}
            discoverInfo={discoverInfo}
          />

          {/* Category Filter Pills & Swaps Directory Header */}
          <div id="swaps-directory" className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 mb-10 space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-2xl font-black text-white tracking-tight">Swaps Directory by Category</h2>
              <span className="text-xs text-[#A1A1AA] font-semibold">{filteredTools.length} Paid Tools Available</span>
            </div>

            <div className="flex items-center gap-2 overflow-x-auto pb-2 scrollbar-none">
              {categories.map((cat) => (
                <button
                  key={cat}
                  onClick={() => pushRoute('directory', { category: cat, scroll: false })}
                  className={`px-4 py-2 rounded-xl text-xs font-semibold whitespace-nowrap transition-all ${
                    selectedCategory === cat
                      ? 'bg-[#F97316] text-white shadow-lg shadow-[#F97316]/25'
                      : 'bg-[#171717] text-[#A1A1AA] hover:text-white border border-[#262626]'
                  }`}
                >
                  {categoryLabel(cat)}
                </button>
              ))}
            </div>
          </div>

          {/* Main Content Area */}
          <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pb-24">
            {loading ? (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                {[1, 2, 3, 4].map((n) => (
                  <div key={n} className="bg-[#171717] border border-[#262626] rounded-2xl p-6 h-80 animate-pulse flex flex-col justify-between">
                    <div className="space-y-3">
                      <div className="h-6 bg-zinc-800 rounded w-1/3"></div>
                      <div className="h-4 bg-zinc-800 rounded w-2/3"></div>
                    </div>
                    <div className="h-24 bg-zinc-800 rounded-xl"></div>
                    <div className="h-10 bg-zinc-800 rounded-xl"></div>
                  </div>
                ))}
              </div>
            ) : filteredTools.length === 0 ? (
              <div className="text-center py-20 bg-[#171717] border border-[#262626] rounded-3xl p-12">
                <Cpu className="w-12 h-12 text-[#A1A1AA] mx-auto mb-4" />
                <h3 className="text-xl font-bold text-white mb-2">No AI tools found</h3>
                <p className="text-sm text-[#A1A1AA] mb-6">We couldn't find any tools matching your search criteria.</p>
                <button
                  onClick={() => { setSearchQuery(''); pushRoute('directory', { scroll: false }); }}
                  className="bg-[#F97316] text-white px-5 py-2.5 rounded-xl text-sm font-semibold hover:bg-[#EA580C] transition-all"
                >
                  Reset Filters
                </button>
              </div>
            ) : (
              <div className="space-y-12">
                {filteredTools.map((paidTool) => (
                  <div key={paidTool.id} className="space-y-6">
                    
                    {/* Paid Tool Header Banner with Click to Open Detail View */}
                    <div 
                      onClick={() => openToolDetail(paidTool.slug)}
                      className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-gradient-to-r from-[#171717] to-[#121212] border border-[#262626] hover:border-[#F97316]/50 rounded-2xl p-6 shadow-xl cursor-pointer transition-all group"
                    >
                      <div className="flex items-center gap-4">
                        <ToolLogo
                          name={paidTool.name}
                          logoUrl={paidTool.logoUrl}
                          className="w-14 h-14 rounded-2xl border border-[#262626] shadow-md group-hover:scale-105 transition-transform text-lg"
                        />
                        <div>
                          <div className="flex items-center gap-3">
                            <h2 className="text-2xl font-black text-white group-hover:text-[#F97316] transition-colors">{paidTool.name}</h2>
                            <span className="px-2.5 py-0.5 rounded-full bg-red-500/10 text-red-400 border border-red-500/20 text-xs font-bold">
                              Paid · {paidTool.pricing || '$20/mo'}
                            </span>
                          </div>
                          <p className="text-sm text-[#A1A1AA] mt-1 max-w-2xl">{paidTool.description}</p>
                        </div>
                      </div>
                      <div className="flex items-center gap-3 shrink-0">
                        <span className="px-3 py-1.5 rounded-xl bg-[#10B981]/10 text-[#10B981] border border-[#10B981]/20 text-xs font-bold flex items-center gap-1.5">
                          <Sparkles className="w-3.5 h-3.5" />
                          <span>{paidTool.freeAlternatives?.length || 0} Free Alternatives</span>
                        </span>
                        <ChevronRight className="w-5 h-5 text-[#A1A1AA] group-hover:text-white group-hover:translate-x-1 transition-all" />
                      </div>
                    </div>

                    {/* 2-Column Grid of Free Alternatives */}
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                      {paidTool.freeAlternatives && paidTool.freeAlternatives.map((alt) => {
                        const uniqueId = `${paidTool.id}-${alt.id}`;
                        const hasVoted = votedAltIds.includes(alt.id);
                        const isSaved = savedAltIds.includes(alt.id);
                        return (
                          <div 
                            key={alt.id}
                            className="group bg-[#171717] border border-[#262626] hover:border-[#F97316] rounded-2xl p-6 transition-all duration-300 hover:shadow-2xl hover:shadow-[#F97316]/10 flex flex-col justify-between relative overflow-hidden"
                          >
                            <div className="absolute top-0 right-0 w-32 h-32 bg-[#F97316]/5 rounded-full blur-2xl opacity-0 group-hover:opacity-100 transition-opacity pointer-events-none" />

                            <div className="space-y-4 relative z-10">
                              <div className="flex items-start justify-between gap-4">
                                <div>
                                  <h3 className="text-lg font-bold text-white group-hover:text-[#F97316] transition-colors">
                                    {alt.name}
                                  </h3>
                                  <p className="text-xs text-[#A1A1AA] mt-1 line-clamp-2 leading-relaxed">
                                    {alt.description}
                                  </p>
                                </div>
                                <div className="flex flex-col items-end gap-1.5 shrink-0">
                                  {/* Bookmark / Save Button */}
                                  <button
                                    onClick={(e) => toggleSavedAlt(alt.id, e)}
                                    aria-label={isSaved ? `Remove ${alt.name} from saved swaps` : `Save ${alt.name} to saved swaps`}
                                    aria-pressed={isSaved}
                                    title={isSaved ? 'Remove from Saved Swaps' : 'Save to Saved Swaps'}
                                    className={`p-2 rounded-xl border transition-all active:scale-95 ${
                                      isSaved
                                        ? 'bg-[#F97316]/20 text-[#F97316] border-[#F97316]/40'
                                        : 'bg-[#262626] text-[#A1A1AA] border-zinc-700 hover:text-white hover:border-[#F97316]'
                                    }`}
                                  >
                                    {isSaved ? <BookmarkCheck className="w-4 h-4" /> : <Bookmark className="w-4 h-4" />}
                                  </button>

                                  {/* Upvote Button */}
                                  <button
                                    onClick={(e) => handleUpvote(alt.id, e)}
                                    disabled={hasVoted}
                                    className={`flex items-center gap-1.5 px-3 py-1 rounded-xl text-xs font-bold transition-all border ${
                                      hasVoted 
                                        ? 'bg-[#10B981]/20 text-[#10B981] border-[#10B981]/30 cursor-default' 
                                        : 'bg-[#262626] hover:bg-[#F97316] text-white border-zinc-700 hover:border-[#F97316] active:scale-95'
                                    }`}
                                    title={hasVoted ? 'Upvoted!' : 'Click to upvote'}
                                  >
                                    <ThumbsUp className={`w-3.5 h-3.5 ${hasVoted ? 'fill-[#10B981]' : ''}`} />
                                    <span>▲ {alt.upvotes || 0}</span>
                                  </button>

                                  <ReportButton
                                    reported={reportedAltIds.includes(alt.id)}
                                    reportCount={alt.reportCount}
                                    onClick={(e) => handleReportAlt(alt.id, e)}
                                  />

                                  <CompareButton
                                    active={compareAltIds.includes(alt.id)}
                                    onClick={(e) => toggleCompareAlt(alt.id, e)}
                                  />

                                  <span className="px-2.5 py-0.5 rounded-lg bg-[#262626] text-zinc-300 text-[11px] font-bold border border-zinc-700">
                                    {alt.license}
                                  </span>
                                  {alt.stars && alt.stars !== 'N/A' && (
                                    <span className="flex items-center gap-1 text-[11px] font-semibold text-[#A1A1AA]">
                                      <Star className="w-3 h-3 text-[#F97316] fill-[#F97316]" />
                                      <span>{alt.stars}</span>
                                    </span>
                                  )}
                                </div>
                              </div>

                              {/* Highlighted 'Skip it if' honest trade-off line */}
                              <div className="flex items-center gap-2 px-3 py-2 rounded-xl bg-amber-500/10 border border-amber-500/20 text-amber-300 text-xs font-medium">
                                <AlertCircle className="w-4 h-4 shrink-0 text-amber-400" />
                                <span><strong>Skip it if:</strong> {alt.skipIf || 'You require cloud-managed accounts or zero local setup configuration.'}</span>
                              </div>

                              {/* Dark Terminal Code Box */}
                              <div className="bg-[#0D0D0D] border border-[#262626] rounded-xl p-3 flex items-center justify-between gap-3 font-mono text-xs text-zinc-300 shadow-inner group/box">
                                <div className="flex items-center gap-2.5 overflow-x-auto scrollbar-none">
                                  <Terminal className="w-4 h-4 text-[#F97316] shrink-0" />
                                  <span className="truncate select-all">{alt.installCommand}</span>
                                </div>
                                <button
                                  onClick={() => handleCopy(alt.installCommand, uniqueId)}
                                  className="shrink-0 p-2 rounded-lg bg-[#171717] hover:bg-[#262626] text-[#A1A1AA] hover:text-white transition-colors border border-[#262626]"
                                  title="Copy install command"
                                >
                                  {copiedId === uniqueId ? (
                                    <Check className="w-4 h-4 text-[#10B981]" />
                                  ) : (
                                    <Copy className="w-4 h-4" />
                                  )}
                                </button>
                              </div>
                            </div>

                            {/* Card Footer Buttons */}
                            <div className="pt-5 mt-5 border-t border-[#262626] flex items-center justify-between relative z-10">
                              <a
                                href={alt.repoUrl || 'https://github.com'}
                                target="_blank"
                                rel="noreferrer"
                                className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#A1A1AA] hover:text-white transition-colors"
                              >
                                <GithubIcon className="w-4 h-4" />
                                <span>Repository</span>
                              </a>
                              
                              <a
                                href={alt.websiteUrl || alt.repoUrl || 'https://github.com'}
                                target="_blank"
                                rel="noreferrer"
                                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#262626] hover:bg-[#F97316] text-white text-xs font-semibold transition-all shadow-sm"
                              >
                                <span>Visit / GitHub</span>
                                <ExternalLink className="w-3.5 h-3.5" />
                              </a>
                            </div>
                          </div>
                        );
                      })}
                    </div>

                  </div>
                ))}
              </div>
            )}
          </main>
        </>
      )}

      {/* Submit Tool Modal */}
      {isSubmitModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-md">
          <div className="bg-[#171717] border border-[#262626] rounded-3xl max-w-lg w-full p-6 sm:p-8 shadow-2xl relative max-h-[90vh] overflow-y-auto">
            <button
              onClick={() => setIsSubmitModalOpen(false)}
              className="absolute top-6 right-6 text-[#A1A1AA] hover:text-white p-2 rounded-xl bg-[#0D0D0D] border border-[#262626]"
            >
              <X className="w-5 h-5" />
            </button>

            <div className="mb-6">
              <h3 className="text-2xl font-black text-white">Submit Open-Source AI Tool</h3>
              <p className="text-xs text-[#A1A1AA] mt-1">Share a free alternative to a paid AI tool with the community.</p>
            </div>

            {submitStatus && (
              <div className={`mb-6 p-4 rounded-xl text-xs font-semibold ${
                submitStatus.includes('Success') ? 'bg-[#10B981]/10 text-[#10B981] border border-[#10B981]/20' : 'bg-red-500/10 text-red-400 border border-red-500/20'
              }`}>
                {submitStatus}
              </div>
            )}

            <form onSubmit={handleSubmitTool} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-[#A1A1AA] uppercase tracking-wider mb-2">
                  Paid Tool Name (e.g. Claude, Midjourney)
                </label>
                <input
                  type="text"
                  required
                  value={formData.paidToolName}
                  onChange={(e) => setFormData({ ...formData, paidToolName: e.target.value })}
                  placeholder="e.g. Claude Code"
                  className="w-full bg-[#0D0D0D] border border-[#262626] rounded-xl px-4 py-3 text-white text-sm focus:outline-none focus:border-[#F97316]"
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-[#A1A1AA] uppercase tracking-wider mb-2">
                    Category
                  </label>
                  <select
                    value={formData.category}
                    onChange={(e) => setFormData({ ...formData, category: e.target.value })}
                    className="w-full bg-[#0D0D0D] border border-[#262626] rounded-xl px-4 py-3 text-white text-sm focus:outline-none focus:border-[#F97316]"
                  >
                    {categories.filter(c => c !== 'All').map(c => (
                      <option key={c} value={c}>{categoryLabel(c)}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#A1A1AA] uppercase tracking-wider mb-2">
                    License
                  </label>
                  <input
                    type="text"
                    required
                    value={formData.license}
                    onChange={(e) => setFormData({ ...formData, license: e.target.value })}
                    placeholder="MIT, Apache 2.0"
                    className="w-full bg-[#0D0D0D] border border-[#262626] rounded-xl px-4 py-3 text-white text-sm focus:outline-none focus:border-[#F97316]"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#A1A1AA] uppercase tracking-wider mb-2">
                  Free Alternative Name
                </label>
                <input
                  type="text"
                  required
                  value={formData.altName}
                  onChange={(e) => setFormData({ ...formData, altName: e.target.value })}
                  placeholder="e.g. Aider or Ollama"
                  className="w-full bg-[#0D0D0D] border border-[#262626] rounded-xl px-4 py-3 text-white text-sm focus:outline-none focus:border-[#F97316]"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#A1A1AA] uppercase tracking-wider mb-2">
                  Description
                </label>
                <textarea
                  required
                  rows={2}
                  value={formData.description}
                  onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                  placeholder="Briefly explain what this alternative does..."
                  className="w-full bg-[#0D0D0D] border border-[#262626] rounded-xl px-4 py-3 text-white text-sm focus:outline-none focus:border-[#F97316] resize-none"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#A1A1AA] uppercase tracking-wider mb-2">
                  Install / Run Command
                </label>
                <input
                  type="text"
                  required
                  value={formData.installCommand}
                  onChange={(e) => setFormData({ ...formData, installCommand: e.target.value })}
                  placeholder="pip install aider-chat"
                  className="w-full bg-[#0D0D0D] border border-[#262626] rounded-xl px-4 py-3 text-white text-sm font-mono focus:outline-none focus:border-[#F97316]"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#A1A1AA] uppercase tracking-wider mb-2">
                  GitHub Repository URL
                </label>
                <input
                  type="url"
                  required
                  value={formData.repoUrl}
                  onChange={(e) => setFormData({ ...formData, repoUrl: e.target.value })}
                  placeholder="https://github.com/owner/repo"
                  className="w-full bg-[#0D0D0D] border border-[#262626] rounded-xl px-4 py-3 text-white text-sm focus:outline-none focus:border-[#F97316]"
                />
              </div>

              <button
                type="submit"
                className="w-full bg-[#F97316] hover:bg-[#EA580C] text-white py-3.5 rounded-xl font-bold text-sm transition-all shadow-lg shadow-[#F97316]/20 mt-2"
              >
                Submit Tool
              </button>
            </form>
          </div>
        </div>
      )}

      {/* Share Link Toast */}
      {showLinkToast && (
        <div className={`fixed ${trayVisible ? 'bottom-36 sm:bottom-24' : 'bottom-6'} left-1/2 -translate-x-1/2 z-[90] inline-flex items-center gap-2 px-5 py-3 rounded-2xl bg-[#10B981] text-white text-sm font-bold shadow-2xl shadow-[#10B981]/30`}>
          <CheckCircle2 className="w-4 h-4" />
          <span>Link Copied!</span>
        </div>
      )}

      {/* Voice input error / comparison status / community action toast */}
      {toast && (
        <div
          role="alert"
          className={`fixed ${
            trayVisible
              ? (showLinkToast ? 'bottom-52 sm:bottom-40' : 'bottom-36 sm:bottom-24')
              : (showLinkToast ? 'bottom-20' : 'bottom-6')
          } left-1/2 -translate-x-1/2 z-[90] inline-flex items-center gap-2.5 px-5 py-3 rounded-2xl bg-[#171717] border ${
            toast.variant === 'success'
              ? 'border-[#10B981]/50'
              : toast.variant === 'compare'
                ? 'border-[#F97316]/50'
                : 'border-[#EF4444]/50'
          } text-white text-xs sm:text-sm font-semibold shadow-2xl shadow-black/60 max-w-[92vw]`}
        >
          {toast.variant === 'success' ? (
            <CheckCircle2 className="w-4 h-4 text-[#10B981] shrink-0" />
          ) : toast.variant === 'compare' ? (
            <AlertCircle className="w-4 h-4 text-[#F97316] shrink-0" />
          ) : (
            <MicOff className="w-4 h-4 text-[#F87171] shrink-0" />
          )}
          <span>{toast.message}</span>
        </div>
      )}

      {/* Spacer so the floating comparison tray never covers footer content */}
      {trayVisible && <div className="h-32 sm:h-24" aria-hidden="true" />}

      {/* Footer */}
      <footer className="border-t border-[#262626] bg-[#0D0D0D] py-12 mt-20">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col sm:flex-row items-center justify-between gap-6 text-center sm:text-left">
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-[#F97316] to-[#EA580C] flex items-center justify-center">
              <Sparkles className="w-4 h-4 text-white" />
            </div>
            <span className="text-base font-bold tracking-tight text-white">
              OpenSwap <span className="text-[#F97316]">AI</span>
            </span>
          </div>

          <p className="text-xs text-[#A1A1AA]">
            Empowering developers and creators to escape paid SaaS subscriptions with open-source AI. Built with Spring Boot & React.
          </p>

          <div className="flex items-center gap-4 text-xs text-[#A1A1AA]">
            <a href="https://github.com" target="_blank" rel="noreferrer" className="hover:text-white transition-colors">GitHub</a>
            <a href="https://h2database.com" target="_blank" rel="noreferrer" className="hover:text-white transition-colors">H2 Database</a>
            <a href="https://tailwindcss.com" target="_blank" rel="noreferrer" className="hover:text-white transition-colors">Tailwind CSS</a>
          </div>
        </div>
      </footer>

      {/* Floating comparison tray for "Compare Any 2 Swaps" */}
      <CompareTray
        items={compareItems}
        onRemove={removeCompareAlt}
        onClear={clearCompare}
        onCompare={openCompare}
      />

      {/* VS Mode side-by-side comparison modal */}
      {compareOpen && compareItems.length === 2 && (
        <CompareModal
          items={compareItems}
          onClose={() => setCompareOpen(false)}
          onCopy={handleCopy}
          copiedId={copiedId}
        />
      )}

    </div>
  );
}

export default App;
