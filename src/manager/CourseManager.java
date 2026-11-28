package manager;

import exception.ArrayFullException;
import exception.InvalidInputException;
import exception.NotFoundException;
import exception.UnauthorizedException;
import model.Assignment;
import model.Course;
import model.Student;
import util.FileManager;
import util.TextUtil;

/**
 * Spectrum part: courses with attendance (Course[] + counter) and
 * assignments/deadlines (Assignment[] + counter). A student only sees their own.
 * Data can be typed in, or imported from data/spectrum_import.txt.
 */
public class CourseManager {
    private static final int MAX_COURSES = 300;
    private static final int MAX_ASSIGNMENTS = 1000;

    private Course[] courses = new Course[MAX_COURSES];
    private int courseCount = 0;
    private Assignment[] assignments = new Assignment[MAX_ASSIGNMENTS];
    private int assignmentCount = 0;
    private int nextNumber = 1;

    // ---------- file I/O ----------

    public void load() {
        courseCount = 0;
        String[] lines = FileManager.readLines(FileManager.COURSES_FILE);
        for (int i = 0; i < lines.length; i++) {
            String[] f = TextUtil.fields(lines[i]);
            if (f.length < 5 || courseCount == MAX_COURSES) {
                continue;
            }
            try {
                courses[courseCount] = new Course(f[0], f[1], f[2], Integer.parseInt(f[3]), Integer.parseInt(f[4]));
                courseCount++;
            } catch (NumberFormatException e) {
                System.out.println("[CourseManager] Skipped a broken line in courses.txt");
            }
        }
        assignmentCount = 0;
        nextNumber = 1;
        lines = FileManager.readLines(FileManager.ASSIGNMENTS_FILE);
        for (int i = 0; i < lines.length; i++) {
            String[] f = TextUtil.fields(lines[i]);
            if (f.length < 6 || assignmentCount == MAX_ASSIGNMENTS) {
                continue;
            }
            try {
                TextUtil.parseDate(f[4]);                          // skip lines with a broken date
                assignments[assignmentCount] = new Assignment(f[0], f[1], f[2], f[3], f[4], f[5].equals("DONE"));
                assignmentCount++;
                int n = Integer.parseInt(f[0].substring(1));
                if (n >= nextNumber) {
                    nextNumber = n + 1;
                }
            } catch (InvalidInputException | NumberFormatException | StringIndexOutOfBoundsException e) {
                System.out.println("[CourseManager] Skipped a broken line in assignments.txt");
            }
        }
    }

    public void save() {
        String[] lines = new String[courseCount];
        for (int i = 0; i < courseCount; i++) {
            lines[i] = courses[i].toFileLine();
        }
        FileManager.writeLines(FileManager.COURSES_FILE, lines, courseCount);

        lines = new String[assignmentCount];
        for (int i = 0; i < assignmentCount; i++) {
            lines[i] = assignments[i].toFileLine();
        }
        FileManager.writeLines(FileManager.ASSIGNMENTS_FILE, lines, assignmentCount);
    }

    // ---------- courses ----------

    private int indexOfCourse(String studentId, String code) {
        for (int i = 0; i < courseCount; i++) {
            if (courses[i].getStudentId().equals(studentId) && courses[i].getCode().equalsIgnoreCase(code.trim())) {
                return i;
            }
        }
        return -1;
    }

    private void validateAttendance(int attended, int total) throws InvalidInputException {
        if (total < 0 || total > 200) {
            throw new InvalidInputException("Total classes must be between 0 and 200.");
        }
        if (attended < 0 || attended > total) {
            throw new InvalidInputException("Attended classes must be between 0 and the total (" + total + ").");
        }
    }

    public Course addCourse(Student s, String code, String name, int attended, int total)
            throws InvalidInputException, ArrayFullException {
        String c = TextUtil.requireText("Course code", code, 10).toUpperCase();
        if (!TextUtil.isAlphanumeric(c)) {
            throw new InvalidInputException("Course code must be letters and digits only, e.g. WIX1002.");
        }
        String n = TextUtil.requireText("Course name", name, 80);
        validateAttendance(attended, total);
        if (indexOfCourse(s.getId(), c) != -1) {
            throw new InvalidInputException("You already added " + c + ".");
        }
        if (courseCount == MAX_COURSES) {
            throw new ArrayFullException("No more courses can be added (max " + MAX_COURSES + ").");
        }
        Course course = new Course(s.getId(), c, n, attended, total);
        courses[courseCount] = course;
        courseCount++;
        save();
        return course;
    }

