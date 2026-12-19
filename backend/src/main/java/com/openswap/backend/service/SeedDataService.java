package com.openswap.backend.service;

import com.openswap.backend.model.FreeAlternative;
import com.openswap.backend.model.PaidTool;
import com.openswap.backend.model.ToolReview;
import com.openswap.backend.repository.FreeAlternativeRepository;
import com.openswap.backend.repository.PaidToolRepository;
import com.openswap.backend.repository.ToolReviewRepository;
import jakarta.annotation.PostConstruct;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;
import java.util.Arrays;
import java.util.Comparator;
import java.util.List;
import java.util.Objects;

@Service
public class SeedDataService {

    @Autowired
    private PaidToolRepository paidToolRepository;

    @Autowired
    private FreeAlternativeRepository freeAlternativeRepository;

    @Autowired
    private ToolReviewRepository toolReviewRepository;

    @PostConstruct
    @Transactional
    public void seedDatabase() {
        if (paidToolRepository.count() > 0) {
            // Backfill the Music & Song tools and community tips for databases seeded before they existed.
            seedMusicToolsIfMissing();
            seedReviewsIfMissing();
            return; // Already seeded
        }

        // 1. Claude Code
        PaidTool claudeCode = buildPaidTool(
                "Claude Code",
                "claude-code",
                "Coding",
                "$20/mo + Usage",
                "Anthropic's official agentic CLI coding tool for software engineering directly in your terminal.",
                "https://images.unsplash.com/photo-1618401471353-b98aedd04e11?w=100&h=100&fit=crop"
        );
        saveToolWithAlternatives(claudeCode, Arrays.asList(
                createAlt("OpenHands", "MIT", "95.9k", "Open-source autonomous software engineering agent that runs in a sandboxed workspace with terminal, browser, and editor access.", "npm install -g @openhands/agent-canvas", "https://github.com/OpenHands/OpenHands", "https://openhands.dev", 860, 9.5, "You want a single lightweight CLI binary — OpenHands runs a Docker sandbox plus a web UI.", claudeCode),
                createAlt("Aider", "Apache 2.0", "50.5k", "AI pair programmer that edits code inside your local git repository and writes clean, reviewable commits from the terminal.", "pip install aider-chat", "https://github.com/Aider-AI/aider", "https://aider.chat", 842, 9.4, "You need a full GUI IDE with inline autocomplete — Aider is terminal-first.", claudeCode),
                createAlt("OpenAI Codex CLI", "Apache 2.0", "139.2k", "OpenAI's open-source terminal coding agent that reads, edits, and runs code with approval-based sandboxing.", "npm install -g @openai/codex", "https://github.com/openai/codex", "https://developers.openai.com/codex", 790, 9.3, "You want a fully local, model-agnostic setup — Codex CLI is built around OpenAI models.", claudeCode),
                createAlt("Gemini CLI", "Apache 2.0", "110.1k", "Google's open-source terminal agent with a generous free tier, a large context window, and built-in Google Search grounding.", "npm install -g @google/gemini-cli", "https://github.com/google-gemini/gemini-cli", "https://geminicli.com", 744, 9.2, "You prefer offline-only operation — Gemini CLI depends on Google's cloud models.", claudeCode),
                createAlt("OpenCode", "MIT", "234.5k", "Provider-agnostic open-source coding agent for the terminal with a polished TUI and support for local or remote models.", "curl -fsSL https://opencode.ai/install | bash", "https://github.com/anomalyco/opencode", "https://opencode.ai", 698, 9.1, "You want a mature plugin marketplace — the ecosystem is young compared with Claude Code.", claudeCode),
                createAlt("Cline", "Apache 2.0", "72.2k", "Autonomous VS Code coding agent that plans, edits files, runs terminal commands, and drives the browser with human approval.", "code --install-extension saoudrizwan.claude-dev", "https://github.com/cline/cline", "https://cline.bot", 641, 9.0, "You want a CLI-first workflow — Cline lives inside VS Code.", claudeCode),
                createAlt("Continue", "Apache 2.0", "36.7k", "Open-source IDE extension for custom autocomplete, chat, and agents using local or hosted models.", "code --install-extension Continue.continue", "https://github.com/continuedev/continue", "https://continue.dev", 587, 8.9, "You need deep autonomous multi-file refactors — Continue is strongest as an assistant layer.", claudeCode),
                createAlt("Roo Code", "Apache 2.0", "24.2k", "Community-driven fork of Cline adding custom modes, orchestration, and multi-agent workflows inside VS Code.", "code --install-extension RooVeterinaryInc.roo-cline", "https://github.com/RooCodeInc/Roo-Code", "https://roocode.com", 524, 8.7, "You want minimal configuration — Roo Code has many modes and settings to learn.", claudeCode),
                createAlt("Qwen Code", "Apache 2.0", "31.5k", "Open-source CLI coding agent optimized for Qwen models with large context and a free quota via Qwen OAuth.", "npm install -g @qwen-code/qwen-code@latest", "https://github.com/QwenLM/qwen-code", "https://qwenlm.github.io/qwen-code-docs", 472, 8.5, "You need first-class support for non-Qwen providers — it is tuned around Qwen models.", claudeCode),
                createAlt("Ollama CLI", "MIT", "190.8k", "Run open-weight coding models like Qwen2.5-Coder entirely offline with a simple local CLI and API.", "ollama run qwen2.5-coder", "https://github.com/ollama/ollama", "https://ollama.com", 430, 8.3, "You expect an agentic coding loop out of the box — Ollama serves models, not agent workflows.", claudeCode)
        ));

        // 2. Cursor
        PaidTool cursor = buildPaidTool(
                "Cursor",
                "cursor",
                "Coding",
                "$20/mo",
                "The AI-first code editor built as a fork of VS Code with deep codebase indexing and inline editing.",
                "https://images.unsplash.com/photo-1555066931-4365d14bab8c?w=100&h=100&fit=crop"
        );
        saveToolWithAlternatives(cursor, Arrays.asList(
                createAlt("VS Code + Continue", "Apache 2.0", "36.7k", "Turn standard VS Code into an open-source AI editor with chat, autocomplete, and edit agents.", "code --install-extension Continue.continue", "https://github.com/continuedev/continue", "https://continue.dev", 918, 9.4, "You want Cursor's deep whole-repo indexing with zero setup — this needs model configuration.", cursor),
                createAlt("Cline", "Apache 2.0", "72.2k", "Autonomous coding agent inside VS Code that can plan tasks and edit files with approval gates.", "code --install-extension saoudrizwan.claude-dev", "https://github.com/cline/cline", "https://cline.bot", 845, 9.2, "You mostly want fast tab autocomplete — Cline is agent-first, not completion-first.", cursor),
                createAlt("OpenCode", "MIT", "234.5k", "Terminal-native AI coding agent with a polished TUI, session sharing, and any-provider model support.", "curl -fsSL https://opencode.ai/install | bash", "https://github.com/anomalyco/opencode", "https://opencode.ai", 802, 9.1, "You want an IDE with visual diffs and mouse-driven navigation.", cursor),
                createAlt("Zed", "GPL-3.0", "97.3k", "High-performance open-source editor built in Rust with a native AI assistant and multiplayer collaboration.", "brew install --cask zed", "https://github.com/zed-industries/zed", "https://zed.dev", 715, 9.0, "You need the full VS Code extension ecosystem — Zed's marketplace is smaller.", cursor),
                createAlt("VSCodium", "MIT", "34.6k", "Telemetry-free open-source builds of VS Code that you can pair with any AI extension.", "brew install --cask vscodium", "https://github.com/VSCodium/vscodium", "https://vscodium.com", 634, 8.8, "You expect built-in AI — VSCodium ships the editor only.", cursor),
                createAlt("Void", "MIT", "28.7k", "Open-source AI-first code editor with inline edits, agent mode, and local model support as a Cursor alternative.", "git clone https://github.com/voideditor/void", "https://github.com/voideditor/void", "https://voideditor.com", 561, 8.7, "You need a stable, widely adopted editor — Void is still early-stage.", cursor),
                createAlt("Roo Code", "Apache 2.0", "24.2k", "Multi-mode autonomous coding agent extension for VS Code with terminal and browser tooling.", "code --install-extension RooVeterinaryInc.roo-cline", "https://github.com/RooCodeInc/Roo-Code", "https://roocode.com", 502, 8.8, "You want a clean editor without agent configuration overhead.", cursor),
                createAlt("Tabby", "Apache 2.0", "33.9k", "Self-hosted AI coding assistant server with autocomplete and chat that plugs into any IDE.", "docker run -d -p 8080:8080 -v $HOME/.tabby:/data tabbyml/tabby serve --model StarCoder-1B", "https://github.com/TabbyML/tabby", "https://tabby.tabbyml.com", 447, 8.6, "You lack a GPU or server — Tabby is designed for self-hosted deployment.", cursor),
                createAlt("Eclipse Theia", "EPL-2.0", "21.8k", "Open-source IDE framework for building custom AI-enabled editors and tools in the browser or desktop.", "git clone https://github.com/eclipse-theia/theia", "https://github.com/eclipse-theia/theia", "https://theia-ide.org", 386, 8.4, "You want an editor to use today — Theia is a framework for building one.", cursor),
                createAlt("Aider", "Apache 2.0", "50.5k", "Terminal pair programmer that applies AI edits directly to your git repository with clean commits.", "pip install aider-chat", "https://github.com/Aider-AI/aider", "https://aider.chat", 329, 8.5, "You want inline editor autocomplete — Aider works through chat and diffs.", cursor)
        ));

        // 3. ElevenLabs
        PaidTool elevenLabs = buildPaidTool(
                "ElevenLabs",
                "eleven-labs",
                "Voice",
                "$22/mo",
                "Industry-leading generative voice AI platform for ultra-realistic text-to-speech and voice cloning.",
                "https://images.unsplash.com/photo-1590602847861-f357a9332bbc?w=100&h=100&fit=crop"
        );
        saveToolWithAlternatives(elevenLabs, Arrays.asList(
                createAlt("Voicebox", "MIT", "63.2k", "Open-source desktop voice studio with local TTS, voice cloning, and a clean native interface.", "git clone https://github.com/jamiepine/voicebox.git && cd voicebox && just setup", "https://github.com/jamiepine/voicebox", "https://voicebox.sh", 890, 9.6, "You need a managed cloud API with dozens of languages — Voicebox runs locally on your hardware.", elevenLabs),
                createAlt("VoiceStudio", "AGPL-3.0", "130.3k", "Full-featured open-source voice cloning and synthesis studio with a GUI for building custom voice pipelines.", "curl -fsSL https://voicestudio.sh/install | sh", "https://github.com/debpalash/VoiceStudio", "https://voicestudio.sh", 870, 9.5, "You want a lightweight CLI — VoiceStudio is a heavy desktop application.", elevenLabs),
                createAlt("Qwen3-TTS", "Apache 2.0", "15.2k", "Alibaba's open TTS family with multilingual speech, voice cloning, and expressive prosody control.", "pip install -U qwen-tts", "https://github.com/QwenLM/Qwen3-TTS", "https://github.com/QwenLM/Qwen3-TTS", 782, 9.2, "You need a mature GUI — Qwen3-TTS is primarily Python APIs and demos.", elevenLabs),
                createAlt("Kokoro-82M", "Apache 2.0", "10.9k", "Tiny 82M-parameter TTS model with surprisingly natural voices that runs fast on CPU.", "pip install \"kokoro>=0.9.4\" soundfile", "https://github.com/hexgrad/kokoro", "https://huggingface.co/hexgrad/Kokoro-82M", 759, 9.0, "You need voice cloning — Kokoro ships fixed voices, not cloning.", elevenLabs),
                createAlt("Chatterbox", "MIT", "29k", "Resemble AI's open-source TTS with emotion exaggeration control and zero-shot voice cloning.", "pip install chatterbox-tts", "https://github.com/resemble-ai/chatterbox", "https://resemble.ai", 712, 8.9, "You need production-scale multilingual coverage — Chatterbox focuses on English-quality cloning.", elevenLabs),
                createAlt("F5-TTS", "MIT", "15.8k", "Non-autoregressive TTS with natural prosody and fast zero-shot voice cloning from short samples.", "pip install f5-tts", "https://github.com/SWivid/F5-TTS", "https://github.com/SWivid/F5-TTS", 648, 8.8, "You want a one-click app — F5-TTS requires Python and GPU setup.", elevenLabs),
                createAlt("Fish Audio", "Fish Audio Community License 1.0", "34.2k", "Open-source multilingual TTS and voice cloning stack behind the Fish Audio platform.", "pip install fish-speech", "https://github.com/fishaudio/fish-speech", "https://fish.audio", 593, 8.7, "You need a fully permissive commercial license — Fish Audio uses a community license.", elevenLabs),
                createAlt("Piper", "GPL-3.0", "6.7k", "Fast, lightweight neural TTS optimized for Raspberry Pi and offline devices with many voices.", "pip install piper-tts", "https://github.com/OHF-Voice/piper1-gpl", "https://github.com/OHF-Voice/piper1-gpl", 542, 8.5, "You need expressive, emotional speech — Piper prioritizes speed and size.", elevenLabs),
                createAlt("Bark (Suno)", "MIT", "39.4k", "Suno's transformer audio model that generates speech, music, and sound effects from text prompts.", "pip install git+https://github.com/suno-ai/bark.git", "https://github.com/suno-ai/bark", "https://github.com/suno-ai/bark", 488, 8.3, "You need reliable long-form narration — Bark can hallucinate and is slow.", elevenLabs),
                createAlt("TTSMaker", "Free Web App", "N/A", "Free browser-based commercial-use TTS with 300+ voices and no signup required.", "open https://ttsmaker.com", "https://ttsmaker.com", "https://ttsmaker.com", 421, 8.0, "You need local/offline processing or voice cloning — TTSMaker is a hosted web service.", elevenLabs)
        ));

        // 4. Midjourney
        PaidTool midjourney = buildPaidTool(
                "Midjourney",
                "midjourney",
                "Image",
                "$30/mo",
                "Proprietary Discord-based and web generative AI art platform known for cinematic visual aesthetics.",
                "https://images.unsplash.com/photo-1618005182384-a83a8bd57fbe?w=100&h=100&fit=crop"
        );
        saveToolWithAlternatives(midjourney, Arrays.asList(
                createAlt("FLUX.1", "Apache 2.0", "26.1k", "Black Forest Labs' state-of-the-art open-weights image model with excellent prompt adherence and text rendering.", "pip install diffusers transformers accelerate", "https://github.com/black-forest-labs/flux", "https://blackforestlabs.ai", 860, 9.5, "You have under 12 GB VRAM — FLUX is heavy and prefers a strong GPU.", midjourney),
                createAlt("ComfyUI", "GPL-3.0", "152.1k", "Node-based image generation studio with full control over diffusion pipelines, FLUX, and video models.", "git clone https://github.com/Comfy-Org/ComfyUI", "https://github.com/Comfy-Org/ComfyUI", "https://comfy.org", 824, 9.4, "You want one-click simplicity — ComfyUI is a visual programming tool.", midjourney),
                createAlt("Qwen-Image", "Apache 2.0", "8.5k", "Alibaba's open image model with strong multilingual text rendering and precise prompt following.", "pip install \"diffusers>=0.35\" transformers accelerate", "https://github.com/QwenLM/Qwen-Image", "https://github.com/QwenLM/Qwen-Image", 776, 9.3, "You need the widest LoRA/plugin ecosystem — it is newer than Stable Diffusion.", midjourney),
                createAlt("Stable Diffusion WebUI", "AGPL-3.0", "165.4k", "The classic all-in-one browser UI for Stable Diffusion with extensions, inpainting, and upscaling.", "git clone https://github.com/AUTOMATIC1111/stable-diffusion-webui", "https://github.com/AUTOMATIC1111/stable-diffusion-webui", "https://github.com/AUTOMATIC1111/stable-diffusion-webui", 731, 9.2, "You want a modern minimal UI — A1111 is feature-rich but aging.", midjourney),
                createAlt("InvokeAI", "Apache 2.0", "29.4k", "Polished open-source creative studio with canvas, layers, regional prompting, and model management.", "pip install invokeai", "https://github.com/invoke-ai/InvokeAI", "https://invoke.com", 672, 9.1, "You want the newest models on day one — support can lag behind ComfyUI.", midjourney),
                createAlt("Fooocus", "GPL-3.0", "54.1k", "Midjourney-style one-click image generator that hides SDXL complexity behind great defaults.", "git clone https://github.com/lllyasviel/Fooocus", "https://github.com/lllyasviel/Fooocus", "https://github.com/lllyasviel/Fooocus", 615, 9.0, "You need advanced pipelines or video — Fooocus is deliberately simple.", midjourney),
                createAlt("SwarmUI", "MIT", "4.9k", "Modern web UI built on ComfyUI that balances simple generation with advanced workflow power.", "git clone https://github.com/mcmonkeyprojects/SwarmUI", "https://github.com/mcmonkeyprojects/SwarmUI", "https://github.com/mcmonkeyprojects/SwarmUI", 518, 8.8, "You want a tiny dependency footprint — SwarmUI expects ComfyUI and .NET.", midjourney),
                createAlt("SD.Next", "Apache 2.0", "7.4k", "Advanced Stable Diffusion interface with cutting-edge model support and optimization features.", "git clone https://github.com/vladmandic/sdnext", "https://github.com/vladmandic/sdnext", "https://github.com/vladmandic/sdnext", 466, 8.7, "You prefer a stable, well-documented UI — SD.Next moves fast and breaks often.", midjourney),
                createAlt("Krita AI Diffusion", "GPL-3.0", "11.1k", "Generative AI plugin that brings inpainting, live painting, and refinement directly into Krita.", "git clone https://github.com/Acly/krita-ai-diffusion", "https://github.com/Acly/krita-ai-diffusion", "https://github.com/Acly/krita-ai-diffusion", 421, 8.6, "You want standalone generation — this is a plugin for digital painters.", midjourney),
                createAlt("SD WebUI Forge", "AGPL-3.0", "13.2k", "Optimized fork of Stable Diffusion WebUI with faster startup and lower VRAM usage.", "git clone https://github.com/lllyasviel/stable-diffusion-webui-forge", "https://github.com/lllyasviel/stable-diffusion-webui-forge", "https://github.com/lllyasviel/stable-diffusion-webui-forge", 377, 8.5, "You depend on extensions that break under Forge — compatibility is narrower.", midjourney)
        ));

        // 5. GitHub Copilot
        PaidTool copilot = buildPaidTool(
                "GitHub Copilot",
                "github-copilot",
                "Coding",
                "$10/mo",
                "Cloud-based AI pair programmer by GitHub providing autocompletions and chat inside popular IDEs.",
                "https://images.unsplash.com/photo-1618401471353-b98aedd04e11?w=100&h=100&fit=crop"
        );
        saveToolWithAlternatives(copilot, Arrays.asList(
                createAlt("Cline", "Apache 2.0", "72.2k", "Open-source autonomous coding agent for VS Code with chat, file edits, terminal, and browser control.", "code --install-extension saoudrizwan.claude-dev", "https://github.com/cline/cline", "https://cline.bot", 830, 9.2, "You only want fast inline completions — Cline is agent-oriented.", copilot),
                createAlt("Tabby", "Apache 2.0", "33.9k", "Self-hosted Copilot replacement with code completion and chat that keeps your code private.", "docker run -d -p 8080:8080 -v $HOME/.tabby:/data tabbyml/tabby serve --model StarCoder-1B", "https://github.com/TabbyML/tabby", "https://tabby.tabbyml.com", 776, 9.0, "You want a zero-setup SaaS — Tabby must be deployed and maintained.", copilot),
                createAlt("Continue", "Apache 2.0", "36.7k", "Open-source AI assistant for VS Code and JetBrains with autocomplete, chat, and custom models.", "code --install-extension Continue.continue", "https://github.com/continuedev/continue", "https://continue.dev", 722, 8.9, "You need a fully managed service — you supply and configure the models.", copilot),
                createAlt("Roo Code", "Apache 2.0", "24.2k", "Autonomous multi-mode coding agent extension for VS Code with deep tool use.", "code --install-extension RooVeterinaryInc.roo-cline", "https://github.com/RooCodeInc/Roo-Code", "https://roocode.com", 664, 8.8, "You want a minimal extension — Roo Code is large and configuration-heavy.", copilot),
                createAlt("Refact.ai", "BSD-3-Clause", "3.5k", "Open-source AI coding assistant with agent mode, autocomplete, and self-hosting options.", "git clone https://github.com/smallcloudai/refact", "https://github.com/smallcloudai/refact", "https://refact.ai", 588, 8.7, "You want the largest community — Refact has a smaller ecosystem.", copilot),
                createAlt("Aider", "Apache 2.0", "50.5k", "Terminal AI pair programmer that edits your git repository and commits changes cleanly.", "pip install aider-chat", "https://github.com/Aider-AI/aider", "https://aider.chat", 451, 8.6, "You want IDE inline suggestions — Aider is chat-and-diff based.", copilot),
                createAlt("Twinny", "MIT", "3.7k", "Private, offline-first AI coding assistant extension for VS Code and JetBrains.", "code --install-extension rjmacarthy.twinny", "https://github.com/twinnydotdev/twinny", "https://twinny.dev", 542, 8.5, "You need frontier-model quality — Twinny shines with local models.", copilot),
                createAlt("Qwen Code", "Apache 2.0", "31.5k", "Open-source CLI agent tuned for Qwen coder models with a free cloud quota option.", "npm install -g @qwen-code/qwen-code@latest", "https://github.com/QwenLM/qwen-code", "https://qwenlm.github.io/qwen-code-docs", 409, 8.4, "You need broad provider support — it is optimized for Qwen.", copilot),
                createAlt("OpenHands", "MIT", "95.9k", "Autonomous software engineering agent with a sandboxed workspace, terminal, and browser.", "npm install -g @openhands/agent-canvas", "https://github.com/OpenHands/OpenHands", "https://openhands.dev", 368, 8.3, "You want lightweight completion — OpenHands is a heavyweight agent platform.", copilot),
                createAlt("FauxPilot", "MIT", "14.6k", "Self-hosted Copilot-compatible completion server powered by open code models.", "docker compose up -d", "https://github.com/fauxpilot/fauxpilot", "https://github.com/fauxpilot/fauxpilot", 497, 8.0, "You need active development — FauxPilot is largely unmaintained.", copilot)
        ));

        // 6. ChatGPT Plus
        PaidTool chatgptPlus = buildPaidTool(
                "ChatGPT Plus",
                "chatgpt-plus",
                "Assistant",
                "$20/mo",
                "OpenAI's premium subscription offering access to GPT-4o, advanced data analysis, and custom GPTs.",
                "https://images.unsplash.com/photo-1677442136019-21780efad99a?w=100&h=100&fit=crop"
        );
        saveToolWithAlternatives(chatgptPlus, Arrays.asList(
                createAlt("Open WebUI", "Open WebUI License", "161.5k", "Feature-rich self-hosted ChatGPT-style interface for Ollama and OpenAI-compatible APIs.", "docker run -d -p 3000:8080 --add-host=host.docker.internal:host-gateway -v open-webui:/app/backend/data --name open-webui --restart always ghcr.io/open-webui/open-webui:main", "https://github.com/open-webui/open-webui", "https://openwebui.com", 900, 9.6, "You want zero server maintenance — it is designed to be self-hosted.", chatgptPlus),
                createAlt("LibreChat", "MIT", "48.4k", "Open-source ChatGPT alternative with multi-provider chat, agents, authentication, and MCP tools.", "git clone https://github.com/LibreChat-AI/LibreChat.git && cd LibreChat && docker compose up -d", "https://github.com/LibreChat-AI/LibreChat", "https://librechat.ai", 842, 9.3, "You need a simple single-user app — LibreChat targets teams and deployments.", chatgptPlus),
                createAlt("LobeHub", "LobeHub Community License", "86.8k", "Modern open-source AI chat workspace with agents, plugins, and multi-model support.", "bash <(curl -fsSL https://lobe.li/setup.sh) -l en", "https://github.com/lobehub/lobehub", "https://lobehub.com", 795, 9.2, "You need a fully permissive license — it uses the LobeHub Community License.", chatgptPlus),
                createAlt("Dify", "Modified Apache 2.0", "163.3k", "Open-source LLM app platform for building chatbots, RAG pipelines, and agent workflows visually.", "git clone https://github.com/langgenius/dify.git && cd dify/docker && docker compose up -d", "https://github.com/langgenius/dify", "https://dify.ai", 752, 9.1, "You just want a chat UI — Dify is a full application platform.", chatgptPlus),
                createAlt("Jan", "Apache 2.0", "46.8k", "Offline-first desktop ChatGPT alternative that runs local models with a clean UI.", "brew install --cask jan", "https://github.com/janhq/jan", "https://jan.ai", 697, 9.0, "You need cloud model power — Jan is built around local inference.", chatgptPlus),
                createAlt("AnythingLLM", "MIT", "69.4k", "All-in-one private AI workspace for chatting with documents, agents, and local models.", "docker run -d -p 3001:3001 mintplexlabs/anythingllm", "https://github.com/Mintplex-Labs/anything-llm", "https://anythingllm.com", 653, 8.9, "You want a thin chat client — AnythingLLM bundles a full RAG stack.", chatgptPlus),
                createAlt("Big-AGI", "MIT", "7.2k", "Powerful open-source AI workspace with multi-model chat, personas, and workflow features.", "git clone https://github.com/enricoros/big-AGI && cd big-AGI && npm install && npm run dev", "https://github.com/enricoros/big-AGI", "https://big-agi.com", 598, 8.7, "You want a simple install — Big-AGI requires Node.js setup and API keys.", chatgptPlus),
                createAlt("Chatbox", "GPL-3.0", "42.8k", "Cross-platform desktop AI client supporting many providers with local data storage.", "brew install --cask chatbox", "https://github.com/chatboxai/chatbox", "https://chatboxai.app", 554, 8.6, "You need a web-hosted multi-user service — Chatbox is a desktop app.", chatgptPlus),
                createAlt("GPT4All", "MIT", "77.3k", "Desktop app for running local LLMs privately with document chat and no GPU required.", "brew install --cask gpt4all", "https://github.com/nomic-ai/gpt4all", "https://nomic.ai/gpt4all", 517, 8.4, "You need frontier-model reasoning — local small models are weaker.", chatgptPlus),
                createAlt("HuggingChat UI", "Apache 2.0", "11.1k", "Hugging Face's open-source chat interface that can be self-hosted with any model backend.", "git clone https://github.com/huggingface/chat-ui && cd chat-ui && npm install", "https://github.com/huggingface/chat-ui", "https://huggingface.co/chat", 472, 8.2, "You want an official hosted product — this repo is a UI template to deploy.", chatgptPlus)
        ));

        // 7. Runway Gen-2
        PaidTool runway = buildPaidTool(
                "Runway Gen-2",
                "runway-gen2",
                "Video",
                "$15/mo",
                "Pioneering generative AI video platform for text-to-video and video-to-video cinematic effects.",
                "https://images.unsplash.com/photo-1579546929518-9e396f3cc809?w=100&h=100&fit=crop"
        );
        saveToolWithAlternatives(runway, Arrays.asList(
                createAlt("Wan 2.2", "Apache 2.0", "20.3k", "Alibaba's open video generation models with strong text-to-video and image-to-video quality.", "git clone https://github.com/Wan-Video/Wan2.2", "https://github.com/Wan-Video/Wan2.2", "https://wan.video", 760, 9.4, "You have limited VRAM — Wan 2.2 needs a powerful GPU for decent resolution.", runway),
                createAlt("CogVideoX", "Apache 2.0", "13.4k", "THUDM's open text-to-video and image-to-video diffusion models with solid motion coherence.", "pip install diffusers transformers accelerate", "https://github.com/zai-org/CogVideo", "https://github.com/zai-org/CogVideo", 712, 9.2, "You need real-time generation — clips take minutes on consumer GPUs.", runway),
                createAlt("HunyuanVideo", "Tencent Hunyuan Community License", "12.9k", "Tencent's large open video model with excellent visual quality and motion realism.", "git clone https://github.com/Tencent-Hunyuan/HunyuanVideo", "https://github.com/Tencent-Hunyuan/HunyuanVideo", "https://hunyuan.tencent.com", 625, 9.1, "You are in the EU, UK, or South Korea — the license excludes those regions.", runway),
                createAlt("LTX-Video", "Apache 2.0", "11.8k", "Lightricks' fast open video model capable of near-real-time generation on high-end GPUs.", "pip install ltx-video", "https://github.com/Lightricks/LTX-Video", "https://github.com/Lightricks/LTX-Video", 669, 9.0, "You want maximum cinematic quality — speed comes at some fidelity cost.", runway),
                createAlt("Open-Sora", "Apache 2.0", "30k", "Open-source Sora-style video generation project with training code and model weights.", "git clone https://github.com/hpcaitech/Open-Sora", "https://github.com/hpcaitech/Open-Sora", "https://github.com/hpcaitech/Open-Sora", 584, 8.9, "You want a polished app — Open-Sora is research-grade tooling.", runway),
                createAlt("FramePack", "Apache 2.0", "17.5k", "Next-frame prediction video generator that keeps VRAM usage low for long clips.", "git clone https://github.com/lllyasviel/FramePack", "https://github.com/lllyasviel/FramePack", "https://github.com/lllyasviel/FramePack", 548, 8.8, "You need text-to-video from scratch — FramePack is image-to-video focused.", runway),
                createAlt("Stable Video Diffusion", "Stability AI Community License", "27.4k", "Stability AI's open image-to-video model for short cinematic motion clips.", "pip install diffusers transformers accelerate", "https://github.com/Stability-AI/generative-models", "https://stability.ai/stable-video", 503, 8.7, "You need long or high-resolution clips — SVD produces short low-res sequences.", runway),
                createAlt("SkyReels-V2", "Skywork Community License", "7.9k", "Skywork's open video model with long-duration generation and cinematic camera control.", "git clone https://github.com/SkyworkAI/SkyReels-V2", "https://github.com/SkyworkAI/SkyReels-V2", "https://github.com/SkyworkAI/SkyReels-V2", 459, 8.6, "You need a permissive commercial license — it uses the Skywork Community License.", runway),
                createAlt("AnimateDiff", "Apache 2.0", "12.3k", "Plug-and-play motion module that animates existing Stable Diffusion models.", "git clone https://github.com/guoyww/AnimateDiff", "https://github.com/guoyww/AnimateDiff", "https://github.com/guoyww/AnimateDiff", 421, 8.5, "You want native text-to-video quality — AnimateDiff is dated versus newer models.", runway),
                createAlt("LivePortrait", "MIT", "19.8k", "Efficient open portrait animation that drives a photo with another video's expressions.", "git clone https://github.com/KlingAIResearch/LivePortrait", "https://github.com/KlingAIResearch/LivePortrait", "https://github.com/KlingAIResearch/LivePortrait", 384, 8.4, "You need full scene video generation — LivePortrait only animates faces.", runway)
        ));

        // 8. Perplexity Pro
        PaidTool perplexity = buildPaidTool(
                "Perplexity Pro",
                "perplexity-pro",
                "Research",
                "$20/mo",
                "Conversational AI search engine providing real-time web citations and multi-model reasoning.",
                "https://images.unsplash.com/photo-1507842217343-583bb7270b66?w=100&h=100&fit=crop"
        );
        saveToolWithAlternatives(perplexity, Arrays.asList(
                createAlt("Vane", "MIT", "38.6k", "Open-source AI answer engine (formerly Perplexica) combining SearXNG search with cited LLM answers.", "docker run -d -p 3000:3000 -v vane-data:/home/vane/data --name vane itzcrazykns1337/vane:latest", "https://github.com/ItzCrazyKns/Vane", "https://github.com/ItzCrazyKns/Vane", 880, 9.3, "You want zero setup — Vane needs Docker, search, and model configuration.", perplexity),
                createAlt("GPT Researcher", "Apache 2.0", "31.2k", "Autonomous research agent that plans, browses, and writes cited reports on any topic.", "pip install gpt-researcher", "https://github.com/assafelovic/gpt-researcher", "https://gptr.dev", 816, 9.1, "You need instant one-line answers — GPT Researcher produces long reports.", perplexity),
                createAlt("Khoj", "AGPL-3.0", "38.5k", "Open-source AI search assistant over your documents and the web with citations.", "pip install khoj", "https://github.com/khoj-ai/khoj", "https://khoj.dev", 763, 9.0, "You want a pure web search engine — Khoj centers on your personal knowledge base.", perplexity),
                createAlt("SearXNG", "AGPL-3.0", "40.7k", "Privacy-respecting metasearch engine aggregating 70+ sources with no tracking.", "docker run -d -p 8080:8080 searxng/searxng", "https://github.com/searxng/searxng", "https://searxng.org", 720, 8.9, "You want AI-generated answers — SearXNG only returns search results.", perplexity),
                createAlt("AnythingLLM", "MIT", "69.4k", "Private AI workspace that answers questions over your documents with RAG.", "docker run -d -p 3001:3001 mintplexlabs/anythingllm", "https://github.com/Mintplex-Labs/anything-llm", "https://anythingllm.com", 682, 8.8, "You need live web research — AnythingLLM focuses on your own files.", perplexity),
                createAlt("LibreChat", "MIT", "48.4k", "Multi-provider AI chat with web search plugins and cited responses.", "git clone https://github.com/LibreChat-AI/LibreChat.git && cd LibreChat && docker compose up -d", "https://github.com/LibreChat-AI/LibreChat", "https://librechat.ai", 640, 8.8, "You want research-first UX — search is a plugin, not the core experience.", perplexity),
                createAlt("Morphic", "Apache 2.0", "9.4k", "Open-source AI answer engine with generative UI and cited web search.", "git clone https://github.com/miurla/morphic && cd morphic && pnpm install", "https://github.com/miurla/morphic", "https://morphic.sh", 598, 8.7, "You want a stable production app — Morphic is a fast-moving demo-grade project.", perplexity),
                createAlt("SurfSense", "Apache 2.0", "17.5k", "Open-source research agent connecting search engines, Slack, and your own knowledge base.", "curl -fsSL https://raw.githubusercontent.com/MODSetter/SurfSense/main/docker/scripts/install.sh | bash", "https://github.com/MODSetter/SurfSense", "https://surfsense.net", 551, 8.6, "You want a tiny deployment — SurfSense ships a full multi-service stack.", perplexity),
                createAlt("Scira", "AGPL-3.0", "12k", "Minimal open-source AI search engine with cited answers and multiple search backends.", "git clone https://github.com/zaidmukaddam/scira && cd scira && pnpm install", "https://github.com/zaidmukaddam/scira", "https://scira.app", 512, 8.5, "You need deep enterprise features — Scira is intentionally lightweight.", perplexity),
                createAlt("Open Deep Research", "Apache 2.0", "6.3k", "Open-source deep research agent that iteratively searches and synthesizes cited reports.", "git clone https://github.com/nickscamara/open-deep-research && cd open-deep-research && pnpm install", "https://github.com/nickscamara/open-deep-research", "https://github.com/nickscamara/open-deep-research", 463, 8.3, "You want a hosted product — it is a developer-oriented Next.js template.", perplexity)
        ));

        // 9. Gamma
        PaidTool gamma = buildPaidTool(
                "Gamma App",
                "gamma-app",
                "Presentation",
                "$10/mo",
                "AI-powered presentation and document generator creating gorgeous slide decks in seconds.",
                "https://images.unsplash.com/photo-1557804506-669a67965ba0?w=100&h=100&fit=crop"
        );
        saveToolWithAlternatives(gamma, Arrays.asList(
                createAlt("Slidev", "MIT", "49.9k", "Markdown-based presentation framework for developers with Vue components and live coding.", "npm init slidev@latest", "https://github.com/slidevjs/slidev", "https://sli.dev", 510, 9.3, "You want drag-and-drop slide design — Slidev is code-first.", gamma),
                createAlt("Marp", "MIT", "4k", "Markdown-to-slides ecosystem that exports polished decks to PDF, PPTX, and HTML.", "npm install -g @marp-team/marp-cli", "https://github.com/marp-team/marp-cli", "https://marp.app", 230, 8.9, "You need rich visual layouts — Marp is deliberately minimal.", gamma),
                createAlt("Pandoc", "GPL-2.0", "47.3k", "Universal document converter that turns Markdown into Beamer, reveal.js, and PowerPoint slides.", "sudo apt install pandoc", "https://github.com/jgm/pandoc", "https://pandoc.org", 340, 8.8, "You want a visual editor — Pandoc is command-line only.", gamma),
                createAlt("Asciinema", "GPL-3.0", "18k", "Terminal session recorder for sharing reproducible command-line demos and talks.", "pip install asciinema", "https://github.com/asciinema/asciinema", "https://asciinema.org", 140, 7.8, "You need actual slide decks — it records terminal sessions.", gamma),
                createAlt("Obsidian Advanced Slides", "MIT", "1.3k", "Obsidian plugin that turns markdown notes into Reveal.js presentations.", "obsidian://show-plugin?id=obsidian-advanced-slides", "https://github.com/MSzturc/obsidian-advanced-slides", "https://advanced-slides.netlify.app", 115, 8.2, "You do not use Obsidian — it requires an Obsidian vault.", gamma)
        ));

        // 10. Synthesia
        PaidTool synthesia = buildPaidTool(
                "Synthesia",
                "synthesia",
                "Video",
                "$30/mo",
                "AI video generation platform featuring realistic digital avatars speaking multiple languages from text.",
                "https://images.unsplash.com/photo-1531482615713-2afd69097998?w=100&h=100&fit=crop"
        );
        saveToolWithAlternatives(synthesia, Arrays.asList(
                createAlt("SadTalker", "Apache 2.0", "14.3k", "Open-source talking-head animation that lip-syncs a portrait image to any audio.", "git clone https://github.com/OpenTalker/SadTalker", "https://github.com/OpenTalker/SadTalker", "https://sadtalker.github.io", 360, 9.0, "You need photoreal full-body avatars — SadTalker animates head and shoulders only.", synthesia),
                createAlt("Wav2Lip", "No license (research only)", "13.3k", "Accurate lip-sync model that matches existing video to new speech audio.", "git clone https://github.com/Rudrabha/Wav2Lip", "https://github.com/Rudrabha/Wav2Lip", "https://github.com/Rudrabha/Wav2Lip", 280, 8.6, "You need commercial use — Wav2Lip has no license and is research-only.", synthesia),
                createAlt("MuseTalk", "MIT", "7.3k", "Real-time high-fidelity lip-sync for virtual avatars at 30+ FPS.", "git clone https://github.com/TMElyralab/MuseTalk", "https://github.com/TMElyralab/MuseTalk", "https://github.com/TMElyralab/MuseTalk", 175, 8.9, "You need full avatar bodies — MuseTalk focuses on face and lips.", synthesia),
                createAlt("OpenAvatarChat", "Apache 2.0", "4.0k", "Open-source interactive digital human pipeline combining LLM, ASR, and TTS.", "git clone https://github.com/HumanAIGC-Engineering/OpenAvatarChat", "https://github.com/HumanAIGC-Engineering/OpenAvatarChat", "https://github.com/HumanAIGC-Engineering/OpenAvatarChat", 85, 7.8, "You want a simple video generator — it is an interactive avatar system.", synthesia),
                createAlt("Blender", "GPL-3.0", "24k", "Full open-source 3D suite for building and animating custom avatar characters.", "sudo apt install blender", "https://github.com/blender/blender", "https://blender.org", 310, 8.3, "You want AI-generated presenters — Blender requires manual 3D work.", synthesia)
        ));

        // 11. Otter.ai
        PaidTool otter = buildPaidTool(
                "Otter.ai",
                "otter-ai",
                "Productivity",
                "$16.99/mo",
                "AI-powered meeting assistant that records audio, writes notes, and summarizes Zoom and Teams calls.",
                "https://images.unsplash.com/photo-1551836022-d5d88e9218df?w=100&h=100&fit=crop"
        );
        saveToolWithAlternatives(otter, Arrays.asList(
                createAlt("WhisperX", "BSD-2-Clause", "27k", "Fast Whisper-based transcription with word-level timestamps and speaker diarization.", "pip install whisperx", "https://github.com/m-bain/whisperX", "https://github.com/m-bain/whisperX", 310, 9.4, "You want a GUI app — WhisperX is a Python pipeline.", otter),
                createAlt("MacWhisper", "Free Tier", "N/A", "Polished macOS app for local Whisper transcription with speaker detection.", "brew install --cask macwhisper", "https://macwhisper.com", "https://macwhisper.com", 240, 9.0, "You are not on macOS — MacWhisper is Apple-only.", otter),
                createAlt("Auditok", "MIT", "863", "Lightweight audio activity detection toolkit for segmenting recordings.", "pip install auditok", "https://github.com/amsehili/auditok", "https://github.com/amsehili/auditok", 95, 7.6, "You need transcription — Auditok only detects audio regions.", otter),
                createAlt("Meetily", "MIT", "33.6k", "Open-source AI meeting notes app that records, transcribes, and summarizes locally.", "git clone https://github.com/Zackriya-Solutions/meetily", "https://github.com/Zackriya-Solutions/meetily", "https://meetily.so", 130, 8.4, "You need a mature mobile app — Meetily is desktop-focused.", otter),
                createAlt("Streamer.bot", "Freeware", "N/A", "Free automation tool for recording and routing audio during streams and calls.", "winget install Streamer.bot", "https://streamer.bot", "https://streamer.bot", 110, 7.2, "You want meeting summaries — it is an automation toolkit, not a note-taker.", otter)
        ));

        // 12. Notion AI
        PaidTool notionAi = buildPaidTool(
                "Notion AI",
                "notion-ai",
                "Productivity",
                "$10/mo",
                "Integrated AI assistant inside Notion workspace for writing, summarizing, and brainstorming.",
                "https://images.unsplash.com/photo-1517842645767-c639042777db?w=100&h=100&fit=crop"
        );
        saveToolWithAlternatives(notionAi, Arrays.asList(
                createAlt("AppFlowy", "AGPL-3.0", "52.4k", "Open-source Notion alternative with local-first data, databases, and AI features.", "git clone https://github.com/AppFlowy-IO/AppFlowy", "https://github.com/AppFlowy-IO/AppFlowy", "https://appflowy.io", 590, 9.2, "You need Notion's exact block ecosystem — AppFlowy is still catching up.", notionAi),
                createAlt("AFFiNE", "AGPL-3.0", "36.8k", "Open-source workspace combining docs, whiteboards, and databases with AI.", "docker run -d -p 3010:3010 toeverything/affine", "https://github.com/toeverything/AFFiNE", "https://affine.pro", 430, 9.3, "You need battle-tested stability — AFFiNE evolves quickly.", notionAi),
                createAlt("Docmost", "AGPL-3.0", "6.2k", "Open-source collaborative wiki and documentation platform for teams.", "docker compose up -d", "https://github.com/docmost/docmost", "https://docmost.com", 160, 8.5, "You want personal note-taking — Docmost targets team wikis.", notionAi),
                createAlt("Logseq", "AGPL-3.0", "31.9k", "Privacy-first outliner and knowledge base with markdown files stored locally.", "brew install --cask logseq", "https://github.com/logseq/logseq", "https://logseq.com", 380, 8.9, "You need polished databases — Logseq is outliner-first.", notionAi),
                createAlt("Obsidian + Smart Connections", "MIT", "32.1k", "Local Obsidian vault plus AI plugin for semantic search and chat over your notes.", "obsidian://show-plugin?id=smart-connections", "https://github.com/brianpetro/smart-connections", "https://obsidian.md", 470, 8.8, "You want an all-in-one AI editor — this pairs two separate tools.", notionAi)
        ));

        // 13 & 14. Suno AI and Udio (Music & Song)
        seedMusicToolsIfMissing();

        // Community tips for the most popular tools
        seedReviewsIfMissing();
    }

