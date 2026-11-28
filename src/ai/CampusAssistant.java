package ai;

import exception.AILimitExceededException;
import exception.AIServiceException;
import exception.InvalidInputException;
import exception.NoInfoFoundException;
import manager.CourseManager;
import manager.EventManager;
import manager.FaqManager;
import manager.PostManager;
import manager.TeamManager;
import model.AIResult;
import model.Assignment;
import model.Course;
import model.Event;
import model.FaqEntry;
import model.LostFoundPost;
import model.Post;
import model.SecondHandPost;
import model.Student;
import model.TeamFit;
import model.User;
import util.TextUtil;

/**
 * Campus assistant: "retrieval first, AI second".
 *  1. check the question (PromptGuard),
 *  2. Java decides which kinds of data the question is about by keywords
 *     (campus FAQ, competitions, teams, second-hand items, lost & found, my Spectrum deadlines)
 *     and collects ONLY that data from the managers,
 *  3. nothing relevant -> NoInfoFoundException, the AI is NOT called,
 *  4. the AI may only answer from the collected data,
 *  5. AI unavailable -> the collected data is shown directly.
 * Private data (emails, student IDs, other people's deadlines) is never put in the prompt.
 */
public class CampusAssistant {
    private static final String[] TEAM_WORDS = { "team", "teammate", "partner", "group", "join", "recommend", "队友", "组队", "kumpulan" };
    private static final String[] EVENT_WORDS = { "competition", "hackathon", "event", "contest", "比赛", "pertandingan" };
    private static final String[] MARKET_WORDS = { "sell", "buy", "selling", "second-hand", "secondhand", "price", "market", "cheap", "二手", "jual", "beli" };
    private static final String[] LOST_WORDS = { "lost", "found", "missing", "lose", "失物", "不见", "hilang" };
    private static final String[] SPECTRUM_WORDS = { "deadline", "assignment", "due", "attendance", "spectrum", "homework", "my course", "功课", "出席", "tugasan" };

    private final FaqManager faq;
    private final PostManager posts;
    private final TeamManager teams;
    private final EventManager events;
    private final CourseManager courses;
    private final AIHelper ai;
    private final PromptGuard guard;

    public CampusAssistant(FaqManager faq, PostManager posts, TeamManager teams, EventManager events,
                           CourseManager courses, AIHelper ai, PromptGuard guard) {
        this.faq = faq;
        this.posts = posts;
        this.teams = teams;
        this.events = events;
        this.courses = courses;
        this.ai = ai;
        this.guard = guard;
    }

    private static boolean has(String text, String[] words) {
        for (int i = 0; i < words.length; i++) {
            if (text.contains(words[i])) {
                return true;
            }
        }
        return false;
    }

    /** Step 2: collect the information that matches the question. */
    public String collectInfo(User user, String question) throws NoInfoFoundException {
        String q = question.toLowerCase();
        StringBuilder info = new StringBuilder();
        Student student = (user instanceof Student) ? (Student) user : null;

        if (has(q, TEAM_WORDS) && student != null) {
            TeamFit[] rec = teams.recommend(student, 3);
            if (rec.length > 0) {
                info.append("Open teams that fit this student best (score out of 100):\n");
                for (int i = 0; i < rec.length; i++) {
                    info.append("- ").append(rec[i].toText().replace("\n", "; ")).append('\n');
                }
            }
        }
        if (has(q, EVENT_WORDS)) {
            Event[] ev = events.getUpcoming();
            if (ev.length > 0) {
                info.append("Upcoming competitions:\n");
                for (int i = 0; i < ev.length && i < 6; i++) {
                    info.append("- ").append(ev[i].getName()).append(" on ").append(ev[i].getDate())
                        .append(", by ").append(ev[i].getOrganiser())
                        .append(ev[i].isVerified() ? "" : " (added by a student, not verified)").append('\n');
                }
            }
        }
        if (has(q, MARKET_WORDS)) {
            Post[] sale = posts.searchMarket("", 0);
            int shown = 0;
            for (int i = 0; i < sale.length && shown < 6; i++) {
                if (sale[i].isOpen()) {
                    SecondHandPost p = (SecondHandPost) sale[i];
                    if (shown == 0) {
                        info.append("Items for sale on Campusly:\n");
                    }
                    info.append("- ").append(p.getTitle()).append(", RM ").append(String.format("%.2f", p.getPrice()))
                        .append(", ").append(p.getCondition()).append(", pickup at ").append(p.getPickupLocation()).append('\n');
                    shown++;
                }
            }
        }
        if (has(q, LOST_WORDS)) {
            Post[] lf = posts.searchLostFound("", "", "OPEN");
            for (int i = 0; i < lf.length && i < 6; i++) {
                LostFoundPost p = (LostFoundPost) lf[i];
                if (i == 0) {
                    info.append("Open lost & found reports:\n");
                }
                info.append("- ").append(p.getKind()).append(": ").append(p.getTitle()).append(" at ")
                    .append(p.getLocation()).append(" on ").append(p.getDateFound()).append('\n');
            }
        }
        if (has(q, SPECTRUM_WORDS) && student != null) {
            Assignment[] due = courses.getUpcoming(student.getId(), 14);
            Course[] low = courses.getLowAttendanceCourses(student.getId());
            if (due.length > 0 || low.length > 0) {
                info.append("This student's own Spectrum data:\n");
                for (int i = 0; i < due.length; i++) {
                    info.append("- ").append(due[i].getCourseCode()).append(" ").append(due[i].getTitle())
                        .append(" due ").append(due[i].getDueDate()).append('\n');
                }
                for (int i = 0; i < low.length; i++) {
                    info.append("- Attendance below 80% in ").append(low[i].getCode()).append('\n');
                }
            }
        }
        try {
            FaqEntry[] matches = faq.findBest(question, 3);
            info.append("Campus information:\n");
            for (int i = 0; i < matches.length; i++) {
                info.append("- ").append(matches[i].getAnswer()).append('\n');
            }
        } catch (NoInfoFoundException e) {
            if (info.length() == 0) {
                throw e;                     // nothing at all: do not call the AI
            }
        }
        return info.toString();
    }

    public AIResult ask(User user, String question)
            throws InvalidInputException, NoInfoFoundException, AILimitExceededException {
        guard.checkText("Question", question);
        String info = collectInfo(user, question);
        guard.checkDailyLimit(user);
        String prompt = PromptGuard.SYSTEM_PREFIX
            + "Answer the student's question ONLY from the information below. "
            + "If the answer is not there, say you do not know and suggest contacting the Student Affairs office. "
            + "Never invent teams, items, dates or rules.\n\n"
            + "Information:\n" + info + "\n"
            + "Student question: " + question.trim();
        try {
            String reply = ai.ask(prompt);
            AILogger.log(user.getId(), "CAMPUS_ASSISTANT", reply);
            return new AIResult(reply, true, null);
        } catch (AIServiceException e) {
            return new AIResult("Here is what Campusly has on that:\n" + info, false,
                "AI is unavailable right now (" + e.getMessage() + ") – showing saved information instead.");
        }
    }

    /** Used by the API to tell the page whether a question had any data (for tests). */
    public static boolean isBlankQuestion(String q) {
        return TextUtil.isBlank(q);
    }
}
