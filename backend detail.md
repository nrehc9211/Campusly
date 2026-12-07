# Backend detail（Campusly 后端的完整记录）

截止日期：**2026 年 12 月 1 日**。原文件名 `plan 0311pm 20261125 plus AI.md`，2026-11-28 改名。

**这个文件的用途：** 专门记录 backend 的所有东西，包括资料库（txt）、AI、API key、API 接口、class、规则。UI 方面看 `ui ux design prompt.md`。

**更新规则（给 Claude）：** 每次用户改 UI/UX 设计（Figma 或 `ui ux design prompt.md`），都要检查 backend 要不要跟着改：
- 有没有新的资料要存？要不要新的 txt 或新的字段？
- 要不要新的 API？
- 要不要新的规则或异常？

检查完，把结果写进下面的 **B 节（UI → backend 变更记录）**，并更新 **A 节**。A 节永远是"现在的样子"。C 节以后是旧的计划和决定，保留作记录。

---

## A. 现在的 backend（以这节为准，2026-11-28）

### A1. 怎么连起来
浏览器（`web/app.js`）→ `fetch /api/<group>/<action>`，送出表单格式、收到 JSON → `app.HttpApiServer`（JDK 自带的 HttpServer，只绑定 127.0.0.1）→ `api.*Api`（`ApiHandler` 的子类）→ `manager.*`（所有规则，用数组 + 计数器）→ `util.FileManager` → `data/*.txt`。
- 错误的回传格式是 `{"ok":false,"type":"<异常名>","error":"..."}`。
- 登入状态用 session cookie，由 `SessionManager` 用平行数组记住，没有用 HashMap。

### A2. 资料库（`data/`，`|` 分隔；字段里的 `|` 存成 `\p`，换行存成 `\n`）
| 文件 | 格式 |
|---|---|
| users.txt | `ROLE\|userId\|studentId\|name\|email\|password\|university\|faculty\|courseYear\|skills\|availability\|experience\|honours` |
| posts.txt | TEAM：`TEAM\|id\|owner\|name\|desc\|OPEN/FORMED/CLOSED\|date\|category\|eventId\|skills\|availability\|maxMembers\|members`<br>LOST/FOUND：`LOST\|id\|owner\|title\|desc\|OPEN/RETURNED\|date\|category\|location\|dateFound\|photo`<br>SALE：`SALE\|id\|owner\|title\|desc\|AVAILABLE/SOLD\|date\|price\|condition\|category\|pickupLocation\|photo` |
| join_requests.txt | `id\|teamId\|userId\|message\|PENDING/ACCEPTED/REJECTED\|date` |
| events.txt | `id\|name\|date\|organiser\|details\|link\|VERIFIED/UNVERIFIED\|createdBy` |
| calendar.txt | `id\|ownerId\|PERSONAL/TEAM\|title\|date\|start\|end\|PUBLIC/BUSY\|teamId\|NONE/WEEKLY\|repeatUntil` |
| courses.txt | `userId\|code\|name\|attended\|total` |
| assignments.txt | `id\|userId\|courseCode\|title\|YYYY-MM-DD\|DONE/NOT_DONE` |
| resumes.txt | `userId\|dreamRole\|skills\|education\|experience\|projects\|SIMPLE/PROFESSIONAL` |
| chat_history.txt | `userId\|time\|USER/AI\|text\|note`（note = 答案来源标记，旧的没有 note 也能读） |
| campus_info.txt | `keyword1,keyword2\|answer`（**还是 `[SAMPLE]`，要换成 UM 官网的内容**） |
| banned_words.txt | 一行一个 |
| ai_log.txt | `yyyy-MM-dd HH:mm:ss\|userId\|feature\|reply` |
| report.txt | Admin 产生的报告，自由格式 |
| spectrum_import.txt | Spectrum 导入的示范行 |

其他：
- `uploads/`：照片，txt 里只存文件名。
- `output/otp_outbox.txt`：模拟的 OTP 邮件。
- `output/resume_<id>.txt`：生成的 résumé。

### A3. API key 和设定（`config.txt`）
- **key 放在 `config.txt`**：`API_KEY=sk-...`。这个文件在 `.gitignore` 里，绝对不能上传，也不能写进代码。
- 新电脑：复制 `config.example.txt`，改名成 `config.txt`。
- 其他设定：
  - `AI_PROVIDER=ilmu`（也支援 openai / claude / gemini）
  - `AI_MODEL=ilmu-mini-v3.3`（如果计划只包括写代码的模型，改用 `ilmu-glm-5.3-flash`）
  - `AI_BASE_URL=`（只有 openai 要填）
  - `AI_DAILY_LIMIT=0`（0 代表没有上限，是团队的决定）
  - `PORT=8080`
  - `SPECTRUM_TOKEN=`（还没用到）
- 没有 key 或没有网络时：`AIHelper` 抛出 `AIServiceException`，每个 AI 功能都改用 Java fallback，网站照样能用。

### A4. AI（`src/ai/`）
| Class | 做什么 |
|---|---|
| `AIHelper` | **唯一**会连 AI 的 class。ILMU 用 OpenAI 格式：`https://api.ilmu.ai/v1/chat/completions`，加 `Authorization: Bearer`。用 HttpURLConnection，JSON 用 String 方法处理。错误码 401/402/429 会变成清楚的错误讯息。 |
| `PromptGuard` | 输入不能是空的、不能超过 300 字、过滤违禁词，还有每日上限（0 = 不限） |
| `AILogger` | 把每个 AI 回复写进 `ai_log.txt` |
| `CampusAssistant` | 先用关键字分类（TEAM / EVENT / MARKET / LOST / SPECTRUM / FAQ），Java 先找资料，再交给 AI 写回答。找不到资料就抛 `NoInfoFoundException`，不会去问 AI |
| `TeamFitAssistant` | 分数由 Java 计算（技能 70% + 时间 30%），AI 只负责写解释。`recommend` 给出前几名的队伍 |
| `ResumeBuilder`、`StudyPlanner` | 生成 résumé 和 7 天学习计划 |

对话记录存在 `chat_history.txt`。

### A5. API 接口（`/api/<group>/<action>`）
- **auth / profile**（`AuthApi`）：me, sendcode, verify, login, logout, save, password, view
- **teams / events**（`TeamApi`）：list, detail, create, join, respond, confirm, close, delete, fit, recommend, applicantfree, categories, upcoming, add
- **lost / market**（`PostApi`）：list, detail, create, edit, close, delete, contact
- **spectrum / calendar / resume**（`StudyApi`）：
  - spectrum：all, addcourse, attendance, deletecourse, addassignment, done, deleteassignment, import, planner
  - calendar：week, range, addactivity, editactivity, deleteactivity
  - resume：getresume, saveresume, generate, deleteresume
