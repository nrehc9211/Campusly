# Figma 修改 prompt（2026-11-26）

我检查了整个 Figma 文件，把现有画面跟 Java backend 和 plan 对照，列出所有缺少或不对的地方，写成**一个** prompt。
（旧的 `figma prompts 20261125.md` 不用管了。）

如果 Figma 的 AI 一次处理不了这么长，就按 PART A、B、C… 分开贴，每次贴一个 PART。

---

```
Update the existing "Campusly" student service web app design (1440x1024 desktop frames) for Universiti Malaya. Keep the current purple/indigo style, fonts, cards, left sidebar and floating "Ask Campus AI" button. Change only what is listed below. Use realistic sample data: students "Ali Tan" (24000001) and "Mei Lim" (24000002), competition "UM Hackathon 2026" on 10 Dec 2026.

PART A – Fix all existing screens
1. Keep the "Light" theme toggle in the top bar. Show its two states ("Light" with a sun icon, "Dark" with a moon icon) and add one dark-mode version of the Dashboard as a reference for the dark theme colours.
2. Make every student screen use the same sidebar: Dashboard, Teammate finder, Lost & found, Secondhand market, Spectrum courses, Calendar, Résumé builder, Campus assistant, Settings & profile. (Screens 19–28 are still missing Spectrum courses and Calendar.)
3. Calendar screens: change "24–30 November 2025" to "24–30 November 2026".
4. Top-right user menu (click "Alex Tan ⌄"): dropdown with name, "Student" role, "Profile & settings", "Log out".

PART B – Log in and Create account
1. Log in: change the first field label to "Email or student ID" (student ID works once it is added in the profile). Add a small grey note: "Demo project – do not use your real UM password." Add frames for the error states: "No account found for 24009999.", "Wrong password. 2 attempt(s) left.", and a locked state with a red banner "This account is locked after 3 wrong passwords. Ask the Admin to unlock it." The same log-in page is used by the Admin.
2. Create account: keep it short – Email, Password (min 6), Confirm password, and the existing "Email verification code" row with "Send code". Change the helper text "University email keeps our community student-only" to "Any valid email works, e.g. name@siswa.um.edu.my or name@gmail.com." Add the note "(Demo: no real email is sent – the code is in output/otp_outbox.txt)". Add error frames: "Please enter a valid email.", "Passwords do not match.", "Email is already registered (one account per email).", "Wrong verification code.", "The code has expired. Please request a new code." After success, go straight to a "Complete your profile" screen (see 3).
3. Profile & settings (the student's portfolio): this is where the details live. Fields: Full name, Student ID (matric no., private), University, Faculty, Course / year, Skills (tags), Availability (e.g. weekday evenings), Experience, Honours & awards, plus a "Change password" section (current password, new password) and "Log out". Add a "Complete your profile" version shown right after sign-up, with a progress bar (e.g. "Profile 40% complete") and the message "Add your name, student ID, skills and availability to host or join a team." Error example: "Student ID 24000001 is already used by another account."
4. When a student without a completed profile clicks "Host a team" or "Request to join", show a dialog: "Complete your profile first – teammates need to see your skills and availability." with a button "Complete profile".

PART C – Teammate finder
1. Host a team form: fields Team name, Competition, About the idea, Skills needed (tags), Availability (e.g. weekday evenings), Team size (2–10, including you). Remove "Contact email" and "Time commitment". Competition is a dropdown of upcoming competitions; each row shows name, date and a badge "Verified" (green) or "Unverified – added by a student" (grey). The last option "+ Add new competition" opens a modal with Competition name, Date, Organiser, Link (optional) and an info message example "This competition already exists – we selected it for you."
2. Team details – host view (new frame, the host is looking at their own team "LoopLab"): members list (host + accepted members), and a "Join requests" list. Each request row: applicant name, skills, fit score badge (e.g. "Fit 85/100"), their message, buttons "Accept", "Reject", "View calendar". At the bottom a primary button "Confirm team", disabled with the hint "Accept at least 1 member first" when nobody is accepted. Also buttons "Close team" and "Delete team".
3. Confirm dialog: "Confirm team? Pending requests will be declined, and UM Hackathon 2026 (10 Dec) will be added to every member's calendar." After confirming: status badge "FORMED" and toast "Team confirmed. UM Hackathon 2026 was added to 3 members' calendars."
4. Team cards and team details show a status badge: OPEN (purple), FORMED (green), CLOSED (grey).
5. "My requests" panel on the Teammate finder page: my sent requests with status PENDING / ACCEPTED / REJECTED.
6. "Find my fit" result: the top 3 recommended teams, each with a fit score, matched skills, missing skills, and one sentence from the AI explaining why.

PART D – Lost & found and Secondhand market (owner actions)
1. Report an item form: fields Item title, Report type (Lost / Found), Category (Electronics, Card, Bottle, Book, Clothing, Other), Location, Description, optional photo. Remove "Contact email" (the poster's account email is used).
2. Item details – owner view (new frames, one for lost & found and one for the market): the poster sees "Edit", "Delete" and "Mark as returned" (lost & found) or "Mark as sold" (market) instead of "This might be mine" / "Contact seller". Status badges: OPEN / RETURNED and AVAILABLE / SOLD.
3. Claim / contact dialog: shows the poster's name and email. Error example inside the dialog: "This is your own post." and "This item is already RETURNED."
4. "My posts" tab on both pages, listing only my own posts.

PART E – Dashboard, AI screens, Admin
1. Dashboard: add three cards: "Deadlines in the next 7 days" (list from Spectrum with days left), "Attendance warning" (courses below 80% in red), and "Pending requests for my teams".
2. Study planner result (new frame, opened from "Plan my week (AI)" on the Spectrum page): a 7-day plan, one row per day (e.g. "Tue 25 Nov – work on WIA1002 Lab 5, due 28 Nov"), and an attendance reminder.
3. Campus assistant: change the "What can I help with?" chips to: Scholarships, Hostel, Exam timetable, My deadlines, Competitions, Find a team, Second-hand items. Add two reply examples: a "no information" reply "I don't have information on that. Please contact the Student Affairs office." and an "AI unavailable" state with a yellow banner "AI is unavailable right now – showing saved campus information instead."
4. Résumé builder: add the note "No achievements are invented – the AI only uses what you type." and a "Projects" field.
5. Admin panel (new set of frames). Different sidebar: Overview, Posts, Users, Campus FAQ, Competitions, Report, AI log, Log out. An "Admin" badge at the top right, no floating AI button.
   - Overview: stat cards (Students, Open teams, Lost items not returned, Items for sale, Pending join requests, Courses below 80% attendance, Unverified competitions, AI replies today / total) and a "Generate report" button.
   - Posts: filter chips All / Team / Lost / Found / Sale, search, table (ID, Type, Title, Posted by, Date, Status, Delete) and a delete confirmation dialog.
   - Users: table (Student ID, Name, Email, Role, Faculty, Status Active/Locked with an "Unlock" button, Delete). The admin's own row cannot be deleted.
   - Campus FAQ: entries with keyword chips and answer text, "Add entry" (Keywords comma separated, Answer) and "Delete". Entries starting with "[SAMPLE" show an orange "Sample – replace with official UM text" badge.
   - Competitions: filter All / Unverified / Verified, table (Name, Date, Organiser, Added by, Status) with actions Verify, Edit, Delete. Past competitions are faded.
   - Report: monospace preview of the report text, toast "Report saved to data/report.txt", "Download" button.
   - AI log: searchable table (Time, User, Feature chip, Reply preview).
```

