(() => {
  const english = Object.fromEntries(`
AI 草案|AI Draft
AI 生成|AI Generation
AI 没有返回新的有效设定。|The model returned no new valid entries.
API 密钥|API Key
全部|All
全书|Whole Book
主线|Main
候选|Alternate
转折|Turning Point
伏笔|Clue
回收|Payoff
铺垫|Setup
作品库|Library
新建作品|New Novel
模型设置|Model Settings
模型名称|Model Name
模型名称（可手动输入）|Model Name (or Enter Manually)
可用模型|Available Models
请选择模型|Choose a Model
刷新模型列表|Refresh Models
正在获取模型列表…|Fetching Models…
填写当前服务的密钥后自动获取，也可以点击刷新。|Enter the key for this service to fetch models automatically, or click Refresh Models.
服务未返回可用模型。请手动填写模型名称。|The provider returned no available models. Enter the model name manually.
服务未提供模型列表。请手动填写模型名称。|The provider does not expose a model list. Enter the model name manually.
服务返回了无法识别的模型列表。请手动填写模型名称。|The provider returned an unrecognized model list. Enter the model name manually.
模型列表过大。请手动填写模型名称。|The model list is too large. Enter the model name manually.
获取模型列表超时，请重试。|The model list request timed out. Try again.
API 密钥格式无效。|The API key format is invalid.
界面语言|Interface Language
写作语言|Writing Language
背景动效|Background Motion
暂停背景动效|Pause Background Motion
播放背景动效|Play Background Motion
最小化|Minimize
最大化或还原|Maximize or Restore
关闭|Close
无法保存工作台。请保留窗口，稍后重试。|The workspace could not be saved. Keep the window open and try again.
写下你的故事灵感|What story are you imagining?
从一句话开始，生成作品简报与世界观草案。|Start with one sentence and develop a story brief and world.
故事灵感|Story Premise
例如：有座城市只在雨夜出现，而唯一见过它的人是一位地图师。|For example, a city appears only on rainy nights, and only one cartographer has ever seen it.
生成设定|Build the Story
离线起稿|Start Offline
创作工作区|Writing Workspace
更多工具|More Tools
故事设定|Story Setup
设定库|Story Bible
设定类型|Entry Category
搜索设定|Search Entries
搜索事件|Search Events
事件搜索结果|Event Search Results
按事件标题、描述或阶段查找|Search by event title, description, or phase
没有符合搜索条件的事件。|No events match the search.
可输入更多关键字缩小范围。|Enter more terms to narrow the search.
搜索章节|Search Chapters
按章号、标题或章纲查找|Search by chapter number, title, or beat
章节状态|Chapter Status
本章参考资料|Chapter References
先保存编排，再查看本章参考资料。|Save the outline before viewing its chapter references.
固定的资料随章节保存，有效的片段会进入生成请求。|Pins are saved with this chapter. Available passages are sent with drafting requests.
已固定的前文|Pinned Earlier Text
还没有固定前文。|No earlier text pinned yet.
这个来源已不在可用前文中。|This source is no longer available as earlier text.
原文已修改，请重新固定片段。|The original text changed. Pin an updated passage.
正文太长，请固定其中一段。|The chapter is too long to pin in full. Select a passage.
移除固定|Unpin
选一章作为参考|Earlier Chapter
选择前文|Select an Earlier Chapter
前文预览，可选中片段|Preview Earlier Text or Select a Passage
可固定整章短文或选区。每章最多固定 6 个来源。|Pin a short chapter or a selected passage. Each chapter can have six sources.
请从本章之前选一个可用来源。|Choose an available chapter before this one.
已固定 6 个来源。请先移除一个。|Six sources are pinned already. Unpin one first.
固定到本章|Pin to This Chapter
自动参考资料|Automatic References
前文片段|Earlier Passages
暂无可用的前文片段。|No earlier passages are available.
原章节|Original Chapter
事件发生时的设定|Canon at Event Time
没有关联设定。|No linked canon entries.
作品信息与写作要求|Novel Details and Writing Instructions
后续事件提示|Upcoming Events
改写选区|Revise Selection
请选中一段正文，最多 6000 个字符。|Select a passage of up to 6,000 characters.
正文选区|Selected Text
改写要求|Revision Direction
改写结果|Revision Result
请填写改写要求。|Enter a direction for the revision.
例如：让对话更克制，保留钥匙这条线索。|For example, make the dialogue more restrained and keep the clue about the key.
生成改写预览|Preview Revision
正在改写选区…|Revising Selection…
正文或参考资料已变动，请重新生成改写。|The manuscript or its references changed. Request a new revision.
模型返回的文字与原选区相同。|The returned text matches your selection.
确认选区改写|Review Selection Revision
原选区|Original Selection
建议改写|Suggested Revision
应用时只替换选中的文字，并保留改写前的版本。|Applying the revision replaces the selection and preserves the previous version.
应用到选区|Apply to Selection
局部改写前|Before Passage Revision
局部改写|Passage Revision
选区已更新，已保存改写前版本。|Selection updated. The previous version was saved.
没有符合筛选条件的章节。|No chapters match these filters.
有未保存的编辑|Unsaved Changes
有未保存的编辑。要放弃并继续吗？|Discard unsaved changes and continue?
设定详情|Entry Details
整书时间线|Story Timeline
时间线事件|Timeline Events
章节编排|Chapter Outline
正文与审阅|Manuscript & Review
作品总览|Overview
生成任务|Generation Jobs
版本与导出|Versions & Export
工作台设置|Workspace Settings
排队中|Queued
生成中|Generating
已完成|Completed
已取消|Canceled
失败|Failed
已审阅|Approved
待复核|Needs Review
已归档|Archived
未分阶段|Unassigned Phase
未关联|Unlinked
暂无设定。|No entries yet.
暂无引用。|No references yet.
浏览器未允许文件存储。关闭页面前，可以在「版本与导出」保存作品。|File storage is unavailable. Export a backup before closing the page.
本地数据库保存失败。请稍后重试或导出备份。|The local database could not be saved. Try again or export a backup.
从已有作品继续，或写下一段新灵感。|Return to a novel or start with a new idea.
最近编辑的作品|Recently Edited Novels
最近编辑|Recently Edited
继续创作|Continue Writing
查看全书创作进度和下一步。|See your progress across the novel and pick up where you left off.
打开整书时间线|Open Story Timeline
题材待定|Genre Undecided
作品简报|Story Brief
作品名|Novel Title
编辑简报与设定|Edit Brief and Setting
创作进度|Writing Progress
运行中|Running
篇幅规划|Length Plan
全书目标|Novel Length Target
全书目标（选填）|Novel Length Target (Optional)
作品单章目标（选填）|Chapter Length for This Novel (Optional)
预计章节数|Estimated Chapters
篇幅进度|Length Progress
预计章节数按目标篇幅计算，主线事件数由整书时间线决定。|The chapter estimate follows the length target. Plan milestones separately on the timeline.
章节进度|Chapter Progress
查看时间线|View Timeline
规划章节|Plan Chapters
打开编排|Open Outline
已审阅章节|Approved Chapters
有正文|Drafted
待生成|Awaiting Draft
还没有章节。|No chapters yet.
正文字符|Manuscript Length
编辑设定|Edit Setup
保存设定|Save Entry
作品简报、世界规则和关键角色。|Develop the brief, world rules, and main characters.
打开设定库|Open Story Bible
创作记录|Story Notes
本地草案|Local Draft
原始灵感|Original Premise
故事结构|Story Structure
查看整书时间线|View Story Timeline
世界与角色|World and Characters
时空与地点|Time and Place
世界规则与代价|World Rules and Costs
关键角色与关系|Key Characters and Relationships
待补充|To Be Developed
定下作品名称、题材和冲突。|Define the title, genre, and central conflict.
题材与基调|Genre and Tone
一句话简介与主要冲突|Logline and Central Conflict
明确影响剧情的规则和人物关系。|Describe the rules and relationships that shape the plot.
管理角色、世界与剧情场景，并查看它们在全书中的引用。|Manage characters, world details, and scenes, and see where they appear in the novel.
新建设定|New Entry
放弃尚未保存的设定编辑？|Discard unsaved changes to this entry?
显示已归档|Show Archived
选择左侧条目以查看设定，或新建一张设定卡。|Choose an entry to view its details, or create one.
没有符合条件的设定。|No matching entries.
提取旧设定|Extract Legacy Notes
审核 AI 设定草案|Review AI Entries
选择要加入设定库的条目。|Select the entries to add to the story bible.
添加所选设定|Add Selected Entries
名称|Name
简介|Summary
关联设定|Linked Entries
关联事件|Linked Event
关联章节|Linked Chapter
编辑|Edit
归档|Archive
恢复归档|Restore Entry
引用位置|Used In
引用设定|Bible References
正史变更记录|Canon History
正史变更建议|Proposed Canon Changes
分支记录|Branch History
主线生效|Active in Main Route
设定变更已写入正史。|The change was added to canon.
确认变更|Confirm Change
舍弃建议|Dismiss Proposal
时间线已变动，请重新预览。|The timeline changed. Preview the branch again.
先把候选事件连到故事起点或主线。|Connect the alternate event to the story start or main route first.
预览主线路线|Preview Main Route
预览这条路线|Preview Route
当前主线|Current Main Route
采纳后的路线|Proposed Main Route
受影响的章节|Affected Chapters
含非主线事件|Contains Alternate Events
没有受影响的章节。|No chapters are affected.
候选事件发生前的设定|Canon Before the Alternate Event
采纳路线|Adopt Route
主线路线已更新。|The main route was updated.
切换画布|Canvas View
切换列表|List View
适应画布|Fit Canvas
放大|Zoom In
缩小|Zoom Out
拖动事件整理全书结构，连接故事路线或直接因果。|Arrange events on the canvas and connect story routes or direct causes.
连接类型|Connection Type
故事路线|Story Routes
直接因果|Direct Causes
实线为主线，虚线为候选。|Solid lines are main routes. Dashed lines are alternatives.
紫色连线表示直接因果。|Purple connections show direct causes.
从节点右侧拖到另一节点以连接，拖到空白处新建后续事件。|Drag from a right-hand handle to connect events. Drop on empty space to create a successor.
故事起点|Story Start
添加连接|Add Connection
删除连接|Remove Connection
起始节点|Source Node
目标事件|Target Event
连接端点无效。|Select valid endpoints for the connection.
事件不能连接到自身。|An event cannot connect to itself.
这条连接已存在。|This connection already exists.
这条连接会形成循环。|This connection would create a cycle.
连接不能逆着故事时间。|Connections must follow story time.
该生成稿对应旧的章节或设定，请重新生成。|This draft uses an older outline or canon. Generate it again.
证据或设定已变动，请重新核对。|The evidence or canon has changed. Review the chapter again.
此事件不在当前主线上。|This event is off the current main route.
找不到可更新的设定字段。|The proposed canon field could not be found.
按故事发生顺序梳理阶段、事件和因果。|Review phases, events, and causes in the order they happen.
添加事件|Add Event
故事阶段|Story Phase
管理阶段|Manage Phases
管理故事阶段|Manage Story Phases
定位阶段|Jump to Phase
补充阶段事件|Expand Story Phase
事件数量|Number of Events
补充方向（选填）|Expansion Direction (Optional)
生成事件草案|Generate Event Proposal
审核阶段事件草案|Review Phase Events
添加所选事件|Add Selected Events
每次可补充 1 至 12 个事件。|Add 1 to 12 phase events at a time.
AI 没有返回新的有效事件。|The model returned no new valid events.
所选事件已加入时间线。|The selected events were added to the timeline.
所选事件无法接入当前时间线。|The selected events could not be added to the current timeline.
部分事件已加入，其余事件与时间线冲突。|Some events were added. The others conflict with the timeline.
待添加事件|No Events Yet
故事事件|Story Events
筛选事件|Filter Events
没有符合筛选条件的事件。|No events match these filters.
事件详情|Event Details
添加一个事件后即可查看它的时间与因果。|Add an event to see its timing and connections.
这个事件还没有描述。|This event has no description yet.
阶段|Phase
类型|Type
前置事件|Direct Causes
无直接前置|No Direct Cause
章节引用|Chapter References
尚未分配|Unassigned
尚未分配到章节|No Chapter References Yet
编辑事件|Edit Event
事件标题|Event Title
故事日序|Story Day
事件类型|Event Type
发生了什么|What Happens
保存事件|Save Event
主线事件|Main Events
候选分支|Alternate Branch
故事线|Story Route
事件内容|Event Details
添加到时间线|Add to Timeline
新增阶段名称（选填）|New Phase Name (Optional)
保存阶段|Save Phases
按读者看到的顺序安排章节，并从整书时间线引用事件。|Arrange chapters in reading order and link events from the story timeline.
拆章中…|Planning Chapters…
自动拆章|Suggest Chapters
生成未写章节|Draft Unwritten Chapters
选择要生成的章节|Choose Chapters to Draft
全选|Select All
加入生成队列|Add to Draft Queue
请至少选择一章。|Select at least one chapter.
没有可以入队的未写章节。|No unwritten chapters are ready to queue.
已入队。部分章节已写作或已在队列中。|Selected chapters queued. Chapters with drafts or active jobs were skipped.
新增章节|Add Chapter
章纲|Chapter Beat
规划多章|Plan Multiple Chapters
围绕里程碑规划多章|Plan Chapters Around a Milestone
主线里程碑|Main Milestone
规划章数|Number of Chapters
章纲方向（选填）|Outline Direction (Optional)
章纲可单独用于生成，也可以限定本章在某个里程碑中讲述的部分。|Draft from this beat alone or use it to define this chapter’s part of a milestone.
多章共用一个事件引用，每章都有自己的章纲。|The chapters share one milestone and each has its own beat.
请先在整书时间线上添加主线事件。|Add a main-route event to the story timeline first.
每个里程碑可一次规划 2 至 24 章。|Plan 2 to 24 chapters around a milestone at a time.
章纲不完整，请重新规划。|The proposed chapter beats are incomplete. Generate them again.
生成章节草案|Generate Chapter Proposal
目录末尾|End of Contents
插入位置|Insert After
时间线或章纲已变动，请重新规划。|The timeline or outline changed. Generate the chapter proposal again.
找不到插入位置。|The insertion point could not be found.
请选择已写章纲或关联主线事件、且尚未排队的章节。|Choose a chapter with a beat or a main-route event and no queued job.
请先写章纲或关联主线事件。|Write a chapter beat or link a main-route event first.
章节目录|Table of Contents
先新增一章，再从时间线选择要讲述的事件。|Add a chapter, then choose the events it will cover.
章节详情|Chapter Details
章节标题|Chapter Title
章内叙述顺序|Scene Reading Order
保存事件引用后可调整章内顺序。|Save the event references to adjust their reading order.
引用时间线事件|Link Timeline Events
生成初稿|Generate Draft
保存编排|Save Outline
添加章节后，可以将时间线事件编排成读者阅读顺序。|Add chapters to arrange timeline events in reading order.
跟踪章节初稿的生成与交付。|Track chapter drafts as they are generated.
返回章节编排|Back to Chapter Outline
生成任务状态|Generation Status
章节生成队列|Chapter Queue
暂停队列|Pause Queue
继续队列|Resume Queue
队列已暂停|Queue Paused
当前任务会完成，后续任务等待继续。|The current job will finish. Waiting jobs will start when you resume.
等待中的任务会在继续队列后生成。|Waiting jobs will start when you resume the queue.
取消待生成任务|Cancel Waiting Jobs
已取消待生成任务。|Waiting jobs canceled.
离线模板|Offline Template
本地模拟|Local Demo
查看生成稿|View Generated Draft
重新排队|Requeue
取消任务|Cancel Job
暂时没有生成任务|No generation jobs yet
选定章节和引用事件后，即可生成初稿。|Choose a chapter and its events to generate a draft.
前往章节编排|Open Chapter Outline
生成依据|Generation Context
使用该章引用的事件与当前设定。已有正文时，生成稿留在对应任务中。|Drafting uses linked events and current canon. Review generated drafts in this queue when a chapter already has text.
每章目标|Target per Chapter
写作偏好|Writing Preferences
调整默认值|Adjust Defaults
先建立一章，再开始写作。|Create a chapter to start writing.
核对稿件里的情节和时间线引用。|Review the manuscript against the timeline and canon.
选择章节|Select Chapter
章节正文|Chapter Manuscript
在这里写下正文，或从章节编排页发起生成。|Write your chapter here, or generate a draft from the outline.
字符 · 本地保存|characters · Saved Locally
保存版本|Save Version
正文审阅|Manuscript Review
审阅|Review
核对中…|Reviewing…
核对正文|Check Manuscript
本地核对|Local Review
AI 核对|AI Review
正文或设定已变动，请重新核对。|The manuscript or canon changed. Check it again.
证据已变动|Evidence Changed
核对正文是否覆盖所引用事件，并检查写作一致性。|Check the manuscript against its events and story canon.
本章尚未引用时间线事件。|This chapter has no linked events yet.
标记审阅通过|Approve Chapter
保存过的正文可逐版查看。导出按当前章节阅读顺序排列。|Compare saved versions and export the novel in its current reading order.
返回正文|Back to Manuscript
导出作品|Export Novel
保留章节标题和段落|Keeps chapter headings and paragraphs
纯文本|Plain Text
适合复制或导入编辑器|Copy or import into a text editor
作品资料|Story Data
导入作品|Import Novel
恢复作品备份|Restore Novel Backup
恢复为新作品|Restore as New Novel
备份会恢复为独立作品，原作品仍在作品库。|The backup will become a separate novel in the library.
作品备份已恢复。|The novel backup was restored.
作品备份超过 100 MB。|This novel backup exceeds 100 MB.
这不是有效的 LoreCurrent 作品备份。|This file is not a valid LoreCurrent novel backup.
备份包含失效的引用，无法恢复。|The backup contains broken references and could not be restored.
这份备份需要更新版本的 LoreCurrent。|This backup requires a newer version of LoreCurrent.
包含设定、事件与版本|Includes canon, events, and versions
正文版本|Manuscript Versions
查看|View
恢复|Restore
在正文页点击「保存版本」，即可在这里对照和恢复。|Save a version from the manuscript to compare or restore it here.
统一配置生成参数与界面偏好。|Configure drafting defaults and interface preferences.
返回总览|Back to Overview
写作默认值|Writing Defaults
新任务自动采用这些偏好。|New drafting jobs use these preferences.
每章目标字数|Target Length per Chapter
默认写作偏好|Default Writing Preferences
界面偏好|Interface Preferences
背景动效只出现在首页，并跟随系统的减少动态效果设置。|Background animation runs on the home screen and follows system reduced-motion settings.
首页背景动效|Home Background Motion
打开模型设置|Open Model Settings
保存工作台设置|Save Preferences
兼容服务地址|Compatible API Endpoint
OpenAI 兼容服务地址|OpenAI-Compatible API Endpoint
正文|Manuscript
模型请求会将相关设定或正文发送给所配置的服务。密钥存放在 Windows 凭据管理器。|Model requests send relevant story details or manuscript text to the configured service. The key is stored in Windows Credential Manager.
已存储，留空沿用|Stored · Leave blank to keep it
本机无密钥服务可留空|Optional for keyless local services
清除已存储的密钥|Remove Stored Key
测试连接|Test Connection
保存模型设置|Save Model Settings
正在测试连接…|Testing Connection…
正在保存…|Saving…
连接成功。|Connection succeeded.
模型设置已保存。|Model settings saved.
取消|Cancel
此版本没有正文。|This version has no manuscript text.
章节草案|Chapter Proposal
应用章节草案|Apply Chapter Proposal
拆章结果的事件顺序无效。|The chapter proposal has an invalid event order.
拆章结果未覆盖所有待分配事件。|The chapter proposal omits some events.
主线事件都已编排到章节。|All main events are assigned to chapters.
请选有事件引用且尚未排队的章节。|Choose a chapter with linked events and no queued job.
请在模型设置中配置 AI 服务后再生成。|Configure an AI provider in Model Settings to generate content.
找不到关联章节。|The linked chapter could not be found.
章节没有可写作的主线事件引用。|The chapter has no valid main-route event references.
生成期间章节或设定已变更，请重新生成。|The chapter or canon changed during generation. Try again.
正文为空。先写一段正文，再核对事件。|Write some manuscript text before checking its events.
正文只有一个段落，可检查断句与换行。|The manuscript has one paragraph. Check paragraph breaks.
正文核对结果已更新。|Manuscript review updated.
正文已编辑，请重新核对。|The manuscript changed. Review it again.
作品文件已导出。|Novel exported.
操作失败，请重试。|The operation failed. Try again.
先写下一点故事灵感。|Write a story premise first.
请先配置模型，也可以用离线模板开始。|Configure a model or start with an offline template.
正在准备简报与世界观草案…|Preparing the story brief and world…
新草案已保存到作品库。|The new draft was saved in your library.
请填写作品名和简介。|Enter a novel title and brief.
简报与设定已保存。|The brief and setup were saved.
请为事件填写标题。|Enter an event title.
故事日序超出该阶段与相邻阶段的时间范围。|The story day falls outside the range for this phase.
从候选事件创建的后续事件应先保存为候选。|Create a successor to an alternate event as an alternate first.
事件已加入时间线。|Event added to the timeline.
事件已保存。|Event saved.
同类型设定中已有这个名称。|An entry in this category already has that name.
设定已保存。|Entry saved.
请至少选择一个新条目。|Select at least one new entry.
所选设定已保存。|The selected entries were saved.
阶段名称不能为空。|Enter a name for every phase.
故事阶段已保存。|Story phases saved.
请填写章节标题。|Enter a chapter title.
章节已添加。|Chapter added.
章节编排已保存。|Chapter outline saved.
工作台设置已保存。|Workspace settings saved.
作品写作语言已更新。|The novel's writing language was updated.
时间线已变动。请重新生成章节草案。|The timeline changed. Generate a new chapter proposal.
章节草案已应用。|The chapter proposal was applied.
章节阅读顺序已调整。|Chapter reading order updated.
请先调整章节中的非主线事件。|Resolve the chapter's alternate events in the outline first.
已取消生成任务。|Generation canceled.
该章已有一个待完成的生成任务。|This chapter already has an active generation job.
打开章节正文|Open Manuscript
生成稿|Generated Draft
采用生成稿|Use Generated Draft
采用生成稿前备份|Backup Before Applying Draft
已标记为审阅通过。|Chapter approved.
手动保存|Manual Save
正文为空，暂时没有可保存的版本。|Write some manuscript text before saving a version.
已保存正文版本。|Manuscript version saved.
恢复前会保留当前正文的副本。|A copy of the current manuscript will be saved before restoring.
恢复此版本|Restore This Version
恢复前备份|Backup Before Restore
已恢复所选版本。|The selected version was restored.
初稿|First Draft
折页版本|Legacy Version
无法打开 Windows 凭据管理器。|Windows Credential Manager could not be opened.
无法读取 Windows 凭据管理器中的模型密钥。|The model key could not be read from Windows Credential Manager.
无法更新 Windows 凭据管理器中的模型密钥。|The model key could not be updated in Windows Credential Manager.
请先在模型设置中填写文本模型名称。|Enter the text model name in Model Settings.
请填写有效的模型服务地址，例如 https://api.example.com/v1。|Enter a valid model endpoint, such as https://api.example.com/v1.
模型服务请使用 HTTPS。本机模型可使用 http://127.0.0.1 地址。|Use HTTPS for remote providers. Local models may use http://127.0.0.1.
无法初始化模型连接。|The model connection could not be initialized.
模型请求超时。当前章节可重试。|The model request timed out. Try again.
无法连接模型服务。请检查地址和网络。|Could not connect to the provider. Check the endpoint and network.
模型拒绝访问。请检查 API 密钥与模型权限。|The provider denied access. Check the API key and model permissions.
找不到接口或模型。请检查 API 地址和模型名。|The endpoint or model was not found. Check the API URL and model name.
模型服务请求过多。稍后可以继续。|The provider is rate limiting requests. Try again later.
模型接口返回了无法读取的响应。|The model API returned an unreadable response.
模型响应达到输出上限。请缩短单章目标字数或更换模型。|The model reached its output limit. Reduce the draft length or choose a different model.
模型连接暂时不可用。|The model connection is temporarily unavailable.
模型返回的内容不符合所需格式。可以重试或更换模型。|The model returned an unexpected format. Retry or choose another model.
模型未返回有效的结构化设定。请重试生成。|The model returned no valid structured entries. Generate the story again.
模型至少应规划三个故事阶段。请重试生成。|The model must plan at least three story phases. Try again.
每个阶段需要包含主线事件。请重试生成。|Each phase must include a main event. Try again.
模型给出的事件时间超出可编辑范围。|The model returned a story day outside the supported range.
作品上下文过长，请缩短设定或当前章节后再试。|The story context is too long. Shorten the current chapter or setup and retry.
模型没有返回可用的核对结果，请重试。|The model returned no usable review findings. Try again.
请选择一个本地文件位置。|Select a local file location.
导出内容过大。|The export is too large.
工作台数据格式无效。|The workspace data format is invalid.
`.trim().split("\n").map((line) => line.split("|")));

  const patterns = [
    [/^第 (\d+) 章$/, (_, count) => `Chapter ${count}`],
    [/^第 (\d+) – (\d+) 日$/, (_, a, b) => `Days ${a}–${b}`],
    [/^阶段 (\d+)$/, (_, count) => `Phase ${count}`],
    [/^(\d+) 个故事阶段 · (\d+) 个时间线事件$/, (_, a, b) => `${a} phases · ${b} timeline events`],
    [/^(\d+) 章 · (.+)$/, (_, count, date) => `${count} chapters · ${date}`],
    [/^(\d+) 章$/, (_, count) => `${count} chapters`],
    [/^(\d+) 章已审阅$/, (_, count) => `${count} chapters approved`],
    [/^(\d+) \/ (\d+) 章已审阅$/, (_, count, total) => `${count} / ${total} chapters approved`],
    [/^(\d+) 部作品$/, (_, count) => `${count} novels`],
    [/^(\d+) 个版本$/, (_, count) => `${count} versions`],
    [/^(\d+) 个阶段$/, (_, count) => `${count} phases`],
    [/^(\d+) 个事件$/, (_, count) => `${count} events`],
    [/^(\d+) 个事件引用$/, (_, count) => `${count} event references`],
    [/^(\d+) 个主线事件$/, (_, count) => `${count} main events`],
    [/^([\d,]+) 字$/, (_, count) => `${count}`],
    [/^(.+ · [\d,]+) 字符$/, (_, rest) => `${rest} chars`],
    [/^初稿 · (.+)$/, (_, date) => `Draft · ${date}`],
    [/^引用于 (.+)$/, (_, titles) => `Used in ${titles}`],
    [/^上移 (.+)$/, (_, title) => `Move up: ${title}`],
    [/^下移 (.+)$/, (_, title) => `Move down: ${title}`],
    [/^提前讲述 (.+)$/, (_, title) => `Move earlier: ${title}`],
    [/^延后讲述 (.+)$/, (_, title) => `Move later: ${title}`],
    [/^已识别 (\d+) 段正文。$/, (_, count) => `Found ${count} paragraphs.`],
    [/^「(.+)」在正文中有词语线索。$/, (_, title) => `The manuscript may cover “${title}”.`],
    [/^请人工核对「(.+)」是否已落实。$/, (_, title) => `Manually check whether the manuscript covers “${title}”.`],
    [/^把 (\d+) 个待编排的主线事件拆成 (\d+) 章。应用后可以继续调整章节和叙述顺序。$/, (_, a, b) => `Group ${a} main events into ${b} chapters. You can still adjust the reading order after applying.`],
    [/^模型服务返回 HTTP (\d+)。请检查连接设置后重试。$/, (_, code) => `The provider returned HTTP ${code}. Check connection settings and try again.`],
    [/^保存导出文件失败：(.+)$/, (_, error) => `The export could not be saved: ${error}`],
  ];

  function translate(value, language) {
    if (language !== "en" || typeof value !== "string") return value;
    if (Object.hasOwn(english, value)) return english[value];
    for (const [pattern, format] of patterns) if (pattern.test(value)) return value.replace(pattern, format);
    return value;
  }

  const textContent = (value, language) => value.replace(/^([\s\u3000]*)(.*?)([\s\u3000]*)$/s,
    (_, prefix, body, suffix) => prefix + translate(body, language) + suffix);
  const attribute = /\b(aria-label|placeholder|title)="([^"]*)"/g;
  function markup(source, language) {
    if (language !== "en") return source;
    return source.replace(/<[^>]*>|[^<]+/g, (token) => token.startsWith("<")
      ? token.replace(attribute, (_, name, value) => `${name}="${translate(value, language).replaceAll('"', '&quot;')}"`)
      : textContent(token, language));
  }

  const originalText = new WeakMap();
  const originalAttributes = new WeakMap();
  function existing(root, language, includeText = true) {
    const elements = [root, ...root.querySelectorAll("[aria-label], [title], [placeholder]")];
    for (const element of elements) {
      if (element.id === "motion-toggle" && originalAttributes.has(element)) continue;
      const attributes = originalAttributes.get(element) ?? {};
      for (const key of ["aria-label", "title", "placeholder"]) {
        if (!element.hasAttribute(key)) continue;
        attributes[key] ??= element.getAttribute(key);
        element.setAttribute(key, translate(attributes[key], language));
      }
      originalAttributes.set(element, attributes);
    }
    if (!includeText) return;
    const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
    for (let node = walker.nextNode(); node; node = walker.nextNode()) {
      if (node.parentElement.closest("select, .brand-name, .status, textarea")) continue;
      if (!originalText.has(node)) originalText.set(node, node.data);
      node.data = textContent(originalText.get(node), language);
    }
  }

  const detect = () => navigator.language?.toLowerCase().startsWith("zh") ? "zh-CN" : "en";
  globalThis.loreLocale = { translate, markup, existing, detect };
})();
