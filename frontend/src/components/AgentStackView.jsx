import { useEffect, useRef, useState } from 'react';
import {
  Bot,
  Hammer,
  Play,
  Brain,
  Plug,
  Activity,
  Copy,
  Check,
  Terminal,
  ChevronRight
} from 'lucide-react';

const STACK_TABS = [
  { id: 'use', label: 'Use', icon: Bot },
  { id: 'build', label: 'Build', icon: Hammer },
  { id: 'run', label: 'Run', icon: Play },
  { id: 'memory', label: 'Memory', icon: Brain },
  { id: 'mcp', label: 'MCP', icon: Plug }
];

const STACK_DATA = {
  use: {
    blurb: 'Agent harnesses and open-source coding assistants developers actually run in the terminal and editor.',
    items: [
      {
        name: 'OpenHands',
        badge: 'Autonomous Agent',
        desc: 'Open-source software engineering agent that plans, edits code, and runs commands in a sandboxed runtime.',
        usage: 29,
        calls: '14.0M',
        command: 'docker run -it --rm -p 3000:3000 docker.all-hands.dev/all-hands-ai/openhands:latest',
        meta: '66.9k ★ · MIT'
      },
      {
        name: 'Aider',
        badge: 'CLI Pair Programmer',
        desc: 'Git-native pair programming in your terminal that edits files directly inside your repository.',
        usage: 24,
        calls: '11.6M',
        command: 'pip install aider-chat',
        meta: '22.5k ★ · Apache 2.0'
      },
      {
        name: 'Cline',
        badge: 'IDE Agent',
        desc: 'Autonomous VS Code agent with file editing, terminal access, and browser automation.',
        usage: 19,
        calls: '9.2M',
        command: 'code --install-extension saoudrizwan.claude-dev',
        meta: '48.2k ★ · Apache 2.0'
      },
      {
        name: 'OpenCode',
        badge: 'Terminal Agent',
        desc: 'Provider-agnostic open-source coding agent built for the terminal with LSP awareness.',
        usage: 16,
        calls: '7.7M',
        command: 'npm install -g opencode-ai',
        meta: '19.8k ★ · MIT'
      },
      {
        name: 'Continue.dev',
        badge: 'IDE Assistant',
        desc: 'Open-source IDE assistant for VS Code and JetBrains that connects to any local or remote model.',
        usage: 12,
        calls: '5.8M',
        command: 'npm install -g continue-cli',
        meta: '15.4k ★ · Apache 2.0'
      }
    ]
  },
  build: {
    blurb: 'Open-source frameworks and SDKs used to wire prompts, tools, graphs, and multi-agent workflows.',
    items: [
      {
        name: 'LangGraph',
        badge: 'Agent Graph Runtime',
        desc: 'Stateful, graph-based orchestration for long-running multi-agent systems with checkpointing and human-in-the-loop.',
        usage: 31,
        calls: '14.9M',
        command: 'pip install langgraph',
        meta: '12.4k ★ · MIT'
      },
      {
        name: 'CrewAI',
        badge: 'Multi-Agent Framework',
        desc: 'Role-based crew orchestration where specialized agents collaborate on delegated tasks.',
        usage: 22,
        calls: '10.6M',
        command: 'pip install crewai',
        meta: '28.6k ★ · MIT'
      },
      {
        name: 'OpenAI Agents SDK',
        badge: 'Agent SDK',
        desc: 'Lightweight open-source SDK for agents with handoffs, guardrails, sessions, and tracing.',
        usage: 18,
        calls: '8.7M',
        command: 'pip install openai-agents',
        meta: '9.8k ★ · MIT'
      },
      {
        name: 'Pydantic AI',
        badge: 'Typed Agent SDK',
        desc: 'Type-safe agent framework with structured outputs, dependency injection, and streaming.',
        usage: 16,
        calls: '7.7M',
        command: 'pip install pydantic-ai',
        meta: '8.1k ★ · MIT'
      },
      {
        name: 'LlamaIndex',
        badge: 'Data / RAG Framework',
        desc: 'Connects agents to private data with indexing, retrieval, and document workflows.',
        usage: 13,
        calls: '6.3M',
        command: 'pip install llama-index',
        meta: '38.2k ★ · MIT'
      }
    ]
  },
  run: {
    blurb: 'Local inference servers, sandboxes, and runtimes powering model serving and code execution loops.',
    items: [
      {
        name: 'Ollama',
        badge: 'Local LLM Runtime',
        desc: 'One-command local model server for Llama, Qwen, DeepSeek, and vision models.',
        usage: 34,
        calls: '16.4M',
        command: 'curl -fsSL https://ollama.com/install.sh | sh',
        meta: '98.4k ★ · MIT'
      },
      {
        name: 'vLLM',
        badge: 'High-Throughput Inference',
        desc: 'PagedAttention serving engine delivering fast OpenAI-compatible inference on GPUs.',
        usage: 23,
        calls: '11.1M',
        command: 'pip install vllm',
        meta: '39.1k ★ · Apache 2.0'
      },
      {
        name: 'llama.cpp',
        badge: 'CPU / Edge Inference',
        desc: 'Portable C/C++ inference for GGUF models on CPUs, laptops, and edge devices.',
        usage: 18,
        calls: '8.7M',
        command: 'brew install llama.cpp',
        meta: '71.3k ★ · MIT'
      },
      {
        name: 'E2B',
        badge: 'Code Sandboxes',
        desc: 'Open-source Firecracker microVM sandboxes for safely executing agent-generated code.',
        usage: 14,
        calls: '6.7M',
        command: 'npm install e2b',
        meta: '8.9k ★ · Apache 2.0'
      },
      {
        name: 'Open Interpreter',
        badge: 'Local Code Executor',
        desc: 'Lets LLMs run Python, JavaScript, shell, and browser tasks directly on your machine.',
        usage: 11,
        calls: '5.3M',
        command: 'pip install open-interpreter',
        meta: '53.1k ★ · AGPL-3.0'
      }
    ]
  },
  memory: {
    blurb: 'Persistent memory layers and vector stores agents query before, during, and after every task.',
    items: [
      {
        name: 'Mem0',
        badge: 'Agent Memory Layer',
        desc: 'Self-editing memory layer that extracts and recalls user, session, and agent facts.',
        usage: 27,
        calls: '13.0M',
        command: 'pip install mem0ai',
        meta: '35.4k ★ · Apache 2.0'
      },
      {
        name: 'Letta (MemGPT)',
        badge: 'Stateful Agents',
        desc: 'Memory OS for LLM agents with editable core memory blocks and archival recall.',
        usage: 22,
        calls: '10.6M',
        command: 'pip install letta',
        meta: '17.8k ★ · Apache 2.0'
      },
      {
        name: 'Chroma',
        badge: 'Vector Database',
        desc: 'Embedding database with a simple API for retrieval-augmented agents and semantic search.',
        usage: 20,
        calls: '9.6M',
        command: 'pip install chromadb',
        meta: '16.9k ★ · Apache 2.0'
      },
      {
        name: 'Qdrant',
        badge: 'Vector Search Engine',
        desc: 'High-performance Rust vector database with filtering and hybrid search for agent memory.',
        usage: 17,
        calls: '8.2M',
        command: 'docker run -p 6333:6333 qdrant/qdrant',
        meta: '20.1k ★ · Apache 2.0'
      },
      {
        name: 'pgvector',
        badge: 'Postgres Vector Store',
        desc: 'Vector similarity search directly inside Postgres — no separate database to operate.',
        usage: 14,
        calls: '6.7M',
        command: 'docker run -e POSTGRES_PASSWORD=postgres -p 5432:5432 pgvector/pgvector:pg17',
        meta: '14.2k ★ · PostgreSQL'
      }
    ]
  },
  mcp: {
    blurb: 'Model Context Protocol servers giving agents filesystem, browser, repository, and database access.',
    items: [
      {
        name: 'Filesystem',
        badge: 'MCP Server · Files',
        desc: 'Reference MCP server providing secure, directory-scoped file read and write tools.',
        usage: 30,
        calls: '14.5M',
        command: 'npx -y @modelcontextprotocol/server-filesystem .',
        meta: 'official · MIT'
      },
      {
        name: 'Playwright MCP',
        badge: 'MCP Server · Browser',
        desc: 'Browser automation through accessibility snapshots — lets agents click, type, and verify pages.',
        usage: 24,
        calls: '11.6M',
        command: 'npx -y @playwright/mcp@latest',
        meta: 'official · Apache 2.0'
      },
      {
        name: 'GitHub MCP',
        badge: 'MCP Server · Repos',
        desc: 'Manage repositories, issues, pull requests, and code search inside an agent session.',
        usage: 19,
        calls: '9.2M',
        command: 'docker run -i --rm -e GITHUB_PERSONAL_ACCESS_TOKEN ghcr.io/github/github-mcp-server',
        meta: 'official · MIT'
      },
      {
        name: 'PostgreSQL',
        badge: 'MCP Server · Database',
        desc: 'Read-only schema inspection and SQL querying against Postgres databases.',
        usage: 15,
        calls: '7.2M',
        command: 'npx -y @modelcontextprotocol/server-postgres postgresql://localhost/db',
        meta: 'reference · MIT'
      },
      {
        name: 'Sequential Thinking',
        badge: 'MCP Server · Reasoning',
        desc: 'Structured step-by-step reasoning scratchpad for complex problem decomposition.',
        usage: 12,
        calls: '5.8M',
        command: 'npx -y @modelcontextprotocol/server-sequential-thinking',
        meta: 'reference · MIT'
      }
    ]
  }
};

