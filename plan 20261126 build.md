# Campusly 建造计划（2026-11-26，整合版）

这份取代之前散在各处的决定，是**照着做**的版本。旧的 `plan 0311pm 20261125 plus AI.md` 保留作记录。
截止：**2026-12-01**。规则见 `CLAUDE.md`（Java only backend、不用 Collections、数组 + 计数器、txt、继承、自定义异常、GUI 必须、AI）。

## 0. 架构
```
浏览器 (web/index.html + app.css + app.js)
   │ fetch("/api/...")  表单格式 (x-www-form-urlencoded) 送出, JSON 回来
   ▼
Java HttpServer (com.sun.net.httpserver, JDK 自带)  ← app.HttpApiServer
   │ 先用 session cookie 找出是谁 (Session[] + 计数器)
   ▼
api 包的 handler (AuthApi, TeamApi, PostApi, StudyApi, AssistantApi, AdminApi)
   │ 只负责: 读参数 → 调用 Manager → 把结果变成 JSON
   ▼
manager 包 (所有业务规则) ──► util.FileManager ──► data/*.txt , uploads/
   │
   └► ai 包 ──► AIHelper (ILMU, HttpURLConnection) ──► ai_log.txt
```
- **所有处理都在 Java**。JavaScript 只负责显示和把输入送给 Java（连搜索也是 Java 做）。
- 错误：Java 抛自定义异常 → API 回 `{"ok":false,"type":"InvalidInputException","error":"..."}` → 网页显示红色提示。
- 网页只有一个 HTML，用 `#/dashboard` 这种网址切换页面（SPA）。
- `ConsoleDemo` 保留当测试工具，但正式 GUI 是网页。`Main` 启动网页服务器并自动打开浏览器。

## 1. 资料文件（data/）
| 文件 | 格式 |
|---|---|
| users.txt | `ROLE\|userId\|studentId\|name\|email\|password\|university\|faculty\|courseYear\|skills\|availability\|experience\|honours` |
| posts.txt | TEAM: `TEAM\|id\|owner\|name\|desc\|OPEN/FORMED/CLOSED\|date\|category\|eventId\|skills\|availability\|maxMembers\|members` · LOST/FOUND: `LOST\|id\|owner\|title\|desc\|OPEN/RETURNED\|date\|category\|location\|dateFound\|photo` · SALE: `SALE\|id\|owner\|title\|desc\|AVAILABLE/SOLD\|date\|price\|condition\|category\|pickupLocation\|photo` |
| join_requests.txt | `id\|teamId\|userId\|message\|PENDING/ACCEPTED/REJECTED\|date` |
| events.txt | `id\|name\|date\|organiser\|details\|link\|VERIFIED/UNVERIFIED\|createdBy` |
| calendar.txt | `id\|ownerId\|PERSONAL/TEAM\|title\|date\|start\|end\|PUBLIC/BUSY\|teamId\|NONE/WEEKLY\|repeatUntil` |
| courses.txt / assignments.txt | 不变（userId 取代学号） |
| resumes.txt | 不变 |
| chat_history.txt | `userId\|time\|USER/AI\|text` |
| campus_info.txt / banned_words.txt / ai_log.txt / report.txt / spectrum_import.txt | 不变 |
| uploads/ | 照片 `P0003.jpg` |

## 2. Backend 要改和加的
1. **AI → ILMU**：`AIHelper` 加 `ilmu`（OpenAI 格式 `https://api.ilmu.ai/v1/chat/completions`, `Authorization: Bearer`），可选 `AI_BASE_URL`；401/402/429 变成清楚的 `AIServiceException`。`AI_DAILY_LIMIT=0` = 没有上限。
2. **帐号**：注册只要 email + 密码 + 确认密码 + OTP；内部 ID `U0001`；学号等资料在 Profile；登入用 email 或学号；Profile 没完成不能 host / join（`InvalidInputException`）。Student 多 university、courseYear、experience、honours。
3. **Teammate**：`TeamPost` 加 category、eventId、FORMED；`confirmTeam`（先 request → accept → 队长确认 → 拒绝剩下的 PENDING → 比赛日期加进每个队员 calendar）；`getMembers`、`isMember`；`TeamRecommender`（前 3 队）。
4. **比赛**：`Event` + `EventManager`，用户 host 时新增、防重复（名字+日期）、未过期的才在下拉；Admin 核实/修改/删除。
5. **Calendar**：`CalendarEntry`(abstract) → `PersonalActivity`、`TeamActivity`、`DeadlineEntry`；`CalendarManager`；每周重复；`ScheduleConflictException`；别人只看到 Busy；`AvailabilityCalculator`（`boolean[7][30]`，每 30 分钟一格，算 Everyone free）。
6. **失物 / 二手**：失物加 dateFound；二手加 category、pickupLocation；`PhotoManager`（base64 → uploads，只收 JPG/PNG、≤ 5 MB）。
7. **Spectrum import**：贴上文字；支援 iCal（.ics）和我们的 `|` 格式。
8. **聪明助手**：关键字判断类别（校园 FAQ / 比赛 / 队伍 / 二手和失物 / 我的 Spectrum），Java 先找资料再问 AI；对话存 `chat_history.txt`。
9. **Profile 规则**：公开资料不含学号；email 只给同队或队长看申请人。

## 3. 网页（照 Figma）
- 版面：左边 sidebar（Dashboard、Teammate finder、Lost & found、Secondhand market、Spectrum courses、Calendar、Résumé builder、Campus assistant、Settings & profile），上面搜索栏（只搜这一页）+ Light/Dark + 用户菜单，右下角 Ask Campus AI 弹出小聊天框。
- 页面：Welcome、Log in、Create account（+ 验证码）、Complete profile、Dashboard、Profile、Teammate（列表、我的 request、Find my fit、Host a team、Team details 公开版 / 队长版、Team availability、Profile 侧边栏、确认组队）、Lost & found（列表、详情、报告、发帖者按钮）、Market（同）、Résumé、Campus assistant、Spectrum、Study planner、Calendar（我的、别人的空闲）、Admin（Overview、Posts、Users、FAQ、Competitions、Report、AI log）。
- 颜色：紫 #5D5FEF、淡紫 #EEEEFF、深字 #20243C、灰字 #73798D、边框 #E7E9F1、背景 #F7F8FB；字体 Inter。暗色主题用 CSS 变量。

## 4. 顺序
1. Backend 改动 + 新 class → 更新 BackendTest，全部通过。
2. HttpApiServer + API → 用 curl 测。
3. 网页 → 在浏览器逐页测。
4. README、run.bat、AI key 说明。

## 5. 不做（写进报告"未来改进"）
真实 email OTP、忘记密码、检举帖子、通知、FAQ 修改、简历 PDF、ILMU 网络搜索、Spectrum token 同步、calendar 算 teammate fit、AI 失物配对、二手价钱建议。