- **home / assistant**（`HomeApi`）：dashboard, ask, history, clear
- **admin**（`AdminApi`）：overview, posts, deletepost, users, deleteuser, unlock, faq, addfaq, deletefaq, events, verifyevent, editevent, deleteevent, report, ailog

### A6. 继承和异常
- **5 个继承结构**：`User`、`Post`、`CalendarEntry`、`ApiHandler`、`CampuslyException`。
- **11 个自定义异常**：AIServiceException、InvalidInputException、NoInfoFoundException、LoginFailedException、DuplicateAccountException、ArrayFullException、UnauthorizedException、NotFoundException、AILimitExceededException、ScheduleConflictException（加上父类 `CampuslyException`）。
- 测试：`test/BackendTest.java` 81 passed。要在复制出来的资料上跑，不要用真的 `data/`。

---

## B. UI → backend 变更记录（每次改 UI/UX 都要加一条）
| 日期 | UI 改了什么 | backend 要改吗 | 状态 |
|---|---|---|---|
| 2026-12-08 | 注册完直接进主页（星系），不再停在 Profile 页；资料没填完时右上角有 “Complete profile N%” 按钮，用户菜单也写 “Complete your profile (N%)”；保存失败时页面显示红色 `SaveFailedException` 和 “Your change was not saved.” | 有改 Java：合并 code review 的四个修复（`retired_ids.txt` 让删掉的用户 ID 不再被重用；`confirmTeam` 先检查完再保存；`FileManager` 写入失败会丢 `SaveFailedException`；价格用 `Double.isFinite()` 检查，edit 先验证再保存）；另加 `ServiceHub.reloadAll()`，`HttpApiServer` 和 `TextMenu` 遇到 `SaveFailedException` 时重读所有 txt，内存不会和文件不一样。前端改了 `app.js`（`afterSignup`、右上角按钮、用户菜单）和 `app.css`（`.profile-pill`）。BackendTest 161 项通过 | 完成 |
| 2026-12-07 | 主页小修：双击星系回正时不会再把旁边的文字选成蓝色；滑鼠指着传送门时出现的说明卡往下移了一点，不再挡住 “Drag to turn the galaxy in 3D” 那行提示 | 没有改 Java：只改了 `galaxy.js`（`onDbl` 清除选取）和 `app.css`（`.hud` 的 `top` 从 210px 改成 228px） | 完成 |
| 2026-12-07 | 右下角的 AI 小星球可以玩：用滑鼠拖它会跟着走，放开会弹回角落；一直快速来回划它（或拖着它甩）会晕 3 秒，眼睛转圈、身体摇晃、头上有星星转、旁边出现 “Whoa… so dizzy!”；单纯点一下还是打开 AI 聊天 | 没有改 Java：只改了 `app.js`（`fabPlay`）、`app.css`、`react-src/src/hubDisc.jsx` 和 `components/MarbleSprite.jsx`（重新打包成 `dist/hub-disc.js`） | 完成 |
| 2026-12-07 | 主页星系变成 3D：拖动可以转动和倾斜（左右转、上下倾斜），双击回到正面；星系有厚度（中心是暖色的球形核心），旋臂有粉红和蓝色星团、暗色尘埃带；背景星空也是 3D，有一条银河带，跟着镜头一起转（主页不再显示固定的 `#app-bg` 星空）；中间的黑色探索者变成立体形状，会转身面向滑鼠指着的传送门并伸手指过去 | 没有改 Java：只改了 `galaxy.js`（3D 相机、天空、探索者）、`app.js`（把镜头传给星系，加拖动提示）、`app.css`、`react-src/src/hubDisc.jsx` 和 `components/AccretionDisc.jsx`（重新打包成 `dist/hub-disc.js`） | 完成 |
| 2026-12-01 | Contact 表单真的会送出，Admin 在 Tickets 页看到；Welcome 的占位字和不实说明改掉；分开 FOP Hackathon 和 UMHackathon | **有改 Java**：`ContactMessage`、`ContactManager`（`messages.txt`：id\|date\|name\|email\|topic\|message\|NEW/DONE），API `home/contact`（不用登入）、`admin/messages`、`donemessage`、`deletemessage`；锁定存进 `locks.txt`（userId\|次数）；`GuideEntry.isOtherHackathon`；改正 13 题答案；示范比赛改名，加官方的 FOP 截止日 | 完成 |
| 2026-12-01 | 登入后的星系和 Welcome 一样会转；所有背景不再跟着鼠标动；黑洞后换页缩短 | 没有改 Java | 完成 |
| 2026-12-01 | 主页和登入后的星系恢复，但不再旋转（只轻轻漂浮），圆环拿掉；登录页保留 SpaceDrift；Welcome 右上角的 Log in / Get started 删掉；黑洞动画重写（不经过 React 重画，黑屏时才换页）；正式版登录页也有 Log in as Admin (demo) | **有改 Java**：`DEMO_ADMIN` 预设改成 1，还是只有本机能用 | 完成 |
| 2026-12-01 | 新背景 SpaceDrift：登录页和登入后每页都是慢慢漂移的太空，不旋转、点击不加速；拿掉主页的螺旋、圆环和连线；日历只留 Import Google (.ics) | **有改 Java**：所有 API key 都放 `config.txt`（`USER_KEY_<userId>=`），不再有 `user_keys.txt`；`GoogleCalendarService` 只读 .ics 文字，没有网络连接，删掉 `CalendarSyncException`、`user_calendars.txt`、API `google` / `googleconnect` / `googlesync`，新 API `googleremove`；Java 源码全部改成 ASCII（中文写成 \\u）；补注释；加 NetBeans 项目；SDG 4；清掉 3 个真人账号 | 完成 |
| 2026-12-01 | 加 Scanner 文字菜单（官方规则要求），和网站同时运行，共用资料 | **有改 Java**：新 package `console`：抽象类 `TextMenu` + 9 个子菜单、`Console`（Scanner）。`ServiceHub.lock`：网站和文字菜单轮流用 manager，等用户打字时会放开锁。没有键盘时（后台启动）只跑网站 | 完成 |
| 2026-12-01 | 助手会查 310 题 FAQ；答不到就出现 Send a question ticket；助手页有 My tickets；Admin 多一页 Tickets；Campus FAQ 换掉 6 个 [SAMPLE]，放 14 个 FAQ 文件里没有的 | **有改 Java**：`GuideEntry extends FaqEntry`（`campus_guide.txt`：number\|section\|question\|answer，只读）、`QuestionWords`（平行数组，去虚词、马来文和中文对应、罕见字加权）、`FaqManager.search()`、`Ticket` + `TicketManager`（`tickets.txt`：id\|userId\|question\|status\|created\|answer\|answeredOn，每人最多 5 张未回答）、`TicketLimitException`。AI 规则改了：ILMU 先用 FAQ 答（[FAQ]），一般知识也会答但标明（[GENERAL]），UM 的事实查不到才叫人发 ticket（[TICKET]）。新 API `assistant/ticket`、`assistant/tickets`、`admin/tickets`、`answerticket`、`deleteticket`、`guide` | 完成 |
| 2026-12-01 | 登录页多一个 Log in as Admin (demo) 按钮，只在本机、而且 config 打开时出现 | **有改 Java**：`DEMO_ADMIN=1`（预设关）；新 API `auth/demoadmin`；`auth/me` 未登入时回传 `demoAdmin`；`ApiRequest.isLocal()` 由 `HttpApiServer` 设定，经过 tunnel 的请求一律不算本机 | 完成 |
| 2026-12-01 | 修 Host a team 闪退：资料没填完时弹窗留在 Teammate finder，列出缺哪几项；填完保存后自动打开 Host 页 | 没有改 Java（完整与否还是 `isProfileComplete()` 决定） | 完成 |
| 2026-12-01 | 登录页转场变顺：卡片缩小时 3D 画布不再每帧改尺寸，只缩放；登录窗口从右边弹进来；提示字和发光边淡出 | 没有改 Java | 完成 |
| 2026-12-01 | 出席率总数固定 13；低于 80% 的课程卡变红；主页 Spectrum 旁边每门低于 80% 的课就有一颗红色彗星；助手页的星球在左右正中、对话框在右 | **有改 Java**：`Course.TOTAL_CLASSES = 13`，`setAttendance(code, attended)` 不再收 total；旧资料载入时换算成 13 堂。`spectrum/attendance` 只收 code、attended。BackendTest：125 passed | 完成 |
| 2026-11-30 | 第三轮：助手页换成小行星；Teammate finder 变成飘浮的星球（划过看摘要，点进详情）；Spectrum 拿掉 weekly timetable 区块（课程卡里的上课时间还在）；失物、二手加照片；résumé 空的部分显示灰色范例（不会印出来）；Calendar 可以连 Google | **有改 Java**：新 `GoogleActivity extends CalendarEntry`（calendar.txt 类型 GOOGLE）、`GoogleCalendarService`（`user_calendars.txt`：`userId\|网址`，不可提交；只允许 calendar.google.com，不跟随转址）、`IcsReader`（RRULE、EXDATE、时区，只用 String 和数组）、`CalendarSyncException`。新 API `calendar/google`、`googleconnect`、`googlesync`、`googleimport`、`googledisconnect`。照片在 `uploads/`，交 zip 时要一起放。新示范资料：4 个 mock deadline、5 个队伍、ILMU AI Hackathon（日期是假的）。BackendTest：125 passed | 完成 |
| 2026-11-30 | 第二轮：每页顶部有 Enter API key；右下角换成小行星；登入后每页都用同一个星系背景，换页淡出淡入；Welcome 的 Get started 改成拖星星进黑洞（也可以点），各段落溶接，没有切面；所有红色按钮改成宇宙风格 | **有改 Java**：新 `manager.ApiKeyManager`（平行数组，`user_keys.txt`：`userId\|key`，已加进 .gitignore，不可提交）；`AIHelper.ask(prompt, userId)` 先用用户自己的 key，固定 ILMU `https://api.ilmu.ai/v1` + `ilmu-glm-5.3-flash`；新 API `auth/savekey`（先测试再存）、`auth/removekey`；`auth/me` 多回传 `aiKeyLast4`；删除用户时一起删 key。résumé 的 Word 代码分成 `dist/resume-docx.js`。BackendTest：114 passed | 完成 |
| 2026-11-30 | 按 `Untitled 32.pdf` 的手写意见修改：主页用 Welcome 的星系、标题变小、边缘变暗、Reminders 移到右上、点一下直接进入；出席率低于 80% 时 Spectrum 旁边有红色流星；每一页右下角有卡通 AI 助手；Calendar 加小月历、今日 event、day/week/month/year、现在时间线、.ics 上传，删掉 View someone’s availability；Campus assistant 整页重做 | **有改 Java**：`courses.txt` 变回 `studentId\|code\|name\|attended\|total`（旧的三格也能读）；`Course` 加出席率；`CourseManager.setAttendance`、`getLowAttendance`；新 API `spectrum/attendance`、`calendar/range`；`home/dashboard` 多回传 `lowAttendance`。新前端档案 `dist/hub-disc.js`（`react-src/src/hubDisc.jsx`）。BackendTest：108 passed | 完成 |
| 2026-11-28 | Welcome 改成一整页长页面（Home / Product / About / Contact），加动态背景和滑动动画（`ui ux design prompt.md`） | **不用**。都是静态内容，Log in 和 Sign up 照样用现有的 `auth/*` | — |
| 2026-11-28 | Auth v2：新的 Log in / Create account（3D 卡片、拉开帘子、翻面、8 个错误画面） | **几乎不用**：登入和注册照样用 `auth/login`、`auth/sendcode`、`auth/verify`；密码最少 6 个字已经有了；7 个错误讯息跟 Java 的完全一样（`UserManager`、`OtpService`）。**只有一个不同**：设计里写 "Please enter a valid email."，Java 写的是 "Please enter a valid email, e.g. name@siswa.um.edu.my or name@gmail.com."（`UserManager.java:113`）。**2026-11-28 决定：保留 Java 的长版本**，Java 不改，Figma 的 Invalid email 画面已经改成长版本。3D、帘子、翻面都只是前端效果 | 完成 |
| 2026-11-29 | 登入后的界面换成用户提供的 "galaxy hub"（`web/app.js` + `app.css` + `galaxy.js`） | **不用改 Java**：用的 API 跟原本完全一样（已对照过）。用户给的那份 `src` 跟我们的只有一处不同：`Main.java` 的默认 port 是 9000，我们是 8080。这个没有拿过来，因为 `config.txt` 本来就有设 `PORT`。同一天曾还原过一次，之后按用户要求换回 galaxy 版，**现在用的就是 galaxy 版** | 完成 |
| 2026-11-30 | Galaxy hub 微调：左上 `campusly` logo 跟 Welcome 一样大；星系粒子变密（1600 颗），登入后每一页背景都有粒子；Constellation Hall 移位，不再被标题和 Mission brief 挡住 | **不用改 Java**：只改了 `app.css`、`app.js` 的 logo 文字和 `galaxy.js` 的画图参数 | 完成 |
| 2026-12-01 | 团队时间表直接写出时间；Spectrum 改成每周课程时间表（去掉出席率），上课前 15 分钟提醒；课程自动进 Calendar；Calendar 允许重叠并用 ! 标出；Résumé 改成 Harvard 格式（PDF + Word） | **有改 Java**：新 `ClassSession`、`ClassEntry extends CalendarEntry`、`ResumeEntry`（抽象）→ `EducationEntry`/`ExperienceEntry`/`ProjectEntry`/`SkillGroup`、新的 `Resume`；新档案 `classes.txt`、`resume_entries.txt`；`courses.txt` 变成 `studentId|code|name`；`resumes.txt` 变成联络资料那一行。新 API：`spectrum/addclass`、`spectrum/deleteclass`、`resume/polish`；`resume/saveresume` 只收一个 `data`，并回传 Résumé check；删掉 `spectrum/attendance`、`resume/generate`。`ScheduleConflictException` 现在只在两堂课同一时间时抛出。BackendTest：102 passed | 完成 |
| 2026-11-30 | 登入后每一页背景改成 Welcome 页的星空粒子（React Galaxy，`#app-bg`）；修好 Welcome 点 Home 回去变白（WebGL context 被浏览器丢掉，现在会自动重建） | **不用改 Java**：只改前端（`index.html`、`app.css`、`app.js`、`galaxy.js`、React bundle）。`HttpApiServer` 本来就会送 `dist/*.js`、`*.css` | 完成 |
| 2026-11-28 | **v3 Galaxy 改版**：Welcome、Log in、Create account 改成暗色宇宙风格，用 React + motion + three.js 写。打包好的 `web/dist/campusly-react.js` 和 `.css` 会放进项目 | **不用改 Java**：打包出来的只有 `.js` 和 `.css`，`HttpApiServer` 本来就认得这两种文件类型，所以上面那条 `.mjs/.glb` 暂时用不到。API 照旧：`auth/login`（参数 login、password）、`auth/sendcode`（email、password、confirm，回传 `demoCode`）、`auth/verify`（再加上 code）、`auth/me`。Node 只有开发的人重新打包时才需要，`web/react-src/node_modules` 已加进 `.gitignore` | 完成 |
| 2026-11-28 | Auth v2 补上所有状态：Empty field、Last attempt、Now locked、Password too short、No code sent、Code sent / Code entered | **不用改**：讯息都跟 Java 一字不差。`UserManager.login`：第 145、164、166 行；`validateNewAccount`：第 116 行；`OtpService.verify`：第 46 行。Code sent 画面显示的 demo code 和 "expires in" 时间，就是 `auth/sendcode` 现在回传的 `demoCode` 加上 5 分钟有效期（`OtpService`） | 完成 |
| 2026-11-28 | 前端决定可以用 **React + motion + three.js**（放在 `web/vendor/`，不用 npm build） | **要小改 Java**：`HttpApiServer.contentType()`（约第 181 行）现在只认得 html、css、js、png、jpg、svg。要加上 `.mjs` → `text/javascript`、`.glb` → `model/gltf-binary`、`.wasm` → `application/wasm`、`.json` → `application/json`、`.webp` → `image/webp`，不然浏览器会拒绝载入 module 和 3D 模型。其他的 API、txt、规则都不用改。"只要 JDK 就能跑"还是成立，因为 library 都放在本地 | 做网页时改 |
| 2026-11-28 | Contact 表单（Name、Email、Topic、Message） | **现在不用**，按 Send 只显示 demo 提示。以后如果要真的存：加 `ContactApi` + `messages.txt`（`id\|name\|email\|topic\|message\|time\|NEW/READ`），Admin 再加一个查看页面 | 未来改进 |

