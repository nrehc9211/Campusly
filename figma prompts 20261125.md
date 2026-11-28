# Figma 设计 prompts（2026-11-25）

用法：一次只贴**一个** prompt 进 Figma 的 AI（Figma Make / First Draft），做好确认后再贴下一个。
prompt 用英文写，因为 Figma 的 AI 用英文效果最好。

**这一批只做：Spectrum、Calendar、Teammate 的新功能。**
- Lost & found、Second-hand market 的设计已经有了，先保留不动。
- 简历、校园助手、Admin、学习计划这些先放着，下一批再做。

每个栏位和错误信息都照 Java backend 写，这样之后转成网页时可以直接对上。

---

## Prompt 1：Spectrum courses & deadlines

```
Design a desktop web screen (1440x1024) for "Campusly", a student service app for Universiti Malaya. Match the existing Campusly style: purple/indigo primary colour, white rounded cards, soft shadows, left sidebar (Dashboard, Teammate finder, Lost & found, Secondhand market, Spectrum courses, Calendar, Résumé builder, Campus assistant, Settings & profile), top search bar, and a floating "Ask Campus AI" button at the bottom right.

Screen title: "Spectrum courses & deadlines". Spectrum is UM's Moodle course site; students type in or import their own data.

Top right buttons: "Import from Spectrum file" (secondary) and "Add course" (primary).

Section 1 – My courses: a grid of course cards. Each card shows course code (e.g. WIX1002), course name, attendance "11 / 12 classes (91.7%)" with a progress bar, and small actions "Update attendance" and "Delete". If attendance is below 80%, the progress bar is red and the card shows a red badge "Below 80% attendance".

Section 2 – Deadlines: a table with columns: assignment title, course code, due date, status chip, actions. Status chip: "5 days left" (purple), "Due today" (orange), "Overdue by 2 days" (red), "Done" (grey). Actions: "Mark done" and "Delete". Above the table: "Add assignment" button and a "Plan my week (AI)" button with a sparkle icon.

Also design these as separate frames:
1. Modal "Add course": fields Course code, Course name, Classes attended, Total classes. Show an inline error example: "Attended classes must be between 0 and the total (12)."
2. Modal "Add assignment": Course (dropdown of my courses), Assignment title, Due date (date picker). Error example: "Date must be in the format YYYY-MM-DD."
3. Success toast after import: "Imported 1 new course and 3 new assignments. Skipped 0 bad lines."
4. Empty state: "No courses yet – add a course or import from Spectrum."
```

---

## Prompt 2：Calendar（新功能）

```
Design a new "Calendar" screen for the same Campusly web app (1440x1024), matching the existing purple/indigo Campusly style, left sidebar (with "Calendar" selected), top search bar and floating "Ask Campus AI" button.

Main frame – "My calendar": a weekly view, Monday to Sunday, 08:00 to 23:00, with "This week" / previous / next controls and an "Add activity" primary button. Three kinds of entries with a colour legend:
- Personal activity (purple block, e.g. "Part-time job 18:00–22:00"),
- Team event (green block with a team icon, e.g. "UM Hackathon 2026 – Team Code Crushers"),
- Assignment deadline (small red all-day marker at the top of the day, e.g. "WIA1002 Lab 5 due").

Also design these frames:
1. Modal "Add activity": Title, Date, Start time, End time, Visibility toggle with two options "Busy only (others see 'Busy')" (default) and "Public (others see the title)". Show two error examples: "End time must be after start time." and a conflict warning "This overlaps with 'Part-time job' 18:00–22:00 on Thu 27 Nov."
2. Popover when clicking an entry: title, date, time, visibility, buttons "Edit" and "Delete". For a team event, show the note "Only the team host can edit this event" instead of the buttons.
3. Frame "Mei's availability" (viewing another student's calendar): the same week view, but their activities appear only as grey "Busy" blocks without titles (Public ones show the title), deadlines are hidden, and a banner says "You can only see when Mei is busy, not what she is doing."
```

---

## Prompt 3：Teammate finder 的新功能

```
Update the "Teammate finder" flow of the Campusly web app (1440x1024), matching the existing purple/indigo style, left sidebar, top search bar and floating "Ask Campus AI" button.

Frame 1 – "Host a team" form: fields Team name, Competition, Description, Skills needed (tag input), Availability, Team size (2–10, including you). The Competition field is a dropdown listing upcoming competitions, each row showing name, date and a badge "Verified" (green) or "Unverified – added by a student" (grey). The last option is "+ Add new competition".

Frame 2 – Modal "Add new competition": Competition name, Date, Organiser, Link (optional). Show an info message example: "This competition already exists – we selected it for you."

Frame 3 – "Team details" (host view): team name, competition with date, status badge, skills needed, members list (host + accepted members with avatars), and a "Join requests" list. Each request row shows applicant name, their skills, a fit score badge (e.g. "Fit 85/100"), their message, and buttons "Accept", "Reject" and "View calendar". At the bottom, a primary button "Confirm team". When no member has been accepted yet, the button is disabled with the hint "Accept at least 1 member first".

Frame 4 – Confirmation dialog: "Confirm team? Pending requests will be declined, and UM Hackathon 2026 (10 Dec) will be added to every member's calendar." Buttons "Cancel" and "Confirm team".

Frame 5 – After confirming: status badge "FORMED", a success toast "Team confirmed. UM Hackathon 2026 was added to 3 members' calendars."

Frame 6 – Team cards in the browse list with status badges: "OPEN" (purple), "FORMED" (green), "CLOSED" (grey).
```

