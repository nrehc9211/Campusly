# Campusly – Student Service Hub (UM FOP Hackathon, Track 2)

Java backend (no Collections: plain arrays + counters, data in .txt files) and a web GUI
(HTML/CSS/JavaScript) that sends **every** action to the Java backend.

## UN Sustainable Development Goal
**SDG 4 - Quality Education.** Campusly helps students stay in education and do well in it: one place for courses, attendance warnings
(below 80%) and deadlines, an AI study planner, answers about UM from 310 prepared questions, a resume builder for the first job
(target 4.4, skills for employment) and a teammate finder that matches students by skills, for students of every faculty (target 4.3).

## How to run
Needs only a JDK (17 or newer).

- Windows: double-click `run.bat` → the browser opens **http://localhost:8080**
- Mac/Linux: `sh run.sh`, then open http://localhost:8080
- NetBeans: File > Open Project, choose this folder, then press Run (the folder has an `nbproject`)
- VS Code: open this folder, then Run > "Campusly"

**Two ways to use it, at the same time:** the website (GUI), and a text menu that reads input with `Scanner` in the window
where Campusly was started. Both use the same Java managers and txt files. In the text menu type a number and press Enter;
`0` goes back, logs out or stops Campusly.

Always run from this folder (the program reads `data/` and `web/` from here). Stop the server with Ctrl+C.

Demo accounts (passwords are plain text for the assignment only – never use a real UM password):

| Role | Login | Password |
|---|---|---|
| Admin | `admin` | `admin123` |
| Student Ali Tan (member of LoopLab, has Spectrum data) | `24000001` or `ali@siswa.um.edu.my` | `pass123` |
| Student Mei Lim (hosts LoopLab, has a pending request) | `24000002` or `mei.lim@gmail.com` | `pass123` |
| Other students | `24000003` … `24000008` | `pass123` |

## AI setup (ILMU)
Easiest: log in, press **Enter API key** at the top and paste your own ILMU key. Java tests it and saves it in `config.txt` (git-ignored; never submit this file) as `USER_KEY_<userId>=...`, and reads it from there. It is used with `https://api.ilmu.ai/v1` and the GLM 5.3 model `ilmu-glm-5.3-flash`. Or set one shared key for everybody:

1. Open `config.txt` (copy `config.example.txt` if it is missing).
2. Paste your ILMU key: `API_KEY=sk-...` (keep `AI_PROVIDER=ilmu`).
3. If your ILMU plan only covers coding models, set `AI_MODEL=ilmu-glm-5.3-flash`.
4. Restart the program. Without a key (or without internet) every AI feature still works with a Java fallback.

`config.txt` is in `.gitignore`. Never upload it or put the key in the source code.

## How the frontend talks to the backend
```
browser (web/app.js) --fetch /api/<group>/<action>--> app.HttpApiServer (JDK HttpServer)
   --> api.*Api (ApiHandler subclasses) --> manager.* (business rules, arrays) --> util.FileManager --> data/*.txt
```
Errors are our own exceptions; the server returns `{"ok":false,"type":"InvalidInputException","error":"..."}`
and the page shows the exception name and message.

## Packages
| Package | What is inside |
|---|---|
| `model` | `User` → `Student`, `Admin`; `Post` → `TeamPost`, `LostFoundPost`, `SecondHandPost`; `CalendarEntry` → `PersonalActivity`, `TeamActivity`, `DeadlineEntry`, `ClassEntry`; `ResumeEntry` → `EducationEntry`, `ExperienceEntry`, `ProjectEntry`, `SkillGroup`; `Event`, `JoinRequest`, `Resume`, `Course`, `ClassSession`, `Assignment`, `FaqEntry`, `ChatMessage`, `TeamFit`, `AIResult` |
| `manager` | arrays + counters + business rules: `UserManager`, `PostManager`, `TeamManager`, `EventManager`, `CalendarManager`, `AvailabilityCalculator`, `CourseManager`, `ResumeManager`, `FaqManager`, `ChatHistoryManager`, `PhotoManager`, `OtpService`, `ReportGenerator` |
| `ai` | `AIHelper` (the only class that calls the AI), `PromptGuard`, `AILogger`, `CampusAssistant`, `ResumeBuilder`, `StudyPlanner`, `TeamFitAssistant` |
| `api` | `ApiHandler` → `AuthApi`, `TeamApi`, `PostApi`, `StudyApi`, `HomeApi`, `AdminApi`; `ApiRequest`, `SessionManager` |
| `console` | text menu with `Scanner`: `TextMenu` → `WelcomeMenu`, `StudentMenu`, `TeamMenu`, `PostMenu`, `CourseMenu`, `CalendarMenu`, `ResumeMenu`, `ProfileMenu`, `AdminMenu`; `Console` |
| `exception` | `CampuslyException` and its subclasses |
| `util` | `FileManager`, `TextUtil`, `Config`, `JsonUtil`, `JsonBuilder` |
| `app` | `Main`, `ServiceHub` (creates and loads everything), `HttpApiServer` |

