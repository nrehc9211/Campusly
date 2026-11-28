package ai;

import exception.AIServiceException;
import java.io.BufferedReader;
import java.io.IOException;
import java.io.InputStream;
import java.io.InputStreamReader;
import java.io.OutputStream;
import java.net.HttpURLConnection;
import java.net.URI;
import java.nio.charset.StandardCharsets;
import util.Config;
import util.JsonUtil;

/**
 * The ONLY class that talks to the AI service. Every AI feature calls ask(prompt).
 *
 * - Uses java.net.HttpURLConnection (no external library).
 * - Builds the JSON request and reads the JSON reply with String methods (JsonUtil).
 * - The API key is read from config.txt, never written in the code.
 * - Supports two providers, chosen with AI_PROVIDER in config.txt: "gemini" or "claude".
 * - Any problem (no key, no internet, server error) becomes an AIServiceException,
 *   so the caller can show a fallback and the program keeps working.
 */
public class AIHelper {
    private final String provider;
    private final String apiKey;
    private final String model;
    private final String baseUrl;

    /**
     * AI_PROVIDER in config.txt:
     *   ilmu   – ILMU (YTL AI Labs, Malaysia), OpenAI format, default model ilmu-mini-v3.3
     *   openai – any other OpenAI-compatible service (set AI_BASE_URL)
     *   claude / gemini – kept as options
     */
    public AIHelper(Config config) {
        provider = config.get("AI_PROVIDER", "ilmu").toLowerCase();
        apiKey = config.get("API_KEY", "");
        if (provider.equals("claude")) {
            model = config.get("AI_MODEL", "claude-haiku-5-5");
            baseUrl = "";
        } else if (provider.equals("gemini")) {
            model = config.get("AI_MODEL", "gemini-2.5-flash");
            baseUrl = "";
        } else {
            model = config.get("AI_MODEL", "ilmu-mini-v3.3");
            baseUrl = config.get("AI_BASE_URL", "https://api.ilmu.ai/v1");
        }
    }

    /** true when the request uses the OpenAI chat format (ILMU and compatible services). */
    private boolean openAiFormat() {
        return !provider.equals("claude") && !provider.equals("gemini");
    }

    /** False when config.txt has no real key (the placeholder counts as no key). */
    public boolean isConfigured() {
        return !apiKey.isEmpty() && !apiKey.startsWith("PUT_");
    }

    public String getProvider() {
        return provider;
    }

    /** Sends one prompt and returns the AI's text reply. */
    public String ask(String prompt) throws AIServiceException {
        if (!isConfigured()) {
            throw new AIServiceException("No API key in config.txt.");
        }
        String url;
        String body;
        if (openAiFormat()) {
            url = baseUrl + "/chat/completions";
            body = "{\"model\":" + JsonUtil.quote(model) + ",\"max_tokens\":1500,"
                + "\"messages\":[{\"role\":\"user\",\"content\":" + JsonUtil.quote(prompt) + "}]}";
        } else if (provider.equals("claude")) {
            url = "https://api.anthropic.com/v1/messages";
            body = "{\"model\":" + JsonUtil.quote(model) + ",\"max_tokens\":1500,"
                + "\"messages\":[{\"role\":\"user\",\"content\":" + JsonUtil.quote(prompt) + "}]}";
        } else {
            url = "https://generativelanguage.googleapis.com/v1beta/models/" + model + ":generateContent";
            body = "{\"contents\":[{\"role\":\"user\",\"parts\":[{\"text\":" + JsonUtil.quote(prompt) + "}]}]}";
        }

        try {
            HttpURLConnection con = (HttpURLConnection) URI.create(url).toURL().openConnection();
            con.setRequestMethod("POST");
            con.setDoOutput(true);
            con.setConnectTimeout(10000);           // 10 s to connect
            con.setReadTimeout(60000);              // 60 s to answer
            con.setRequestProperty("Content-Type", "application/json; charset=UTF-8");
            if (openAiFormat()) {
                con.setRequestProperty("Authorization", "Bearer " + apiKey);
            } else if (provider.equals("claude")) {
                con.setRequestProperty("x-api-key", apiKey);
                con.setRequestProperty("anthropic-version", "2023-06-01");
            } else {
                con.setRequestProperty("x-goog-api-key", apiKey);
            }

            try (OutputStream out = con.getOutputStream()) {
                out.write(body.getBytes(StandardCharsets.UTF_8));
            }

            int code = con.getResponseCode();
            InputStream stream = (code >= 200 && code < 300) ? con.getInputStream() : con.getErrorStream();
            String response = readAll(stream);
            if (code != 200) {
                String msg = JsonUtil.extractString(response, "message");
                String why;
                if (code == 401 || code == 403) {
                    why = "the API key in config.txt was not accepted";
                } else if (code == 402) {
                    why = "the AI account has no credit left";
                } else if (code == 429) {
                    why = "too many AI requests right now, or the plan quota is used up";
                } else {
                    why = "AI service error (HTTP " + code + ")";
                }
                throw new AIServiceException(why + (msg == null ? "" : " – " + msg));
            }
            // OpenAI format: choices[0].message.content ; Claude / Gemini: the first "text" field
            String text = openAiFormat() ? JsonUtil.extractString(response, "content")
                                         : JsonUtil.extractString(response, "text");
            if (text == null || text.trim().isEmpty()) {
                throw new AIServiceException("The AI reply was empty.");
            }
            return text.trim();
        } catch (IOException e) {
            throw new AIServiceException("Cannot reach the AI service (check the internet): " + e.getMessage());
        }
    }

    private String readAll(InputStream stream) throws IOException {
        if (stream == null) {
            return "";
        }
        StringBuilder sb = new StringBuilder();
        try (BufferedReader in = new BufferedReader(new InputStreamReader(stream, StandardCharsets.UTF_8))) {
            String line;
            while ((line = in.readLine()) != null) {
                sb.append(line).append('\n');
            }
        }
        return sb.toString();
    }
}