---

## C. 旧的计划和决定（2026-11-25 ~ 11-26，保留作记录）

## 给下一个 session：开始前先读这些
1. **项目规则**：`CLAUDE.md`（这个文件夹里，是官方规则和团队决定的完整版本）。最重要的几条：
   - backend 只能用 Java
   - 不能用 Java Collections，只用数组 + `int` 计数器
   - 资料存在 txt
   - 一定要有继承和自定义异常
   - GUI 是必须的
2. **代码说明**：`README.md`（怎么运行、packages、每个 txt 的格式）。
3. **这份 plan**：从第 1 节开始做，第 0 节是已经完成的部分。
4. **课纲** `C:\WIX1002-FOP\exercise2026`：**只能看，不能改**。写代码的风格照它（W10 的数组 + count、W09–W10 的 PrintWriter / Scanner(File)、W11–W12 的继承、W13 的异常）。
   - 课纲的 graphify 图在 `.graphify-syllabus/`，要找课纲里的例子时先查这个图，比较省 usage。
5. **跟用户沟通用中文**。用户想明白代码，所以做完一定要解释清楚。
6. **测试方法**：
   - 不要在真的 `data/` 上测试。先把 `data/` 和 `config.txt` 复制到临时文件夹，再从那个文件夹运行。
   - 测试程序在 `test/BackendTest.java`：
     ```
     javac -encoding UTF-8 --release 17 -d out -sourcepath src src/app/Main.java
     javac -encoding UTF-8 -cp out -d test test/BackendTest.java
     cd <临时文件夹>
     java -cp "<项目>/out;<项目>/test" BackendTest
     ```
   - 现在的结果是 79 passed, 0 failed。改完代码后要再跑一次，并为新功能加测试。
