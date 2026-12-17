# Themes MCP plugin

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
| [visual-pacing](skills/visual-pacing/SKILL.md) | Plan shot lists, storyboards and visual rhythm. |
| [cinematic-choreography](skills/cinematic-choreography/SKILL.md) | Direct staging, movement and transitions. |
| [audiovisual-emotion](skills/audiovisual-emotion/SKILL.md) | Shape emotion with sound, timing and imagery. |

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
| `.codex-plugin/plugin.json` + `.mcp.json` | Codex compatibility fallback. Ignored by hosts that read the root `extensions.com.openai` block. |
| `.claude-plugin/plugin.json` + `.mcp.json` | Claude Code. |
| `.cursor-plugin/plugin.json` + `mcp.cursor.json` | Cursor. |
| `opencode.json` | OpenCode (copy the `mcp.themes` entry into your config). |

Keep `name`, `version`, and the endpoint identical across manifests;
`scripts/__tests__/themes-mcp-cursor-plugin.test.mjs` enforces this.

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

The direct-MCP marketplace package and the registered ChatGPT connection are
separate installations. A desktop marketplace install does not prove the skill
is installed in ChatGPT web. For a private/workspace cloud package, bundle the
same skill and assets with a registered ChatGPT app dependency:

```sh
node scripts/package-themes-chatgpt-plugin.mjs \
  --app-id asdk_app_6aa36a849d788191925da16e3c8d7e6d \
  --name themes-mcp-cloud \
  --version 0.2.6 \
  --output artifacts/themes-chatgpt-cloud-plugin-0.2.6.zip
```

That app ID was verified against the connected Themes ChatGPT listing and its
installed `.app.json` on 2026-10-07. Verify its availability in the destination
workspace before publishing; a personal connection does not grant organization
access. The generator adds `extensions.com.openai.apps: "./.app.json"` and the
matching compatibility declaration. It retains the skill, references, icons,
identity, and presentation, and excludes direct MCP configs and local commands.
The existing desktop/portable package is unchanged.

The cloud package was published and installed on ChatGPT web on 2026-10-07:

- Plugin: `Plugin_94604821a6688191be32adba0bf428a1`
- Release: `pluginrel_6ac66e8ac0cc8191b2fa0fb873aca2c1`, version `0.2.6`
- Scope: private workspace plugin
- [Web listing](https://chatgpt.com/plugins/Plugin_94604821a6688191be32adba0bf428a1)

The new package name avoids the existing external-import `themes-mcp` identity.
The web listing offers Try in chat, the skill opens in the browser, and the web
composer selects Themes. The app-backed entry remains the underlying connection
dependency; its display name is now Themes and its description matches the product.
Update this cloud plugin by its exact plugin
ID and freshly retrieved current release ID; do not create another copy.

### Cloud branding verification

Version 0.2.6 includes the existing 180 × 180 orange Themes PNG for `logo`,
`composerIcon`, and both dark variants, with manifest and assets at the ZIP root.
The workspace admin's Upload new version flow preserved the Themes developer
name; the earlier Plugin Creator upload normalized it to the account owner.
Keep using that admin upload flow for this branded cloud package.

The consumer listing currently shows Themes as developer and version 0.2.6, but
still selects an inline generic SVG instead of the packaged orange logo. This is
not a confirmed icon repair. The stored release contains the referenced PNG,
and the hosted MCP's existing icon URLs return HTTP 200. Refresh tools completed,
but did not repair the connected app's icon. Connection settings expose name and
description editors only; its admin detail page reports access unavailable.
The remaining icon registration/rendering issue is in the ChatGPT hosting path,
with its exact cause unconfirmed. Verify the actual rendered orange icon before
claiming branding complete; another source-only metadata edit is insufficient.

Update an eligible existing cloud plugin with the archive and its current
release ID. Externally imported/Git-managed listings cannot be overwritten with
Plugin Creator; use their owning release process if it supports cloud packages,
or explicitly create a separate private/workspace cloud plugin. Do not assume
changing files converts the existing imported listing's installation type.
For an overlay update, remove previously uploaded direct MCP configs through the
supported deletion mechanism; simply omitting them from a ZIP does not delete them.

After publication, verify that the web listing offers installation or Try in
chat, shows both the Themes app and the `themes-mcp` skill, and that a new web
chat can invoke the skill and list references without generating. Verify mobile
separately. Packaging alone does not establish either host's behavior.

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
codex plugin marketplace add ./plugins
codex plugin add themes-mcp --marketplace themes-web
```

The Codex marketplace name is taken from `plugins/.agents/plugins/marketplace.json`.
The Claude plugin can be loaded directly with `--plugin-dir`; a marketplace entry
is included for repository hosting later.

Authentication happens when the host first connects to the MCP server. The
plugin intentionally does not configure a bearer header or copy image bytes
into tool arguments.

The shared skill also covers sequence-scoped editorial work: Fountain and
storyboard revisions, labeled shot batches, explicit candidate selection,
After Effects delivery approval, and asynchronous JSON/CSV/PDF exports.

## OpenCode

Add the `themes` entry from `opencode.json` to `opencode.json` in your project
or to `~/.config/opencode/opencode.json`, then authenticate:

```sh
opencode mcp auth themes
opencode mcp list
```

OpenCode discovers OAuth from the server's `401` challenge and protected-resource
metadata, then registers itself with Dynamic Client Registration (RFC 7591)
against the Supabase authorization server. Do not set `oauth` unless you
pre-register a client. If the flow fails, `opencode mcp debug themes` shows
which discovery step broke. As of 2026-09-30 production metadata advertises a
`registration_endpoint`; a full browser sign-in and consent has not been
verified from OpenCode itself.

### OpenCode Desktop panel

With OpenCode Desktop 2.4.4, copy the bundled `opencode-panel` directory to
`~/.config/opencode/plugins/themes-panel/` (create the parent directory if needed).
In a chat, select **+ → Themes** in the session panel or run `/themes`.
The panel opens the most recent Themes thread identified in the chat’s loaded
Themes tool results or linked in an assistant reply. If none is identified, it opens the Themes generation workspace.
Sign in to Themes in the panel if prompted. The desktop Browser extension must be enabled.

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
