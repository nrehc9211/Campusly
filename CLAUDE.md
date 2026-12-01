# Campusly – Student Service Hub (UM FOP Hackathon Project)

Project brief for Claude Code. Read this whole file before writing code. Items marked **(proposal)** are suggestions the team has not locked yet; everything else comes from the official rules or decisions already made.

## 1. Context

- Course: Fundamentals of Programming (FOP), Universiti Malaya, FCSIT. Group hackathon project.
- Track: **Track 2 – Campus Life & Student Services**. (Template example: Campus Services Assistant; example AI feature: answer questions about campus services.)
- Project (our own proposal): **Student Service Hub**, UI brand name **Campusly**.
- Team: 3 people. **Deadline: 10 December 2026, 11 pm (hackathon portal and Spectrum).** Today is about 23 November 2026, so there are roughly 8 days.
- Submission: one `.zip` named `G??_T2_StudentServiceHub.zip` (group number to be filled in) containing the full source (Java backend + frontend), all data `.txt` files and short run instructions. Plus a project report (the official template, as .docx or .pdf) and a 5–7 minute video.

## 2. Hard rules (official template, Part A) — never break these

1. **Backend: Java only.** All logic (classes, business rules, data storage, file I/O, exceptions) must be written in Java.
2. **Frontend: any tool, GUI is required.** A console-only program is NOT accepted. The frontend must use the Java backend for ALL processing. The report and video must explain how the two are connected.
3. **No Java Collections.** ArrayList, LinkedList, HashMap, or any class from `java.util.*` Collections Framework must NOT be used to store objects.
4. **Plain arrays only**, e.g. `Student[]`, `Course[]`, `Post[]`, each with a **separate `int` counter**. Searching, adding, deleting, sorting are done by hand with loops. (Be careful: do not use `Arrays.asList`, `List`, `Map`, `Set`. Avoid `Arrays.sort` on object arrays to be safe; write the sort loop by hand. `String.split` returning `String[]` is fine.)
5. **Inheritance and polymorphism (mandatory):** at least one hierarchy, e.g. abstract parent with subclasses that override methods.
6. **Custom exceptions (mandatory):** design our own exception classes for invalid situations, throw and catch them correctly.
7. **File I/O:** all data saved to `.txt` files and reloaded correctly when the program restarts. Document every file format.
8. **Clear design:** users, screens and business rules must be defined, and every planned feature must work. A well-designed GUI earns more marks, but working features matter most.
9. **AI feature** that fits the track is required.

### Older rules from the first brief (not repeated in the new template; the team will keep following them unless the lecturer says otherwise)

- At least 10 Java classes.
- All AI requests go through one class `AIHelper` with `String ask(String prompt)`.
- `AIHelper` uses `java.net.HttpURLConnection`; JSON is built and parsed with `String` methods (`indexOf`, `substring`), no external JSON library.
- API key is read from `config.txt`. The real key must NOT be in source code or in GitHub. Provide setup instructions for the evaluator.
- If key or internet is missing, `AIHelper` throws `AIServiceException`. Callers catch it, show a clear fallback message, and the rest of the program keeps working.
- Every AI reply shown to a user is appended to `ai_log.txt`.
- Comment each class and key method, use clear names and consistent indentation.

## 3. Product: features and users

### Roles
- **Student**: registers with a university email (one account per email), logs in, uses all features, only edits or deletes their own posts.
- **Admin**: one preset account in `users.txt`. Can view/delete any post, view all users, manage campus FAQ entries, generate a report (saved to `report.txt`), view the AI log.