7. **不要碰 `config.txt` 里的 key**，也不要把 key 显示出来。
8. 用户自己的帐号在 `data/users.txt`（现在是 U0009），不要删掉。

## 0. 目前已完成
- Java backend 完成，放在 `C:\WIX1002-FOP\fop hackathon`：46 个 class，不用 Collections，只用数组 + 计数器，资料存在 txt。
- 2 个继承结构：`User` → `Student`、`Admin`，以及 `Post` → `TeamPost`、`LostFoundPost`、`SecondHandPost`。异常的父类 `CampuslyException` 也算一个继承结构。
- 10 个自定义异常，各自都有 throw 和 catch。
- 模拟 OTP 注册：验证码写进 `output/otp_outbox.txt`，不发真的 email。
- 临时的 console 菜单 `ConsoleDemo`，之后换成网页 GUI。
- 79 个自动测试全部通过，包括重启后数据重新读取。
- AI 功能现在没有 key，所以全部走 Java fallback。

---

## 1. AI 改用 ILMU（不用 Gemini）

### 为什么可以用
- ILMU 有 OpenAI 兼容格式：`POST https://api.ilmu.ai/v1/chat/completions`
- Header：`Authorization: Bearer sk-...`
- Request：`{"model":"ilmu-mini-v3.3","messages":[{"role":"user","content":"..."}]}`
- 回复的文字在 `choices[0].message.content`，用现有的 `JsonUtil.extractString(response, "content")` 就能取出来。
- 价钱（`ilmu-mini-v3.3`）：每 100 万 token 输入 RM0.20、输出 RM1.20。一次请求不到 RM0.01，RM300 绝对够用。
- 服务器在马来西亚，懂马来文，跟 Track 2 很配。