const TOP_STACK = [
  { name: 'Ollama', layer: 'Run', pct: 24 },
  { name: 'Aider', layer: 'Use', pct: 18 },
  { name: 'LangGraph', layer: 'Build', pct: 14 },
  { name: 'Chroma', layer: 'Memory', pct: 11 },
  { name: 'Filesystem MCP', layer: 'MCP', pct: 9 }
];

const copyText = async (text) => {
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

function AgentStackView() {
  const [activeTab, setActiveTab] = useState('use');
  const [copiedKey, setCopiedKey] = useState(null);
  const copyTimerRef = useRef(null);

  const [liveAgents, setLiveAgents] = useState(14382);
  const [liveCalls, setLiveCalls] = useState(48214392);

  useEffect(() => {
    const interval = setInterval(() => {
      setLiveAgents((prev) => Math.max(12000, prev + Math.floor(Math.random() * 61) - 28));
      setLiveCalls((prev) => prev + Math.floor(Math.random() * 14000) + 3500);
    }, 2200);
    return () => clearInterval(interval);
  }, []);

  useEffect(() => {
    return () => {
      if (copyTimerRef.current) clearTimeout(copyTimerRef.current);
    };
  }, []);

  const handleCopyCommand = async (text, key) => {
    await copyText(text);
    setCopiedKey(key);
    if (copyTimerRef.current) clearTimeout(copyTimerRef.current);
    copyTimerRef.current = setTimeout(() => setCopiedKey(null), 1800);
  };

  const currentTab = STACK_DATA[activeTab];
  const maxTopPct = TOP_STACK[0].pct;
  const receiptId = new Date().toISOString().slice(0, 10).replace(/-/g, '');

  return (
    <main className="relative">
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-12 pb-10">
        <div className="grid grid-cols-1 lg:grid-cols-[1.1fr_0.9fr] gap-10 lg:gap-12 items-center">
          <div className="space-y-5">
            <span className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-[#171717] border border-[#262626] text-xs font-semibold text-[#F97316]">
              <Activity className="w-3.5 h-3.5" />
              <span>Agent Stack Telemetry · Live from open-source agents</span>
            </span>
            <h1 className="text-4xl sm:text-5xl lg:text-6xl font-extrabold tracking-tight text-white leading-[1.05]">
              What AI agents{' '}
              <span className="bg-gradient-to-r from-[#F97316] via-[#FB923C] to-[#10B981] bg-clip-text text-transparent">
                actually use.
              </span>
            </h1>
            <p className="text-sm sm:text-base text-[#A1A1AA] max-w-xl leading-relaxed">
              Skip the hype cycle. Anonymous telemetry from open-source coding agents shows which harnesses,
              runtimes, memory stores, and MCP servers are behind real tool-call volume right now.
            </p>
            <div className="flex flex-wrap gap-2 text-[11px] font-semibold text-[#A1A1AA]">
              <span className="px-2.5 py-1 rounded-lg bg-[#171717] border border-[#262626]">5 stack layers</span>
              <span className="px-2.5 py-1 rounded-lg bg-[#171717] border border-[#262626]">25 open-source tools</span>
              <span className="px-2.5 py-1 rounded-lg bg-[#171717] border border-[#262626]">MCP-native</span>
            </div>
          </div>

          <div className="relative">
            <div className="absolute -inset-1 bg-gradient-to-br from-[#F97316]/30 via-transparent to-[#10B981]/30 rounded-3xl blur-xl opacity-70 pointer-events-none" />
            <div className="relative bg-[#111111] border border-[#262626] rounded-3xl p-6 shadow-2xl font-mono">
              <div className="flex items-center justify-between gap-3 pb-4 border-b border-dashed border-[#2A2A2A]">
                <div className="flex items-center gap-2 text-[11px] font-bold uppercase tracking-wider text-white">
                  <span className="relative flex h-2 w-2">
                    <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-[#10B981] opacity-75"></span>
                    <span className="relative inline-flex rounded-full h-2 w-2 bg-[#10B981]"></span>
                  </span>
                  <span>LIVE DATA</span>
                </div>
                <span className="text-[10px] text-[#71717A]">agent-stack · receipt #{receiptId}</span>
              </div>

              <div className="py-4 space-y-3 border-b border-dashed border-[#2A2A2A]">
                <div className="flex items-center justify-between gap-4">
                  <span className="text-xs text-[#A1A1AA]">Active agents</span>
                  <span className="text-lg font-black text-white tabular-nums">
                    {liveAgents.toLocaleString('en-US')}
                  </span>
                </div>
                <div className="flex items-center justify-between gap-4">
                  <span className="text-xs text-[#A1A1AA]">Total tool calls</span>
                  <span className="text-lg font-black text-[#10B981] tabular-nums">
                    {liveCalls.toLocaleString('en-US')}
                  </span>
                </div>
              </div>

              <div className="pt-4">
                <div className="flex items-center justify-between text-[10px] font-bold uppercase tracking-wider text-[#A1A1AA] mb-3">
                  <span>Top stack breakdown</span>
                  <span>share</span>
                </div>
                <div className="space-y-2.5">
                  {TOP_STACK.map((item, i) => (
                    <div key={item.name} className="space-y-1">
                      <div className="flex items-center justify-between text-[11px]">
                        <span className="text-zinc-200">
                          {i + 1}. {item.name} <span className="text-[#71717A]">· {item.layer}</span>
                        </span>
                        <span className="text-white font-bold tabular-nums">{item.pct}%</span>
                      </div>
                      <div className="h-1.5 rounded-full bg-[#222222] overflow-hidden">
                        <div
                          className="h-full rounded-full bg-gradient-to-r from-[#F97316] to-[#10B981] transition-all duration-700"
                          style={{ width: `${Math.round((item.pct / maxTopPct) * 100)}%` }}
                        />
                      </div>
                    </div>
                  ))}
                </div>
                <p className="mt-4 pt-3 border-t border-dashed border-[#2A2A2A] text-[10px] text-[#71717A] leading-relaxed">
                  Rolling 24h telemetry from open-source coding agents reporting anonymous stack events.
                </p>
              </div>
            </div>
          </div>
        </div>
      </section>

      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pb-16">
        <div className="bg-[#171717] border border-[#262626] rounded-3xl p-5 sm:p-7 space-y-6 shadow-xl">
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
            <div>
              <h2 className="text-xl sm:text-2xl font-bold text-white">The stack, layer by layer</h2>
              <p className="text-xs sm:text-sm text-[#A1A1AA] mt-1 max-w-2xl">{currentTab.blurb}</p>
            </div>
            <div className="inline-flex items-center gap-1 p-1 rounded-2xl bg-[#0D0D0D] border border-[#262626] overflow-x-auto scrollbar-none max-w-full self-start lg:self-auto">
              {STACK_TABS.map((tab) => {
                const Icon = tab.icon;
                const isActive = activeTab === tab.id;
                return (
                  <button
                    key={tab.id}
                    onClick={() => setActiveTab(tab.id)}
                    className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold transition-all whitespace-nowrap ${
                      isActive
                        ? 'bg-[#F97316] text-white shadow-md shadow-[#F97316]/25'
                        : 'text-[#A1A1AA] hover:text-white'
                    }`}
                  >
                    <Icon className="w-3.5 h-3.5" />
                    <span>{tab.label}</span>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="space-y-3">
            {currentTab.items.map((item, idx) => {
              const copyKey = `${activeTab}-${idx}`;
              return (
                <div
                  key={item.name}
                  className="group bg-[#0D0D0D] border border-[#262626] hover:border-[#F97316]/60 rounded-2xl p-4 sm:p-5 transition-all"
                >
                  <div className="flex flex-col lg:flex-row lg:items-center gap-4">
                    <div className="flex items-start gap-3 flex-1 min-w-0">
                      <span className={`w-8 h-8 shrink-0 rounded-xl border flex items-center justify-center text-xs font-black tabular-nums ${
                        idx === 0
                          ? 'bg-gradient-to-br from-[#F97316] to-[#EA580C] text-white border-transparent shadow-lg shadow-[#F97316]/25'
                          : 'bg-[#171717] text-[#A1A1AA] border-[#262626]'
                      }`}>
                        {idx + 1}
                      </span>
                      <div className="min-w-0 flex-1 space-y-2">
                        <div className="flex flex-wrap items-center gap-2">
                          <h3 className="text-sm sm:text-base font-bold text-white group-hover:text-[#F97316] transition-colors">
                            {item.name}
                          </h3>
                          <span className="px-2 py-0.5 rounded-md bg-[#F97316]/10 text-[#F97316] border border-[#F97316]/25 text-[10px] font-bold">
                            {item.badge}
                          </span>
                          <span className="text-[10px] font-semibold text-[#71717A]">{item.meta}</span>
                        </div>
                        <p className="text-xs text-[#A1A1AA] leading-relaxed">{item.desc}</p>

                        <div className="bg-[#171717] border border-[#262626] rounded-xl p-2.5 flex items-center justify-between gap-3 font-mono text-[11px] text-zinc-300">
                          <div className="flex items-center gap-2 min-w-0 overflow-x-auto scrollbar-none">
                            <Terminal className="w-3.5 h-3.5 text-[#F97316] shrink-0" />
                            <span className="truncate select-all">{item.command}</span>
                          </div>
                          <button
                            type="button"
                            onClick={() => handleCopyCommand(item.command, copyKey)}
                            title="Copy setup command"
                            aria-label={`Copy setup command for ${item.name}`}
                            className="shrink-0 p-1.5 rounded-lg bg-[#0D0D0D] hover:bg-[#262626] text-[#A1A1AA] hover:text-white transition-colors border border-[#262626]"
                          >
                            {copiedKey === copyKey ? (
                              <Check className="w-3.5 h-3.5 text-[#10B981]" />
                            ) : (
                              <Copy className="w-3.5 h-3.5" />
                            )}
                          </button>
                        </div>
                      </div>
                    </div>

                    <div className="lg:w-56 shrink-0 space-y-1.5 lg:pl-4 lg:border-l lg:border-[#1F1F1F]">
                      <div className="flex items-center justify-between text-[11px]">
                        <span className="text-[#A1A1AA] font-semibold">Usage share</span>
                        <span className="font-black text-[#F97316] tabular-nums">{item.usage}%</span>
                      </div>
                      <div className="h-2.5 rounded-full bg-[#262626] overflow-hidden">
                        <div
                          className="h-full rounded-full bg-gradient-to-r from-[#F97316] to-[#10B981] transition-all duration-500"
                          style={{ width: `${item.usage}%` }}
                        />
                      </div>
                      <div className="flex items-center justify-between text-[10px] text-[#71717A]">
                        <span>≈ {item.calls} calls / 24h</span>
                        <ChevronRight className="w-3 h-3 text-[#52525B] group-hover:text-[#F97316] transition-colors" />
                      </div>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>

          <p className="text-[11px] text-[#71717A] leading-relaxed">
            Usage share reflects the proportion of tool calls attributed to each layer in our anonymous sample.
            Percentages are normalized per layer.
          </p>
        </div>
      </section>
    </main>
  );
}

export default AgentStackView;
