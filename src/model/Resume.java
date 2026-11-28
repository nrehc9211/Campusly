package model;

import util.TextUtil;

/**
 * The information a student types into the resume builder (the AI's input).
 * resumes.txt: studentId|dreamRole|skills|education|experience|projects|template
 * One resume per student. template is SIMPLE or PROFESSIONAL.
 */
public class Resume {
    private String studentId;
    private String dreamRole;
    private String skills;
    private String education;
    private String experience;
    private String projects;
    private String template;

    public Resume(String studentId, String dreamRole, String skills, String education,
                  String experience, String projects, String template) {
        this.studentId = studentId;
        this.dreamRole = dreamRole;
        this.skills = skills;
        this.education = education;
        this.experience = experience;
        this.projects = projects;
        this.template = template;
    }

    public String toFileLine() {
        return TextUtil.join(studentId, dreamRole, skills, education, experience, projects, template);
    }

    public String getDetails() {
        return "Dream role : " + dreamRole
            + "\nSkills     : " + skills
            + "\nEducation  : " + education
            + "\nExperience : " + (experience.isEmpty() ? "-" : experience)
            + "\nProjects   : " + (projects.isEmpty() ? "-" : projects)
            + "\nTemplate   : " + template;
    }

    public String getStudentId() { return studentId; }
    public String getDreamRole() { return dreamRole; }
    public String getSkills() { return skills; }
    public String getEducation() { return education; }
    public String getExperience() { return experience; }
    public String getProjects() { return projects; }
    public String getTemplate() { return template; }

    public String toJson() {
        return new util.JsonBuilder().put("dreamRole", dreamRole).put("skills", skills).put("education", education)
            .put("experience", experience).put("projects", projects).put("template", template).toString();
    }
}