    public void updateAttendance(Student s, String code, int attended, int total)
            throws NotFoundException, InvalidInputException {
        int idx = indexOfCourse(s.getId(), code);
        if (idx == -1) {
            throw new NotFoundException("You have no course " + code + ".");
        }
        validateAttendance(attended, total);
        courses[idx].setAttendance(attended, total);
        save();
    }

    /** Deletes a course and all of this student's assignments for it. */
    public void deleteCourse(Student s, String code) throws NotFoundException {
        int idx = indexOfCourse(s.getId(), code);
        if (idx == -1) {
            throw new NotFoundException("You have no course " + code + ".");
        }
        String c = courses[idx].getCode();
        for (int i = idx; i < courseCount - 1; i++) {
            courses[i] = courses[i + 1];
        }
        courses[courseCount - 1] = null;
        courseCount--;
        for (int i = assignmentCount - 1; i >= 0; i--) {
            if (assignments[i].getStudentId().equals(s.getId()) && assignments[i].getCourseCode().equals(c)) {
                removeAssignmentAt(i);
            }
        }
        save();
    }

    public Course[] getCoursesFor(String studentId) {
        return filterCourses(studentId, false);
    }

    public Course[] getLowAttendanceCourses(String studentId) {
        return filterCourses(studentId, true);
    }

    private Course[] filterCourses(String studentId, boolean onlyLow) {
        int n = 0;
        for (int i = 0; i < courseCount; i++) {
            if (courses[i].getStudentId().equals(studentId) && (!onlyLow || courses[i].isLowAttendance())) {
                n++;
            }
        }
        Course[] result = new Course[n];
        int k = 0;
        for (int i = 0; i < courseCount; i++) {
            if (courses[i].getStudentId().equals(studentId) && (!onlyLow || courses[i].isLowAttendance())) {
                result[k] = courses[i];
                k++;
            }
        }
        return result;
    }

    // ---------- assignments ----------

    private int indexOfAssignment(String studentId, String code, String title) {
        for (int i = 0; i < assignmentCount; i++) {
            if (assignments[i].getStudentId().equals(studentId)
                    && assignments[i].getCourseCode().equalsIgnoreCase(code.trim())
                    && assignments[i].getTitle().equalsIgnoreCase(title.trim())) {
                return i;
            }
        }
        return -1;
    }

    private int indexOfAssignmentId(String id) {
        for (int i = 0; i < assignmentCount; i++) {
            if (assignments[i].getId().equalsIgnoreCase(id.trim())) {
                return i;
            }
        }
        return -1;
    }

    /** The course must exist first. dueDate must be YYYY-MM-DD. */
    public Assignment addAssignment(Student s, String courseCode, String title, String dueDate)
            throws InvalidInputException, NotFoundException, ArrayFullException {
        int cIdx = indexOfCourse(s.getId(), courseCode == null ? "" : courseCode);
        if (cIdx == -1) {
            throw new NotFoundException("Add the course " + courseCode + " first.");
        }
        String t = TextUtil.requireText("Assignment title", title, 80);
        String due = TextUtil.parseDate(dueDate).toString();
        String code = courses[cIdx].getCode();
        if (indexOfAssignment(s.getId(), code, t) != -1) {
            throw new InvalidInputException("You already have \"" + t + "\" for " + code + ".");
        }
        if (assignmentCount == MAX_ASSIGNMENTS) {
            throw new ArrayFullException("No more assignments can be added (max " + MAX_ASSIGNMENTS + ").");
        }
        Assignment a = new Assignment(String.format("A%04d", nextNumber), s.getId(), code, t, due, false);
        nextNumber++;
        assignments[assignmentCount] = a;
        assignmentCount++;
        save();
        return a;
    }

    private Assignment findOwnAssignment(Student s, String id) throws NotFoundException, UnauthorizedException {
        int idx = indexOfAssignmentId(id);
        if (idx == -1) {
            throw new NotFoundException("No assignment with ID " + id + ".");
        }
        if (!assignments[idx].getStudentId().equals(s.getId())) {
            throw new UnauthorizedException("That assignment belongs to another student.");
        }
        return assignments[idx];
    }

    public void markAssignmentDone(Student s, String id) throws NotFoundException, UnauthorizedException {
        findOwnAssignment(s, id).markDone();
        save();
    }

    public void deleteAssignment(Student s, String id) throws NotFoundException, UnauthorizedException {
        findOwnAssignment(s, id);
        removeAssignmentAt(indexOfAssignmentId(id));
        save();
    }

    private void removeAssignmentAt(int idx) {
        for (int i = idx; i < assignmentCount - 1; i++) {
            assignments[i] = assignments[i + 1];
        }
        assignments[assignmentCount - 1] = null;
        assignmentCount--;
    }

