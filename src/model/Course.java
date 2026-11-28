package model;

import util.TextUtil;

/**
 * One course a student takes, with attendance.
 * courses.txt: studentId|code|name|attended|total
 */
public class Course {
    public static final double MIN_ATTENDANCE = 80.0;   // below this we show a warning

    private String studentId;
    private String code;
    private String name;
    private int attended;
    private int total;

    public Course(String studentId, String code, String name, int attended, int total) {
        this.studentId = studentId;
        this.code = code;
        this.name = name;
        this.attended = attended;
        this.total = total;
    }

    /** Attendance in percent. No classes yet counts as 100%. */
    public double getAttendancePercent() {
        if (total == 0) {
            return 100.0;
        }
        return attended * 100.0 / total;
    }

    public boolean isLowAttendance() {
        return getAttendancePercent() < MIN_ATTENDANCE;
    }

    public String toFileLine() {
        return TextUtil.join(studentId, code, name, String.valueOf(attended), String.valueOf(total));
    }

    public String getSummary() {
        String s = code + " " + name + " | attendance " + attended + "/" + total
            + " (" + String.format("%.1f", getAttendancePercent()) + "%)";
        if (isLowAttendance()) {
            s += "  << WARNING: below 80%";
        }
        return s;
    }

    public void setAttendance(int attended, int total) {
        this.attended = attended;
        this.total = total;
    }

    public String getStudentId() { return studentId; }
    public String getCode() { return code; }
    public String getName() { return name; }
    public int getAttended() { return attended; }
    public int getTotal() { return total; }

    public String toJson() {
        return new util.JsonBuilder().put("code", code).put("name", name).put("attended", attended)
            .put("total", total).put("percent", Math.round(getAttendancePercent() * 10) / 10.0)
            .put("low", isLowAttendance()).toString();
    }
}