    private void seedMusicToolsIfMissing() {
        seedMusicToolIfMissing(
                "Suno AI",
                "suno-ai",
                "$10/mo",
                "AI music generation platform that turns text prompts into full songs with realistic vocals, lyrics, and instrumentals.",
                "https://images.unsplash.com/photo-1470225620780-dba8ba36b745?w=100&h=100&fit=crop"
        );
        seedMusicToolIfMissing(
                "Udio",
                "udio",
                "$10/mo",
                "AI music creation platform for generating studio-quality songs with lifelike vocals and extendable tracks from simple prompts.",
                "https://images.unsplash.com/photo-1511671782779-c97d3d27a1d4?w=100&h=100&fit=crop"
        );
    }

    private void seedMusicToolIfMissing(String name, String slug, String pricing, String description, String logoUrl) {
        if (paidToolRepository.findBySlug(slug).isPresent()) {
            return;
        }
        PaidTool tool = buildPaidTool(name, slug, "Music", pricing, description, logoUrl);
        saveToolWithAlternatives(tool, buildMusicAlternatives(tool));
    }

    private List<FreeAlternative> buildMusicAlternatives(PaidTool paidTool) {
        return Arrays.asList(
                createAlt("ACE-Step", "Apache 2.0", "5.3k", "Open-source music foundation model that generates full songs with vocals and lyrics from text prompts, running on GPUs with as little as 8 GB VRAM.", "git clone https://github.com/ACE-Music/ACE-Step.git && cd ACE-Step && pip install -e .", "https://github.com/ACE-Music/ACE-Step", "https://github.com/ACE-Music/ACE-Step", 940, 9.5, "You want a one-click hosted studio — ACE-Step needs Python, PyTorch, and ideally a GPU.", paidTool),
                createAlt("YuE (Full-Song AI)", "Apache 2.0", "14.1k", "Open-source full-song foundation model that generates complete songs with lyrics, vocals, and accompaniment from a text prompt or lyric sheet.", "git clone https://github.com/multimodal-art-projection/YuE.git && cd YuE && pip install .", "https://github.com/multimodal-art-projection/YuE", "https://map-yue.github.io", 918, 9.4, "Your machine runs Windows or has under 24 GB of VRAM — YuE is tuned for Linux with a large NVIDIA GPU.", paidTool),
                createAlt("DiffRhythm", "Apache 2.0", "2.4k", "Open-source full-song diffusion model that turns lyrics and a style prompt into minutes of vocals plus accompaniment in seconds.", "git clone https://github.com/ASLP-lab/DiffRhythm.git && cd DiffRhythm && pip install -r requirements.txt", "https://github.com/ASLP-lab/DiffRhythm", "https://github.com/ASLP-lab/DiffRhythm", 886, 9.2, "You want a lightweight CPU-only setup — DiffRhythm expects a CUDA GPU and multi-gigabyte model downloads.", paidTool),
                createAlt("SongGen", "Apache 2.0", "321", "Open-source single-stage song generator that produces vocals and accompaniment from lyrics and text descriptions, backed by an ICML 2025 paper.", "git clone https://github.com/LiuZH-19/SongGen.git && cd SongGen && pip install -e .", "https://github.com/LiuZH-19/SongGen", "https://liuzh-19.github.io/SongGen", 842, 9.1, "You want a simple one-command install — SongGen needs a dedicated conda environment and an X-Codec checkpoint.", paidTool),
                createAlt("Stable Audio Open", "Stability AI Community License", "3.9k", "Stability AI's open text-to-audio model for generating drum grooves, instrument loops, and sound effects locally from text prompts.", "git clone https://github.com/Stability-AI/stable-audio-tools.git && cd stable-audio-tools && uv sync", "https://github.com/Stability-AI/stable-audio-tools", "https://stability.ai/stable-audio", 815, 9.0, "You want an unconstrained commercial license — Stable Audio Open uses a community license with a revenue cap.", paidTool),
                createAlt("Meta MusicGen", "MIT (code) / CC-BY-NC 4.0 (weights)", "24.1k", "Meta's open text-to-music model that composes instrumental tracks, loops, and melodies from text prompts or a reference melody.", "pip install audiocraft", "https://github.com/facebookresearch/audiocraft", "https://github.com/facebookresearch/audiocraft", 790, 8.9, "You plan to monetize generated tracks — MusicGen's pretrained weights are non-commercial (CC-BY-NC 4.0).", paidTool),
                createAlt("AudioCraft", "MIT (code) / CC-BY-NC 4.0 (weights)", "24.1k", "Meta's open audio generation framework bundling MusicGen, AudioGen, and EnCodec for music, sound effects, and neural audio compression.", "pip install audiocraft", "https://github.com/facebookresearch/audiocraft", "https://github.com/facebookresearch/audiocraft", 742, 8.8, "You need commercial-use weights — AudioCraft's pretrained models are released under CC-BY-NC 4.0.", paidTool),
                createAlt("Riffusion", "MIT", "3.9k", "Open-source spectrogram diffusion model that turns text prompts and audio clips into instrumental loops, beats, and remixed riffs.", "pip install git+https://github.com/riffusion/riffusion-hobby.git", "https://github.com/riffusion/riffusion-hobby", "https://www.riffusion.com", 698, 8.6, "You need active maintenance or sung vocals — the open-source repo has been quiet since 2024 and is instrumental-focused.", paidTool),
                createAlt("Bark", "MIT", "39.4k", "Suno's open-source transformer audio model that generates natural speech, music, and sound effects from text prompts, including short sung passages.", "pip install git+https://github.com/suno-ai/bark.git", "https://github.com/suno-ai/bark", "https://github.com/suno-ai/bark", 654, 8.2, "You need full-length songs with coherent verses — Bark shines at short vocal and sound-effect clips.", paidTool),
                createAlt("Magenta Studio", "Apache 2.0", "1.3k", "Google Magenta's open-source suite of generative MIDI tools and DAW plugins for drum patterns, melodies, and musical continuation.", "git clone https://github.com/magenta/magenta-studio.git && cd magenta-studio && npm install", "https://github.com/magenta/magenta-studio", "https://magenta.tensorflow.org/studio", 587, 7.9, "You want finished audio with vocals — Magenta Studio generates MIDI patterns for your own instruments.", paidTool)
        );
    }