---

## 这个 prompt 修改的东西（对照检查结果）

| 地方 | 现在 Figma 的样子 | 问题 |
|---|---|---|
| 所有画面 | 右上角有 "Light" 按钮 | **保留**（用户决定），网页要做亮和暗两种主题；Figma 补一个暗色的 Dashboard 当参考 |
| 19–28 号画面 | sidebar 没有 Spectrum 和 Calendar | 跟其他画面不一致 |
| Calendar | 写着 2025 年 | 应该是 2026 |
| Log in | 只能用 "University email" | backend 可以用学号**或** email；没有错误画面和锁住画面 |
| Create account | 只有 email、密码、验证码 | **注册维持简短**（用户决定）；学号、名字、学院、技能、时间放进 Profile。要改掉"只限大学 email"那句话 |
| Host a team | 比赛是文字栏位，有 contact email、time commitment | 要改成比赛下拉选单；要加 availability 和 team size |
| Team details | 只有申请人看到的画面 | 没有队长看到的画面（accept/reject、确认组队、FORMED） |
| Report an item | 没有 Category，有 contact email | backend 一定要 Category；email 直接用帐号的 |
| 物品详情 | 只有别人看到的画面 | 发帖者没有 编辑 / 删除 / 标记已归还 / 已售出 |
| Dashboard | 没有 deadline 和出席率 | backend 的 dashboard 有这些资料 |
| 学习计划 | 没有结果画面 | "Plan my week" 按了要显示东西 |
| Campus assistant | 选项只有队伍、失物、二手、简历 | 缺奖学金、宿舍等校园问题；没有"找不到资料"和"AI 不可用"的画面 |
| 简历 | 没有 "No achievements are invented"，没有 Projects | 规则要求有这句提醒；backend 有 Projects 栏位 |
| Admin | 完全没有 | 要整套画面 |

## Figma 有、backend 没有的（我建议改 backend 来配合，不改 Figma）
- **二手物品**：Figma 有 **Category**（Electronics、Books…）和 **Pickup location**，backend 的 `SecondHandPost` 没有这两个栏位。加上很简单，下次改 backend 时一起加。
- **Profile**：Figma 有 University、Course / year、Experience、Honours & awards。backend 只有名字、学院、技能、时间。建议做网页时，这几个栏位先只显示不存，或者存进 profile 资料。下次决定。
