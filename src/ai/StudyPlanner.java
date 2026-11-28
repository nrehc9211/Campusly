package ai;

import exception.AILimitExceededException;
import exception.AIServiceException;
import exception.NoInfoFoundException;
import java.time.LocalDate;
import manager.CourseManager;
import model.AIResult;
import model.Assignment;
import model.Course;
import model.Student;

/**
 * AI study planner: reads the student's unfinished deadlines (next 14 days, plus overdue)
 * and asks the AI for a plan for the next 7 days.
 * If the AI is unavailable, Java makes a simple plan: nearest deadline first.
 */
public class StudyPlanner {
    private static final int LOOK_AHEAD_DAYS = 14;

    private final CourseManager courses;
    private final AIHelper ai;
    private final PromptGuard guard;

    public StudyPlanner(CourseManager courses, AIHelper ai, PromptGuard guard) {
        this.courses = courses;
        this.ai = ai;
        this.guard = guard;
    }

    public AIResult plan(Student s) throws NoInfoFoundException, AILimitExceededException {
        Assignment[] tasks = courses.getUpcoming(s.getId(), LOOK_AHEAD_DAYS);
        if (tasks.length == 0) {
            throw new NoInfoFoundException("No unfinished assignments in the next " + LOOK_AHEAD_DAYS
                + " days. Add your deadlines in the Spectrum page first.");
        }
        guard.checkDailyLimit(s);

        String list = "";
        for (int i = 0; i < tasks.length; i++) {
            list += "- " + tasks[i].getCourseCode() + ": " + tasks[i].getTitle()
                + " (due " + tasks[i].getDueDate() + ", " + tasks[i].daysLeft() + " days left)\n";
        }
        Course[] low = courses.getLowAttendanceCourses(s.getId());
        String lowText = "";
        for (int i = 0; i < low.length; i++) {
            lowText += low[i].getCode() + " ";
        }

        String prompt = PromptGuard.SYSTEM_PREFIX
            + "Today is " + LocalDate.now() + " (" + LocalDate.now().getDayOfWeek() + "). "
            + "Make a realistic study plan for the next 7 days, one short line per day, "
            + "for these unfinished assignments (most urgent first). Use only these tasks.\n"
            + list
            + (lowText.isEmpty() ? "" : "Also remind the student to attend classes for: " + lowText + "(attendance below 80%).\n");

        try {
            String reply = ai.ask(prompt);
            AILogger.log(s.getId(), "STUDY_PLANNER", reply);
            return new AIResult(reply, true, null);
        } catch (AIServiceException e) {
            return new AIResult(simplePlan(tasks, lowText), false,
                "AI is unavailable (" + e.getMessage() + ") - this plan was made by Java.");
        }
    }

    /**
     * Fallback: tasks are already sorted by deadline. Each day takes the next task
     * in turn, but skips tasks whose deadline has already passed on that day
     * (overdue tasks are only planned if nothing else is left).
     */
    private String simplePlan(Assignment[] tasks, String lowText) {
        String text = "Plan for the next 7 days (nearest deadline first):\n";
        LocalDate today = LocalDate.now();
        int next = 0;
        for (int d = 0; d < 7; d++) {
            LocalDate day = today.plusDays(d);
            Assignment pick = null;
            for (int tries = 0; tries < tasks.length && pick == null; tries++) {
                Assignment a = tasks[(next + tries) % tasks.length];
                if (!LocalDate.parse(a.getDueDate()).isBefore(day)) {
                    pick = a;
                    next = (next + tries + 1) % tasks.length;
                }
            }
            if (pick == null) {
                pick = tasks[0];                    // everything is overdue: do the oldest first
            }
            text += day.getDayOfWeek() + " " + day + ": work on "
                + pick.getCourseCode() + " - " + pick.getTitle() + " (due " + pick.getDueDate() + ")\n";
        }
        if (!lowText.isEmpty()) {
            text += "Attendance below 80% in: " + lowText + "- do not skip these classes.\n";
        }
        return text;
    }
}
