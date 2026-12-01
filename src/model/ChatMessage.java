package model;

import util.JsonBuilder;
import util.TextUtil;

/**
 * One line of the campus assistant conversation.
 * chat_history.txt: userId|time|USER or AI|text
 */
public class ChatMessage {
    private String userId;
    private String time;
    private String role;
    private String text;

    public ChatMessage(String userId, String time, String role, String text) {
        this.userId = userId;
        this.time = time;
        this.role = role;
        this.text = text;
    }

    /** One line of the txt file (the opposite of load). */
    public String toFileLine() {
        return TextUtil.join(userId, time, role, text);
    }

    /** The data the web page needs, as JSON text. */
    public String toJson() {
        return new JsonBuilder().put("time", time).put("role", role).put("text", text).toString();
    }

    public String getUserId() { return userId; }
}