    /** This student's assignments, earliest deadline first. */
    public Assignment[] getAssignmentsFor(String studentId, boolean includeDone) {
        int n = 0;
        for (int i = 0; i < assignmentCount; i++) {
            if (assignments[i].getStudentId().equals(studentId) && (includeDone || !assignments[i].isDone())) {
                n++;
            }
        }
        Assignment[] result = new Assignment[n];
        int k = 0;
        for (int i = 0; i < assignmentCount; i++) {
            if (assignments[i].getStudentId().equals(studentId) && (includeDone || !assignments[i].isDone())) {
                result[k] = assignments[i];
                k++;
            }
        }
        sortByDueDate(result);
        return result;
    }

    /** Unfinished assignments that are overdue or due within 'days' days. */
    public Assignment[] getUpcoming(String studentId, int days) {
        Assignment[] open = getAssignmentsFor(studentId, false);
        int n = 0;
        for (int i = 0; i < open.length; i++) {
            if (open[i].daysLeft() <= days) {
                n++;
            }
        }
        Assignment[] result = new Assignment[n];
        int k = 0;
        for (int i = 0; i < open.length; i++) {
            if (open[i].daysLeft() <= days) {
                result[k] = open[i];
                k++;
            }
        }
        return result;
    }

    /** Selection sort by due date (YYYY-MM-DD strings compare like dates). */
    private void sortByDueDate(Assignment[] arr) {
        for (int i = 0; i < arr.length - 1; i++) {
            int min = i;
            for (int j = i + 1; j < arr.length; j++) {
                if (arr[j].getDueDate().compareTo(arr[min].getDueDate()) < 0) {
                    min = j;
                }
            }
            Assignment tmp = arr[i];
            arr[i] = arr[min];
            arr[min] = tmp;
        }
    }

    // ---------- Spectrum import (fallback when there is no Spectrum token) ----------

    /**
     * Reads lines like  WIX1002|Fundamentals of Programming|Assignment 1|2026-12-05|10/12
     * (code|course name|assignment title|due date|attended/total). The last three are optional.
     * New courses are added, attendance is updated, new assignments are added.
     * Bad lines are skipped and counted, so one mistake does not stop the import.
     */
    public String importFromFile(Student s, String path) throws NotFoundException {
        if (!FileManager.exists(path)) {
            throw new NotFoundException("Import file not found: " + path);
        }
        return importLines(s, FileManager.readLines(path));
    }

    /**
     * Import from text pasted on the web page. Two formats are understood:
     *  1. Spectrum (Moodle) calendar export (iCal, starts with BEGIN:VCALENDAR):
     *     each BEGIN:VEVENT ... END:VEVENT gives SUMMARY (title), DTSTART (date)
     *     and CATEGORIES (course); the course code like WIA1002 is taken from them.
     *  2. Our own lines: code|course name|assignment|YYYY-MM-DD|attended/total
     */
    public String importFromText(Student s, String text) throws InvalidInputException {
        if (TextUtil.isBlank(text)) {
            throw new InvalidInputException("Paste your Spectrum calendar export or course lines first.");
        }
        String[] raw = text.replace("\r", "").split("\n");
        if (text.contains("BEGIN:VEVENT")) {
            return importIcs(s, raw);
        }
        int n = 0;
        for (int i = 0; i < raw.length; i++) {
            if (!raw[i].trim().isEmpty() && !raw[i].startsWith("#")) {
                n++;
            }
        }
        String[] lines = new String[n];
        int k = 0;
        for (int i = 0; i < raw.length; i++) {
            if (!raw[i].trim().isEmpty() && !raw[i].startsWith("#")) {
                lines[k] = raw[i].trim();
                k++;
            }
        }
        return importLines(s, lines);
    }