### Features (each must support add, search, delete where relevant, and persist to txt)
1. **Teammate finder**: post/host a team (event, skills needed, availability), browse and filter teams, request to join. "Teammate fit" summary: Java computes skill overlap and availability match, AI only words the explanation.
2. **Lost & found**: report lost/found item (title, category, location, description, optional photo), search/filter by keyword, location, status; claim dialog; mark as returned. Only the poster can edit/delete.
3. **Second-hand market**: list an item (title, price, condition, photo), browse/search, contact seller dialog, mark as sold. Only the seller can edit/delete.
4. **Résumé builder (AI)**: user fills dream role, skills, education, experience; AI generates a clean résumé (Simple/Professional template; originally "Harvard style": concise, action verbs). Preview shown on page, can be saved to a txt. UI note: "No achievements are invented."
5. **Campus assistant (AI)**: chat box answering campus questions from our own data (see section 5).
6. **Spectrum courses & deadlines**: courses, assignment deadlines, attendance percentage with a warning below 80%. Spectrum is UM's Moodle-based course site. See section 6.
7. **AI study planner (AI)**: from the deadlines, generate this week's study plan.
8. **Profile & settings**, **Dashboard**, **Login / Create account / Welcome**.

Nice-to-have only if time remains: AI "Why this person?" in teammate list, AI lost-and-found matching, AI second-hand title/price suggestion. Anything not finished goes into the report's "future improvements".

## 4. Frontend design (already done in Figma)

- Figma file key: `qa2pKikmOyMg2bA3Zopa0t` ("CHEW SIAN CHERN's team library", page "Page 1"). Prototype link: https://www.figma.com/proto/qa2pKikmOyMg2bA3Zopa0t/CHEW-SIAN-CHERN-s-team-library?node-id=3316-169&starting-point-node-id=3316%3A139
- 28 screens at 1440x1024, brand "Campusly", left sidebar (Dashboard, Teammate finder, Lost & found, Secondhand market, Résumé builder, Campus assistant, Settings & profile), top search bar, floating "Ask Campus AI" button, purple/indigo style.
- Main screen node ids: 01 Welcome `3316:92`, 02 Log in `3316:96`, 03 Create account `3316:100`, 04 Dashboard `3316:104`, 05 Profile & settings `3316:109`, 06 Teammate finder `3316:114`, 07 Host a team `3316:119`, 08 Team details `3316:124`, 09 Teammate fit assistant `3316:129`, 10 Request sent `3316:134`, 11 Lost & found `3316:139`, 12 Found item details `3316:144`, 13 Report an item `3316:149`, 14 Secondhand market `3316:154`, 15 Item details `3316:159`, 16 Sell an item `3316:164`, 17 Résumé builder `3316:169`, 18 Campus assistant `3316:174`, 19 Generated résumé `3316:1705`. Screens 20–28 and the Claim / Seller / Export / Found contact dialogs are variants of these (more teams, items, published states).
- Because the design is web-style, the frontend should be **plain HTML/CSS/JavaScript** served to the browser, with all processing in Java.
- **Missing from the design and still to be designed:** Spectrum page (courses, deadlines, attendance), Study planner view, Admin screens (posts, users, campus FAQ, report, AI log), and error/empty/"AI unavailable" states for every form.
- Suggested design tweaks: split the top search box (search current page only; AI only via the floating button and Campus assistant page), drop the "Light" theme toggle, add FAQ topic chips (scholarship, hostel, exam dates) to the assistant's "What can I help with?" panel.
- Photos: store the image file in an `uploads/` folder and only the file name in the txt record, or use category icons as placeholders.

## 5. AI design

### Campus assistant (retrieval first, AI second)
The AI does not know UM details, so it must only answer from our own data.
1. `campus_info.txt` holds 10–30 entries: `keywords|answer`. Content must be copied from official UM pages, not invented.
2. Loaded into `FaqEntry[] entries` + `int entryCount`.
3. User question → Java finds the 1–3 best entries by keyword match (loop).
4. Prompt = fixed system instruction written by the backend + matched entries + question. Instruction: "Answer only from the information below. If it is not there, say you do not know."
5. No matching entry → reply "I don't have information on that, please contact the Student Affairs office" without calling AI (throw/catch `NoInfoFoundException`).
6. AI unavailable → show the matched entry text directly, so the chat still works.
7. Admin can add/delete FAQ entries from the web UI.

