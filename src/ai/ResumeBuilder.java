package ai;

import exception.AILimitExceededException;
import exception.AIServiceException;
import exception.InvalidInputException;
import exception.NotFoundException;
import manager.ResumeManager;
import model.AIResult;
import model.Resume;
import model.Student;
import util.FileManager;

/**
 * Resume builder: takes the student's saved resume information and asks the AI
 * to write a clean, concise (Harvard-style) resume. The AI must NOT invent anything.
 * The result is saved to output/resume_<studentId>.txt.
 * If the AI is unavailable, Java formats the same information itself.
 */
public class ResumeBuilder {
    private final ResumeManager resumes;
    private final AIHelper ai;
    private final PromptGuard guard;

    public ResumeBuilder(ResumeManager resumes, AIHelper ai, PromptGuard guard) {
        this.resumes = resumes;
        this.ai = ai;
        this.guard = guard;
    }

    public AIResult generate(Student s)
            throws NotFoundException, InvalidInputException, AILimitExceededException {
        Resume r = resumes.getResume(s.getId());
        guard.checkBanned("Resume information", r.getDreamRole() + " " + r.getSkills() + " "
            + r.getEducation() + " " + r.getExperience() + " " + r.getProjects());
        guard.checkDailyLimit(s);

        String style = r.getTemplate().equals("PROFESSIONAL")
            ? "a formal, professional layout"
            : "a simple, clean layout";
        String prompt = PromptGuard.SYSTEM_PREFIX
            + "Write a one-page resume in plain text (no markdown symbols) using " + style + ", "
            + "in Harvard resume style: short bullet points that start with action verbs.\n"
            + "STRICT RULE: use ONLY the facts below. Do not invent achievements, numbers, companies, "
            + "dates or skills. If a section has no information, leave that section out.\n\n"
            + "Name: " + s.getName() + "\n"
            + "Email: " + s.getEmail() + "\n"
            + "Faculty: " + s.getFaculty() + "\n"
            + "Target role: " + r.getDreamRole() + "\n"
            + "Skills: " + r.getSkills() + "\n"
            + "Education: " + r.getEducation() + "\n"
            + "Experience: " + r.getExperience() + "\n"
            + "Projects: " + r.getProjects() + "\n";

        String text;
        boolean fromAI;
        String note;
        try {
            text = ai.ask(prompt);
            fromAI = true;
            AILogger.log(s.getId(), "RESUME", text);
            note = null;
        } catch (AIServiceException e) {
            text = buildPlainResume(s, r);
            fromAI = false;
            note = "AI is unavailable (" + e.getMessage() + ") - this resume was formatted by Java.";
        }
        String path = FileManager.OUTPUT_DIR + "/resume_" + s.getId() + ".txt";
        FileManager.writeText(path, text);
        String saved = "Saved to " + path;
        return new AIResult(text, fromAI, note == null ? saved : note + " " + saved);
    }

    /** Fallback layout made without AI. */
    private String buildPlainResume(Student s, Resume r) {
        String line = r.getTemplate().equals("PROFESSIONAL")
            ? "============================================================\n"
            : "------------------------------------------------------------\n";
        String text = s.getName().toUpperCase() + "\n"
            + s.getEmail() + (s.getFaculty().isEmpty() ? "" : " | " + s.getFaculty()) + "\n"
            + line
            + "TARGET ROLE\n  " + r.getDreamRole() + "\n\n"
            + "EDUCATION\n  " + r.getEducation() + "\n\n"
            + "SKILLS\n  " + r.getSkills() + "\n";
        if (!r.getExperience().isEmpty()) {
            text += "\nEXPERIENCE\n  " + r.getExperience() + "\n";
        }
        if (!r.getProjects().isEmpty()) {
            text += "\nPROJECTS\n  " + r.getProjects() + "\n";
        }
        return text + line;
    }
}