    private void seedReviewsIfMissing() {
        seedReviewsForTool("claude-code", List.of(
                new SeedReview("Priya N.", "MacBook Pro M3 · 18GB", "Swapped my $20 Claude Code plan for Aider with a local Qwen2.5-Coder model. For refactors under ~300 lines it is genuinely 90% as good, and my code never leaves the laptop.", 2, 3),
                new SeedReview("Marcus T.", "RTX 3060 · 12GB VRAM", "OpenHands is the closest thing to Claude Code's agent loop I have found. Give it a Docker sandbox and it will run tests and fix failures on its own.", 5, 7),
                new SeedReview("dev_sam", "ThinkPad · 16GB RAM (no GPU)", "Gemini CLI's free tier is the real cheat code on a laptop without a GPU. The 1M context handled a full monorepo review in a single prompt.", 9, 2)
        ));
        seedReviewsForTool("cursor", List.of(
                new SeedReview("Daniel V.", "MacBook Pro M2 · 16GB", "VS Code + Continue with a local DeepSeek-Coder model covers 95% of my autocomplete needs. The only thing I miss from Cursor is the multi-file tab flow.", 1, 5),
                new SeedReview("Sofia L.", "Dell XPS · RTX 3050 · 4GB VRAM", "Zed is ridiculously fast on Linux and the built-in assistant is good enough for small edits. I stopped noticing I was not in Cursor after a week.", 4, 8),
                new SeedReview("Raj K.", "Windows 11 · RTX 4060", "Cline in VS Code with Gemini 2.5 Flash is basically Cursor's agent mode for free. Set up the approval gates once and it is a great pair programmer.", 9, 1)
        ));
        seedReviewsForTool("eleven-labs", List.of(
                new SeedReview("Aisha K.", "RTX 3080 · 10GB VRAM", "Voicebox cloning quality surprised me — 30 seconds of reference audio and it nailed my podcast intro. Local-only, no per-character billing.", 1, 6),
                new SeedReview("Tom R.", "M2 MacBook Air · 16GB", "Kokoro-82M is my default for audiobook drafts now. It runs faster than real time on CPU and the voices do not have that robotic edge.", 4, 2),
                new SeedReview("Nadia P.", "Windows 11 · RTX 4070", "Chatterbox's emotion dial is legit — I use it for game NPC barks. Zero-shot cloning from a 10-second clip works better than I expected.", 8, 9)
        ));
        seedReviewsForTool("runway-gen2", List.of(
                new SeedReview("Leo M.", "RTX 4090 · 24GB VRAM", "Wan 2.2 with ComfyUI gave me the most stable motion for product shots. Renders are slow, but a 5-second 720p clip still beats paying per generation.", 3, 4),
                new SeedReview("Hana S.", "RTX 3060 Ti · 8GB VRAM", "FramePack is the only open video model that fit my 8GB card without offloading tricks. Great for subtle camera moves, weak for big scene changes.", 7, 6),
                new SeedReview("Owen B.", "M1 Pro · 32GB", "LTX-Video is absurdly fast on Apple silicon via the MLX ports — I storyboard entire ad concepts locally before touching Runway.", 12, 3)
        ));
        seedReviewsForTool("suno-ai", List.of(
                new SeedReview("Jules F.", "RTX 4070 Ti · 12GB VRAM", "ACE-Step nails full songs with vocals in about 90 seconds on my 4070 Ti. I use it for demo tracks and only fire up Suno when a client wants polish.", 2, 7),
                new SeedReview("Mika R.", "RTX 3090 · 24GB", "YuE handles long, structured songs better than anything else I have tried — actual verses and choruses instead of loop soup. Linux only, though.", 6, 5),
                new SeedReview("beatmaker_09", "Gaming laptop · 8GB VRAM", "DiffRhythm is my go-to for quick hooks. It chews through a full track in seconds, and the stems are clean enough to drop into Ableton.", 10, 8)
        ));
    }

