package api;

import app.ServiceHub;
import exception.CampuslyException;
import exception.NotFoundException;
import java.time.LocalDate;
import java.time.LocalDateTime;
import model.AIResult;
import model.Assignment;
import model.CalendarEntry;
import model.ClassSession;
import model.Course;
import model.Resume;
import model.Student;
import model.User;
import util.JsonBuilder;

/**
 * /api/spectrum/..., /api/calendar/... and /api/resume/...
 * Courses, the weekly class timetable, deadlines, Spectrum import, AI study planner,
 * the weekly calendar (own and other people's free/busy) and the résumé builder.
 */
public class StudyApi extends ApiHandler {

    public StudyApi(ServiceHub hub) {
        super(hub);
    }

    @Override
    public String handle(String action, ApiRequest r) throws CampuslyException {
        switch (action) {
            // ---------- Spectrum ----------
            case "all": return spectrum(needStudent(r));
            case "addcourse": {
                hub.courses.addCourse(needStudent(r), r.get("code"), r.get("name"));
                return ok();
            }
            case "addclass": {
                hub.courses.addClass(needStudent(r), r.get("code"), r.get("name"), r.get("type"), r.get("day"),
                    r.get("start"), r.get("end"), r.get("location"), r.get("mode"));
                return ok();
            }
            case "deleteclass": {
                hub.courses.deleteClass(needStudent(r), r.get("id"));
                return ok();
            }
            case "deletecourse": {
                hub.courses.deleteCourse(needStudent(r), r.get("code"));
                return ok();
            }
            case "addassignment": {
                hub.courses.addAssignment(needStudent(r), r.get("code"), r.get("title"), r.get("due"));
                return ok();
            }
            case "done": {
                hub.courses.markAssignmentDone(needStudent(r), r.get("id"));
                return ok();
            }
            case "deleteassignment": {
                hub.courses.deleteAssignment(needStudent(r), r.get("id"));
                return ok();
            }
            case "import": {
                String msg = hub.courses.importFromText(needStudent(r), r.get("text"));
                return okJson().put("message", msg).toString();
            }
            case "planner": {
                AIResult res = hub.planner.plan(needStudent(r));
                return okJson().putRaw("result", res.toJson()).toString();
            }
            // ---------- Calendar ----------
            case "week": return week(r);
            case "addactivity": {
                hub.calendar.addActivity(needUser(r), r.get("title"), r.get("date"), r.get("start"), r.get("end"),
                    r.get("visibility"), r.get("repeat"), r.get("repeatUntil"));
                return okJson().put("overlap", hub.calendar.getLastOverlap()).toString();   // saved, but tell the user
            }
            case "editactivity": {
                hub.calendar.editActivity(needUser(r), r.get("id"), r.get("title"), r.get("date"), r.get("start"),
                    r.get("end"), r.get("visibility"), r.get("repeat"), r.get("repeatUntil"));
                return okJson().put("overlap", hub.calendar.getLastOverlap()).toString();
            }
            case "deleteactivity": {
                hub.calendar.deleteActivity(needUser(r), r.get("id"));
                return ok();
            }
            // ---------- Résumé ----------
            case "getresume": {
                Student s = needStudent(r);
                try {
                    Resume res = hub.resumes.getResume(s.getId());
                    return okJson().putRaw("resume", res.toJson()).putRaw("checks", checksJson(res)).toString();
                } catch (NotFoundException e) {
                    return okJson().putRaw("resume", "null").putRaw("checks", "[]").toString();
                }
            }
            case "saveresume": {                            // saves, then returns the Résumé check
                Resume res = hub.resumes.saveResume(needStudent(r), r.get("data"));
                return okJson().putRaw("checks", checksJson(res)).put("lines", res.estimateLines()).toString();
            }
            case "polish": {                                // AI rewrites one bullet point
                AIResult res = hub.resumeBuilder.polish(needStudent(r), r.get("bullet"), r.get("context"));
                return okJson().putRaw("result", res.toJson()).toString();
            }
            case "deleteresume": {
                hub.resumes.deleteResume(needStudent(r));
                return ok();
            }
            default:
                return null;
        }
    }

    private String spectrum(Student s) {
        Course[] cs = hub.courses.getCoursesFor(s.getId());
        String[] ci = new String[cs.length];
        for (int i = 0; i < cs.length; i++) {
            ci[i] = cs[i].toJson();
        }
        ClassSession[] ks = hub.courses.getClassesFor(s.getId());
        String[] ki = new String[ks.length];
        for (int i = 0; i < ks.length; i++) {
            ki[i] = ks[i].toJson(hub.courses.courseName(s.getId(), ks[i].getCourseCode()));
        }
        Assignment[] as = hub.courses.getAssignmentsFor(s.getId(), true);
        String[] ai = new String[as.length];
        for (int i = 0; i < as.length; i++) {
            ai[i] = as[i].toJson();
        }
        return okJson().putRaw("courses", JsonBuilder.array(ci, ci.length))
            .putRaw("classes", JsonBuilder.array(ki, ki.length))
            .putRaw("reminder", reminderJson(s))
            .putRaw("assignments", JsonBuilder.array(ai, ai.length)).toString();
    }

    /** The "time for class" reminder (class starting within 15 min or running now), or null. */
    String reminderJson(Student s) {
        ClassSession c = hub.courses.getClassReminder(s.getId(), LocalDateTime.now());
        return c == null ? "null" : c.toJson(hub.courses.courseName(s.getId(), c.getCourseCode()));
    }

    /** The Résumé check as JSON: [{severity, where, message}, ...]. */
    private static String checksJson(Resume res) {
        String[] lines = res.check();
        String[] items = new String[lines.length];
        for (int i = 0; i < lines.length; i++) {
            String[] f = lines[i].split("\\|", 3);
            items[i] = new JsonBuilder().put("severity", f[0]).put("where", f[1]).put("message", f[2]).toString();
        }
        return JsonBuilder.array(items, items.length);
    }

    /** One week of a calendar. Your own: everything. Someone else's: no deadlines, titles only if PUBLIC. */
    private String week(ApiRequest r) throws CampuslyException {
        User viewer = needUser(r);
        String ownerId = r.get("user").isEmpty() ? viewer.getId() : r.get("user");
        User owner = hub.users.findById(ownerId);
        boolean own = owner.getId().equals(viewer.getId());
        LocalDate week = AuthApi.weekParam(r);
        CalendarEntry[] list = hub.calendar.getWeek(owner.getId(), own, week);
        String[] items = new String[list.length];
        for (int i = 0; i < list.length; i++) {
            if (!own) {
                list[i].setOverlapNote("");                 // overlap notes contain titles: owner only
            }
            items[i] = list[i].toJsonFor(viewer);           // polymorphism decides what the viewer may see
        }
        return okJson().put("weekStart", week.toString()).put("own", own).put("ownerName", owner.getDisplayName())
            .put("ownerId", owner.getId()).putRaw("entries", JsonBuilder.array(items, items.length)).toString();
    }
}