### 要先确认（你去做）
- 登入 console.ilmu.ai，看 Billing：
  - **PAYG 余额**：用 `ilmu-mini-v3.3`，最便宜。
  - **ILMUcode 计划额度**：可能只包括 `ilmu-glm-5.3-flash`，那就把 `config.txt` 的 `AI_MODEL` 改成这个。
- key 由你自己放进 `config.txt`，不要发给任何人，也不要上传 GitHub。

### 要改的代码
1. `AIHelper`：新增 `AI_PROVIDER=ilmu`（OpenAI 格式），再加一个可选的 `AI_BASE_URL`，以后任何 OpenAI 兼容服务都能接。
2. 错误信息改清楚，全部变成 `AIServiceException`，然后走 fallback：
   - 401：key 错了
   - 402：ILMU 余额是 0
   - 429：请求太快，或额度用完
3. `config.example.txt` 加上 ILMU 的范例：
   ```
   AI_PROVIDER=ilmu
   API_KEY=sk-你的key
   AI_MODEL=ilmu-mini-v3.3
   ```
4. 你填好 key 后，在数据的复制品上测试 4 个 AI 功能，确认回复显示为 `[AI]`、有写进 `ai_log.txt`、每日次数有在扣，并报告花了多少钱。

### 网络搜索：先不开
ILMU 可以上网搜索（每次 RM0.04），但答案不好控制，也违反"只根据资料回答"的规则。先不用，写进报告的"未来改进"。

---

## 2. 升级成"聪明的校园助手"

### 原则
AI 自己不知道 UM、比赛，也不知道我们网站的资料。**Java 先找资料，AI 只根据这些资料回答**，不准自己编。

### 流程（同一个聊天框）
用户问一句话 → Java 用关键字判断是哪一类 → 拿对应的资料 → 交给 AI：

| 问题例子 | 类别 | Java 拿的资料 |
|---|---|---|
| "推荐我一个队伍" | 队伍 | 开放中的队伍 + 我的技能和时间 |
| "这周有什么 deadline？""我的出席率？" | Spectrum | **这个学生自己的**课程和 assignment |
| "有人卖计算机吗？""有人捡到水壶吗？" | 二手 / 失物 | `posts.txt` 搜出来的相关帖子 |
| "奖学金怎么申请？" | 校园资讯 | `campus_info.txt` |
| "下个月有什么比赛？" | 比赛活动 | `events.txt`（新文件） |
| 都找不到 | — | 抛 `NoInfoFoundException`，**不调用 AI** |

- 判断类别用关键字，例如 team、teammate、队友 → 队伍类；deadline、assignment、spectrum → Spectrum 类。
- AI 不可用时，直接把 Java 找到的资料显示出来，聊天框照样能用。
- 安全：只给 AI 公开的资料，绝对不给密码或别人的私人资料。Spectrum 资料只给本人。

### Teammate 推荐（分数由 Java 计算，AI 只负责解释）
- 计分：技能重叠占 70%，时间配合占 30%（`TeamManager.calculateFit` 已经有了）。
1. **帮我找队伍**：Java 把所有开放的队伍跟这个学生比一遍，排出前 3 名，AI 说明每一队适合在哪里、还缺什么技能。
2. **帮队长挑队员**：Java 把**申请加入的人**按适合度排序，AI 分析谁最好、为什么。
   - 只排申请了的人，不搜全校所有用户，保护隐私。

---

## 3. 要准备的资料（txt）

| 资料 | 要不要准备 | 谁做 |
|---|---|---|
| 队伍、二手、失物、Spectrum | 不用，用户自己输入 | — |
| Teammate 推荐 | 不用，Java 计算 | — |
| `campus_info.txt`（15–25 条） | 要 | Claude 从 UM 官网整理，每条附来源网址；组员核对 |
| `events.txt`（比赛，新文件） | **不用自己找**：用户 host team 时自己新增（见第 3B 节）。只要先放 2–3 个范例 | Claude 写格式和范例 |

### `campus_info.txt` 建议的题目
奖学金、宿舍（kolej kediaman）、考试时间表、图书馆、add/drop、Spectrum 怎么用、学生事务处联络方式、校巴、医疗中心、学费缴付、学生证、Wi-Fi 等。

### 注意
- 现在 `campus_info.txt` 的答案都标着 `[SAMPLE]`，**交作业前一定要换成官网的内容**。
- 找不到官方来源的资料不放进去，不凭印象编写。
- 来源网址写进报告的 References（APA 格式）。

---

## 3A. Calendar（行事历）——已决定要做

### 内容
每个学生有自己的 calendar，里面有三种东西：

| 类型 | 怎么来 | 谁能改 |
|---|---|---|
| 个人活动（上课、打工、社团） | 自己新增 | 本人可以改、可以删 |
| 队伍活动（比赛日） | **组队成功时自动加进每个队员的 calendar** | 只有队长 |
| 功课 deadline | 自动从 Spectrum 资料显示（**不另外存**） | 去 Spectrum 那边改 |

### 继承结构（第 3 个，报告可以用）
`CalendarEntry`（abstract）→ `PersonalActivity`、`TeamActivity`、`DeadlineEntry`
- override：`getType()`、`canEdit(User)`、`getSummary()`、`toFileLine()`
- `DeadlineEntry` 不存进 `calendar.txt`，每次显示时从 `CourseManager` 的 assignment 生成。

### 组队流程（已决定）
1. 学生先**发 request** 申请加入（现有功能）。
2. 队长 **accept** 后，这个人才算队员（现有功能）。
3. 队长按 **"确认组队"**（新功能，在 `TeamManager.confirmTeam(host, teamId)`）：
   - 只有队长能按，否则抛 `UnauthorizedException`。
   - 至少要有 1 个 accepted 的队员（加上队长至少 2 人），否则抛 `InvalidInputException`。
   - 队伍状态变成 **FORMED**（`TeamPost` 多一个状态：OPEN → FORMED，也可以 CLOSED）。
   - 还没处理的 PENDING request 自动变成 REJECTED。
   - Java 找出队长和所有 ACCEPTED 的人，在**每个人的 calendar** 加一个 `TeamActivity`，日期就是比赛日期（来自 `events.txt`）。
4. 只满人但没按确认，不会自动加进 calendar。

### 别人看你的 calendar（隐私）
- 每个个人活动可以选 **PUBLIC**（别人看得到标题）或 **BUSY**（别人只看到"忙碌"），默认是 **BUSY**。
- 功课 deadline **永远不给别人看**。
- 用途：队长看申请人的 calendar，知道大家什么时候有空。
- 方法：`CalendarManager.getEntriesFor(viewer, ownerId, fromDate, toDate)`，如果 viewer 不是本人，BUSY 的活动只回传时间、不回传标题。