    private void seedReviewsForTool(String slug, List<SeedReview> reviews) {
        if (paidToolRepository.findBySlug(slug).isEmpty()) {
            return;
        }
        if (toolReviewRepository.countByPaidToolSlug(slug) > 0) {
            return;
        }
        for (SeedReview seed : reviews) {
            ToolReview review = new ToolReview(slug, seed.authorName(), seed.hardwareTag(), seed.tipText());
            review.setCreatedAt(LocalDateTime.now().minusDays(seed.daysAgo()).minusHours(seed.hoursAgo()));
            toolReviewRepository.save(review);
        }
    }

    private record SeedReview(String authorName, String hardwareTag, String tipText, int daysAgo, int hoursAgo) {
    }

    private PaidTool buildPaidTool(String name, String slug, String category, String pricing, String description, String logoUrl) {
        PaidTool tool = new PaidTool();
        tool.setName(name);
        tool.setSlug(slug);
        tool.setCategory(category);
        tool.setPricing(pricing);
        tool.setDescription(description);
        tool.setLogoUrl(logoUrl);
        return tool;
    }

    private void saveToolWithAlternatives(PaidTool tool, List<FreeAlternative> alternatives) {
        alternatives.sort(Comparator.comparing(FreeAlternative::getUpvotes, Comparator.nullsLast(Comparator.reverseOrder())));
        // Flag the highest-quality free alternative for every paid tool as the Top Quality Pick
        Double topScore = alternatives.stream()
                .map(FreeAlternative::getQualityScore)
                .filter(Objects::nonNull)
                .max(Double::compareTo)
                .orElse(null);
        boolean topPickAssigned = false;
        for (FreeAlternative alt : alternatives) {
            boolean isTopPick = !topPickAssigned && topScore != null && topScore.equals(alt.getQualityScore());
            alt.setIsTopQualityPick(isTopPick);
            if (isTopPick) {
                topPickAssigned = true;
            }
        }

        tool.setFreeAlternatives(alternatives);
        PaidTool savedTool = paidToolRepository.save(tool);
        for (FreeAlternative alt : alternatives) {
            alt.setPaidTool(savedTool);
            freeAlternativeRepository.save(alt);
        }
    }

    private FreeAlternative createAlt(String name, String license, String stars, String description, String installCommand, String repoUrl, String websiteUrl, Integer upvotes, double qualityScore, String skipIf, PaidTool paidTool) {
        FreeAlternative alt = new FreeAlternative();
        alt.setName(name);
        alt.setLicense(license);
        alt.setStars(stars);
        alt.setDescription(description);
        alt.setSkipIf(skipIf);
        alt.setInstallCommand(installCommand);
        alt.setRepoUrl(repoUrl);
        alt.setWebsiteUrl(websiteUrl);
        alt.setUpvotes(upvotes != null ? upvotes : 0);
        alt.setQualityScore(qualityScore);
        alt.setIsTopQualityPick(false);
        alt.setPaidTool(paidTool);
        return alt;
    }
}