    /** Reads an iCal export with String methods only. */
    private String importIcs(Student s, String[] raw) {
        // iCal "folds" long lines: a line starting with a space continues the previous one
        String[] lines = new String[raw.length];
        int n = 0;
        for (int i = 0; i < raw.length; i++) {
            if (raw[i].startsWith(" ") && n > 0) {
                lines[n - 1] += raw[i].substring(1);
            } else {
                lines[n] = raw[i];
                n++;
            }
        }
        int newCourses = 0, newAssignments = 0, skipped = 0;
        String summary = "", start = "", category = "";
        for (int i = 0; i < n; i++) {
            String line = lines[i];
            if (line.startsWith("BEGIN:VEVENT")) {
                summary = ""; start = ""; category = "";
            } else if (line.startsWith("SUMMARY")) {
                summary = line.substring(line.indexOf(':') + 1).replace("\\,", ",").trim();
            } else if (line.startsWith("DTSTART")) {
                start = line.substring(line.indexOf(':') + 1).trim();
            } else if (line.startsWith("CATEGORIES")) {
                category = line.substring(line.indexOf(':') + 1).replace("\\,", ",").trim();
            } else if (line.startsWith("END:VEVENT")) {
                try {
                    String code = findCourseCode(category + " " + summary);
                    if (code == null || start.length() < 8) {
                        throw new InvalidInputException("No course code or date");
                    }
                    String date = start.substring(0, 4) + "-" + start.substring(4, 6) + "-" + start.substring(6, 8);
                    String title = summary.replace(" is due", "").replace(" closes", "").trim();
                    if (indexOfCourse(s.getId(), code) == -1) {
                        String name = category.isEmpty() ? code : category;
                        addCourse(s, code, name.length() > 80 ? name.substring(0, 80) : name, 0, 0);
                        newCourses++;
                    }
                    if (indexOfAssignment(s.getId(), code, title) == -1) {
                        addAssignment(s, code, title.length() > 80 ? title.substring(0, 80) : title, date);
                        newAssignments++;
                    }
                } catch (InvalidInputException | ArrayFullException | NotFoundException e) {
                    skipped++;
                }
            }
        }
        return "Imported " + newCourses + " new course(s) and " + newAssignments
            + " new assignment(s). Skipped " + skipped + " event(s) without a course code. Attendance is not in the export – please type it in.";
    }

    /** First word that looks like a UM course code: 3 letters + 4 digits, e.g. WIA1002. */
    private static String findCourseCode(String text) {
        String t = text.toUpperCase();
        for (int i = 0; i + 7 <= t.length(); i++) {
            boolean ok = true;
            for (int j = 0; j < 3 && ok; j++) {
                ok = Character.isLetter(t.charAt(i + j));
            }
            for (int j = 3; j < 7 && ok; j++) {
                ok = Character.isDigit(t.charAt(i + j));
            }
            boolean startOk = i == 0 || !Character.isLetterOrDigit(t.charAt(i - 1));
            boolean endOk = i + 7 == t.length() || !Character.isLetterOrDigit(t.charAt(i + 7));
            if (ok && startOk && endOk) {
                return t.substring(i, i + 7);
            }
        }
        return null;
    }

    private String importLines(Student s, String[] lines) {
        int newCourses = 0;
        int newAssignments = 0;
        int skipped = 0;
        for (int i = 0; i < lines.length; i++) {
            String[] f = TextUtil.fields(lines[i]);
            try {
                if (f.length < 2) {
                    throw new InvalidInputException("Line needs at least code|name");
                }
                boolean hasAttendance = f.length >= 5 && !TextUtil.isBlank(f[4]);
                int attended = 0;
                int total = 0;
                if (hasAttendance) {
                    int[] at = parseAttendance(f[4]);
                    attended = at[0];
                    total = at[1];
                }
                if (indexOfCourse(s.getId(), f[0]) == -1) {
                    addCourse(s, f[0], f[1], attended, total);
                    newCourses++;
                } else if (hasAttendance) {
                    updateAttendance(s, f[0], attended, total);
                }
                if (f.length >= 4 && !TextUtil.isBlank(f[2])
                        && indexOfAssignment(s.getId(), f[0], f[2]) == -1) {
                    addAssignment(s, f[0], f[2], f[3]);
                    newAssignments++;
                }
            } catch (InvalidInputException | ArrayFullException | NotFoundException e) {
                skipped++;
            }
        }
        return "Imported " + newCourses + " new course(s) and " + newAssignments
            + " new assignment(s). Skipped " + skipped + " bad line(s).";
    }

    /** "10/12" -> {10, 12} */
    private int[] parseAttendance(String text) throws InvalidInputException {
        String[] parts = text.trim().split("/");
        try {
            int[] result = { Integer.parseInt(parts[0].trim()), Integer.parseInt(parts[1].trim()) };
            validateAttendance(result[0], result[1]);
            return result;
        } catch (NumberFormatException | ArrayIndexOutOfBoundsException e) {
            throw new InvalidInputException("Attendance must look like 10/12.");
        }
    }

    public int countLowAttendanceAll() {
        int n = 0;
        for (int i = 0; i < courseCount; i++) {
            if (courses[i].isLowAttendance()) {
                n++;
            }
        }
        return n;
    }

    public int getCourseCount() {
        return courseCount;
    }

    public int getAssignmentCount() {
        return assignmentCount;
    }
}
