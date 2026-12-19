const GPU_PATTERNS = /diffusion|diffusers|torch|transformers|accelerate|invokeai|ltx-video|f5-tts|chatterbox-tts|qwen-tts|fish-speech|\bbark\b|whisperx|comfyui|fooocus|stable.?diffusion|webui|sdnext|sd\.next|swarmui|hunyuan|cogvideo|wan ?2|cog ?video|skyreels|animatediff|liveportrait|sadtalker|wav2lip|musetalk|openavatarchat|voicebox|voicestudio|krita|framepack|open-sora|text-to-video|text to video|image generation|lip-?sync|lip sync|voice clon|local gpu/i;

const CPU_PY_PATTERNS = /piper-tts|kokoro|auditok|asciinema/i;

const SETUP = {
  WEB: {
    label: 'Web App · Zero Install',
    detail: 'Runs entirely in the browser — no GPU, downloads, or local setup required.'
  },
  PLUGIN: {
    label: 'Lightweight Plugin · CPU Friendly',
    detail: 'Runs inside Obsidian with minimal RAM and no GPU needed.'
  },
  IDE: {
    label: 'IDE Extension · Lightweight',
    detail: 'Installs into VS Code with low overhead; uses your chosen local or API model.'
  },
  DOCKER: {
    label: 'Docker · Self-Hosted',
    detail: 'Needs Docker and a few GB of RAM; heavy model inference may want a GPU.'
  },
  OLLAMA: {
    label: 'Local LLM Runtime · 8GB+ RAM',
    detail: 'Serves open-weight models locally; a GPU is optional for smaller coder models.'
  },
  DESKTOP: {
    label: 'Desktop App · Easy Install',
    detail: 'Standard desktop installer; modern laptop friendly with optional GPU acceleration.'
  },
  CPU_PY: {
    label: 'Python · CPU Friendly',
    detail: 'Lightweight Python setup that runs on CPU with low RAM — no GPU required.'
  },
  GPU_PY: {
    label: 'Python + Local GPU',
    detail: 'Model inference works best on an NVIDIA/Apple Silicon GPU with 8–16GB+ RAM.'
  },
  CLI_PY: {
    label: 'Python CLI · Lightweight',
    detail: 'Needs Python 3.10+ and API keys or a local model endpoint; no GPU required.'
  },
  NODE_CLI: {
    label: 'CLI · Node.js (No GPU)',
    detail: 'Installs via npm and runs in your terminal, using hosted or local model APIs.'
  },
  GPU_APP: {
    label: 'Local Model App · GPU Recommended',
    detail: 'Runs models locally; a dedicated GPU with 8–16GB+ VRAM is strongly recommended.'
  },
  SELF_HOSTED: {
    label: 'Self-Hosted Web App · CPU Friendly',
    detail: 'One-line local web server setup; modest RAM, GPU optional for hosted API models.'
  },
  CLI_CURL: {
    label: 'CLI Installer · Lightweight',
    detail: 'Quick shell installer that runs in your terminal with no GPU required.'
  },
  NODE_APP: {
    label: 'Node.js Web App · CPU Friendly',
    detail: 'Runs with Node.js/pnpm against model APIs; no local GPU required.'
  },
  APT: {
    label: 'Desktop / CLI Package · CPU Friendly',
    detail: 'Installs from your system package manager; runs fine on a standard CPU.'
  },
  LOCAL_CLONE: {
    label: 'Local Install · Check README',
    detail: 'Cloned and run locally; exact requirements vary by project, so check the README.'
  }
};

const isShellInstaller = (install) => (
  /^(curl|bash)\b/.test(install)
  || /\|\s*(bash|sh)\b/.test(install)
);

export function inferSetupRequirement(alt = {}) {
  const install = String(alt.installCommand || '').trim().toLowerCase();
  const haystack = `${install} ${String(alt.name || '').toLowerCase()} ${String(alt.description || '').toLowerCase()}`;

  if (!install || /^open\s+https?:/.test(install)) return SETUP.WEB;
  if (install.startsWith('obsidian://')) return SETUP.PLUGIN;
  if (install.includes('code --install-extension')) return SETUP.IDE;
  if (install.includes('docker')) return SETUP.DOCKER;
  if (install.includes('ollama')) return SETUP.OLLAMA;
  if (install.includes('brew install --cask') || install.includes('winget install')) return SETUP.DESKTOP;

  if (install.includes('pip install')) {
    if (CPU_PY_PATTERNS.test(haystack)) return SETUP.CPU_PY;
    if (GPU_PATTERNS.test(haystack)) return SETUP.GPU_PY;
    return SETUP.CLI_PY;
  }

  if (isShellInstaller(install)) {
    if (GPU_PATTERNS.test(haystack)) return SETUP.GPU_APP;
    if (install.includes('lobe.li') || install.includes('lobehub')) return SETUP.SELF_HOSTED;
    return SETUP.CLI_CURL;
  }

  if (install.includes('git clone')) {
    if (install.includes('npm install') || install.includes('pnpm install') || install.includes('yarn install') || install.includes('npm run') || install.includes('pnpm dev')) {
      return SETUP.NODE_APP;
    }
    if (GPU_PATTERNS.test(haystack)) return SETUP.GPU_APP;
    return SETUP.LOCAL_CLONE;
  }

  if (install.includes('npm install -g') || install.includes('npm init') || install.startsWith('npx ')) {
    return SETUP.NODE_CLI;
  }
  if (install.includes('npm install') || install.includes('pnpm install') || install.includes('yarn install') || install.includes('npm run') || install.includes('pnpm dev')) {
    return SETUP.NODE_APP;
  }

  if (install.includes('apt install') || install.includes('apt-get install')) return SETUP.APT;

  return SETUP.LOCAL_CLONE;
}

export default inferSetupRequirement;
