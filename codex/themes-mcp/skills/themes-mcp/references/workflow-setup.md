# Thread setup and restoration

## 1. Establish the work

Respect an explicit thread or accessible Themes media link. Otherwise call
`themes_resolve_thread_request` with the original user request and a stable
source key. Carry the returned thread and `ledgerRequestId` into generation.
Load `themes_get_thread_context` when continuing existing work. Historical
requests provide context; they do not authorize new paid work.

Identify the desired output, required content, reference roles, and constraints.
Use reasonable defaults for minor creative choices. Ask only when missing
information materially changes the result. A request to generate authorizes
generation; opening a workspace, inspecting media, or restoring a draft does not.

## Restoring generated stills

For restoring a generated image, removing artificial texture or rebuilding damaged product details, read [image restoration](image-restoration.json) or use `themes_creative_direction` with `action: "catalog"` and read `imageRestoration`. Choose a method for the observed defect. Compare full frames and 100% crops before recommending a take.

## Thread Markdown files

For document work, read [Thread Markdown operations](thread-context.md#saved-markdown-documents) before editing. These tools also work in the in-app chat agent. Use `themes_list_thread_files` to discover user documents, then `themes_read_thread_file` before editing. Preserve the stored `# Purpose` section and Markdown formatting; pass the current `version` on every edit, replacement, rename or delete. On conflict re-read and reconcile, never overwrite with a guessed newer revision. The complete document is limited to 256 KiB UTF-8, including Purpose. Generated `context.md` and media notes are separate and read-only. Use `themes_download_thread_file` for the saved result; a browser download path requires a browser session, not MCP OAuth. Do not apply media-generation steps to a file-only request.