Inheritance hierarchies: `User`, `Post`, `CalendarEntry`, `ResumeEntry`, `FaqEntry`, `TextMenu`, `ApiHandler`, `CampuslyException`.

## Data files (`data/`)
Fields are separated by `|`. Inside a field, `|` is saved as `\p`, a new line as `\n`, and `\` as `\\`. Lines starting with `#` are comments.

| File | Format |
|---|---|
| `campus_guide.txt` | `number\|section\|question\|answer` (310 built-in questions, read only) |
| `tickets.txt` | `id\|userId\|question\|status\|created\|answer\|answeredOn` |
| `users.txt` | `ROLE\|userId\|studentId\|name\|email\|password\|university\|faculty\|courseYear\|skills\|availability\|experience\|honours` |
| `posts.txt` (team) | `TEAM\|id\|ownerId\|name\|description\|OPEN/FORMED/CLOSED\|date\|category\|eventId\|skills\|availability\|maxMembers\|members` |
| `posts.txt` (lost/found) | `LOST or FOUND\|id\|ownerId\|title\|description\|OPEN/RETURNED\|date\|category\|location\|dateFound\|photo` |
| `posts.txt` (sale) | `SALE\|id\|ownerId\|title\|description\|AVAILABLE/SOLD\|date\|price\|condition\|category\|pickupLocation\|photo` |
| `join_requests.txt` | `id\|teamId\|userId\|message\|PENDING/ACCEPTED/REJECTED\|date` |
| `events.txt` | `id\|name\|date\|organiser\|details\|link\|VERIFIED/UNVERIFIED\|createdBy` |
| `calendar.txt` | `id\|ownerId\|PERSONAL/TEAM\|title\|date\|start\|end\|PUBLIC/BUSY\|teamId\|NONE/WEEKLY\|repeatUntil` |
| `courses.txt` | `userId\|code\|name\|attended\|total` |
| `assignments.txt` | `id\|userId\|courseCode\|title\|YYYY-MM-DD\|DONE/NOT_DONE` |
| `resumes.txt` | `userId\|fullName\|email\|phone\|location\|linkedin\|website\|updatedAt` (Harvard résumé header) |
| `resume_entries.txt` | `userId\|EDU/EXP/PROJ/SKILL\|a\|b\|c\|d\|start\|end\|bullets` |
| `classes.txt` | `id\|userId\|courseCode\|LECTURE/TUTORIAL/LAB/OTHER\|MON..SUN\|start\|end\|location\|ONLINE/OFFLINE` (weekly timetable) |
| `chat_history.txt` | `userId\|time\|USER/AI\|text` |
| `campus_info.txt` | `keyword1,keyword2\|answer` |
| `banned_words.txt` | one word or phrase per line |
| `ai_log.txt` | `yyyy-MM-dd HH:mm:ss\|userId\|feature\|reply` |
| `report.txt` | free text, made by the Admin |
| `spectrum_import.txt` | sample lines for the Spectrum import |

Other files: `uploads/` (photos, only the file name is in posts.txt), `output/otp_outbox.txt` (simulated emails), `output/resume_<id>.txt` (plain-text copy of each saved résumé), `config.txt` (API key).

## Tests
`test/BackendTest.java` checks every rule and every custom exception and that data reloads after a restart.
Run it in a **copy** of the project folder because it changes the data files.

**Before submission:** replace the `[SAMPLE]` answers in `campus_info.txt` with text copied from official UM pages.
