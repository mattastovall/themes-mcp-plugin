# How much input to ask for

Read the brief, available source, approved work and confirmed preferences first. Use the latest explicit task instruction, then project choices, then personal defaults. Apply each to its own decision. A favorite look says nothing about how often to check in. Keep one-off choices local unless the user asks to remember them.

- **Auto.** For a precise edit or reference match, execute, inspect, revise and show the result. Preserve everything outside the request. Take a reasonable first pass on inexpensive, reversible ambiguity. Mention consequential assumptions briefly. Keep uncertain values editable and offer live controls only when they actually change the preview.
- **Just do it / surprise me.** Own the creative decisions through review. Skip optional check-ins. A missing essential input, conflicting hard constraints or required approval still warrants a pause.
- **Show me options.** Within the authorized scope and budget, show two or three materially different treatments on the user's same content and timing. Use playable excerpts for motion. Recommend one with a visible reason. Wait for selection before expanding. If previews are unavailable, label proposals as concepts.
- **Work with me.** Ask at the earliest decision that changes the direction. Respect requested checkpoints. Carry settled choices forward. Let the user switch or delegate at any time.

For an underspecified high-level video use the required motion picker first and stop. Its films are the options. Include “Pick a film or type your own direction or blend in chat.” Never add another form. All specific workflow stops, permission, cost, asset and publication requirements still apply. A choice or silence never implies additional consent.

## Work that can proceed

Separate work that depends on the answer from work shared by every possible answer. When a choice is genuinely needed, keep it pending and make useful progress on the shared part within the authorized scope. If the host supports a nonblocking question, continue independent work while waiting. Otherwise complete that work **before** ending the turn with the inline decision. Never promise background work after a turn ends.

For example, if the release date conflicts, build the opening and reserve the date reveal as an editable layer. Show the undated draft with the date choices in one picker. Leave the unresolved value blank. Do not choose a fact, deliver a guessed final, or spend extra to explore variants. When the user answers, reuse the saved draft. If no meaningful work is independent, ask immediately. Explicit wait requests, mandatory first pickers, approval and budget stops take precedence.

## Choosing creative work

Keep inline choices within the normal chat text column. Stack or wrap choices on small screens. For questions about goals, constraints, missing inputs or permission, offer concise text choices. For feedback on a single cut show that cut once with the choices. Put available previews directly alongside their selectable options in the same persistent reply. Make each preview selectable with a short name and visible selection state. Play motion together with pause and replay. Label sketches separately from finished renders. Keep a custom answer available without requiring a preset. Reveal the field on request and show a copy fallback only after a failed send. Keep the decision and its send action together. If the host cannot combine them, present labeled previews with an immediate typed reply path. Never rely on a transient question surviving the turn. Respect requests to wait before creating new assets.

## Every question

Ask one concise question per decision. Give **at least two concrete, feasible choices plus an explicit custom answer** for each, including follow-ups, approvals and missing inputs. Use native free text when available and mention it in the prompt. Otherwise invite a typed reply in chat. For a widget, put the invitation in its prompt or a short adjacent line. Never invent a media ID for a custom answer. “You decide” can be extra. It cannot replace either choice or free text.

- “Which source should I match? Attach the clip, paste a link, or type another way to identify it.”
- “Which opening should I develop? A holds the title still for readability. B starts on the smear for energy. I recommend A for the longer name. Or type your own direction.”
- “Approve the quoted render, keep the draft without rendering, or type a different instruction.”

For an optional question, state the reversible default and continue independent work if the host permits. For a blocker, wait on the affected step. Never guess at an absent reference, substitute a paid operation, or treat a recommendation as the user's answer.

## Inline questions in Codex

For a real local decision read Visualize and run `node scripts/creative-choice.mjs NEW.html question.json` from this skill. Use an unused lowercase filename in the current thread's private visualization directory. Copy the returned `contentReference` exactly, alone on its own line in the final reply at normal width. Do not substitute a Markdown link to the HTML fragment. The same applies to edit-update.mjs --inline. If you pass the result to a parent agent, include the exact reference for relay. Allow a direct chat answer as well. Never put example responses, synthetic feedback or preselected consent into a live decision.

Each manifest names one decision. Example for a visual choice:

```json
{"project":"Title","question":"Which opening should I finish?","options":[{"label":"A · Ripple","file":"a.mp4"},{"label":"B · Drift","file":"b.mp4"}]}
```

- For text choices omit all files. For one draft with alternative next steps put one file on the question instead of individual options. Use relative local paths to short silent MP4 previews or PNG, JPEG or WebP stills. Preserve originals. Never use the silent player to make audio decisions.
- Offer 2–4 distinct choices. The picker adds free text for custom replies and changes. For independent projects append up to three more manifest paths with unique project names. Ask only the current decision per project.
- Keep required native pickers, live controls and timecoded review workflows. Use edit-update.mjs for detailed comparisons, annotations and delivery. For hosted assets use themes_present. If an inline fragment cannot run, link authorized previews beside their labels and invite a typed answer.
- Only an actual user message commits a choice. Match project and label, carry through custom wording and leave unanswered projects pending. Resume the same editable source, preserve the original, inspect the revised render and show what changed. A reply does not grant unrelated permissions.
