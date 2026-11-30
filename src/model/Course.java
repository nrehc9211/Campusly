package model;

import util.JsonBuilder;
import util.TextUtil;

/**
 * One course a student takes (e.g. WIX1002 Fundamentals of Programming).
 * Its weekly class times are ClassSession objects with the same code.
 * courses.txt: studentId|code|name
 * (Older lines with attendance numbers at the end still load; the extra fields are ignored.)
 */
public class Course {
    private String studentId;
    private String code;
    private String name;

    public Course(String studentId, String code, String name) {
        this.studentId = studentId;
        this.code = code;
        this.name = name;
    }

    public String toFileLine() {
        return TextUtil.join(studentId, code, name);
    }

    public String getSummary() {
        return code + " " + name;
    }

    public String getStudentId() { return studentId; }
    public String getCode() { return code; }
    public String getName() { return name; }

    public void setName(String name) { this.name = name; }

    public String toJson() {
        return new JsonBuilder().put("code", code).put("name", name).toString();
    }
}
