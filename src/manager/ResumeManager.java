package manager;

import exception.ArrayFullException;
import exception.InvalidInputException;
import exception.NotFoundException;
import model.Resume;
import model.Student;
import util.FileManager;
import util.TextUtil;

/**
 * Stores each student's resume information (Resume[] + counter).
 * One resume per student: saving again replaces the old one.
 */
public class ResumeManager {
    private static final int MAX_RESUMES = 200;

    private Resume[] resumes = new Resume[MAX_RESUMES];
    private int resumeCount = 0;

    public void load() {
        resumeCount = 0;
        String[] lines = FileManager.readLines(FileManager.RESUMES_FILE);
        for (int i = 0; i < lines.length; i++) {
            String[] f = TextUtil.fields(lines[i]);
            if (f.length < 7 || resumeCount == MAX_RESUMES) {
                continue;
            }
            resumes[resumeCount] = new Resume(f[0], f[1], f[2], f[3], f[4], f[5], f[6]);
            resumeCount++;
        }
    }

    public void save() {
        String[] lines = new String[resumeCount];
        for (int i = 0; i < resumeCount; i++) {
            lines[i] = resumes[i].toFileLine();
        }
        FileManager.writeLines(FileManager.RESUMES_FILE, lines, resumeCount);
    }

    private int indexOf(String studentId) {
        for (int i = 0; i < resumeCount; i++) {
            if (resumes[i].getStudentId().equals(studentId)) {
                return i;
            }
        }
        return -1;
    }

    /** Dream role, skills and education are required. Template: SIMPLE or PROFESSIONAL. */
    public Resume saveResume(Student s, String dreamRole, String skills, String education,
                             String experience, String projects, String template)
            throws InvalidInputException, ArrayFullException {
        String role = TextUtil.requireText("Dream role", dreamRole, 60);
        String sk = TextUtil.requireText("Skills", skills, 300);
        String edu = TextUtil.requireText("Education", education, 300);
        String exp = TextUtil.optionalText("Experience", experience, 300);
        String proj = TextUtil.optionalText("Projects", projects, 300);
        String tpl = template == null ? "" : template.trim().toUpperCase();
        if (tpl.isEmpty()) {
            tpl = "SIMPLE";
        }
        if (!tpl.equals("SIMPLE") && !tpl.equals("PROFESSIONAL")) {
            throw new InvalidInputException("Template must be SIMPLE or PROFESSIONAL.");
        }
        Resume r = new Resume(s.getId(), role, sk, edu, exp, proj, tpl);
        int idx = indexOf(s.getId());
        if (idx != -1) {
            resumes[idx] = r;                  // replace the old one
        } else {
            if (resumeCount == MAX_RESUMES) {
                throw new ArrayFullException("No more resumes can be stored (max " + MAX_RESUMES + ").");
            }
            resumes[resumeCount] = r;
            resumeCount++;
        }
        save();
        return r;
    }

    public Resume getResume(String studentId) throws NotFoundException {
        int idx = indexOf(studentId);
        if (idx == -1) {
            throw new NotFoundException("You have not filled in your resume information yet.");
        }
        return resumes[idx];
    }

    public void deleteResume(Student s) throws NotFoundException {
        int idx = indexOf(s.getId());
        if (idx == -1) {
            throw new NotFoundException("You have no saved resume information.");
        }
        for (int i = idx; i < resumeCount - 1; i++) {
            resumes[i] = resumes[i + 1];
        }
        resumes[resumeCount - 1] = null;
        resumeCount--;
        save();
    }
}