### Request limits (Java backend)
- Reject empty input or input longer than 300 characters (`InvalidInputException`); required résumé fields are validated too.
- `banned_words.txt` loaded into `String[]` + counter; reject matches.
- Fixed prompt prefix added by the backend; users cannot change it.
- Max N AI requests per user per day.
- This is basic protection and can be bypassed; mention it in the report.

### Other AI features
- Résumé generation and study planner: backend builds the prompt from the user's saved data, calls `AIHelper.ask`, returns text to the frontend, writes to `ai_log.txt`. AI key must never reach the browser.

## 6. Spectrum (UM course site)
- Spectrum is Moodle-based. A student may be able to create a web service token under Preferences → Security keys, but this requires the admin to have enabled it. **Not confirmed for UM** (team must check).
- **Fallback (must work for the evaluator):** import mode. Student pastes courses and deadlines into `spectrum_import.txt` or enters them in the UI; the program reads them. Attendance is entered by the student.
- If a token works, optionally sync via `HttpURLConnection` (token in `config.txt`, never in GitHub). This is a bonus, not required. Never ask users for their UM password.

## 7. Backend–frontend connection **(proposal)**
- Run a small HTTP server in Java using only the JDK (`com.sun.net.httpserver.HttpServer`), no frameworks, so everything stays plain Java. It serves the static HTML/CSS/JS and exposes simple endpoints (login, register, posts, search, resume, assistant, admin…). The browser calls them with `fetch`; every action is handled by Java classes that use arrays and txt files. JSON responses are built with `String` methods.
- Alternative if the team prefers: Java Swing/JavaFX, but it cannot reproduce the Figma design well.
- Document this connection in the report (section 3.5) and the video.

## 8. Class design **(proposal; adjust freely, minimum 10 classes)**
- `User` (abstract) → `Student`, `Admin` (override e.g. `getMenu()` / `getPermissions()`).
- `Post` (abstract) → `TeamPost`, `LostFoundPost`, `SecondHandPost` (override `toFileLine()`, `getSummary()`, `matches(keyword)`).
- `Resume`, `Course`, `Assignment`, `FaqEntry`.
- Managers holding the arrays and counters: `UserManager`, `PostManager`, `CourseManager`, `FaqManager`.
- `FileManager` (read/write txt), `AIHelper`, `ReportGenerator`, `HttpApiServer` (endpoints), `Main`.
- Exceptions: `AIServiceException` (required), `InvalidInputException`, `NoInfoFoundException`, `LoginFailedException`, `DuplicateAccountException`, `ArrayFullException`.

## 9. Data files **(proposal; formats must be documented in the report)**
| File | Purpose | Example line |
|---|---|---|
| `users.txt` | accounts | `2024001|Ali|pass123|STUDENT|FSKTM|Java,Python|weekday evenings` |
| `posts.txt` | team, lost/found, second-hand posts | `LOST|P001|2024001|Scientific calculator|Engineering block|...|OPEN|calc.jpg` |
| `resumes.txt` | saved résumé data | `2024001|UI/UX Intern|Figma,React|...` |
| `spectrum_import.txt` | courses, deadlines, attendance | `WIA1002|Data Structures|Assignment 1|2026-12-05|attended 10/12` |
| `campus_info.txt` | FAQ entries | `scholarship,biasiswa|answer text` |
| `banned_words.txt` | blocked words | one word per line |
| `config.txt` | API key, optional Spectrum token (**git-ignored**, provide `config.example.txt`) | `API_KEY=...` |
| `ai_log.txt` | every AI reply shown to a user | `timestamp|userId|feature|reply` |
| `report.txt` | Admin-generated report | free text |

Passwords are stored in plain text for the assignment only; state this in the README and tell testers not to use real UM passwords.

