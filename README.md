# LoreCurrent · 序澜

LoreCurrent is a Windows desktop writing studio for AI-assisted long-form fiction. Download the portable x64 executable from [Releases](https://github.com/carloncc/LoreCurrent/releases) and double-click it. Windows needs the Microsoft Edge WebView2 Runtime.

## Writing a novel

1. Enter a premise and choose the novel's writing language. A configured OpenAI-compatible model generates the brief and structured story bible before planning the whole-book timeline. The library includes an offline sample novel for exploring the workflow.
2. Edit characters, locations, scenes, factions, world rules, items, relationships, and foreshadowing in the story bible. Link entries to one another and to the events and chapters that use them. Review AI-proposed entries before adding them.
3. Move event cards on the timeline canvas and connect story routes or direct causes. The list view shows the same events in story-time order. Preview the effect of adopting an alternate route before confirming it.
4. Arrange events into chapters in the order the reader encounters them. Generate drafts and review the manuscript against canon at each event's story time. Confirm evidence-backed canon changes individually.
5. Save and restore manuscript versions. Export Markdown, UTF-8 text, or JSON with the story bible, timeline, and version history.

The interface supports Simplified Chinese and English. Each novel has a separate writing-language setting.

## Local data and AI

The application stores projects in `com.novelstudio.zheye/studio.sqlite3` under your Windows application-data directory and migrates eligible work from earlier versions. AI requests send the relevant project context to the provider configured in Model Settings. API keys are stored in Windows Credential Manager.

## Development

Use Windows x64, Node.js 22 or later, the Rust MSVC toolchain, Visual Studio Build Tools, and the WebView2 Runtime.

```powershell
npm.cmd ci
npm.cmd test
npm.cmd run tauri dev
npm.cmd run tauri build -- --no-bundle
```

The build produces `src-tauri/target/release/novel-studio.exe`. The HTML prototype at `prototype/novelspan-home.html` runs offline with the list-view timeline and sample generation.