---

---

# 第二批（Prompt 1–3 已经交给 Figma 了）

## Prompt 4：Admin 面板

```
Design the Admin panel for the same Campusly web app (1440x1024), matching the purple/indigo Campusly style. The admin logs in on the normal login page and lands here. The admin has a different left sidebar: Overview, Posts, Users, Campus FAQ, Competitions, Report, AI log, and "Log out" at the bottom. Show an "Admin" badge next to the user name at the top right. No floating AI button on admin screens.

Frame 1 – Overview: stat cards for Students, Open teams, Lost items not returned, Items for sale, Pending join requests, Courses below 80% attendance, Unverified competitions, AI replies today / total. A primary button "Generate report".

Frame 2 – Posts: filter chips All / Team / Lost / Found / Sale, a search box, and a table with columns ID, Type, Title, Posted by, Date, Status, and a red "Delete" action. A confirmation dialog: "Delete post P0004 'Java textbook'? This cannot be undone."

Frame 3 – Users: a table with columns Student ID, Name, Email, Role, Faculty, Status. Status is "Active" (green) or "Locked" (red, with an "Unlock" button). Each row has a "Delete" action; on the admin's own row it is disabled with the tooltip "The Admin account cannot be deleted."

Frame 4 – Campus FAQ: a list of entries, each showing keyword chips (e.g. scholarship, biasiswa) and the answer text, with a "Delete" action. Entries whose answer starts with "[SAMPLE" show an orange "Sample – replace with official UM text" badge. An "Add entry" button opens a modal with Keywords (comma separated) and Answer. Error example: "Give at least one keyword, separated by commas."

Frame 5 – Competitions: a filter "All / Unverified / Verified" and a table with columns Name, Date, Organiser, Added by, Status (Verified green / Unverified grey), and actions "Verify", "Edit", "Delete". Past competitions are shown faded with a "Past" tag.

Frame 6 – Report: a preview card in a monospace font showing the generated report text (users, posts, spectrum, competitions, AI usage), a toast "Report saved to data/report.txt", and a "Download" button.

Frame 7 – AI log: a searchable table with columns Time, User, Feature (chips: Campus assistant, Resume, Study planner, Team fit), and Reply (one-line preview, click to expand).
```

---

## Prompt 5：注册和登入的补充画面

```
Add the missing sign-up and log-in states to the Campusly web app (1440x1024), matching the existing Welcome, Log in and Create account screens and the purple/indigo Campusly style.

Frame 1 – Create account form with fields: Student ID (matric no.), Full name, Email, Password (min 6 characters), Faculty, Skills (tag input, e.g. Java, Figma), Availability (e.g. weekday evenings). Under the form, a small grey note: "Demo project – passwords are stored in plain text. Do not use your real UM password." Show inline error examples: "Please enter a valid email, e.g. name@siswa.um.edu.my or name@gmail.com.", "Password must be at least 6 characters.", "Email is already registered (one account per email).", "Student ID 24000001 already has an account."

Frame 2 – "Verify your email": six separate boxes for a 6-digit code, the text "We sent a 6-digit code to ali@gmail.com", a small demo note "(Demo: no real email is sent – the code is in output/otp_outbox.txt)", a countdown "Code expires in 4:59", a "Resend code" link, and a "Verify" button. Error examples: "Wrong verification code." and "The code has expired. Please request a new code."

Frame 3 – Success: "Account created!" with a check icon and a button "Go to log in".

Frame 4 – Log in with fields "Student ID or email" and "Password". Error states: "No account found for 24009999.", "Wrong password. 2 attempt(s) left.", and a locked state with a red banner "This account is locked after 3 wrong passwords. Ask the Admin to unlock it." No "Forgot password" link.

Frame 5 – A small profile menu at the top right (name, role, "Profile & settings", "Log out") for the student layout.
```

---

## 再下一批（之后再做）
- Lost & found、Second-hand：如果现有设计缺少"只有发帖者才看到的 编辑 / 删除 / 标记已归还 / 标记已售出"按钮，再补一个 prompt。
- 校园助手（多类别问答）、teammate 推荐、简历、学习计划、错误和"AI 不可用"的画面。