## 10. Report and video checklist
- **Report (template sections):** 1 Introduction (1.1 overview, 1.2 3–5 objectives, 1.3 scope and user roles + main business rules); 2 System design (2.1 UML class diagram image, 2.2 class table, 2.3 inheritance and polymorphism, 2.4 data files table with example lines); 3 Implementation (3.1 arrays without Collections + code snippet, 3.2 key methods and business rules, 3.3 custom exceptions table: exception / when thrown / where caught, 3.4 file I/O, 3.5 frontend and connection to backend, 3.6 AI feature with example input and output); 4 Screenshots (each feature, custom exception errors, generated files, data reload after restart); 5 Requirements checklist (8 items with evidence); 6 Challenges; 7 Conclusion; 8 Individual contribution (3 members; the template has 4 rows); 9 References (APA). Cover page: title, track, group, lecturer, backend Java, frontend tool, date, video link, member table.
- **Video (5–7 min), every member presents:** introduction; code explanation (classes, inheritance, arrays vs ArrayList, exceptions, file I/O); implementation (key methods, business rules, AI, frontend-backend connection); live demo of every main feature; show output files and data reloading after restart; enter invalid input on purpose and show each custom exception caught; each member explains their part. Video format/platform still to be confirmed.

## 11. Suggested plan
1. **Day 1:** lock class list, txt formats and the screen list (this file is the draft). Quick wireframes for the missing screens.
2. **Days 2–5:** build and test the Java backend with a simple `main` first (arrays, counters, exceptions, file I/O, AI helper with fallback).
3. **Days 5–7:** HTML frontend from the Figma screens, wired to the Java endpoints.
4. **Day 8:** testing, report, record video. Keep the evaluator-friendly fallback paths working (no API key, no Spectrum token, no internet).

## 12. Open questions for the team / lecturer
- Do the older AI rules (AIHelper, config.txt, ai_log.txt, 10+ classes) still apply? Assume yes for now.
- Video format/platform.
- Do résumé and study planner count as a fitting AI feature? The campus assistant covers the template's example.
- Does UM Spectrum allow student tokens?
- Is a JDK-only HTTP server acceptable as the backend-to-frontend bridge, or must the connection be something else?

## 13. Working rules for Claude Code
- Never use Collections or databases; arrays plus counters and txt files only.
- Never put API keys, tokens or real passwords in code or commits; keep `config.txt` in `.gitignore`.
- Comment every class and key method; keep names clear and indentation consistent.
- Make sure the project compiles and runs from a fresh clone with only a JDK, and that it keeps working when AI is unavailable.
- Build in small steps and test each feature before moving on.

## 14. Current status (updated 2026-11-26)
- Backend + JDK HttpServer + web GUI (web/index.html, app.css, app.js) are built and tested (test/BackendTest.java: 81 passed). ConsoleDemo was removed. Run with run.bat → http://localhost:8080.
- The plan being followed is `plan 20261126 build.md`; Figma review notes are in the `figma prompt *.md` files.
- Still to do: real ILMU key test, replace `[SAMPLE]` answers in campus_info.txt with official UM text, report and video.
- Backend reference: `backend detail.md` (renamed from `plan 0311pm 20261125 plus AI.md` on 2026-11-28). Its section A is the current backend (data files, API key/config, AI, endpoints). UI reference: `ui ux design prompt.md`. Whenever the UI/UX design changes, update `backend detail.md` (section B log). The AI provider is ILMU (OpenAI-compatible), not Gemini.
- Decision 2026-11-25: **no daily AI request limit** (overrides "Max N AI requests per user per day" in section 5). Keep the code but set `AI_DAILY_LIMIT=0` (0 = unlimited).
- Decisions 2026-11-25: calendar feature, team confirmed by host, user-added competitions (events.txt), `ScheduleConflictException`. Details are in the plan file.
- Talk to the user in Chinese and explain the code after each change.
- `C:\WIX1002-FOP\exercise2026` is the course syllabus: read only, never modify.
