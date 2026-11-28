package manager;

import exception.ArrayFullException;
import exception.InvalidInputException;
import exception.NotFoundException;
import exception.ScheduleConflictException;
import exception.UnauthorizedException;
import java.time.LocalDate;
import model.Assignment;
import model.CalendarEntry;
import model.DeadlineEntry;
import model.PersonalActivity;
import model.TeamActivity;
import model.User;
import util.FileManager;
import util.TextUtil;

/**
 * Calendar entries (CalendarEntry[] + counter, calendar.txt).
 * One array holds PersonalActivity and TeamActivity objects together (polymorphism);
 * DeadlineEntry objects are made from Spectrum assignments when a week is shown.
 */
public class CalendarManager {
    private static final int MAX_ENTRIES = 1000;

    private final CourseManager courses;
    private CalendarEntry[] entries = new CalendarEntry[MAX_ENTRIES];
    private int entryCount = 0;
    private int nextNumber = 1;

    public CalendarManager(CourseManager courses) {
        this.courses = courses;
    }

    public void load() {
        entryCount = 0;
        nextNumber = 1;
        String[] lines = FileManager.readLines(FileManager.CALENDAR_FILE);
        for (int i = 0; i < lines.length; i++) {
            String[] f = TextUtil.fields(lines[i]);
            if (f.length < 11 || entryCount == MAX_ENTRIES) {
                continue;
            }
            CalendarEntry e;
            if (f[2].equals("TEAM")) {
                e = new TeamActivity(f[0], f[1], f[3], f[4], f[5], f[6], f[8]);
            } else {
                e = new PersonalActivity(f[0], f[1], f[3], f[4], f[5], f[6], f[7], f[9], f[10]);
            }
            entries[entryCount] = e;
            entryCount++;
            try {
                int n = Integer.parseInt(f[0].substring(1));
                if (n >= nextNumber) {
                    nextNumber = n + 1;
                }
            } catch (NumberFormatException | StringIndexOutOfBoundsException ex) {
                // unusual ID: ignore
            }
        }
    }

    public void save() {
        String[] lines = new String[entryCount];
        for (int i = 0; i < entryCount; i++) {
            lines[i] = entries[i].toFileLine();
        }
        FileManager.writeLines(FileManager.CALENDAR_FILE, lines, entryCount);
    }

    private String newId() {
        String id = String.format("C%04d", nextNumber);
        nextNumber++;
        return id;
    }

    /** Checks HH:mm format, 06:00–24:00 range and end after start. */
    private static void checkTimes(String start, String end) throws InvalidInputException {
        if (!validTime(start) || !validTime(end)) {
            throw new InvalidInputException("Time must look like 18:30 (24-hour clock).");
        }
        if (CalendarEntry.minutes(end) <= CalendarEntry.minutes(start)) {
            throw new InvalidInputException("End time must be after start time.");
        }
    }

    private static boolean validTime(String t) {
        if (t == null || t.length() != 5 || t.charAt(2) != ':') {
            return false;
        }
        try {
            int h = Integer.parseInt(t.substring(0, 2));
            int m = Integer.parseInt(t.substring(3, 5));
            return h >= 0 && h <= 23 && m >= 0 && m <= 59;
        } catch (NumberFormatException e) {
            return false;
        }
    }

    /**
     * Finds a saved entry of this owner that overlaps the new time on any day it occurs.
     * Repeats are checked for the next 16 weeks (one semester).
     */
    private CalendarEntry findConflict(String ownerId, String ignoreId, String date, String start, String end,
                                       String repeat, String repeatUntil) {
        PersonalActivity probe = new PersonalActivity("probe", ownerId, "", date, start, end, "BUSY", repeat, repeatUntil);
        int s = CalendarEntry.minutes(start), e = CalendarEntry.minutes(end);
        LocalDate first = LocalDate.parse(date);
        int days = repeat.equals("WEEKLY") ? 16 * 7 : 1;
        for (int d = 0; d < days; d++) {
            LocalDate day = first.plusDays(d);
            if (!probe.occursOn(day)) {
                continue;
            }
            for (int i = 0; i < entryCount; i++) {
                CalendarEntry c = entries[i];
                if (!c.getOwnerId().equals(ownerId) || c.getId().equals(ignoreId) || !c.occursOn(day)) {
                    continue;
                }
                if (s < c.getEndMinutes() && c.getStartMinutes() < e) {
                    return c;
                }
            }
        }
        return null;
    }

    private String[] checkActivity(String title, String date, String start, String end, String visibility,
                                   String repeat, String repeatUntil) throws InvalidInputException {
        String t = TextUtil.requireText("Title", title, 60);
        String d = TextUtil.parseDate(date).toString();
        checkTimes(start, end);
        String vis = "PUBLIC".equalsIgnoreCase(visibility) ? "PUBLIC" : "BUSY";
        String rep = "WEEKLY".equalsIgnoreCase(repeat) ? "WEEKLY" : "NONE";
        String until = "";
        if (rep.equals("WEEKLY") && !TextUtil.isBlank(repeatUntil)) {
            LocalDate u = TextUtil.parseDate(repeatUntil);
            if (u.isBefore(LocalDate.parse(d))) {
                throw new InvalidInputException("'Repeat until' must be after the first date.");
            }
            until = u.toString();
        }
        return new String[] { t, d, vis, rep, until };
    }

