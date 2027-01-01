# Themes MCP plugin

## Still images and follow-up edits

Use [ai-image-production](skills/ai-image-production/SKILL.md) for artwork, photographs, covers and storyboard frames. Codex can suggest this skill through its local prompt hook. The hook does not dispatch jobs or transmit the prompt. Other hosts can use the skill or MCP prompt directly.

For a bounded change to an owned still, `themes_edit_regions` plans the mask and estimates the cost before generation. It applies color changes directly, sends only context crops for new content, restores the full canvas and checks every protected pixel in the encoded PNG. The private result has its own generation handle for the next revision. See the [workflow](skills/ai-image-production/SKILL.md#change-part-of-a-saved-still).

The local receipt helper records a delivered image by its SHA-256 digest under `.themes/images/` beside the file. It stores only opaque generation and parent handles, workflow, thread, model, rendition and digest. Keep this folder private. The helper never uploads anything. A changed file needs fresh verification. Resolve the handle against the connected account before editing. A receipt does not authorize spending or transfer.

## Choose a production technique

Use [image-video-production](skills/image-video-production/SKILL.md) or the corresponding MCP prompt. For a mixed shot, call `themes_production_guide` with topic `route` and a typed request. Short catalogs can look up the exact tool via `themes_discover` and call `themes_execute`. Restore a selected source per shot on subsequent revisions. Keep private project notes local. The route is advisory and never starts a generation.

## Optional project instructions

From this plugin directory, preview a project-level instruction block with:

```sh
python3 skills/image-video-production/scripts/project-guidance.py /path/to/project --client codex
```

Use `--client codex` or `opencode` for AGENTS.md, `claude` for CLAUDE.md and `cursor` for .cursor/rules/themes-production.mdc. Codex and OpenCode share a single block. Review the diff before adding `--apply`. Preview removal with `--remove`, then combine with `--apply` to remove. This is opt-in and local. No installation hook writes instructions. Check for existing conflicting instructions before opting in. Restart or reopen the project as needed for the client to load its files.


## Review a video or compare edits

Select the [video-review skill](skills/video-review/SKILL.md) or the MCP prompt `video-review`. Direct clients can call `themes_skills` with `{"action":"read","source":"bundled","name":"video-review"}` without installing a second connection. The guide includes the local commands, adaptive sampling, speech, waveform and dialogue checks, paid Gemini rubric review, evidence requirements and repair verification. Opening it submits no media and incurs no model charge.

The first `themes_inspect_media` overview includes a `motionSheet` for clips up to three minutes. Use its peaks, holds and changes of direction to choose evidence windows. Open the [local motion sheet](skills/themes-mcp/references/video-observation.md#read-motion-across-a-film) for the interactive graph and frame data.

For transformations, wingbeats and flybys select the MCP prompt `motion-review` or see [motion review](skills/motion-review/SKILL.md) and the [matte and cue commands](skills/motion-graphics-direction/SKILL.md#animate-and-measure-a-pass). The reader runs locally with Node 22 and FFmpeg. Its `input` can go directly to `themes_validate_motion` or into `current.silhouettes` alongside the evaluated frames in `themes_review_motion`. Check the connected schema first. Use the local report for private footage. For blind comparisons collect the creative verdict before revealing measurements.

## Verify a client without generating media

1. Check for one production Themes connection and the bundled video-review skill where
   plugin skills are supported. For direct MCP clients, add the skills directory
   separately if the host supports it. Authorize the account in each client.
2. Ask the agent to list one owned thread with `themes_library` using
   `{"action":"threads","limit":1}`. An empty list is a valid result. On short
   lists use `themes_access_catalog` with `{"tool":"themes_library"}`, then
   `themes_access_tool` with the returned version, tool name and arguments.
3. In a host with MCP Apps, open `themes_open_workspace` directly, select an
   existing thread and check that its gallery loads. Check playback on an
   existing clip and return to All threads. For a text client check the
   returned thread labels and links instead. Do not start a generation.
4. Repeat in a fresh session and check the workspace listing, member access
   and sign-in independently on each desktop, web and mobile surface.

## Private skills in 0.24.0

Use **Themes skills** to browse the bundled guides and your account workflows. Ask “Show my Themes skills” or select `themes-skills`. Open a named skill to see its complete SKILL.md. Visual Theme attachments remain discoverable through `themes_search_themes` with `skillOnly` enabled.

Use **Extract skill** or ask “Turn the last task into a Themes skill”. The host reviews the visible conversation. An optional Themes thread ID lets the tool inspect your recent request summaries from that thread. Review the steps, corrections and checks, then approve the draft to save it. Only the reviewed document is stored. A connection with personal Theme management access is required for private workflows. A shared organization connection can still read the bundled guides.

Schema 1.83.0 exposes `themes-skills`, `extract-skill` and `themes-use-<name>` through MCP prompts. Hosts decide how to display and refresh these entries. For Codex, ask “Enable native Themes skill sync” to install name-only shortcuts. The installed plugin runs `node skills/themes-skills/scripts/sync-codex.mjs --enable` from its root. The shortcut reads the connected account at invocation. Refresh after changes on another device by asking “Show my Themes skills”. The plugin refreshes on browse and save through its skills, without a background service. Remove `~/.agents/.themes-skill-sync` to stop future refreshes. Account workflows require no local file installation. To deploy, apply `20261217210000_themes_account_skills.sql` before activating this server version.

## Bundled skill directory

| Skill | Use it to |
| --- | --- |
| [themes-skills](skills/themes-skills/SKILL.md) | Browse, search, open and export saved workflows. |
| [extract-skill](skills/extract-skill/SKILL.md) | Draft a private workflow from recent tasks and corrections. |
| [themes-mcp](skills/themes-mcp/SKILL.md) | Create and edit media and manage Themes projects. |
| [story-production](skills/story-production/SKILL.md) | Plan and resume a character-driven production. |
| [shorts-studio](skills/shorts-studio/SKILL.md) | Direct and assemble animated vertical shorts. |
| [compelling-scripts](skills/compelling-scripts/SKILL.md) | Develop hooks, dialogue and story structure. |
| [drama-ads](skills/drama-ads/SKILL.md) | Write and revise character-driven ads across four formats. Get a timed plan with `themes_production_guide` using `{"topic":"drama_ads","durationSeconds":120}`. |
| [visual-pacing](skills/visual-pacing/SKILL.md) | Plan shot lists, storyboards and visual rhythm. |
| [animation-principles](skills/animation-principles/SKILL.md) | Choose curves, spacing and weight for type, characters and 3D shots. Diagnose motion frame by frame. |
| [interaction-motion](skills/interaction-motion/SKILL.md) | Build or audit responsive UI transitions, interruption, focus and reduced motion. |
| [cinematic-choreography](skills/cinematic-choreography/SKILL.md) | Direct staging, movement and transitions. |
| [audiovisual-emotion](skills/audiovisual-emotion/SKILL.md) | Shape emotion with sound, timing and imagery. |
| [motion-review](skills/motion-review/SKILL.md) | Review evaluated poses, picture motion and protected ranges before presenting a film. Use `themes_review_motion`. |
| [spatial-animation](skills/spatial-animation/SKILL.md) | Work backward from contact. Set a world scale, support planes, object pivots, collision bounds, joint limits and surface materials. Draw the force path before placing keys. Track the camera separately from the subject. Use `themes_validate_spatial_motion`. |
| [cinematography](skills/cinematography/SKILL.md) | Name the discovery at the end of the shot. Test a locked view first. Set camera position for perspective, then focal length and sensor crop for framing. Track a stable hero feature and keep the product legible. Use `themes_review_cinematography`. |
| [editorial-intelligence](skills/editorial-intelligence/SKILL.md) | Identify the emotional turn and the new information. Try a clean cut. Protect story and emotion first, then rhythm, eye trace, composition and physical continuity. Change one boundary at a time. Use `themes_compare_edits`. |
| [pacing-and-rhythm](skills/pacing-and-rhythm/SKILL.md) | Place the payoff and the reaction first. Map editorial, physical, camera, musical, verbal, informational, emotional and typographic timing to the same frames. Reserve strong synchronization for the most important change. Use `themes_film_analyze_pacing`. |
| [subtitle-direction](skills/subtitle-direction/SKILL.md) | Choose the text mode before styling. Bind verbatim dialogue to the selected source and group complete thoughts around breath and stress. Plan a stable reading area across the entire shot and protect the visual payoff. Use `themes_validate_subtitles`. |
| [visual-attention](skills/visual-attention/SKILL.md) | For each beat identify one primary read, supporting action, incoming direction and the next target. Lead the eye with gaze, movement, light or sound. Give a new object a quiet interval to be recognized. Use `themes_film_analyze_attention`. |
| [motion-graphics-direction](skills/motion-graphics-direction/SKILL.md) | Choose the first readable frame and the last frame that must remain still. Work backward to the entrance. Give each graphic a reason to move, an anchor and an exit relationship to the next shot. Use `themes_validate_motion`. |
| [continuity-and-compositing](skills/continuity-and-compositing/SKILL.md) | State what persists across the join and what may change. Lock the matched feature, motion axis and timebase. Match apparent velocity, action phase, gaze, depth and light wherever continuity is intended. Use `themes_validate_continuity`. |

For a quick motion reference call `themes_production_guide` with topic `animation` or `interaction_motion`. The film guide also appears under `storytelling` in the `themes_creative_direction` catalog. Use `themes_validate_motion` on sampled curves before rendering and on measured tracks after rendering. Interface motion is available by explicit request. To read either full skill without local files, call `themes_skills` with `{"action":"read","source":"bundled","name":"animation-principles"}` or substitute `interaction-motion`.

## Earlier versions

Version 0.21.1 pairs with Themes MCP schema 1.70.0. For video, use referenceImagesUrl for visual guidance and firstFrameUrl for an opening frame. A single motion style sends immediately. The picker is the only question. Only for high-level briefs without enough creative direction call `themes_present_motion_styles` with `{}` to display two playable Shorts Studio examples inline. Keep their labels and IDs. Wait for the user to select a style or request another comparison. Read `themes_production_guide` with no arguments to start. For a specific task pass `topic`, for example `{"topic":"captions"}`. Use `analysis` to select an inspection, `joins` to check an edit, `fields` for procedural motion and `hyperframes` for editable HTML scenes. The editor accepts ordered gallery references directly. Directed shots and video edits need no theme. Record a picker decision with `themes_select_motion_style` on the same thread. Only pass the user’s chosen label or explicit delegation. A decision is agent-reported and never authorizes spending or publishing.

Version 0.7.0 adds native studio voice parity: built-in and private saved or
cloned voice discovery, design auditions, private saving, gated speech, and
explicit use on editable timelines. Voice synthesis remains private and uses
the same Themes permission and credit checks as the web editor.

Version 0.6.0 adds spoken-line replacement and recording-driven lip sync through `themes_replace_dialogue`. Shot extensions now carry synthesized room tone by default.

Version 0.5.0 adds product swap and motion transfer for saved videos and uploaded footage through `themes_transform_shot`.

Version 0.4.0 adds agent guidance for backward shot extension, seamless loops and exact-duration video edits through `themes_edit_shot`. The connected server must expose the new tool.

Source version 0.3.0 adds the opt-in `story-production` skill: brief and coverage planning, cast/set continuity, pilot stills, user-reviewed motion, and resumable verification/handoff. The production tools and native review board require the matching server deployment and database migration. Installing the package alone does not enable them.


Source version 0.2.7 adds stalled-job recovery guidance. New MCP batches use a
durable dispatch queue after the matching server migrations/deployment; pending
work is inspected by request ID rather than restarted with a new paid batch.
The packaged guidance distinguishes queued, uncertain and provider-confirmed
work, and keeps local downloads separate from saved Themes/grid results.
Updating this source does not update an installed cloud release automatically.

One package for Cursor, Codex, Claude Code, and OpenCode. It installs the authenticated Themes MCP
server plus a shared workflow skill that keeps generation results grid-first and
prevents duplicate references, duplicate widgets, and oversized inline payloads.

The plugin registers the `themes` server and connects to
`https://mcp.themegen.ai` using the host's OAuth flow. It contains no API keys
and does not bundle the legacy bot server.

For an administrator-managed shared connection without member Themes accounts,
see [organization connections](../../docs/implementation/mcp-organization-connections.md).
That is a separate, opt-in transport; these default plugin declarations continue
to use individual OAuth. Never put an organization key in this package.

For Cursor, install or copy this folder to
`~/.cursor/plugins/local/themes-mcp/`, then reload Cursor so it registers the
bundled MCP server. Older Cursor versions can also use the same `themes` entry
in `~/.cursor/mcp.json`.

## Manifest layout

| File | Consumer |
| --- | --- |
| `plugin.json` + `mcp.json` | Portable Agent Plugins package (OpenAI). OpenAI presentation metadata lives under `extensions.com.openai.interface`; `mcp.json` requires `type: "streamable-http"`. |
| `.codex-plugin/plugin.json` + `.mcp.json` | The published Codex marketplace uses this pair in `codex/themes-mcp/`. A root `plugin.json` would take precedence and limit tool discovery in Codex 0.179. |
| `.claude-plugin/plugin.json` + `.mcp.json` | Claude Code. |
| `.cursor-plugin/plugin.json` + `mcp.cursor.json` | Cursor. |
| `opencode.json` | OpenCode v2 uses `mcp.servers.themes`. Use `opencode-v1.json` only on v1. |

The portable `plugin.json` owns shared metadata and `mcp.json` owns the endpoint.
In themes-web, run `node scripts/sync-themes-plugin.mjs` after changing either
file or a bundled skill. Both marketplace workflows check the generated variants
and skill index. The registered ChatGPT package retains its separate app mapping.

To check a local installation, read the version from `themes_discover` and run
`node scripts/verify-themes-release.mjs INSTALLATION_DIRECTORY SERVER_VERSION`
in themes-web. This compares the installed files with a fresh Codex package and
the observed schema with the source. Verify workspace installation, authorization
and rendering separately.

The bundled Cursor manifest explicitly points at `mcp.cursor.json`, not the
portable `mcp.json`, because Cursor's server entries use the portable URL form
(`url` only); do not add a `type` field to `mcp.cursor.json`.
For local debugging, copy the `themes-dev` entry from `mcp.dev.json` into
Cursor's MCP settings instead of replacing the hosted `themes` entry.

For local MCP debugging, run `bun run mcp:dev` and add the separate
`themes-dev` entry from `mcp.dev.json` to Cursor. It listens on
`http://127.0.0.1:3010/api/mcp`, while OAuth uses the canonical
`https://mcp.themegen.ai` audience so the hosted Themes consent page can issue
a token the local verifier accepts. Protected-resource metadata remains local
for Cursor compatibility; this audience is an explicit development alias, not
a production auth bypass. Production remains the `themes` server at
`https://mcp.themegen.ai`. Set `THEMES_MCP_DEV_OAUTH_RESOURCE` only when your
development environment has a different trusted HTTPS audience.

## Local development

### ChatGPT web and mobile package

The public plugin connects directly. The private workspace build binds the
registered Themes app through `.app.json`. The source for the
[workspace listing](https://chatgpt.com/plugins/Plugin_94604821a6688191be32adba0bf428a1)
is the private marketplace. Its release workflow builds the cloud package
from this directory at the same version, retaining all skills and artwork
and excluding direct server configurations and local commands. Verify the
imported version on the listing after sync. Preserve the existing plugin ID.

Check the workspace's app approval and a member's own connection separately.
A Connect button means the current user still needs to authorize. Check the
listing icon separately from the underlying app and the embedded UI.

This bound archive is for private/workspace use, not public-directory submission.
Public submission uses the original portable MCP endpoint package and the
Developer Portal's With MCP flow. See [OpenAI packaging documentation](https://developers.openai.com/plugins/build/plugins).

Claude Code:

```sh
claude --plugin-dir ./plugins/themes-mcp
```

Or register the local marketplace:

```sh
claude plugin marketplace add ./plugins
claude plugin install themes-mcp@themes-web
```

Codex:

```sh
# From themes-web, build the same Codex package as the public marketplace.
marketplace=$(mktemp -d)
node scripts/package-themes-codex-marketplace.mjs "$marketplace"
codex plugin marketplace add "$marketplace"
codex plugin add themes-mcp --marketplace themes-web
```

The Codex marketplace name is taken from `plugins/.agents/plugins/marketplace.json`.
For published installs, both marketplaces use
`https://github.com/mattastovall/themes-mcp-plugin.git`. Update an existing
installation in place. Do not add another server pointing to the same endpoint.

Authentication happens when the host first connects to the MCP server. The
plugin intentionally does not configure a bearer header or copy image bytes
into tool arguments.

The shared skill also covers sequence-scoped editorial work: Fountain and
storyboard revisions, labeled shot batches, explicit candidate selection,
After Effects delivery approval, and asynchronous JSON/CSV/PDF exports.

## OpenCode

Check `opencode --version`. For v2 merge `mcp.servers.themes` from
`opencode.json` into your project or user config. For v1 merge
`mcp.themes` from `opencode-v1.json`. Keep a single Themes entry.
For workflow guidance add the absolute path of this package's `skills`
directory to `skills.paths`. Leave OAuth discovery enabled.

Run `opencode mcp list`. If authentication is needed, run
`opencode mcp auth themes` and recheck the connection.

For optional motion authoring guidance, copy the bundled `skills/animate-3d-motion-graphics` directory into the project's `.opencode/skills/` directory. See [OpenCode skills](https://opencode.ai/docs/skills/). This exposes a skill description alongside the normal MCP tools. It requires no prompt hook, global rule or additional server.

For a new offline project, [download Themes Motion](https://www.themegen.ai/creative/1.2.1/themes-motion.zip) and extract into a fresh directory. Open the **Themes Motion** folder as the project. Its optional [project guidance](https://opencode.ai/docs/instructions/) lists the 12 local players and their editable sources. Review the included AGENTS.md before use. Keep existing instruction files and host settings intact. Any browser can open a standalone player directly. The archive includes no executable hooks, credentials or host configuration. Build it from public assets with `node scripts/package-creative-project.mjs`.

### OpenCode Desktop panel

For OpenCode Desktop 2.6, copy the bundled `opencode-panel` directory to
`~/.config/opencode/plugins/themes-panel/` (create the parent directory if needed).
For the older 2.4.4 desktop runtime, copy `package.legacy.json` over `package.json` in the installed folder. Reload plugins or restart Desktop.
In a chat, select **+ → Themes** in the session panel or run `/themes`.
The panel opens the most recent Themes thread identified in a completed tool result or an assistant link. Desktop 2.6 checks the 40 most recent session messages. If none is identified, it opens the Themes generation workspace.
Sign in to Themes in the panel if prompted. Desktop 2.6 requires the embedded web view permission. Desktop 2.4.4 requires its Browser extension.

## Branding and schema support (0.1.4)

The portable manifest and Codex compatibility overlay both reference the bundled
Themes logo (`assets/themes-icon.png`) and composer icon (`assets/themes-icon.svg`).
These are copies of the application's existing `public/apple-touch-icon.png` and
`public/favicon.svg`; the brand color is `#FF7E1D`. The package keeps the same name,
MCP endpoint, OAuth connection, and default prompts.

The server supports MCP `2026-07-28` (`server/discover`, per-request metadata,
matching method/name headers, stateless results) alongside legacy `2025-11-25`
initialization. Tool input and supported output schemas use JSON Schema 2020-12.
Modern responses carry the server's title, website, and icons in serverInfo metadata.
Only implemented capabilities are advertised; optional subscriptions, sampling,
elicitation, and tasks are not advertised as supported.

After deploying the server update, its public OpenAPI 3.2.1 description is available
at `https://mcp.themegen.ai/mcp/openapi.json`. It is built directly from the MCP tool
contracts and describes the real JSON-RPC `POST /` endpoint, OAuth bearer challenge,
protocol headers, notifications, and errors. Tool names are documented in
`x-mcp-tools` with input schemas and the stable output schemas currently published
by `tools/list`; they are not separate REST routes. OpenAPI tools that only accept
3.0 schemas need a compatible importer; do not downgrade schemas by relabeling them.

Updating this directory or producing an archive does not deploy the server or
refresh an installed host's plugin cache. Use the existing release/install flow
for the target host, then reconnect to refresh its tool catalog.

## Pinned media workspace (0.1.5)

`themes_open_workspace` accepts `{}` and declares both global and thread OpenAI
MCP App entrypoints, with the title **Themes** and a monochrome sidebar
icon. Opening it lists only the connected account's owned threads, with search
and pagination. Selecting a thread opens its existing gallery without generating
media or spending credits; **All threads** returns to the workspace.

Both resource contents and MCP Apps initialization declare `inline` and
`fullscreen` display modes. **Expand workspace** requests fullscreen from the
host; **Compact view** returns to inline. The views use the mode actually granted
by the host and follow subsequent host-context notifications. Fullscreen uses a
scrollable viewport rather than growing the inline card. Grid v20 and sequence
shell v5 retain their previous resource URI aliases for existing conversations.

The sidebar/tab entrypoints require the updated MCP server to be deployed and
the host's tool catalog to refresh. Updating the plugin ZIP alone does not add
them to an already-connected server.

## Durable requests and inspection (0.2.0)

Thread restoration includes an attributed request ledger and private revisioned
view state. The Requests view searches retained server history; feed search only
filters loaded media. Default agent context is capped near 2,000 tokens, mixing
recent intent and relevant older requests. Automatic routing considers substantive
activity within 24 hours and creates a new thread for ambiguous matches. Explicit
accessible threads and exact generation/request/batch links remain usable at any age.

Video inspectors load metadata first. Explicit Analyze video requests prepare up
to eight timestamped frames through the media inspection worker. MCP agents inspect
returned evidence themselves; web analysis uses the configured server analyzer.
Sampling does not establish complete motion continuity or audio content. Draft
restoration never authorizes or submits a revision. Grid v23 retains earlier aliases.

## Prompting ergonomics

The shared skill starts with the creative workflow and explicitly fetches reviewed model prompting guidance. Supporting files hold After Effects, editorial, and thread-state details. Model inspection includes bounded, route-specific approved summaries and full-guide fetch arguments after the server update is deployed. The plugin skill remains compatible with older servers because it calls the existing guidance tool directly.

### Local asset discovery in Codex

The Codex marketplace ships ten examples and two neutral, self-contained browser stages under `starters/` in the installed plugin. They use the same files as the [versioned library](https://www.themegen.ai/creative/1.2.1/library.json). Open a copy directly from disk. Edit the labels and scene setup near the end and reload. A generic starter still needs the actual creative work.

On macOS and Linux, review the optional Themes **UserPromptSubmit** hook in Codex’s `/hooks` menu. When trusted, it reads the prompt locally using the system shell and awk. For relevant new animation and interactive briefs it returns a matching asset description, the local path and a copy example. It makes no network calls, writes no files and returns no user text. Disable the hook in the same menu. Explicit renderer choices, saved-cut requests and unrelated work are excluded by keyword matching. The match is a suggestion and can miss or misclassify a brief. Other hosts and installations without hook trust retain normal skill and MCP discovery.
