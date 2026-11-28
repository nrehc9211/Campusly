package model;

import util.TextUtil;

/**
 * One campus FAQ entry used by the campus assistant.
 * campus_info.txt: keyword1,keyword2,...|answer
 */
public class FaqEntry {
    private String keywordText;     // as saved, e.g. "scholarship,biasiswa"
    private String[] keywords;
    private String answer;

    public FaqEntry(String keywordText, String answer) {
        this.keywordText = keywordText;
        this.keywords = TextUtil.splitList(keywordText);
        this.answer = answer;
    }

    /** How many of this entry's keywords appear in the question. 0 = not related. */
    public int matchScore(String question) {
        String q = question.toLowerCase();
        int score = 0;
        for (int i = 0; i < keywords.length; i++) {
            if (q.contains(keywords[i].toLowerCase())) {
                score++;
            }
        }
        return score;
    }

    public String toFileLine() {
        return TextUtil.join(keywordText, answer);
    }

    public String getKeywordText() { return keywordText; }
    public String getAnswer() { return answer; }

    public String toJson() {
        return new util.JsonBuilder().putList("keywords", keywords).put("answer", answer)
            .put("sample", answer.startsWith("[SAMPLE")).toString();
    }
}