    /** Adds a personal activity; refuses it if it overlaps another of the owner's activities. */
    public CalendarEntry addActivity(User owner, String title, String date, String start, String end,
                                     String visibility, String repeat, String repeatUntil)
            throws InvalidInputException, ScheduleConflictException, ArrayFullException {
        String[] v = checkActivity(title, date, start, end, visibility, repeat, repeatUntil);
        CalendarEntry clash = findConflict(owner.getId(), "", v[1], start, end, v[3], v[4]);
        if (clash != null) {
            throw new ScheduleConflictException("This overlaps with '" + clash.getTitle() + "' " + clash.getStart()
                + "–" + clash.getEnd() + ".");
        }
        if (entryCount == MAX_ENTRIES) {
            throw new ArrayFullException("The calendar is full (max " + MAX_ENTRIES + " entries).");
        }
        CalendarEntry e = new PersonalActivity(newId(), owner.getId(), v[0], v[1], start, end, v[2], v[3], v[4]);
        entries[entryCount] = e;
        entryCount++;
        save();
        return e;
    }

    private int indexOf(String id) {
        for (int i = 0; i < entryCount; i++) {
            if (entries[i].getId().equalsIgnoreCase(id.trim())) {
                return i;
            }
        }
        return -1;
    }

    private CalendarEntry findEditable(User user, String id) throws NotFoundException, UnauthorizedException {
        int idx = TextUtil.isBlank(id) ? -1 : indexOf(id);
        if (idx == -1) {
            throw new NotFoundException("No calendar entry with ID " + id + ".");
        }
        if (!entries[idx].canEdit(user)) {                 // polymorphism: team events say no
            throw new UnauthorizedException(entries[idx].getType().equals("TEAM")
                ? "Only the team host can edit this event." : "You can only change your own activities.");
        }
        return entries[idx];
    }

    public void editActivity(User user, String id, String title, String date, String start, String end,
                             String visibility, String repeat, String repeatUntil)
            throws NotFoundException, UnauthorizedException, InvalidInputException, ScheduleConflictException {
        CalendarEntry e = findEditable(user, id);
        String[] v = checkActivity(title, date, start, end, visibility, repeat, repeatUntil);
        CalendarEntry clash = findConflict(user.getId(), e.getId(), v[1], start, end, v[3], v[4]);
        if (clash != null) {
            throw new ScheduleConflictException("This overlaps with '" + clash.getTitle() + "' " + clash.getStart()
                + "–" + clash.getEnd() + ".");
        }
        e.update(v[0], v[1], start, end, v[2], v[3], v[4]);
        save();
    }

    public void deleteActivity(User user, String id) throws NotFoundException, UnauthorizedException {
        CalendarEntry e = findEditable(user, id);
        int idx = indexOf(e.getId());
        for (int i = idx; i < entryCount - 1; i++) {
            entries[i] = entries[i + 1];
        }
        entries[entryCount - 1] = null;
        entryCount--;
        save();
    }

    /**
     * Adds the competition day to a member's calendar when the team is confirmed.
     * It is added even if it overlaps (a busy member must not stop the whole team);
     * the return value says whether it overlapped something.
     */
    public boolean addTeamEvent(String ownerId, String title, String date, String start, String end, String teamId)
            throws ArrayFullException {
        boolean clash = findConflict(ownerId, "", date, start, end, "NONE", "") != null;
        if (entryCount == MAX_ENTRIES) {
            throw new ArrayFullException("The calendar is full (max " + MAX_ENTRIES + " entries).");
        }
        entries[entryCount] = new TeamActivity(newId(), ownerId, title, date, start, end, teamId);
        entryCount++;
        save();
        return clash;
    }

    /**
     * Everything one person has in the 7 days from weekStart (Monday), weekly repeats expanded.
     * Deadlines are added only when the viewer is the owner.
     */
    public CalendarEntry[] getWeek(String ownerId, boolean includeDeadlines, LocalDate weekStart) {
        CalendarEntry[] tmp = new CalendarEntry[MAX_ENTRIES];
        int n = 0;
        for (int d = 0; d < 7; d++) {
            LocalDate day = weekStart.plusDays(d);
            for (int i = 0; i < entryCount && n < MAX_ENTRIES; i++) {
                if (entries[i].getOwnerId().equals(ownerId) && entries[i].occursOn(day)) {
                    tmp[n] = entries[i].copyForDate(day.toString());
                    n++;
                }
            }
        }
        if (includeDeadlines) {
            Assignment[] list = courses.getAssignmentsFor(ownerId, false);
            for (int i = 0; i < list.length && n < MAX_ENTRIES; i++) {
                LocalDate due = LocalDate.parse(list[i].getDueDate());
                if (!due.isBefore(weekStart) && due.isBefore(weekStart.plusDays(7))) {
                    tmp[n] = new DeadlineEntry(list[i]);
                    n++;
                }
            }
        }
        CalendarEntry[] result = new CalendarEntry[n];
        for (int i = 0; i < n; i++) {
            result[i] = tmp[i];
        }
        return result;
    }

    /** Monday of the week that contains this date. */
    public static LocalDate mondayOf(LocalDate d) {
        return d.minusDays(d.getDayOfWeek().getValue() - 1);
    }
}
