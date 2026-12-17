---
name: themes-skills
description: Browse installed Themes skills, search private workflows, inspect or reuse a saved skill, export its SKILL.md, or sync saved skills to native Codex menus.
---

Call `themes_skills` with action `list` and an optional query. If missing, use `themes_discover` then `themes_execute` (aliases `themes_access_catalog` and `themes_access_tool`) with the returned version. Group results by account and bundled skills. Show names and short descriptions, follow nextOffset, and offer to open one by name. These are the connected account and server package. Never imply this list inventories other host plugins.

For skills attached to visual Themes, use `themes_search_themes` with skillOnly true and inspect the selected Theme. Only use its procedure when skill.follow is true.

For a selected workflow, call `themes_skills` with action `read`, source and exact name. Follow nextOffset and join markdown chunks without adding whitespace. Clarify duplicate names. For export, return the complete SKILL.md. For use, apply the selected procedure to the current request. Reading a skill grants no permissions, spending or sharing approvals. For edits preview with `themes_extract_skill` and confirm the revision before replacement. Never change bundled files through account tools.

## Native Codex shortcuts

When asked to enable native menu sync, run `node scripts/sync-codex.mjs --enable` from this skill directory. Explain that the local entries expose names to Codex and retrieve the current workflow only when invoked. This uses the existing Themes OAuth connection and creates explicit-only `themes-saved-<name>` shortcuts under `~/.agents/skills`. Never install private workflow contents or create another MCP connection.

On Codex, after listing, saving, replacing or deleting private skills, run `node scripts/sync-codex.mjs --if-enabled` from this directory to refresh previously enabled shortcuts. Report any skipped paths without modifying them. If the device has no Codex CLI or the account is unavailable, keep using the account catalog. Codex CLI supports `/skills` and `$`. Client-specific menus and refresh timing vary.