### 规则和异常
- 日期格式错（YYYY-MM-DD）或时间格式错（HH:mm）→ `InvalidInputException`
- 结束时间要晚于开始时间 → `InvalidInputException`
- 改或删别人的活动、队员想改队伍活动 → `UnauthorizedException`
- **新异常 `ScheduleConflictException`**：新的个人活动跟自己已有的活动时间重叠时抛出（已决定要加）。
  - 队伍活动自动加入时如果重叠，**照样加入**，再回传提醒，不抛异常，因为组队不能因为某个队员忙就失败。
- 找不到活动 ID → `NotFoundException`

### 新文件 `calendar.txt`
```
id|ownerId|type|title|date|start|end|visibility|teamId
C0001|24000001|PERSONAL|Part-time job|2026-11-27|18:00|22:00|BUSY|
C0002|24000001|TEAM|UM Hackathon 2026|2026-12-10|09:00|18:00|PUBLIC|P0001
```

### 加分（时间不够就写进"未来改进"）
- Teammate fit 的"时间配合"改成用真的 calendar 计算（两个人都有空的时段），不用文字比较。

---

## 3B. 比赛由用户自己新增（下拉选单）——已决定要做

### 流程
1. 队长 host team 时，"比赛"栏位是**下拉选单**，列出 `events.txt` 里**还没过期**的比赛。
2. 找不到就选 **"+ 新增比赛"**，填名字、日期、主办单位、链接（可以不填）。
3. Java 检查是不是重复：名字忽略大小写和空格，日期也相同，就算重复。
   - 重复 → 直接用已经存在的那个比赛，不另外新增（画面提示"这个比赛已经有了"）。
   - 不重复 → 存进 `events.txt`，下一个人在下拉选单就看得到。
4. 过了日期的比赛**不出现在下拉选单**，但资料保留（报告、AI 助手还可以用）。
5. `TeamPost` 改成记录 `eventId`，不再只记比赛名字，这样才拿得到比赛日期给 calendar 用。

### 防止乱填
- 每个比赛有状态 **UNVERIFIED / VERIFIED**，用户新增的默认是 UNVERIFIED。
- Admin 可以核实（VERIFIED）、修改、删除。
- AI 助手回答比赛问题时，UNVERIFIED 的会注明"由学生提供，未经核实"。

### 新文件 `events.txt`
```
id|name|date|organiser|details|link|status|createdBy
E0001|UM Hackathon 2026|2026-12-10|FSKTM|Teams of 3-4|https://...|VERIFIED|admin
E0002|Code Sprint|2026-12-20|Computer Science Society||https://...|UNVERIFIED|24000002
```

---

## 4. 新增或修改的 class（预计）
- `AIHelper`：加 ILMU 和 `AI_BASE_URL`，改错误信息。
- `Event`（model）+ `EventManager`（`Event[]` + 计数器，读写 `events.txt`；用户新增、防重复、列出未过期的；Admin 核实、修改、删除）。
- `CalendarEntry`（abstract）→ `PersonalActivity`、`TeamActivity`、`DeadlineEntry`，加上 `CalendarManager`（`CalendarEntry[]` + 计数器，读写 `calendar.txt`）。
- 新异常 `ScheduleConflictException`（extends `CampuslyException`）。
- `TeamPost`：加 `eventId`，状态多一个 FORMED。`posts.txt` 的 TEAM 格式会改，要更新 README 和范例资料。
- `TeamManager`：加 `confirmTeam(host, teamId)`，自动加 calendar、拒绝剩下的 PENDING request。
- `CampusAssistant` 升级：判断问题类别，从各个 Manager 拿资料。
- `TeamManager` 或新的 `TeamRecommender`：排出前 3 名的队伍，以及给队长排序申请人。
- `ReportGenerator`：加比赛数量和组队成功数量。
- `ConsoleDemo`：加 calendar、比赛、确认组队、推荐的菜单（临时）。
- 新的测试：calendar 重叠、隐私（别人只看到 BUSY）、确认组队、比赛防重复、助手每种问题类别、AI 不可用。

---

## 5. 顺序（已同意，今天 11/25，12/1 交）
1. **ILMU**（约半天）：改 `AIHelper`；你填 key 后测试真的 AI 和花费。
2. **比赛下拉选单 + Calendar 基本版**（约 1 天）：个人活动、确认组队后自动加入、别人看到 BUSY、`ScheduleConflictException`。
3. **网页 GUI + `HttpServer`**（2–3 天，**最重要**，没有 GUI 就不及格）：照 Figma 做；Figma 里没有的页面（Spectrum、学习计划、Calendar、Admin）用同样风格补上。
4. **聪明助手的多类别问答 + teammate 推荐**：做得到多少就做多少。
5. **整理 `campus_info.txt`**：Claude 找资料，组员核对（可以跟第 3 步同时做）。
6. **最后 1 天：报告 + 视频**。

时间不够就不做、写进"未来改进"的：calendar 计算 teammate fit、ILMU 网络搜索、AI 失物配对、二手价钱建议。

## 5B. Figma 检查结果（2026-11-26，取代 5A）
- Claude 检查了整个 Figma 文件（file key `qa2pKikmOyMg2bA3Zopa0t`，Page 1）：原本 28 个画面 + Spectrum 5 个 + Calendar 11 个都在；Teammate 新功能、Admin、注册和登入的补充画面还没有。
- **新的修改 prompt 在 `figma prompt fix 20261126.md`**（一个 prompt，分 PART A–E），旧的 `figma prompts 20261125.md` 不再使用。
- 写网页时以 Figma 为准，但要配合 backend 的栏位。
- **backend 要配合 Figma 改的地方**（下次改 backend 时一起做）：
  - `SecondHandPost` 加 `category` 和 `pickupLocation`（`posts.txt` 的 SALE 格式会改，README 要更新）。
  - Profile 页的 University、Course/year、Experience、Honours：还没决定要不要存。
- **2026-11-26 用户决定：**
  - **保留 Light/Dark 按钮**：网页要做亮和暗两种主题。做法：CSS 变量（`:root` 和 `[data-theme="dark"]`），按钮切换，选择存在浏览器的 localStorage（这只是画面设定，不是资料，不违反"资料存 txt"的规则）。Figma 会有一个暗色的 Dashboard 当参考。
  - **注册只填 email + 密码 + 确认密码 + OTP 验证码**。学号、名字、学院、技能、时间放进 **Profile（portfolio）**，注册后马上进"完成个人资料"画面。
  - **backend 要改**：
    1. `UserManager.register(email, password, confirmPassword)`：检查 email 格式、密码至少 6 个字、两次密码一样（不一样 → `InvalidInputException`）、email 不能重复（→ `DuplicateAccountException`）。
    2. 学号变成可以之后才填，所以**帐号要有自己的内部 ID**：自动生成 `U0001`、`U0002`…，帖子、request、calendar 都用这个 ID 当 ownerId。学号另外存一个栏位（private）。
    3. Profile 填学号时要检查有没有别人用过（→ `DuplicateAccountException`）。
    4. 登入用 **email 或学号**（学号要先在 Profile 填了才能用）。
    5. 名字还没填时，先用 email @ 前面那段显示。
    6. **Profile 未完成**（没有名字、学号、技能、时间其中一个）时，不能 host team 或 request to join → 抛 `InvalidInputException("Complete your profile first ...")`。
    7. `users.txt` 的格式会改：`ROLE|userId|studentId|name|email|password|faculty|skills|availability|...`，README 和范例资料要更新，`BackendTest` 也要改。
  - 登入画面的栏位改成 "Email or student ID"。

