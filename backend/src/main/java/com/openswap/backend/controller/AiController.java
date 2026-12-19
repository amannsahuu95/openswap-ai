package com.openswap.backend.controller;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.fasterxml.jackson.databind.node.ArrayNode;
import com.fasterxml.jackson.databind.node.ObjectNode;
import com.openswap.backend.dto.AiRecommendRequest;
import com.openswap.backend.model.FreeAlternative;
import com.openswap.backend.model.PaidTool;
import com.openswap.backend.repository.PaidToolRepository;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;

import java.net.URI;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import java.time.Duration;
import java.util.*;
import java.util.stream.Collectors;

@RestController
@RequestMapping("/api/ai")
@CrossOrigin(origins = "*")
@Tag(name = "AI Assistant", description = "AI-powered swap recommendations powered by Google Gemini, with a smart keyword-matching fallback")
public class AiController {

    private static final Logger log = LoggerFactory.getLogger(AiController.class);

    private static final String GEMINI_MODEL = "gemini-2.0-flash";
    private static final String GEMINI_ENDPOINT =
            "https://generativelanguage.googleapis.com/v1beta/models/" + GEMINI_MODEL + ":generateContent";
    private static final String TRANSCRIBE_MODEL = "gemini-2.5-flash";
    private static final String TRANSCRIBE_FALLBACK_MODEL = "gemini-2.0-flash";
    private static final String GEMINI_API_BASE = "https://generativelanguage.googleapis.com/v1beta/models/";
    private static final String TRANSCRIBE_PROMPT =
            "Transcribe the spoken words accurately in English or Hinglish. Return ONLY the plain text transcription.";
    private static final long MAX_AUDIO_BYTES = 15L * 1024 * 1024;
    private static final int MAX_RECOMMENDATIONS = 3;

    @Autowired
    private PaidToolRepository paidToolRepository;

    @Autowired
    private ObjectMapper objectMapper;

    @Value("${gemini.api.key:}")
    private String geminiApiKey;

    private static final Set<String> STOPWORDS = new HashSet<>(Arrays.asList(
            "i", "a", "an", "the", "for", "to", "my", "me", "we", "you", "want", "need", "with",
            "and", "or", "of", "in", "on", "at", "is", "are", "be", "free", "alternative",
            "alternatives", "tool", "tools", "something", "looking", "please", "help", "find",
            "best", "good", "that", "this", "it", "can", "could", "would", "should", "have",
            "has", "get", "use", "using", "run", "running", "runs", "make", "making", "like",
            "as", "so", "do", "does", "what", "which", "how", "from", "by", "about", "into",
            "over", "under", "up", "down", "out", "off", "chahiye", "karna", "karo", "kar",
            "ke", "ka", "ki", "liye", "hai", "ho", "ko", "mein", "par", "ek", "bhi", "nahi",
            "without", "wants", "paid", "premium"
    ));

    private static final Map<String, List<String>> SYNONYMS = new HashMap<>();
    static {
        SYNONYMS.put("video", Arrays.asList("video", "clip", "animation", "avatar", "film"));
        SYNONYMS.put("voice", Arrays.asList("voice", "speech", "tts", "audio", "clone", "voiceover"));
        SYNONYMS.put("music", Arrays.asList("music", "song", "songs", "singer", "singing", "vocals", "lyrics", "melody", "beats", "instrumental", "soundtrack", "suno", "udio"));
        SYNONYMS.put("image", Arrays.asList("image", "art", "picture", "photo", "design", "diffusion"));
        SYNONYMS.put("code", Arrays.asList("code", "coding", "programming", "ide", "editor", "developer"));
        SYNONYMS.put("chat", Arrays.asList("chat", "chatbot", "assistant", "llm", "gpt"));
        SYNONYMS.put("search", Arrays.asList("search", "research", "browse", "web"));
        SYNONYMS.put("notes", Arrays.asList("notes", "note", "wiki", "docs", "knowledge", "workspace"));
        SYNONYMS.put("meeting", Arrays.asList("meeting", "transcription", "transcribe", "transcript", "record"));
        SYNONYMS.put("slides", Arrays.asList("slides", "slide", "presentation", "deck", "ppt"));
        SYNONYMS.put("offline", Arrays.asList("offline", "local", "privacy", "private", "self-hosted", "laptop"));
    }

