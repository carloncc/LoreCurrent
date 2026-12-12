# LoreCurrent · 序澜

LoreCurrent is a Windows desktop writing studio for AI-assisted long-form fiction. Download the portable x64 executable from [Releases](https://github.com/carloncc/LoreCurrent/releases) and double-click it. Windows needs the Microsoft Edge WebView2 Runtime.

## Writing a novel

1. Enter a premise and choose the novel's writing language. A configured OpenAI-compatible model generates the brief and structured story bible before planning the whole-book timeline. The library includes an offline sample novel for exploring the workflow.
2. Edit characters, locations, scenes, factions, world rules, items, relationships, and foreshadowing in the story bible. Link entries to one another and to the events and chapters that use them. Review AI-proposed entries before adding them.
3. Move event cards on the timeline canvas and connect story routes or direct causes. Search for an event to locate it on the canvas or list. Preview alternate routes and AI-proposed phase events before applying them.
4. Set the novel's length and chapter targets in Story Setup. Find chapters by number, title, beat, or writing status. Arrange them in reading order, draft from a beat alone, or plan up to 24 chapters around a single milestone.
5. Choose unwritten chapters before adding them to the draft queue. You can pause the queue for each novel, finish the active job, or cancel waiting jobs together. Review drafts against canon at each event's story time. Reviews follow the chapter revision, and changes with missing evidence remain in history.
6. Open Chapter References to inspect automatically included excerpts and canon or pin a passage from an earlier chapter. Select text in the manuscript to request an AI revision, preview it alongside the original, and apply it to the selection.
7. Save and restore manuscript versions. Export Markdown, UTF-8 text, or JSON with the story bible, canvas and version history. Restore a JSON backup from the library as a separate novel.

The Rain City sample works offline. Generate chapter 2 and run its local review to try approving a character's rank change.

The interface supports Simplified Chinese and English. Each novel has a separate writing-language setting.

## Local data and AI

The application stores projects in `com.novelstudio.zheye/studio.sqlite3` under your Windows application-data directory and migrates eligible work from earlier versions. AI requests send the relevant project context to the provider configured in Model Settings. API keys are stored in Windows Credential Manager.

In Model Settings, enter the API address and key to load the provider's available models. Pick a model from the dropdown, or enter its ID manually if the provider has no model list. Test the connection before saving. [Model list API reference](https://developers.openai.com/api/reference/resources/models/methods/list)

## Development

Use Windows x64, Node.js 22 or later, the Rust MSVC toolchain, Visual Studio Build Tools, and the WebView2 Runtime.

```powershell
npm.cmd ci
npm.cmd test
npm.cmd run tauri dev
npm.cmd run tauri build -- --no-bundle
```

The build produces `src-tauri/target/release/novel-studio.exe`. The HTML prototype at `prototype/novelspan-home.html` runs offline with the list-view timeline and sample generation.