## 5C. 各个 tab 的决定（2026-11-26）
| Tab | 决定 | backend 要改的 |
|---|---|---|
| Dashboard | "Happening around campus"（在 04 · Dashboard 下半部）放**即将到来的比赛**和最新的帖子 | `EventManager` 回传未过期的比赛；`PostManager` 回传最新几个帖子 |
| 顶部搜索栏 | **只搜现在这一页**（队伍页搜队伍、失物页搜失物…） | 不用新功能：网页把关键字送给该页的 Java search（规则要求处理都在 Java，所以**不在 JavaScript 里过滤**） |
| Teammate | 队伍加 **Category**（Hackathon、Business、Design…），可以筛选 | `TeamPost` 加 `category`；`PostManager.search` 可以按 category 筛选；`posts.txt` TEAM 格式改 |
| Lost & found | **真的上传照片**；**存 Date found** | `LostFoundPost` 加 `dateFound`（不能是未来的日期）；照片见下面 |
| Secondhand | **真的上传照片**；加 Category、Pickup location | `SecondHandPost` 加 `category`、`pickupLocation` |
| 照片上传（两个都用） | 网页把照片转成 base64 文字送给 Java；Java 用 `java.util.Base64`（JDK 自带，不是 Collections）解码，存成 `uploads/<postId>.jpg` 或 `.png`，txt 只存文件名 | 新 class `PhotoManager`：只接受 JPG/PNG、最大 5 MB，否则 `InvalidInputException`；删帖子时也删照片；`HttpServer` 提供 `/uploads/...` 让网页显示 |
| Spectrum import | **贴上内容**（不上传文件）。建议支援两种：①Spectrum（Moodle）的 **Calendar 导出（iCal / .ics）** 内容，Java 用 String 方法读 `BEGIN:VEVENT`、`SUMMARY`、`DTSTART`、`CATEGORIES`；②我们自己的格式 `code|name|title|date|attended/total`。出席率 Spectrum 导不出来，还是要用户自己填 | `CourseManager.importFromText(student, text)`：自动判断是 ics 还是我们的格式；坏的行跳过并计数。**要用户先去 Spectrum 看能不能导出 calendar，贴一份样本给 Claude 确认格式** |
| Calendar | **支援每周重复** | `PersonalActivity` 加 `repeat`（NONE / WEEKLY）和 `repeatUntil`；显示某一周时 Java 算出这一周的重复活动；检查时间重叠时也要算重复的活动；`calendar.txt` 格式改 |
| Résumé | Export PDF、Profile 自动带进简历：**先不管** | — |
| Campus assistant | **存对话记录**；右下角 "Ask Campus AI" **弹出小聊天框**，跟 Campus assistant 页面共用同一份记录，小框里有"Open full page" | 新文件 `chat_history.txt`：`userId|time|USER or AI|text`；`ChatHistoryManager`（数组 + 计数器）：读自己的记录、加一条、清除自己的记录（只能看自己的）。只存用户看到的对话 |
| Settings & profile | **University、Course/year、Experience、Honours 都要存** | `Student` 加这 4 个栏位；`users.txt` 格式再加 4 栏；`UserManager.updateProfile` 一起检查长度 |
| 通知 | 先不做 | — |

## 5D. Teammate finder：成员资料 + 共同空闲时间（2026-11-26 用户要求）
Figma prompt 在 `figma prompt teammate 20261126.md`（Claude 先检查了 Figma 现在的画面才写的）。
- Figma 现况（2026-11-26）：修改 prompt 已经贴过，多了 29–62 号画面和 Admin 画面。队长画面（44–48、62）已经有了；别人看到的队伍页（08）还没有队员和空闲时间；20、21、26 是 LoopLab 的复制品，要修正。

### 用户要的
1. Team details 页面显示**队长和所有队员的 profile**，以及他们的 **availability calendar**。
2. Calendar **不显示做什么活动**，只显示**忙（Busy）和有空**的时间。
3. 队长看得到**申请加入的人的 profile**（和他们的空闲时间）。

### 谁看得到什么（隐私规则）
| 资料 | 任何登入的学生 | 同队队员 | 队长看申请人 |
|---|---|---|---|
| 名字、学院、年级、大学、技能、availability 文字、经历、奖项 | ✅ | ✅ | ✅ |
| Calendar 的忙或有空（**不显示标题**，PUBLIC 的活动在这里也不显示标题） | ✅ | ✅ | ✅ |
| Email | ❌ | ✅ | ✅ |
| 学号、密码 | ❌ | ❌ | ❌ |
| 功课 deadline | ❌ | ❌ | ❌ |

### 新增"所有人都有空"的时间（Everyone free）
- Java 把一周切成**每 30 分钟一格**，每天 08:00–23:00 是 30 格，一周 7 天。每个人用一个 `boolean[7][30]` 表示忙不忙，这是数组，不是 Collections。
- 只要任何一个队员在那一格忙，那格就不是"所有人都有空"。最后把连续有空的格子合并成时段，例如 "Tue 19:00–22:00"。
- 每周重复的活动也要算进去。
- 队长看申请人时，再算一次"如果他加入"的共同空闲时间。
- 报告 3.2 节可以用这个当"key method"的例子，因为它有二维数组和 loop，很适合展示。

### backend 要加的
- `UserManager.getPublicProfile(viewer, userId)`：回传不含学号和密码的资料；不是同队队员，也不是队长看申请人时，email 回传空的。
- `CalendarManager.getBusyBlocks(ownerId, weekStart)`：只回传时间（日期、开始、结束），**不回传标题**。
- 新 class `AvailabilityCalculator`：
  - `boolean[][] busyGrid(ownerId, weekStart)`
  - `String[] commonFreeSlots(String[] userIds, int count, weekStart)`
- `TeamManager.getMembers(teamId)`：队长 + ACCEPTED 的人，回传 `User[]`。
- `TeamManager.isMember(userId, teamId)`：给 email 的权限检查用。
- 新的测试：有人看别人的 calendar 不会拿到标题；不是队员拿不到 email；共同空闲时间算得对（包括每周重复的活动）。