    private record GeminiPick(String paidToolSlug, String alternativeName, String reason) {
    }

    private record GeminiResult(String answer, List<GeminiPick> picks) {
    }

    private record HttpResult(int status, String body) {
    }

    @PostMapping("/recommend")
    @Operation(
            summary = "Get AI-powered free alternative recommendations",
            description = "Fetches the full paid-tool and free-alternative catalog from H2, asks Google Gemini (via GEMINI_API_KEY) "
                    + "to recommend the top 2-3 free swaps with a natural-language explanation, and falls back to smart "
                    + "keyword matching when the API key is blank, the Gemini call fails, or it is rate-limited."
    )
    public ResponseEntity<?> recommend(@RequestBody AiRecommendRequest request) {
        String query = request != null ? request.getQuery() : null;
        if (query == null || query.trim().isEmpty()) {
            return ResponseEntity.badRequest().body(Map.of("error", "Query is required."));
        }
        query = query.trim();

        List<PaidTool> allTools = paidToolRepository.findAll();
        List<FreeAlternative> allAlts = new ArrayList<>();
        for (PaidTool tool : allTools) {
            if (tool.getFreeAlternatives() != null) {
                allAlts.addAll(tool.getFreeAlternatives());
            }
        }

        List<String> tokens = tokenize(query);
        List<FreeAlternative> keywordTop = keywordTop(allAlts, tokens, MAX_RECOMMENDATIONS);

        GeminiResult gemini = null;
        String apiKey = resolveApiKey();
        if (apiKey != null && !apiKey.isBlank()) {
            try {
                gemini = callGemini(apiKey, query, allTools);
            } catch (Exception ex) {
                log.warn("Gemini recommendation failed, using keyword fallback: {}", ex.getMessage());
            }
        }

        List<FreeAlternative> matchedAlts = new ArrayList<>();
        List<Map<String, Object>> matches = new ArrayList<>();
        String answer = null;
        String source = "keyword";

        if (gemini != null && gemini.picks() != null && !gemini.picks().isEmpty()) {
            Set<Long> seenAltIds = new HashSet<>();
            for (GeminiPick pick : gemini.picks()) {
                if (matchedAlts.size() >= MAX_RECOMMENDATIONS) {
                    break;
                }
                FreeAlternative resolved = resolvePick(pick, allAlts);
                if (resolved != null && seenAltIds.add(resolved.getId())) {
                    String reason = (pick.reason() != null && !pick.reason().isBlank())
                            ? pick.reason().trim()
                            : buildReason(resolved, tokens);
                    matchedAlts.add(resolved);
                    matches.add(toMatch(resolved, reason));
                }
            }
            if (!matchedAlts.isEmpty()) {
                source = "gemini";
                if (gemini.answer() != null && !gemini.answer().isBlank()) {
                    answer = gemini.answer().trim();
                }
            }
        }

        if (!matchedAlts.isEmpty() && matchedAlts.size() < 2) {
            for (FreeAlternative alt : keywordTop) {
                if (matchedAlts.size() >= 2) {
                    break;
                }
                boolean alreadyIncluded = matchedAlts.stream()
                        .anyMatch(a -> Objects.equals(a.getId(), alt.getId()));
                if (!alreadyIncluded) {
                    matchedAlts.add(alt);
                    matches.add(toMatch(alt, buildReason(alt, tokens)));
                }
            }
        }

        if (matchedAlts.isEmpty()) {
            for (FreeAlternative alt : keywordTop) {
                matchedAlts.add(alt);
                matches.add(toMatch(alt, buildReason(alt, tokens)));
            }
        }

        if ((answer == null || answer.isBlank())
                && gemini != null
                && gemini.answer() != null
                && !gemini.answer().isBlank()) {
            answer = gemini.answer().trim();
            source = "gemini";
        }

        if (answer == null || answer.isBlank()) {
            answer = fallbackAnswer(query, matchedAlts);
        }

        Map<String, Object> response = new LinkedHashMap<>();
        response.put("answer", answer);
        response.put("source", source);
        response.put("matches", matches);
        return ResponseEntity.ok(response);
    }

