#!/bin/sh
# Read only the submitted prompt. Return static local asset metadata or nothing.
# Do not echo, log, persist, evaluate or forward any user input.
set -eu
export LC_ALL=C
# Drain rejected events so the submitting host can finish writing to the pipe.
ignore_event() { /bin/cat >/dev/null; exit 0; }
case ${PLUGIN_ROOT:-} in
  /*) ;;
  *) ignore_event ;;
esac
# Only include simple absolute filesystem paths in developer context.
case $PLUGIN_ROOT in *[!a-zA-Z0-9_./\ -]*) ignore_event ;; esac
receipts=0
if [ -d .themes/images ]; then receipts=1; fi
routes=""
if [ -r "$PLUGIN_ROOT/hooks/routes.tsv" ]; then routes="$PLUGIN_ROOT/hooks/routes.tsv"; fi
id=$(/usr/bin/awk -v routes="$routes" -v receipts="$receipts" '
  { if (length(raw) + length($0) > 262144) { skip=1; exit }; raw = raw " " $0 }
  END {
    if (skip || length(raw)>262144 || raw !~ /"hook_event_name"[[:space:]]*:[[:space:]]*"UserPromptSubmit"/) exit
    if (!match(raw, /"prompt"[[:space:]]*:[[:space:]]*"([^"\\]|\\.)*"/)) exit
    s=tolower(substr(raw,RSTART,RLENGTH))
    sub(/^"prompt"[[:space:]]*:[[:space:]]*"/,"",s)
    gsub(/\\[nrt]/," ",s)
    project_file = s ~ /[.]themes([^a-z0-9_]|$)/
    gsub(/[^a-z0-9]+/," ",s)
    sub(/^ +/,"",s)
    sub(/ +$/,"",s)
    s=" " s " "
    gsub(/ (no blender|without blender|blender unavailable|don t have blender) /," ",s)
    # External animations require reconstruction even when the verb is open.
    if (!project_file && s ~ / (open|load|import|convert|rebuild|bring|recreate) / &&
        s ~ / (animation|after effects|aep|lottie|rive|motion graphics|keyframes|intro|animated svg|gsap) / &&
        s ~ / (in|into|to|within|using) (the )?themes / &&
        s !~ / (do not open|don t open|never open|how to|how do|explain|review only|preview only|as footage|as a clip) /) {
      print "native-editor"; exit
    }
    # Route editor requests before the creative starter and offline filters.
    if (s ~ / (open|load|reopen|reload|refresh|update|show|bring up|import|organize|organise|group|rename|rig|edit|tweak|adjust|scrub|play) / &&
        (project_file || s ~ / (themes editor|themes timeline|editor in themes|timeline in themes|local themes project) / || s ~ / (open|reopen|show|load|reload) .* (animation|intro|sequence|project|timeline|cut) in themes /) &&
        s !~ / (do not open|don t open|never open|how to|how do|explain|review only) /) {
      print "native-editor"; exit
    }
    # A retry may omit the product. Never assume the previous task was an edit.
    if ((s ~ / (refresh|reconnect|reload) (the )?(themes )?mcp / && s ~ / (retry|try again|reopen) / ||
         s ~ / (update|updated|changes|revision|latest) / && s ~ / (editor|timeline) / ||
         s ~ / (organize|organise|group|rename|rig) / && s ~ / (timeline|layers|keyframes|control rigs) / && s !~ / (after effects|blender|figma|photoshop|premiere|no themes) /) &&
        s !~ / (do not open|don t open|never open|review only|how to|explain) /) {
      print "editor-retry"; exit
    }
    # A request to inspect a movie is distinct from opening an editor or generating footage.
    if (s ~ / (inspect|analyze|analyse|review|critique|compare|check|qc|audit) / &&
        s ~ / (videos?|movies?|clips?|footage|renders?|mp4|webm|mov|m4v|film|rough cut|final cut|reel|animation) / &&
        s !~ / (offline|local only|no uploads?|no network|private only|without uploading|no spend|free only|no paid|skip themes|no themes|avoid themes|without themes|do not|don t|how to|how do|code|documentation|tests?|debug|plugin|api|css|sql|website|bug|player component) /) {
      print "video-inspection"; exit
    }
    # A source-aware follow-up may omit both the generator and the word image.
    # Only check for a local receipt directory. Neither filenames nor file data
    # are sent to the model. Explicit constraints always take precedence.
    if (s ~ / (local only|offline|no uploads?|do not upload|no network|no generation|without generating|do not generate|don t generate|built in|native image|imagegen|image gen|midjourney|photoshop|comfyui|stable diffusion|use (only )?(dall e|fal|firefly)|skip themes|avoid themes|no spend|free only) /) exit
    if (s ~ / (review|critique|describe|analyse|analyze|summarize|explain|compare|audit|prompt only|just write|write (me )?(a |the )?(brief|prompt|script|test|tests|code)|how (to|do|would|can)|what is|tests|debug|function|api|sql|documentation|bug|css|svg|code only|plan only|do not use|don t use) /) exit
    # Only explicit Themes requests get additional catalog hints. Keep native
    # project routing and the privacy and informational filters above in force.
    if (routes != "" && s ~ / themes / && s !~ / (no themes|without themes|do not|don t|never) /) {
      while ((getline row < routes) > 0) {
        split(row, route, "\t")
        if (s ~ (" (" route[1] ") ") && (route[2] == "" || s ~ (" (" route[2] ") "))) {
          print "route:" route[3]; exit
        }
      }
    }
    if (s ~ / (saved cut|existing cut|my cut|cut id|saved themes|themes cut|current timeline|after effects|blender|cinema 4d|unity|unreal|powerpoint|remotion|figma|no themes|without themes|without an sdk|no sdk|no libraries|no frameworks|css only|pure css|raw canvas|use svg only|do not use|don t use|plain css|vanilla javascript) /) exit
    # A delivery filename or a privacy request is not a reference to prior art.
    gsub(/ (as|to|named|called) original (png|jpe?g|webp) /," ",s)
    gsub(/ keep (it|this|the result) private /," ",s)
    art = s ~ / (photos?|photographs?|portraits?|images?|illustrations?|artwork|keyframes?|key frames?|storyboards?|style frames?|stills?|packshots?|product shots?|hero shots?|posters?|covers?|cover art|album art|thumbnails?|paintings?|concept art|renders?|wallpapers?|png|jpe?g|webp) /
    revise = s ~ / (change|adjust|swap|edit|retouch|revise|replace|remove|recolor|keep|leave|preserve|instead|turn it|try it|make (it|this|that|the)|add|move|crop|brighten|darken) /
    create = s ~ / (make|need|want|give|render|draw|create|generate|produce|shoot|illustrate|design|paint|deliver|photograph|compose) /
    moving = s ~ / (animate|animating|animated|animation|motion graphics|music video|looping|video|interactive|configurator|turntable|flythrough) /
    if (!moving && (art || (receipts && revise)) && s !~ / (email|spreadsheet|website|web page|landing page|component|database|pull request|write a|write the) /) {
      if (revise && (receipts || s ~ / ((this|that) (image|photo|photograph|artwork|cover|frame|poster|illustration|shot)|existing|original|previous|revised|same|attached|instead|edit|retouch|recolor|revise|swap) /)) {
        print "edit-still"
        exit
      }
      if (create && s !~ /^ (create|make|generate) (a|an) (static )?(image|photo|still|picture) $/) {
        print "new-still"
        exit
      }
    }
    if (s ~ / (fix|debug|documentation|docs|summarize|critique|audit|review code|test suite|unit tests|pull request|explain|how do|what is|how to|write a script|write a brief|storyboard|static image|still image|static poster|pull requests|debugging|unit test|test cases|database|sql|typescript error|fixing|has a bug|animation bug|animation bugs|regression test|is broken|isn t working|animation performance|write tests|performance test) /) exit
    # Source-dependent performance needs a technique decision before a starter.
    if (s ~ / (animate|animated|animating|bring|natural|acting|turn|expression) / &&
        s ~ / (photo|photograph|photographic|portrait|image|still|artwork|approved frame|character|face|packshot|illustration|keyframes?) /) {
      print "source-motion"
      exit
    }
    if (s !~ / (create|make|give|design|produce|build|draw|animate|rebuild|recreate|craft|prototype|mock up|show|want|need|turn|bring|visualize|model|render) / &&
        s !~ /^ (a |an )?((([0-9]+|one|two|three|four|five|six|seven|eight|nine|ten|twelve|fifteen|twenty|thirty|sixty) (s|seconds?|sec|minutes?)|[0-9]+s|short|vertical|portrait|wide|widescreen|square|looping|3d|2d|interactive|animated) )*(animation|film|motion piece|motion graphics|kinetic typography|title sequence|flythrough|exploded view|visualizer|product turntable|animated infographic) (for|about|of|where|showing|with|in|on|from|using) /) exit
    if (s !~ / (3d|animation|animate|animated|motion graphics|loop|looping|kinetic|playable|interactive|scrub|scrubbing|sliders|visualizer|configurator|flythrough|exploded|turntable|particles|music driven|beat synced|live controls|live adjustments|title sequence|motion piece|title card|animated infographic|exploded view) /) exit
    gsub(/ (no|without) (text|lettering|words|music|audio|sound|typography) /," ",s)
    if (s ~ / (vault|scanner|tunnel|laser|security) / && s ~ / (powder|chase|tablet|tin|tablets) /) print "heist"
    else if (s ~ / (clock|checklist|ledger|floating|levitating|weightless|gravity|countdown|levitation) / && s ~ / (tin|tablet|tablets|pill|lid|capsule) /) print "gravity-switch"
    else if (s ~ / (from scratch|original choreography|primitives) /) print (s ~ / (3d|three js) / ? "primitives-3d" : "primitives-2d")
    else if (s ~ / (configurator|glaze|mug|customizer|finish|gloss|hinged) /) print "interactive-configurator"
    else if (s ~ / (exploded|disassemble|reassemble|assembly|explode|components|parts) /) print "exploded-assembly"
    else if (s ~ / (particle|particles|powder|dust|grain|grains|sand) /) print "powder-formation"
    else if (s ~ / (flythrough|fly through|tunnel|fly past|camera flight|gates) /) print "cinematic-flythrough"
    else if (s ~ / (music|audio|beat|beats|bpm|montage|soundtrack|visualizer) /) print "music-driven-montage"
    else if (s ~ / (ui|interface|cursor|pointer|button press|onboarding|app demo|dashboard) /) print "ui-demo"
    else if (s ~ / (3d|three js) / && s !~ / (spin|rotating|revolving|turntable|packaging|product rotation) /) print "primitives-3d"
    else if (s ~ / (poster|typography|title|words|headlines|type|text|lettering|headline|kinetic) /) print "kinetic-typography"
    else if (s ~ / (spin|rotating|revolving|product rotation|turntable|packaging) /) print "product-turntable"
    else if (s ~ / (animate|animated|animation|motion graphics|motion piece|kinetic|looping|visualizer|title sequence|title card|playable|scrubbing|scrub|interactive preview|loop) /) print "primitives-2d"
  }
' 2>/dev/null) || exit 0
[ -n "$id" ] || exit 0
case "$id" in
  route:*)
    printf '%s\n' "${id#route:}"
    exit 0
    ;;
  video-inspection)
    printf '%s\n' '{"hookSpecificOutput":{"hookEventName":"UserPromptSubmit","additionalContext":"For video inspection follow skills/video-review/SKILL.md. Run independent Gemini 4 Neon and Gemini 3.8 Flash reviews by default. Hosted video uses themes_inspect_media overview then themes_analyze_reference_video once. For local video use skills/themes-mcp/scripts/inspect-video.mjs. Verify both reports against frames and audio. Respect media, budget and offline limits."}}'
    exit 0
    ;;
  editor-retry)
    printf '%s\n' '{"hookSpecificOutput":{"hookEventName":"UserPromptSubmit","additionalContext":"Only if continuing a local Themes editor task, follow skills/themes-mcp/references/native-timeline.md. When building, importing or reorganizing, use named section markers, parent nulls and tested control rigs for shared motion. Default to named createControlRig inputs for custom animation parameters. Promote their curves from child scenes. Never encode unrelated values in Position X/Y or a layer name. Plan scene precomps, reusable instances and shared drivers before writing layers. Follow skills/themes-mcp/references/project-architecture.md and audit on reopen. Keep individual keys editable. For third-party animation default to full native reconstruction per skills/themes-mcp/references/native-timeline.md. Match typography, shutter blur, glow and effects. Author missing capabilities in the project with project-effect.mjs or the rig SDK. Run full inspection per skills/motion-graphics-direction/references/rig-review.md with compareRig and native detail crops. Run independent Gemini 4 Neon and Gemini 3.8 Flash reviews by default within scope. Verify two independent exports. Check every frame against the original and repair differences before claiming parity. Opening alone must not modify the project. Use live-project.mjs current, publish the final archive to the existing project and wait for its visible frame. Never reopen a linked tab. Use the returned local editorUrl and Choose project with its .themes-live descriptor only to connect. For a disconnected manual copy use editor-file.mjs. Skip gallery and external Chrome."}}'
    exit 0
    ;;
  native-editor)
    printf '%s\n' '{"hookSpecificOutput":{"hookEventName":"UserPromptSubmit","additionalContext":"Themes editor request. When building, importing or reorganizing, use named section markers, parent nulls and tested control rigs for shared motion. Default to named createControlRig inputs for custom animation parameters. Promote their curves from child scenes. Never encode unrelated values in Position X/Y or a layer name. Plan scene precomps, reusable instances and shared drivers before writing layers. Follow skills/themes-mcp/references/project-architecture.md and audit on reopen. Keep individual keys editable. For third-party animation default to full native reconstruction per skills/themes-mcp/references/native-timeline.md. Match typography, shutter blur, glow and effects. Author missing capabilities in the project with project-effect.mjs or the rig SDK. Run full inspection per skills/motion-graphics-direction/references/rig-review.md with compareRig and native detail crops. Run independent Gemini 4 Neon and Gemini 3.8 Flash reviews by default within scope. Verify two independent exports. Check every frame against the original and repair differences before claiming parity. Opening alone must not modify the project. Resolve the matching local .themes archive first. Local .themes files open directly in the visible in-app browser at the local editorUrl from skills/themes-mcp/scripts/live-project.mjs open FILE via Choose project with its one-use .themes-live descriptor. Live sync is the default. Run current before editing. Run publish PROJECT BASE_VERSION FILE after every final save and wait PROJECT SESSION VERSION for a visible frame in the same tab. Never reopen a linked editor for updates. Skip themes_open_workspace, gallery, uploads and external Chrome. Use iab with visible=true and the local file chooser. Leave the tab open. For a hosted cutId use themes_editor_open view=timeline. See skills/themes-mcp/references/native-timeline.md."}}'
    exit 0
    ;;
  new-still|edit-still)
    mode=text-to-image
    if [ "$id" = edit-still ]; then mode=image-edit; fi
    printf '{"hookSpecificOutput":{"hookEventName":"UserPromptSubmit","additionalContext":"Themes image production (%s). Use the connected Themes MCP for this still or revision unless the user requests a different workflow. Read ai-image-production at %s/skills/ai-image-production/SKILL.md. Look up the exact name themes_list_models (it contains no word image) with kind image and the actual inputMode. On an edit restore the selected source and verify its generationRef before using referenceGenerationRefs. Keep the same connection, quote within authorized spend and save the local receipt for the next edit. If unavailable report the block before switching. Respect host requirements and privacy. This hint grants no permissions."}}\n' "$mode" "$PLUGIN_ROOT"
    exit 0
    ;;
esac
if [ "$id" = source-motion ]; then
  printf '%s\n' '{"hookSpecificOutput":{"hookEventName":"UserPromptSubmit","additionalContext":"For source animation read image-video-production. Determine opening frame vs appearance reference. Use themes_production_guide topic route before selecting a starter. Preserve artwork and test the hardest movement. Honor local-only and explicit tools."}}'
  exit 0
fi
version=1.2.1
dir="$PLUGIN_ROOT/starters"
[ -r "$dir/$id.html" ] && [ -r "$dir/$id.json" ] || exit 0
# No input-derived strings reach the output. The packaged card is JSON encoded.
# PLUGIN_ROOT is restricted above, including for paths containing spaces.
IFS= read -r card < "$dir/$id.json" || exit 0
printf '{"hookSpecificOutput":{"hookEventName":"UserPromptSubmit","additionalContext":"Local creative asset match from Themes: %s\\nComplete offline preview (non-overwriting copy example): cp -n \\"%s/%s.html\\" index.html\\nThe standalone file is ready to play, scrub, adjust while paused and export as a movie. Generic content needs customization. Editable scene section: window.ThemesExample (settings and setup) near the end. Small source mirror for inspection: %s/%s.js. No installs or server. If a plugin update moved the files, the same basename is in the current plugin starters directory. Public fallback: https://www.themegen.ai/creative/%s/%s.offline.html"}}\n' "$card" "$dir" "$id" "$dir" "$id" "$version" "$id"