**这样 txt 文件会变成：** users、posts、join_requests、resumes、courses、assignments、spectrum_import（范例）、campus_info、banned_words、ai_log、report、**events、calendar、chat_history**，以及 `uploads/` 文件夹（照片）。

## 5A. Figma 设计（旧，已被 5B 取代）
- prompts 在 `figma prompts 20261125.md`。一次只贴一个，确认好了再贴下一个，**不要一次做太多**。
- **第一批**（现在做，都是这次讨论到的功能）：
  1. Spectrum courses & deadlines（Figma 里还没有）
  2. Calendar（新功能）
  3. Teammate finder 的新功能：比赛下拉选单、新增比赛、队长看申请人和 Fit 分数、确认组队、FORMED 状态
- Lost & found、Second-hand market 已有设计，**先保留不动**。
- 简历、校园助手、Admin、学习计划，以及错误和"AI 不可用"的画面，**先放着**，下一批再做。
- Figma 做好后，写网页时（第 3 步）照 Figma 的画面做。prompt 里的栏位和错误信息都跟 Java backend 一致。
- Sidebar 会多两项："Spectrum courses"和"Calendar"。

## 6. 已决定的事
- ILMU：3 个月 RM300 的计划，额度够用。**还要测试**：key 能不能从我们的程序调用、计划包括哪个模型（可能是 `ilmu-glm-5.3-flash`，不是 `ilmu-mini-v3.3`）。
- 组队成功 = 先 request → 队长 accept → **队长按"确认组队"**。
- 加 `ScheduleConflictException`。
- 比赛由用户 host team 时自己新增，不用组员去找。
- 同意上面的优先顺序。
- **AI 不设每日次数上限**（用户决定）。做法：
  - `config.txt` 的 `AI_DAILY_LIMIT` 默认改成 `0`，`0` 代表没有上限。`PromptGuard.checkDailyLimit()` 遇到 `0` 就直接通过。
  - 代码保留，以后真的需要时，只要把数字改大就能打开。
  - `AILimitExceededException` 保留，但平常不会出现，所以**视频不用演示它**。报告的异常表写"上限关闭（设为 0）时不会抛出"。
  - ILMU 自己有每分钟 60 次的限制，超过会回 429，`AIHelper` 会把它变成 `AIServiceException`，然后走 fallback。
  - 输入检查（不能空白、不超过 300 字、禁用词）**照样保留**。
  - 记得更新 `config.example.txt`、`config.txt`、README，以及 `BackendTest` 里"daily AI limit"那个测试（改成测试 limit 设为 0 时不会抛异常）。

### Admin、注册和登入（2026-11-25 决定）
- **Admin 功能**：维持 backend 已有的（查看和删除帖子、查看用户、删除用户、解锁、FAQ 新增和删除、报告、AI log），再加**比赛管理**（核实、修改、删除），报告加上比赛和组队成功的数量。
- **删除用户**：只删帐号，他的帖子和其他资料保留（维持现在的做法）。
- **FAQ 不加"修改"功能**（只有新增和删除）。
- **检举帖子**：不做，写进报告的"未来改进"。
- **忘记密码**：不做。
- **只有一个 Admin**：预设在 `users.txt`，不能注册新的 Admin。
- **注册**：填资料 → Java 检查 → 模拟 OTP（`output/otp_outbox.txt`）→ 建立 Student 帐号。
- **登入**：学号或 email + 密码，错 3 次锁住。Admin 和学生用同一个登入页面，Java 判断角色后进到不同的画面。
- **网页的 session（写 HttpServer 时一定要做）**：登入成功后 Java 给浏览器一个 token，之后每个请求都带着它。Token 存在 `Session[]` + 计数器里（不用 HashMap）。登出时删除这个 token。
- Figma：Admin 是 Prompt 4，注册和登入的补充画面是 Prompt 5（在 `figma prompts 20261125.md`）。

## 7. 还没决定的事
- 3 人分工（报告和视频都要每个人讲自己的部分）。
- 视频格式和平台（问讲师）。

## 参考来源
- ILMU OpenAI Compatibility: https://docs.ilmu.ai/docs/developer-tools/openai-compatibility
- ILMU Overview: https://docs.ilmu.ai/docs/getting-started/overview
- ILMU Models: https://docs.ilmu.ai/docs/models/overview
- ILMU Pricing: https://docs.ilmu.ai/docs/models/pricing.md
- ILMU Rate limits: https://docs.ilmu.ai/docs/platform/rate-limits.md


### 2026-12-01 新档案格式（Spectrum 课表 + Harvard 履历）
| 档案 | 格式 | 例子 |
|---|---|---|
| `courses.txt` | `studentId\|code\|name` | `U0001\|WIX1002\|Fundamentals of Programming` |
| `classes.txt` | `id\|studentId\|courseCode\|LECTURE/TUTORIAL/LAB/OTHER\|MON..SUN\|start\|end\|location\|ONLINE/OFFLINE` | `K0001\|U0001\|WIX1002\|LECTURE\|MON\|10:00\|12:00\|DK1, FSKTM\|OFFLINE` |
| `resumes.txt` | `studentId\|fullName\|email\|phone\|location\|linkedin\|website\|updatedAt` | `U0001\|Ali Tan\|ali@siswa.um.edu.my\|…` |
| `resume_entries.txt` | `studentId\|EDU/EXP/PROJ/SKILL\|a\|b\|c\|d\|start\|end\|bullets`（bullets 用 `\n` 分开） | `U0001\|EXP\|Grab\|Intern\|KL\|\|2025-06\|PRESENT\|Built …` |
| `spectrum_import.txt` | 课：`code\|name\|type\|day\|start\|end\|location\|mode`；功课：`code\|name\|title\|YYYY-MM-DD` | 见档案开头的说明 |

规则（Java）：
- 课只能在 07:00–23:00；offline 一定要填地点；两堂课同一时间 → `ScheduleConflictException`。
- 其他活动可以重叠，`CalendarManager.markOverlaps()` 会写进 `overlap`。
- 履历的日期格式是 `2024-09`、`2024`、`PRESENT` 或 `EXPECTED 2027-06`。每段最多 8 个 bullet，每个最多 300 字，整份最多 40 段。
- Résumé check 由每个子类的 `checkProblems()` 加上 `Resume.check()` 产生。
- AI 只用来改写单一 bullet（`ResumeBuilder.polish`），没有 key 时由 Java `tidy()` 处理。


- `CampusAssistant.readReply`：AI 选错标记（例如写 [GENERAL] 但内容写明来自 [Q196]）时，Java 用内容里真正送出过的题号当来源，并去掉 "hmm, actually…" 这种第一行。
- `CampusAssistant.matches`：AI 没写来源时，Java 比对答案和送出的每一题：数字必须全部都在该题里，长单词要有一半以上（少于两个数字时 80%）相同，才显示 "Matches the FAQ: Q196."。
