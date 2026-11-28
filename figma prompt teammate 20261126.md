# Figma prompt：Teammate 成员资料和共同空闲时间（2026-11-26，看过 Figma 后重写）

## 我先检查了 Figma 现在的样子
- **08 · Team details（别人看到的队伍页）**：只有队伍介绍、需要的技能和 Request to join。**没有队员名单，没有空闲时间**。最下面还写着 "Contact: looplab@university.edu"，跟我们"email 只给队员看"的规则冲突。
- **44 / 45 / 46 / 62（队长看到的页面）**：已经有 Members 卡片和 Join requests（Fit 分数、Accept、Reject、View calendar）。但队员只显示名字和技能，**看不到完整的 profile**，申请人也**没有 View profile**，也**没有大家的共同空闲时间**。
- **更正（2026-11-26）**：之前说 62 号写错人数、20 和 21 是 LoopLab 的复制品、07 还留着 contact email，**这些都是误判**。当时看的是图层名字，不是画面上的文字，实际上这些都是对的。
- **PART 1 已经由 Claude 直接在 Figma 改好**：06 的队伍卡片改成显示 availability；08、20、21、26 拿掉了公开的 contact email；20 的队长改成 Jamie Lee，21 改成 Sam Wong。下面 prompt 的 PART 1 不用再贴。
- **PART 2 已经由 Claude 直接在 Figma 做好**：08 · Team details 加了 Team members（新的 component "Team member card"）和 Team availability（每人一行的 Busy/Free 格子 + Everyone free + 本周共同空闲时间）。画面加长到 1731，同一列下面 9 个画面往下移了 707，彼此间距不变。
- **PART 3 已经由 Claude 直接在 Figma 做好**：新的 component "Profile panel"，以及两个新画面——"63 · Team details · Profile panel (team member)"（看得到 email）和 "64 · Team details · Profile panel (not in team)"（email 显示 Hidden）。两个画面放在整个画布的最右边。
- **PART 4 已经由 Claude 直接在 Figma 做好**：
  - 44、45、46、47、48、62 的 Members 卡片每个队员旁边加了 "View profile →"，申请人的 "View calendar" 改成 "View profile"。
  - 45 号加了 Team availability（3 个队员），画面加长到 1464，同一列下面 4 个画面往下移了 440。
  - 45、46 号申请人 Arjun 的分数改成照 Java 公式算的 76/100（技能改成 React · User research）。
  - 新画面 "65 · LoopLab · Host · Applicant profile"：队长看申请人的侧边栏，有 Fit with this team、Free time if Arjun joins（现在 59 h → 加入后 44 h）、Accept / Reject。
  - 只有 45 号加了 Team availability；44、46、62 没有加，做网页时照 45 号做就好。
- **2026-11-26 再加（用户要求）**：
  - 20 Pitch Perfect、21 Circuit Collective、26 GreenLoop 都加了 Team members + Team availability，跟 LoopLab 一样。
  - "Team member card" 的 main component 移到画布上 63 号左边，08 里换成 instance。
  - 新的 profile 画面 66–74（每个队员一个，背景是打开它的那一页）。
  - Prototype：按队员卡片或 "View profile" → 跳到那个人的 profile 画面；按 ✕ → 回到上一页。共 26 个连结 + 11 个关闭按钮。
  - 在 Figma 按右上角 ▶（Present）预览就能点。
- 灰色的"Busy"格子可以沿用 **Calendar · Mei's availability** 的样式。

所以下面的 prompt 是**改现有的画面**，不是重做。

---

```
Update the existing Teammate finder screens in this Campusly file. Keep the current purple/indigo style, sidebar, top bar and "Ask Campus AI" button. Reuse the grey "Busy" blocks from the "Calendar · Mei's availability" frame. Sample data: team "LoopLab" (UM Hackathon 2026 · 10 Dec 2026), team leader "Mei Lim", accepted members "Ali Tan" and "Nur Aisyah", applicant "Arjun Kumar".

PART 1 – Fix small mistakes
1. "62 · LoopLab · Host · One accepted member": only Mei Lim (host) and Ali Tan are members, so change "Members · 3/4" to "Members · 2/4" and remove Nur Aisyah from that frame.
2. "20 · Pitch Perfect team" and "21 · Circuit Collective team" currently show LoopLab content. Change them to their own team: Pitch Perfect (Student Venture Cup, skills Marketing / Research, leader Jamie Lee) and Circuit Collective (University Robotics Sprint, skills Python / Electronics, leader Sam Wong).
3. "06 · Teammate finder" team cards: replace "6–8 hrs/week" with the team's availability, e.g. "Weekday evenings".
4. "07 · Host a team": remove the sentence "Your public listing shows the contact email above…".
5. "08 · Team details": remove "Contact: looplab@university.edu" at the bottom of the card.

PART 2 – "08 · Team details" (what any logged-in student sees): add two sections below "What working together looks like".
1. "Team members": one small card per person, team leader first with a "Team leader" badge, then the members. Each card: avatar, full name, faculty, course / year, skill tags, availability text (e.g. "Weekday evenings"), and a "View profile" link. No email and no student ID.
2. "Team availability": a week view (Mon–Sun, 08:00–23:00) with one row per member. Busy times are grey blocks labelled only "Busy" (never the activity name). Free time stays white. On top, a green row "Everyone free" showing the slots when all members are free, e.g. "Tue 19:00–22:00 · Sat 10:00–17:00". Previous / next week arrows and the note "Only free and busy times are shown – never what someone is doing."

PART 3 – Profile side panel (new frame, opens from any "View profile")
A panel sliding in from the right: avatar, full name, badge ("Team leader", "Member" or "Applicant"), university, faculty, course / year, skill tags, availability text, experience, honours & awards, and the teams they are in. Below, a mini week view of their free (white) and busy (grey "Busy") time for this week. Email row: shown only for team members, and for applicants when the viewer is the team leader; otherwise "Email is visible to team members only."

PART 4 – Team leader view ("44", "45", "46", "62" frames)
1. In the "Members" card, add a "View profile" link under every member.
2. In each join request card, replace "View calendar" with "View profile" (the side panel already includes the calendar).
3. Add the same "Team availability" section from PART 2 below the Members card and Join requests, showing the current members.
4. New frame "LoopLab · Host · Applicant profile": the side panel from PART 3 for applicant Arjun Kumar, with two extra blocks: "Fit with this team" (Fit 85/100, matched skills as green tags, missing skills as grey tags) and "Free time if Arjun joins" (e.g. "Tue 19:00–21:00 · Sat 10:00–13:00"), plus "Accept" and "Reject" buttons at the bottom of the panel.
```
