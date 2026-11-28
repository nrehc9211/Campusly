package api;

import app.ServiceHub;
import exception.CampuslyException;
import exception.NotFoundException;
import java.time.LocalDate;
import model.AIResult;
import model.Assignment;
import model.CalendarEntry;
import model.Course;
import model.Student;
import model.User;
import util.JsonBuilder;

/**
 * /api/spectrum/..., /api/calendar/... and /api/resume/...
 * Courses, attendance, deadlines, Spectrum import, AI study planner,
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
                hub.courses.addCourse(needStudent(r), r.get("code"), r.get("name"),
                    r.getInt("attended", "Classes attended"), r.getInt("total", "Total classes"));
                return ok();
            }
            case "attendance": {
                hub.courses.updateAttendance(needStudent(r), r.get("code"),
                    r.getInt("attended", "Classes attended"), r.getInt("total", "Total classes"));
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
                return ok();
            }
            case "editactivity": {
                hub.calendar.editActivity(needUser(r), r.get("id"), r.get("title"), r.get("date"), r.get("start"),
                    r.get("end"), r.get("visibility"), r.get("repeat"), r.get("repeatUntil"));
                return ok();
            }
            case "deleteactivity": {
                hub.calendar.deleteActivity(needUser(r), r.get("id"));
                return ok();
            }
            // ---------- Résumé ----------
            case "getresume": {
                Student s = needStudent(r);
                try {
                    return okJson().putRaw("resume", hub.resumes.getResume(s.getId()).toJson()).toString();
                } catch (NotFoundException e) {
                    return okJson().putRaw("resume", "null").toString();
                }
            }
            case "saveresume": {
                hub.resumes.saveResume(needStudent(r), r.get("dreamRole"), r.get("skills"), r.get("education"),
                    r.get("experience"), r.get("projects"), r.get("template"));
                return ok();
            }
            case "generate": {
                AIResult res = hub.resumeBuilder.generate(needStudent(r));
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
        Assignment[] as = hub.courses.getAssignmentsFor(s.getId(), true);
        String[] ai = new String[as.length];
        for (int i = 0; i < as.length; i++) {
            ai[i] = as[i].toJson();
        }
        return okJson().putRaw("courses", JsonBuilder.array(ci, ci.length))
            .putRaw("assignments", JsonBuilder.array(ai, ai.length)).toString();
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
            items[i] = list[i].toJsonFor(viewer);           // polymorphism decides what the viewer may see
        }
        return okJson().put("weekStart", week.toString()).put("own", own).put("ownerName", owner.getDisplayName())
            .put("ownerId", owner.getId()).putRaw("entries", JsonBuilder.array(items, items.length)).toString();
    }
}