    @PostMapping(value = "/transcribe", consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    @Operation(
            summary = "Transcribe recorded voice audio to text",
            description = "Accepts an uploaded audio blob in the multipart field `audio` and transcribes it with Google Gemini "
                    + "(gemini-2.5-flash) using GEMINI_API_KEY. Used as the universal Voice Search fallback for browsers "
                    + "where the native Web Speech API is unsupported or fails (e.g., Brave's network error)."
    )
    public ResponseEntity<?> transcribe(@RequestPart("audio") MultipartFile audio) {
        if (audio == null || audio.isEmpty()) {
            return ResponseEntity.badRequest().body(Map.of("error", "Audio recording is required."));
        }
        if (audio.getSize() > MAX_AUDIO_BYTES) {
            return ResponseEntity.status(HttpStatus.PAYLOAD_TOO_LARGE)
                    .body(Map.of("error", "Audio recording is too large. Keep recordings under 15 MB."));
        }

        String apiKey = resolveApiKey();
        if (apiKey == null || apiKey.isBlank()) {
            return ResponseEntity.status(HttpStatus.SERVICE_UNAVAILABLE)
                    .body(Map.of("error", "Voice transcription is not configured. Set GEMINI_API_KEY on the backend."));
        }

        try {
            byte[] audioBytes = audio.getBytes();
            String mimeType = resolveAudioMimeType(audio.getContentType(), audio.getOriginalFilename());
            String base64Audio = Base64.getEncoder().encodeToString(audioBytes);
            log.info("Transcribing audio: bytes={}, uploadedContentType={}, sanitizedMimeType={}",
                    audioBytes.length, audio.getContentType(), mimeType);
            String[] models = { TRANSCRIBE_MODEL, TRANSCRIBE_FALLBACK_MODEL };

            for (int i = 0; i < models.length; i++) {
                String model = models[i];
                HttpResult http = callGeminiTranscribe(apiKey, model, mimeType, base64Audio);
                if (http.status() == 200) {
                    String text = extractGeminiTranscription(http.body());
                    if (text == null || text.isBlank()) {
                        log.warn("Gemini transcription ({}) returned an empty transcript. Raw response body: {}",
                                model, http.body());
                        return ResponseEntity.status(HttpStatus.UNPROCESSABLE_ENTITY)
                                .body(Map.of("error", "No speech could be transcribed. Please try again and speak clearly."));
                    }
                    Map<String, Object> ok = new LinkedHashMap<>();
                    ok.put("transcription", text);
                    ok.put("text", text);
                    ok.put("model", model);
                    ok.put("mimeType", mimeType);
                    return ResponseEntity.ok(ok);
                }
                String exactErrorBody = http.body() == null ? "<empty response body>" : http.body();
                log.warn("Gemini transcription ({}) returned HTTP {} for mimeType '{}'. Exact error response body: {}",
                        model, http.status(), mimeType, exactErrorBody);
                boolean modelMissing = http.status() == 404;
                if (i == 0 && modelMissing) {
                    continue;
                }
                break;
            }
            return ResponseEntity.status(HttpStatus.BAD_GATEWAY)
                    .body(Map.of("error", "Voice transcription failed. Please try again."));
        } catch (Exception ex) {
            log.warn("Voice transcription failed: {}", ex.getMessage(), ex);
            return ResponseEntity.status(HttpStatus.BAD_GATEWAY)
                    .body(Map.of("error", "Voice transcription failed. Please try again."));
        }
    }

    private HttpResult callGeminiTranscribe(String apiKey, String model, String mimeType, String base64Audio) throws Exception {
        String endpoint = GEMINI_API_BASE + model + ":generateContent";

        ObjectNode root = objectMapper.createObjectNode();
        ObjectNode content = root.putArray("contents").addObject();
        content.put("role", "user");
        ArrayNode parts = content.putArray("parts");
        parts.addObject().put("text", TRANSCRIBE_PROMPT);
        ObjectNode inlineData = parts.addObject().putObject("inline_data");
        inlineData.put("mime_type", mimeType);
        inlineData.put("data", base64Audio);

        ObjectNode generationConfig = root.putObject("generationConfig");
        generationConfig.put("temperature", 0.0);
        generationConfig.put("maxOutputTokens", 256);
        if (model.startsWith("gemini-2.5")) {
            // Transcription does not need chain-of-thought; disable thinking for low latency.
            generationConfig.putObject("thinkingConfig").put("thinkingBudget", 0);
        }

        String body = objectMapper.writeValueAsString(root);
        HttpClient client = HttpClient.newBuilder().connectTimeout(Duration.ofSeconds(8)).build();
        HttpRequest request = HttpRequest.newBuilder()
                .uri(URI.create(endpoint + "?key=" + apiKey))
                .timeout(Duration.ofSeconds(45))
                .header("Content-Type", "application/json")
                .POST(HttpRequest.BodyPublishers.ofString(body))
                .build();

        HttpResponse<String> response = client.send(request, HttpResponse.BodyHandlers.ofString());
        return new HttpResult(response.statusCode(), response.body());
    }

    private String extractGeminiTranscription(String body) {
        if (body == null || body.isBlank()) {
            return null;
        }
        try {
            JsonNode root = objectMapper.readTree(body);
            JsonNode parts = root.path("candidates").path(0).path("content").path("parts");
            StringBuilder sb = new StringBuilder();
            if (parts.isArray()) {
                for (JsonNode part : parts) {
                    String text = part.path("text").asText("");
                    if (!text.isBlank()) {
                        sb.append(text);
                    }
                }
            }
            String text = sb.toString()
                    .replace("```", "")
                    .replaceAll("\\s+", " ")
                    .trim();
            if (text.length() >= 2
                    && ((text.startsWith("\"") && text.endsWith("\""))
                    || (text.startsWith("'") && text.endsWith("'")))) {
                text = text.substring(1, text.length() - 1).trim();
            }
            return text;
        } catch (Exception ex) {
            log.warn("Could not parse Gemini transcription response: {}", ex.getMessage());
            return null;
        }
    }

    private String resolveAudioMimeType(String contentType, String filename) {
        String clean = contentType == null ? "" : contentType.trim().toLowerCase(Locale.ROOT);
        // Strip codec/charset parameters, e.g. "audio/webm;codecs=opus" -> "audio/webm".
        int semicolon = clean.indexOf(';');
        if (semicolon >= 0) {
            clean = clean.substring(0, semicolon).trim();
        }
        if (clean.isEmpty() || clean.equals("application/octet-stream")) {
            return mimeTypeFromFilename(filename);
        }
        return switch (clean) {
            case "video/webm", "audio/x-webm", "audio/webm" -> "audio/webm";
            case "video/mp4", "audio/mp4", "audio/m4a", "audio/x-m4a", "audio/mp4a-latm" -> "audio/mp4";
            case "audio/wav", "audio/x-wav", "audio/wave", "audio/vnd.wave" -> "audio/wav";
            case "audio/mp3", "audio/mpeg", "audio/mpeg3", "audio/x-mp3" -> "audio/mp3";
            case "audio/ogg", "video/ogg", "audio/x-ogg", "audio/opus", "application/ogg" -> "audio/ogg";
            case "audio/aac", "audio/x-aac", "audio/aacp" -> "audio/aac";
            case "audio/flac", "audio/x-flac" -> "audio/flac";
            case "audio/aiff", "audio/x-aiff" -> "audio/aiff";
            default -> clean.startsWith("audio/") ? clean : mimeTypeFromFilename(filename);
        };
    }

    private String mimeTypeFromFilename(String filename) {
        String name = filename == null ? "" : filename.trim().toLowerCase(Locale.ROOT);
        if (name.endsWith(".ogg") || name.endsWith(".oga") || name.endsWith(".opus")) return "audio/ogg";
        if (name.endsWith(".wav")) return "audio/wav";
        if (name.endsWith(".mp3")) return "audio/mp3";
        if (name.endsWith(".m4a") || name.endsWith(".mp4")) return "audio/mp4";
        if (name.endsWith(".flac")) return "audio/flac";
        if (name.endsWith(".aac")) return "audio/aac";
        if (name.endsWith(".aiff") || name.endsWith(".aif")) return "audio/aiff";
        return "audio/webm";
    }

    private String resolveApiKey() {
        if (geminiApiKey != null && !geminiApiKey.isBlank()) {
            return geminiApiKey.trim();
        }
        String key = System.getenv("GEMINI_API_KEY");
        if (key == null || key.isBlank()) {
            key = System.getenv("GOOGLE_API_KEY");
        }
        return key == null || key.isBlank() ? null : key.trim();
    }

    private List<String> tokenize(String query) {
        String lower = query.toLowerCase();
        String[] raw = lower.split("[^a-z0-9-]+");
        LinkedHashSet<String> tokens = new LinkedHashSet<>();
        for (String r : raw) {
            if (r.isBlank() || r.length() < 2 || STOPWORDS.contains(r)) {
                continue;
            }
            tokens.add(r);
            for (Map.Entry<String, List<String>> e : SYNONYMS.entrySet()) {
                if (e.getValue().contains(r) || r.contains(e.getKey())) {
                    tokens.addAll(e.getValue());
                }
            }
        }
        if (tokens.isEmpty()) {
            for (String r : raw) {
                if (!r.isBlank()) {
                    tokens.add(r);
                }
            }
        }
        return new ArrayList<>(tokens);
    }

    private List<FreeAlternative> keywordTop(List<FreeAlternative> allAlts, List<String> tokens, int limit) {
        List<FreeAlternative> scored = allAlts.stream()
                .map(a -> Map.entry(a, score(a, tokens)))
                .filter(e -> e.getValue() > 0)
                .sorted((a, b) -> Integer.compare(b.getValue(), a.getValue()))
                .map(Map.Entry::getKey)
                .collect(Collectors.toList());

        if (scored.isEmpty()) {
            scored = allAlts.stream()
                    .sorted(Comparator.comparing(FreeAlternative::getUpvotes, Comparator.nullsLast(Comparator.reverseOrder())))
                    .collect(Collectors.toList());
        }
        return scored.stream().limit(limit).collect(Collectors.toList());
    }

    private int score(FreeAlternative alt, List<String> tokens) {
        String name = safe(alt.getName());
        String desc = safe(alt.getDescription());
        String install = safe(alt.getInstallCommand());
        String license = safe(alt.getLicense());
        String paidName = alt.getPaidTool() != null ? safe(alt.getPaidTool().getName()) : "";
        String category = alt.getPaidTool() != null ? safe(alt.getPaidTool().getCategory()) : "";
        String website = safe(alt.getWebsiteUrl());

        int s = 0;
        for (String t : tokens) {
            if (t.length() < 2) {
                continue;
            }
            if (name.contains(t)) s += 10;
            if (paidName.contains(t)) s += 6;
            if (category.contains(t)) s += 6;
            if (desc.contains(t)) s += 3;
            if (website.contains(t)) s += 2;
            if (install.contains(t)) s += 2;
            if (license.contains(t)) s += 1;
        }
        s += (alt.getUpvotes() != null ? alt.getUpvotes() : 0) / 250;
        return s;
    }

    private String safe(String s) {
        return s == null ? "" : s.toLowerCase();
    }

    private Map<String, Object> toMatch(FreeAlternative alt, String reason) {
        Map<String, Object> m = new LinkedHashMap<>();
        m.put("id", alt.getId());
        m.put("altName", alt.getName());
        m.put("paidToolName", alt.getPaidTool() != null ? alt.getPaidTool().getName() : "");
        m.put("paidToolSlug", alt.getPaidTool() != null ? alt.getPaidTool().getSlug() : "");
        m.put("category", alt.getPaidTool() != null ? alt.getPaidTool().getCategory() : "");
        m.put("license", alt.getLicense());
        m.put("stars", alt.getStars());
        m.put("upvotes", alt.getUpvotes());
        m.put("description", alt.getDescription());
        m.put("installCommand", alt.getInstallCommand());
        m.put("repoUrl", alt.getRepoUrl());
        m.put("websiteUrl", alt.getWebsiteUrl());
        m.put("reason", reason);
        return m;
    }

    private FreeAlternative resolvePick(GeminiPick pick, List<FreeAlternative> allAlts) {
        String wantSlug = pick.paidToolSlug() == null ? "" : pick.paidToolSlug().trim().toLowerCase();
        String wantName = pick.alternativeName() == null ? "" : pick.alternativeName().trim().toLowerCase();
        if (wantName.isEmpty()) {
            return null;
        }
        for (FreeAlternative alt : allAlts) {
            String altName = alt.getName() == null ? "" : alt.getName().trim().toLowerCase();
            PaidTool tool = alt.getPaidTool();
            String toolSlug = tool != null && tool.getSlug() != null ? tool.getSlug().trim().toLowerCase() : "";
            if (altName.equals(wantName) && (wantSlug.isEmpty() || toolSlug.equals(wantSlug))) {
                return alt;
            }
        }
        for (FreeAlternative alt : allAlts) {
            String altName = alt.getName() == null ? "" : alt.getName().trim().toLowerCase();
            if (altName.equals(wantName)) {
                return alt;
            }
        }
        for (FreeAlternative alt : allAlts) {
            String altName = alt.getName() == null ? "" : alt.getName().trim().toLowerCase();
            if (!altName.isEmpty() && (altName.contains(wantName) || wantName.contains(altName))) {
                return alt;
            }
        }
        return null;
    }

    private String buildReason(FreeAlternative alt, List<String> tokens) {
        String name = safe(alt.getName());
        String paidName = alt.getPaidTool() != null ? safe(alt.getPaidTool().getName()) : "";
        String category = alt.getPaidTool() != null ? safe(alt.getPaidTool().getCategory()) : "";
        String desc = safe(alt.getDescription());

        for (String t : tokens) {
            if (t.length() < 3) continue;
            if (name.contains(t) || paidName.contains(t)) {
                return "Strong match on \"" + t + "\": " + firstSentence(alt.getDescription());
            }
        }
        for (String t : tokens) {
            if (t.length() < 3) continue;
            if (category.contains(t) || desc.contains(t)) {
                return "Fits your \"" + t + "\" need: " + firstSentence(alt.getDescription());
            }
        }
        int up = alt.getUpvotes() != null ? alt.getUpvotes() : 0;
        return "Community favorite with " + up + " upvotes: " + firstSentence(alt.getDescription());
    }

    private String firstSentence(String text) {
        if (text == null || text.isBlank()) {
            return "A solid open-source pick.";
        }
        int idx = text.indexOf(". ");
        String s = idx > 20 ? text.substring(0, idx + 1) : text;
        if (s.length() > 140) {
            s = s.substring(0, 137) + "...";
        }
        return s;
    }

    private String fallbackAnswer(String query, List<FreeAlternative> top) {
        if (top.isEmpty()) {
            return "I couldn't find a perfect match in our directory yet. Try describing the category (coding, video, voice, music, image, research, notes) or browse the directory below.";
        }
        StringBuilder sb = new StringBuilder();
        sb.append("Based on your request \"");
        sb.append(query.length() > 80 ? query.substring(0, 77) + "..." : query);
        sb.append("\", the best free open-source swaps are ");
        for (int i = 0; i < top.size(); i++) {
            FreeAlternative a = top.get(i);
            if (i > 0) {
                sb.append(i == top.size() - 1 ? " and " : ", ");
            }
            sb.append(a.getName());
            if (a.getPaidTool() != null) {
                sb.append(" (a free swap for ").append(a.getPaidTool().getName()).append(")");
            }
        }
        sb.append(". All are free to self-host with zero recurring fees.");
        return sb.toString();
    }

    private String truncate(String text, int max) {
        if (text == null) {
            return "";
        }
        String clean = text.replaceAll("\\s+", " ").trim();
        return clean.length() <= max ? clean : clean.substring(0, max - 3) + "...";
    }

    private String buildCatalogPrompt(List<PaidTool> tools) {
        StringBuilder sb = new StringBuilder();
        for (PaidTool tool : tools) {
            sb.append("- ").append(tool.getName())
                    .append(" | slug: ").append(tool.getSlug())
                    .append(" | category: ").append(tool.getCategory())
                    .append(" | paid: ").append(tool.getPricing() != null ? tool.getPricing() : "subscription");
            if (tool.getDescription() != null && !tool.getDescription().isBlank()) {
                sb.append(" | ").append(truncate(tool.getDescription(), 110));
            }
            sb.append("\n");
            if (tool.getFreeAlternatives() != null) {
                for (FreeAlternative alt : tool.getFreeAlternatives()) {
                    sb.append("   * ").append(alt.getName())
                            .append(" [license: ").append(alt.getLicense())
                            .append(", stars: ").append(alt.getStars() != null ? alt.getStars() : "n/a")
                            .append(", upvotes: ").append(alt.getUpvotes() != null ? alt.getUpvotes() : 0)
                            .append("] ")
                            .append(truncate(alt.getDescription(), 140))
                            .append("\n");
                }
            }
        }
        return sb.toString();
    }

    private GeminiResult callGemini(String apiKey, String query, List<PaidTool> allTools) throws Exception {
        String prompt = "You are the OpenSwap AI Swap Assistant, a friendly expert on free and open-source alternatives to paid AI tools.\n\n"
                + "User request: \"" + query + "\"\n\n"
                + "Our catalog (paid tool | slug | category | paid pricing | description, followed by its free open-source alternatives):\n"
                + buildCatalogPrompt(allTools)
                + "\nPick the 2-3 best free alternatives from the catalog for this user and explain why in a helpful, personalized way.\n"
                + "Reply with ONLY a valid JSON object matching this exact schema:\n"
                + "{\"answer\": \"<2-3 sentence personalized recommendation in the same language the user wrote in (use Hinglish if the user wrote in Hinglish)>\", "
                + "\"recommendations\": [{\"paidToolSlug\": \"<exact slug from catalog>\", \"alternativeName\": \"<exact alternative name as listed under that paid tool>\", \"reason\": \"<one short sentence why this fits the user>\"}]}\n"
                + "Rules:\n"
                + "- paidToolSlug must be an exact slug from the catalog and alternativeName must be an exact alternative listed under that paid tool.\n"
                + "- Return 2-3 recommendations ordered best first; return fewer only if the catalog truly has no good match.\n"
                + "- Prefer local/offline options when the user mentions offline, local, privacy, or laptop.\n"
                + "- Do not include markdown, code fences, or any text outside the JSON object.";

        ObjectNode root = objectMapper.createObjectNode();
        ArrayNode contents = root.putArray("contents");
        ObjectNode content = contents.addObject();
        content.put("role", "user");
        ArrayNode parts = content.putArray("parts");
        parts.addObject().put("text", prompt);

        ObjectNode generationConfig = root.putObject("generationConfig");
        generationConfig.put("temperature", 0.4);
        generationConfig.put("maxOutputTokens", 700);
        generationConfig.put("responseMimeType", "application/json");

        String body = objectMapper.writeValueAsString(root);
        HttpClient client = HttpClient.newBuilder().connectTimeout(Duration.ofSeconds(8)).build();
        HttpRequest request = HttpRequest.newBuilder()
                .uri(URI.create(GEMINI_ENDPOINT + "?key=" + apiKey))
                .timeout(Duration.ofSeconds(22))
                .header("Content-Type", "application/json")
                .POST(HttpRequest.BodyPublishers.ofString(body))
                .build();

        HttpResponse<String> response = client.send(request, HttpResponse.BodyHandlers.ofString());
        if (response.statusCode() != 200) {
            log.warn("Gemini API returned HTTP {}; falling back to keyword matching.", response.statusCode());
            return null;
        }

        JsonNode responseRoot = objectMapper.readTree(response.body());
        JsonNode textNode = responseRoot.path("candidates").path(0).path("content").path("parts").path(0).path("text");
        if (textNode.isMissingNode() || textNode.asText().isBlank()) {
            return null;
        }
        return parseGeminiResult(textNode.asText());
    }

    private GeminiResult parseGeminiResult(String rawText) {
        String json = rawText.trim();
        if (json.startsWith("```")) {
            int firstNewline = json.indexOf('\n');
            if (firstNewline >= 0) {
                json = json.substring(firstNewline + 1);
            }
            if (json.endsWith("```")) {
                json = json.substring(0, json.length() - 3);
            }
            json = json.trim();
        }
        int start = json.indexOf('{');
        int end = json.lastIndexOf('}');
        if (start >= 0 && end > start) {
            json = json.substring(start, end + 1);
        }
        try {
            JsonNode root = objectMapper.readTree(json);
            JsonNode answerNode = root.path("answer");
            String answer = answerNode.isTextual() ? answerNode.asText().trim() : null;

            List<GeminiPick> picks = new ArrayList<>();
            JsonNode recommendations = root.path("recommendations");
            if (recommendations.isArray()) {
                for (JsonNode rec : recommendations) {
                    String slug = rec.path("paidToolSlug").asText("");
                    String altName = rec.path("alternativeName").asText("");
                    String reason = rec.path("reason").asText("");
                    if (!altName.isBlank()) {
                        picks.add(new GeminiPick(slug, altName, reason));
                    }
                }
            }
            return new GeminiResult(answer, picks);
        } catch (Exception ex) {
            log.warn("Could not parse Gemini JSON response, falling back to keyword matching: {}", ex.getMessage());
            return null;
        }
    }
}
